(function () {
    if (typeof stateMemory === 'undefined' || typeof projectDatabase === 'undefined') {
        throw new Error('MQ-2 state module requires the core component registry.');
    }
    stateMemory.mq2 = stateMemory.mq2 || { variant: 'bare', analogPin: 'A0', useDO: false, doPin: '2', warningThreshold: '400', dangerThreshold: '700', delay: '500', alarmMode: 'off', alarmPin: '8', simulationValue: '250', assignTarget: 'analogPin' };
    ['ldr', 'dht', 'ultra', 'pir'].forEach(id => {
        const state = stateMemory[id];
        if (!state) throw new Error('Missing sensor state: ' + id);
        state.alarmMode = state.alarmMode || 'off';
        state.alarmPin = state.alarmPin || '8';
        state.alarmThreshold = state.alarmThreshold || ({ ldr: '700', dht: '30', ultra: '20', pir: '1' }[id]);
    });
        const SENSOR_ALARM_NAMES = {
            ldr: 'شدة الضوء (قيمة ADC)',
            dht: 'درجة الحرارة (°C)',
            ultra: 'المسافة (cm)',
            pir: 'الحركة الرقمية',
            mq2: 'قراءة الغاز الخام (ADC)'
        };
        const SENSOR_ALARM_PINS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13'];
        function sensorAlarmWiring(id) {
            const state = stateMemory[id];
            if (!state || state.alarmMode === 'off') return [];
            const output = state.alarmMode === 'buzzer' ? 'Buzzer' : 'LED عبر مقاومة 220Ω';
            return [`• خرج الإنذار الاختياري ${output} إلى D${state.alarmPin}، والطرف الآخر إلى GND.`];
        }
        function sensorAlarmControls(id) {
            const state = stateMemory[id], active = state.alarmMode !== 'off';
            const usedPins = id === 'ultra' ? [state.trig, state.echo] :
                id === 'mq2' ? [state.useDO && state.variant === 'module' ? state.doPin : null] :
                    [state.pin];
            const conflicts = active && usedPins.some(pin => pin != null && String(pin).trim().toUpperCase() === String(state.alarmPin).trim().toUpperCase());
            return `<div class="input-group"><label>خرج الإنذار الاختياري:</label><select onchange="updateState('${id}', 'alarmMode', this.value)">
                <option value="off" ${!active ? 'selected' : ''}>⛔ متوقف (افتراضي)</option>
                <option value="buzzer" ${state.alarmMode === 'buzzer' ? 'selected' : ''}>🔔 زمور (Buzzer)</option>
                <option value="led" ${state.alarmMode === 'led' ? 'selected' : ''}>💡 LED عبر مقاومة 220Ω</option>
            </select></div>
            ${active ? `<div class="input-group"><label>منفذ خرج الإنذار:</label><select onchange="updateState('${id}', 'alarmPin', this.value)">${SENSOR_ALARM_PINS.map(pin => `<option value="${pin}" ${String(state.alarmPin) === pin ? 'selected' : ''}>D${pin}</option>`).join('')}</select></div>
            ${id === 'mq2' ? '' : `<div class="input-group"><label>حد تفعيل الإنذار (${SENSOR_ALARM_NAMES[id]}):</label><input type="number" min="0" id="alarm-threshold-${id}" value="${state.alarmThreshold}" onchange="updateState('${id}', 'alarmThreshold', this.value)"></div>`}
            ${conflicts ? '<div class="mq2-conflict" role="alert">⚠️ منفذ الإنذار مستخدم أيضاً بواسطة الحساس؛ اختر منفذاً آخر.</div>' : ''}` : ''}`;
        }
        function mq2Controls() {
            const state = stateMemory.mq2;
            const analogOptions = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
            const isModule = state.variant === 'module';
            const doConflict = state.useDO && isModule && state.doPin === state.alarmPin && state.alarmMode !== 'off';
            return `<div class="input-group"><label>نوع الحساس:</label><select onchange="setMq2Variant(this.value)">
                <option value="module" ${isModule ? 'selected' : ''}>وحدة MQ-2 (4 أرجل)</option>
                <option value="bare" ${!isModule ? 'selected' : ''}>الحساس الخام (6 أرجل)</option>
            </select></div>
            <div class="input-group"><label>منفذ القراءة التماثلية (AO):</label><select onchange="updateState('mq2', 'analogPin', this.value)">${analogOptions.map(pin => `<option value="${pin}" ${state.analogPin === pin ? 'selected' : ''}>${pin}</option>`).join('')}</select></div>
            ${isModule ? `<label class="mq2-check"><input type="checkbox" ${state.useDO ? 'checked' : ''} onchange="setMq2UseDO(this.checked)"> استخدام خرج DO الرقمي الاختياري</label>
            ${state.useDO ? `<div class="input-group"><label>منفذ خرج DO:</label><select onchange="updateState('mq2', 'doPin', this.value)">${SENSOR_ALARM_PINS.map(pin => `<option value="${pin}" ${state.doPin === pin ? 'selected' : ''}>D${pin}</option>`).join('')}</select></div>` : ''}` : ''}
            <div class="input-group"><label>حد التحذير (ADC خام 0–1023):</label><input type="number" min="0" max="1023" value="${state.warningThreshold}" onchange="setMq2Threshold('warningThreshold', this.value)"></div>
            <div class="input-group"><label>حد الخطر (ADC خام 0–1023):</label><input type="number" min="1" max="1023" value="${state.dangerThreshold}" onchange="setMq2Threshold('dangerThreshold', this.value)"></div>
            <div class="input-group"><label>فترة أخذ العينة (ms):</label><input type="number" min="50" value="${state.delay}" onchange="updateState('mq2', 'delay', this.value)"></div>
            <div class="input-group"><label>اختبار محاكاة القراءة: <b id="mq2-sim-reading">${state.simulationValue}</b> / 1023</label><input type="range" min="0" max="1023" value="${state.simulationValue}" oninput="setMq2Simulation(this.value)"></div>
            <div class="input-group"><label>حالة المحاكاة:</label><span id="mq2-sim-status" class="mq2-status safe">آمن</span></div>
            ${isModule ? `<div class="input-group"><label>تعيين الرجل عند الضغط على لوحة Arduino:</label><select onchange="updateState('mq2', 'assignTarget', this.value)">
                <option value="analogPin" ${state.assignTarget === 'analogPin' ? 'selected' : ''}>AO (قراءة تماثلية)</option>
                ${state.useDO ? `<option value="doPin" ${state.assignTarget === 'doPin' ? 'selected' : ''}>DO (خرج رقمي)</option>` : ''}
                ${state.alarmMode !== 'off' ? `<option value="alarmPin" ${state.assignTarget === 'alarmPin' ? 'selected' : ''}>الإنذار (${state.alarmMode === 'buzzer' ? 'زمور' : 'LED'})</option>` : ''}
            </select></div>` : ''}
            ${doConflict ? '<div class="mq2-conflict" role="alert">⚠️ تعارض: DO والإنذار يستخدمان الرجل نفسها.</div>' : ''}${sensorAlarmControls('mq2')}
            <div class="mq2-safety">الحساس الخام يحتاج سخاناً ومقاومة حمل 10kΩ. خرج ADC غير معاير ولا يمثل ppm.</div>`;
        }
        function setMq2Variant(variant) {
            updateState('mq2', 'variant', variant);
        }
        function setMq2UseDO(enabled) {
            updateState('mq2', 'useDO', enabled);
        }
        function setMq2Threshold(key, value) {
            const next = Number(value), state = stateMemory.mq2;
            const warning = key === 'warningThreshold' ? next : Number(state.warningThreshold);
            const danger = key === 'dangerThreshold' ? next : Number(state.dangerThreshold);
            if (!Number.isInteger(next) || next < 0 || next > 1023 || warning >= danger) {
                showToast('⚠️ يجب أن يكون حد التحذير أقل من حد الخطر (0–1023).');
                document.getElementById('dynamic-inputs').innerHTML = projectDatabase.mq2.buildControls();
                renderMq2Simulation();
                return;
            }
            updateState('mq2', key, String(next));
        }
        function setMq2Simulation(value) {
            stateMemory.mq2.simulationValue = value;
            renderMq2Simulation();
        }
        function renderMq2Simulation() {
            const state = stateMemory.mq2, value = Number(state.simulationValue);
            const status = document.getElementById('mq2-sim-status'), reading = document.getElementById('mq2-sim-reading');
            if (!status || !reading) return;
            const level = value >= Number(state.dangerThreshold) ? 'danger' : value >= Number(state.warningThreshold) ? 'warning' : 'safe';
            status.className = `mq2-status ${level}`;
            status.textContent = level === 'danger' ? 'خطر' : level === 'warning' ? 'تحذير' : 'آمن';
            reading.textContent = String(value);
        }
        function mq2Wiring() {
            const state = stateMemory.mq2;
            const alarmWire = state.alarmMode === 'off' ? [] : [`• خرج ${state.alarmMode === 'buzzer' ? 'الزمور' : 'LED عبر مقاومة 220Ω'}: D${state.alarmPin}.`];
            if (state.variant === 'bare') {
                return [
                    '• الحساس الخام ذو 6 أرجل: A1 وA2 إلى 5V؛ H1 وH2 إلى تغذية السخان المناسبة.',
                    `• اربط B1 وB2 معاً كعقدة خرج، ثم إلى ${state.analogPin}.`,
                    '• مقاومة حمل 10kΩ من عقدة الخرج المشتركة B1/B2 إلى GND.',
                    '• قراءة ADC الخام غير معايرة وليست ppm؛ تحقّق من توصيلات السخان ومقاومة الحمل.'
                ].concat(alarmWire);
            }
            return [
                '• وحدة MQ-2 ذات 4 أرجل: VCC→5V، GND→GND، AO→' + state.analogPin + '.',
                ...(state.useDO ? [`• DO→D${state.doPin} (خرج المقارن الرقمي الاختياري).`] : []),
                '• اضبط جهد التغذية وتحقق من تسخين الحساس؛ AO قيمة ADC خام وليست ppm.'
            ].concat(alarmWire);
        }


    projectDatabase.mq2 = {
        title: document.getElementById('btn-mq2').textContent.trim(),
        panelName: document.getElementById('btn-mq2').textContent.trim(),
        get note() {
            return stateMemory.mq2.variant === 'module'
                ? '4-pin module • AO → ' + stateMemory.mq2.analogPin + (stateMemory.mq2.useDO ? ' • DO → D' + stateMemory.mq2.doPin : '') + ' • raw uncalibrated reading (not ppm)'
                : '6-pin bare sensor • 10kΩ load resistor • raw uncalibrated reading (not ppm)';
        },
        imageUrl: '',
        hasImage: false,
        setupTitle: 'MQ-2 setup and optional alarm',
        loopTitle: 'Gas sampling and alert',
        wiring: () => mq2Wiring(),
        buildControls: () => mq2Controls(),
        generate: () => window.generateMq2Sketch()
    };
    window.sensorAlarmControls = sensorAlarmControls;
    window.sensorAlarmWiring = sensorAlarmWiring;
    window.mq2Controls = mq2Controls;
    window.setMq2Variant = setMq2Variant;
    window.setMq2UseDO = setMq2UseDO;
    window.setMq2Threshold = setMq2Threshold;
    window.setMq2Simulation = setMq2Simulation;
    window.renderMq2Simulation = renderMq2Simulation;
})();
