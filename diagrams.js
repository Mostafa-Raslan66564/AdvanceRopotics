(function () {
        function updateMq2WireInfo(description) {
            const info = document.getElementById('mq2-wire-info');
            if (info) info.textContent = description;
        }
        function assignMq2Pin(pin) {
            const state = stateMemory.mq2, target = state.assignTarget;
            const isAnalog = /^A[0-5]$/.test(pin);
            if ((target === 'analogPin') !== isAnalog) {
                showToast(target === 'analogPin' ? 'اختر رجلاً تماثلية AO من A0 إلى A5.' : 'اختر رجلاً رقمية من D2 إلى D13.');
                return;
            }
            updateState('mq2', target, target === 'analogPin' ? pin : pin.slice(1));
        }
        function mq2SvgWire(id, description, color, points) {
            const pointText = points.map(([x, y]) => `${x},${y}`).join(' ');
            return `<g class="mq2-wire" tabindex="0" role="img" aria-label="${escapeHtml(description)}" onfocus="updateMq2WireInfo('${escapeHtml(description)}')" onmouseenter="updateMq2WireInfo('${escapeHtml(description)}')"><title>${escapeHtml(description)}</title><polyline points="${pointText}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></g>`;
        }
        function mq2SvgPin(pin, y, analog) {
            const state = stateMemory.mq2, target = state.assignTarget;
            const value = analog ? pin : pin.slice(1);
            const assigned = (target === 'analogPin' && analog && state.analogPin === pin) ||
                (target === 'doPin' && !analog && state.doPin === value) ||
                (target === 'alarmPin' && !analog && state.alarmPin === value);
            const label = analog ? pin : 'D' + value;
            const key = pin.replace(/'/g, '');
            return `<g class="mq2-pin" tabindex="0" role="button" aria-label="عيّن ${label} للوظيفة المختارة" onclick="assignMq2Pin('${key}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();assignMq2Pin('${key}')}"><title>اضغط لتعيين ${label}</title><rect x="408" y="${y - 9}" width="68" height="18" rx="4" fill="${assigned ? 'var(--accent)' : 'var(--bg-card)'}" stroke="var(--border)"/><text x="442" y="${y + 4}" text-anchor="middle" font-size="12" fill="${assigned ? '#fff' : 'currentColor'}">${label}</text></g>`;
        }
        function renderMq2Diagram() {
            const state = stateMemory.mq2, root = document.getElementById('mq2-diagram');
            if (!root || currentProject !== 'mq2') return;
            const isModule = state.variant === 'module';
            const help = document.getElementById('mq2-help');
            if (help) {
                help.textContent = isModule
                    ? 'اختر وظيفة التعيين من لوحة التحكم، ثم اضغط على رجل في لوحة Arduino لتعيينها. مرّر المؤشر أو استخدم Tab للتركيز على الأسلاك لقراءة تفاصيلها.'
                    : 'عرض علوي للحساس الخام ذي الستة أرجل دون لوحة Arduino. عيّن منفذ القراءة من لوحة التحكم، ومرّر المؤشر أو استخدم Tab لمعرفة مسار كل سلك.';
            }
            const boardPinY = pin => /^A[0-5]$/.test(pin) ? 100 + Number(pin.slice(1)) * 38 : 365 + (Number(pin) - 2) * 20;
            if (!isModule) {
                const svg = renderBareMq2Svg(state);
                const alarmNotice = state.alarmMode === 'off'
                    ? ''
                    : `<p class="mq2-alarm-callout">خرج الإنذار الاختياري: D${state.alarmPin} إلى ${state.alarmMode === 'buzzer' ? 'Buzzer' : 'LED عبر مقاومة 220Ω'}، والطرف الآخر إلى GND.</p>`;
                root.innerHTML = svg + alarmNotice;
                return;
            }
            let svg = `<svg viewBox="0 0 980 700" role="img" aria-label="مخطط تفاعلي لتوصيل حساس MQ-2 مع Arduino Uno">
                <rect x="34" y="26" width="430" height="645" rx="18" fill="var(--bg-main)" stroke="var(--border)" stroke-width="2"/>
                <text x="249" y="58" text-anchor="middle" font-size="20" font-weight="800">U1 · Arduino UNO</text>
                <text x="384" y="84" text-anchor="middle" font-size="12" fill="#dc2626">5V</text><text x="424" y="84" text-anchor="middle" font-size="12" fill="#334155">GND</text>
                <circle cx="384" cy="98" r="5" fill="#dc2626"/><circle cx="424" cy="98" r="5" fill="#334155"/>
                <text x="442" y="115" text-anchor="middle" font-size="13" font-weight="700">Analog</text>
                <text x="442" y="354" text-anchor="middle" font-size="13" font-weight="700">Digital</text>`;
            for (let i = 0; i < 6; i++) svg += mq2SvgPin('A' + i, boardPinY('A' + i), true);
            for (let i = 2; i <= 13; i++) svg += mq2SvgPin('D' + i, boardPinY(String(i)), false);

            const modulePins = [['VCC', 190], ['GND', 250], ['AO', 310], ...(state.useDO ? [['DO', 370]] : [])];
            svg += `<rect x="640" y="145" width="285" height="${state.useDO ? 275 : 215}" rx="14" fill="var(--bg-main)" stroke="var(--border)" stroke-width="2"/>
                <text x="782" y="178" text-anchor="middle" font-size="20" font-weight="800">MQ-2 Module · 4-pin</text>
                <rect x="740" y="210" width="82" height="82" rx="16" fill="var(--bg-card)" stroke="var(--border)" stroke-width="2"/>
                <text x="781" y="258" text-anchor="middle" font-size="18" font-weight="800">MQ-2</text>`;
            modulePins.forEach(([name, y]) => {
                svg += `<text x="654" y="${y + 4}" font-size="13">${name}</text><circle cx="640" cy="${y}" r="5" fill="var(--accent)"/>`;
                if (name === 'VCC') svg += mq2SvgWire('vcc', 'VCC في الوحدة إلى 5V في Arduino', '#dc2626', [[384, 98], [520, 98], [520, y], [640, y]]);
                if (name === 'GND') svg += mq2SvgWire('gnd', 'GND في الوحدة إلى GND في Arduino', '#334155', [[424, 98], [552, 98], [552, y], [640, y]]);
                if (name === 'AO') svg += mq2SvgWire('ao', `AO في الوحدة إلى ${state.analogPin} (قراءة تماثلية خام)`, '#ca8a04', [[476, boardPinY(state.analogPin)], [570, boardPinY(state.analogPin)], [570, y], [640, y]]);
                if (name === 'DO') svg += mq2SvgWire('do', `DO الاختياري إلى D${state.doPin}`, '#2563eb', [[476, boardPinY(state.doPin)], [590, boardPinY(state.doPin)], [590, y], [640, y]]);
            });
            if (state.alarmMode !== 'off') {
                const pinY = boardPinY(state.alarmPin);
                const alarmName = state.alarmMode === 'buzzer' ? 'Buzzer' : 'LED + 220Ω';
                svg += mq2SvgWire('alarm', `خرج الإنذار الاختياري D${state.alarmPin} إلى ${alarmName}`, state.alarmMode === 'buzzer' ? '#7c3aed' : '#f97316', [[476, pinY], [920, pinY], [920, 590], [850, 590]]);
                svg += `<rect x="740" y="565" width="185" height="55" rx="10" fill="var(--bg-main)" stroke="var(--border)"/><text x="832" y="598" text-anchor="middle" font-size="15" font-weight="700">${alarmName} · D${state.alarmPin}</text>`;
            }
            svg += '</svg>';
            root.innerHTML = svg;
        }
        function renderBareMq2Svg(state) {
            const x = [380, 500, 620];
            const topLabels = [
                ['H1', '5V'],
                ['A1', '5V'],
                ['B1', state.analogPin]
            ];
            const bottomLabels = [
                ['H2', 'GND'],
                ['A2', '5V'],
                ['B2', state.analogPin]
            ];
            let svg = `<svg viewBox="0 0 1000 780" role="img" aria-label="Top-down circular MQ-2 bare gas sensor with diamond mesh cap, six leads, explicit 5V and GND rails, and no Arduino board">
                <defs>
                    <radialGradient id="mq2-metal-shell" cx="34%" cy="28%">
                        <stop offset="0" stop-color="#f7f8f8"/>
                        <stop offset="0.68" stop-color="#d5d8d9"/>
                        <stop offset="1" stop-color="#a7adaf"/>
                    </radialGradient>
                    <pattern id="mq2-diamond-mesh" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <rect width="12" height="12" fill="#e7e9e9"/>
                        <path d="M0 0 V12 M6 0 V12" stroke="#afb4b5" stroke-width="1.5"/>
                    </pattern>
                </defs>
                <text x="500" y="22" text-anchor="middle" font-size="13" font-weight="700">MQ-2 · top-down 6-pin view</text>
                <path d="M240 103 V598" fill="none" stroke="#dc2626" stroke-width="5"/>
                <text x="240" y="90" text-anchor="middle" font-size="15" font-weight="800" fill="#dc2626">5V</text>
                <path d="M760 120 V615" fill="none" stroke="#334155" stroke-width="5"/>
                <text x="760" y="94" text-anchor="middle" font-size="15" font-weight="800" fill="#334155">GND</text>
                <circle cx="500" cy="350" r="220" fill="url(#mq2-metal-shell)" stroke="#777e81" stroke-width="6"/>
                <circle cx="500" cy="350" r="209" fill="#d7dadb" stroke="#fafbfb" stroke-width="4"/>
                <circle cx="500" cy="350" r="197" fill="#bfc4c5" stroke="#92999b" stroke-width="3"/>
                <circle cx="500" cy="350" r="181" fill="#e4e6e6" stroke="#f8f9f9" stroke-width="5"/>
                <circle cx="500" cy="350" r="170" fill="url(#mq2-diamond-mesh)" stroke="#a8adaf" stroke-width="2"/>
                <circle cx="500" cy="350" r="158" fill="none" stroke="#c4c8c9" stroke-width="2"/>
                <path d="M380 166 V130 L370 120 M500 130 V103 M620 166 V130 L630 120
                    M380 534 V570 L370 580 M500 570 V598 M620 534 V570 L630 580"
                    fill="none" stroke="#777d80" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M380 166 V130 L370 120 M500 130 V103 M620 166 V130 L630 120
                    M380 534 V570 L370 580 M500 570 V598 M620 534 V570 L630 580"
                    fill="none" stroke="#e6e8e8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
            svg += mq2SvgWire('bare-H1', 'H1 → 5V', '#dc2626', [[370, 120], [240, 120]]);
            svg += mq2SvgWire('bare-A1', 'A1 → 5V', '#dc2626', [[500, 103], [240, 103]]);
            svg += mq2SvgWire('bare-A2', 'A2 → 5V', '#dc2626', [[500, 598], [240, 598]]);
            svg += mq2SvgWire('bare-H2', 'H2 → GND; H1/H2 heater terminals are non-polarized', '#334155', [[370, 580], [370, 615], [760, 615]]);
            svg += mq2SvgWire('bare-B1-output', `B1 → ${state.analogPin}`, '#ca8a04', [[630, 120], [700, 120]]);
            svg += mq2SvgWire('bare-B2-output', `B2 → ${state.analogPin}`, '#ca8a04', [[630, 580], [700, 580]]);
            topLabels.forEach(([pin, destination], i) => {
                const pinX = x[i];
                svg += `<text x="${pinX}" y="70" text-anchor="middle" font-size="14" font-weight="800">${pin} → ${destination}</text>`;
            });
            bottomLabels.forEach(([pin, destination], i) => {
                const pinX = x[i];
                svg += `<text x="${pinX}" y="650" text-anchor="middle" font-size="14" font-weight="800">${pin} → ${destination}</text>`;
            });
            svg += `<path d="M700 120 H709 L715 112 L723 128 L731 112 L739 128 L747 112 L753 120 H760" fill="none" stroke="#334155" stroke-width="3"/>
                <text x="730" y="145" text-anchor="middle" font-size="12" font-weight="700">10kΩ</text>
                <text x="500" y="710" text-anchor="middle" font-size="12" fill="var(--text-muted)">H1/H2 heater terminals are non-polarized. Verify this exact model's datasheet pinout before powering.</text>
            </svg>`;
            return svg;
        }

        // تفعيل التلميحات عند تمرير الماوس أو اللمس

    window.updateMq2WireInfo = updateMq2WireInfo;
    window.assignMq2Pin = assignMq2Pin;
    window.renderMq2Diagram = renderMq2Diagram;
})();
