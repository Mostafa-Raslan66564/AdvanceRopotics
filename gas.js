function registerGasProject() {
    projectDatabase.gas = {
        title: 'حساس الغاز MQ-2 / MQ-135',
        panelName: '💨 تحكم حساس الغاز',
        note: 'القراءة الخام 0–1023 وليست ppm معايرة. اترك الحساس يسخن قبل الاعتماد على النتائج.',
        imageUrl: IMG.gas,
        hasImage: true,
        setupTitle: '⚙️ تهيئة حساس الغاز (داخل void setup)',
        loopTitle: '🔄 قراءة الغاز وتصنيف الحالة (داخل void loop)',
        wiring: () => [
            '• VCC ⟵ 5V في الأردوينو.',
            '• GND ⟵ GND في الأردوينو.',
            `• A0 / AO ⟵ المنفذ التماثلي ${stateMemory.gas.pin} (الافتراضي A1 لتجنب التعارض مع LDR على A0).`,
            '• DO ⟵ منفذ رقمي اختياري؛ لا يستخدمه هذا الكود لأنه يعتمد القراءة التماثلية.',
            `• طرف إشارة الزمور (اختياري للإنذار) ⟵ المنفذ ${stateMemory.gas.buzzerPin}.`,
            '• اترك MQ-2 / MQ-135 يسخن (Pre-heat) عدة دقائق على الأقل، واتبع مدة التهيئة الموصى بها من الشركة المصنّعة للحصول على قراءة مستقرة.'
        ],
        buildControls: () => `
            <div class="input-group"><label>منفذ القراءة التماثلي (AO):</label><input type="text" id="inp-gas-pin" value="${stateMemory.gas.pin}" oninput="updateState('gas', 'pin', this.value)"></div>
            <div class="input-group"><label>منفذ إنذار الزمور:</label><input type="text" id="inp-gas-buzzer-pin" value="${stateMemory.gas.buzzerPin}" oninput="updateState('gas', 'buzzerPin', this.value)"></div>
            <div class="input-group"><label>عتبة التحذير (قراءة خام 0–1023):</label><input type="number" min="0" max="1023" id="inp-gas-threshold" value="${stateMemory.gas.threshold}" oninput="updateState('gas', 'threshold', this.value)" onchange="notifyGasThresholdSettings()"></div>
            <div class="input-group"><label>عتبة الخطر (قراءة خام 0–1023):</label><input type="number" min="0" max="1023" id="inp-gas-danger" value="${stateMemory.gas.dangerThreshold}" oninput="updateState('gas', 'dangerThreshold', this.value)" onchange="notifyGasThresholdSettings()"></div>
            <div class="input-group"><label>زمن القراءة (delay ms):</label><input type="number" min="1" id="inp-gas-delay" value="${stateMemory.gas.delay}" oninput="updateState('gas', 'delay', this.value)"></div>
            <div class="gas-simulator">
                <label for="gas-test-value">محاكاة قراءة الحساس (0–1023 خام):</label>
                <div><input type="number" min="0" max="1023" id="gas-test-value" value="${stateMemory.gas.testValue}" oninput="updateState('gas', 'testValue', this.value)">
                <button class="panel-btn" type="button" onclick="simulateGasReading()">اختبار القراءة والإشعار</button></div>
            </div>`,
        generate: () => {
            const clampThreshold = (value, fallback) => {
                const parsed = parseInt(value, 10);
                return Number.isFinite(parsed) ? Math.min(1023, Math.max(0, parsed)) : fallback;
            };
            const warning = clampThreshold(stateMemory.gas.threshold, 400);
            const danger = Math.max(warning, clampThreshold(stateMemory.gas.dangerThreshold, 700));
            const delay = Math.max(1, parseInt(stateMemory.gas.delay, 10) || 1000);
            return {
                global: `const int gasPin = ${stateMemory.gas.pin};\nconst int gasAlarmPin = ${stateMemory.gas.buzzerPin};\nconst int gasThreshold = ${warning};   // عتبة التحذير، قراءة خام\nconst int gasDangerThreshold = ${danger};   // عتبة الخطر، قراءة خام\nint gasValue = 0;   // قراءة ADC من 0 إلى 1023`,
                setup: `  Serial.begin(9600);\n  pinMode(gasPin, INPUT);\n  pinMode(gasAlarmPin, OUTPUT);`,
                loop: `  gasValue = analogRead(gasPin);   // قراءة خرج AO (قراءة خام وليست ppm معايرة)\n  Serial.print("Gas raw: ");\n  Serial.print(gasValue);\n  Serial.print(" | Status: ");\n  if (gasValue >= gasDangerThreshold) {\n    Serial.println("DANGER");\n    tone(gasAlarmPin, 1500);\n  } else if (gasValue >= gasThreshold) {\n    Serial.println("WARNING");\n    tone(gasAlarmPin, 900);\n  } else {\n    Serial.println("SAFE");\n    noTone(gasAlarmPin);\n  }\n  // === FINAL PRINTED OUTPUT (ADDITIVE) ===\n  Serial.print("Final gasValue: "); Serial.println(gasValue);\n  Serial.print("Final alarm state: "); Serial.println(gasValue >= gasThreshold ? "ON" : "OFF");\n  delay(${delay});`
            };
        }
    };
}

function simulateGasReading() {
    const input = document.getElementById('gas-test-value');
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 0 || value > 1023) {
        notifyUser('أدخل قراءة خام صحيحة بين 0 و1023.', { type: 'warning' });
        return;
    }
    stateMemory.gas.testValue = String(value);
    saveStateMemory();
    notifyGasReading(value, stateMemory.gas.threshold, stateMemory.gas.dangerThreshold);
}

window.simulateGasReading = simulateGasReading;
