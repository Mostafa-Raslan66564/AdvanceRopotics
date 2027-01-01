        const stateMemory = {
            'segment': { pinStart: '2', delay: '1000', count: '1' },
            'shift-reg': { dataPin: '11', latchPin: '12', clockPin: '13', delay: '1000', count: '1' },
            'servo': { pin: '8', delay: '15' },
            'ldr': { pin: 'A0', delay: '100' },
            'gas': { pin: 'A1', buzzerPin: '4', delay: '1000', threshold: '400', dangerThreshold: '700', testValue: '400' },
            'dht': { pin: '7', delay: '2000' },
            'ultra': { trig: '11', echo: '12', delay: '200' },
            'pir': { pin: '2', delay: '500' },
            'buzzer': { pin: '8', delay: '500', duration: '200' },
            'led': { pin: '3', delay: '10' },
            'rgb': { redPin: '9', greenPin: '10', bluePin: '11', delay: '1000' },
            'button': { btnPin: '2', ledPin: '13' },
            'serial-input': { pin: '8', cmdOn: 'A', cmdOff: '.ad', delay: '100' },
            'keypad': { r1: '9', r2: '8', r3: '7', r4: '6', c1: '5', c2: '4', c3: '3', c4: '2', hex: false },
            'pure-random': { min: '0', max: '180', delay: '1000' },
            'lcd': { method: 'i2c', addr: '0x27', count: '1', addrs: {}, rs: '12', en: '11', d4: '5', d5: '4', d6: '3', d7: '2', cur: 0, curSym: 0, symbols: [], screens: [] }
        };

const projectDatabase=Object.create(null);
const IMG={
            'segment': 'seven-segment.webp',
            'shift-reg': 'shift-register-74hc595.webp',
            'servo': 'servo.webp',
            'ldr': 'ldr.webp',
            'dht': 'dht11.webp',
            'ultra': 'ultrasonic-hc-sr04.webp',
            'pir': 'pir.webp',
            'irobs': 'ir-obstacle.webp',
            'buzzer': 'buzzer.webp',
            'led': 'led.webp',
            'rgb': 'rgb-led.webp',
            'button': 'button.webp',
            'keypad': 'keypad.webp',
            'serial-input':'buzzer.webp',
            gas:'gas-mq2.svg', fallback:'component-fallback.svg'
};
const IMG_ALT={segment:'شاشة سباعية المقاطع / Seven-segment display','shift-reg':'مسجل الإزاحة 74HC595 / 74HC595 shift register',servo:'محرك سيرفو / Servo motor',ldr:'حساس الضوء LDR / LDR light sensor',gas:'حساس الغاز MQ-2 أو MQ-135 / MQ-2 or MQ-135 gas sensor',dht:'حساس الحرارة والرطوبة DHT11 / DHT11 temperature and humidity sensor',ultra:'حساس المسافة HC-SR04 / HC-SR04 ultrasonic distance sensor',pir:'حساس الحركة PIR / PIR motion sensor',irobs:'حساس العقبات بالأشعة تحت الحمراء / IR obstacle sensor',buzzer:'زمور / Buzzer',led:'مصباح LED / LED',rgb:'مصباح RGB / RGB LED',button:'زر ضغط / Push button',keypad:'لوحة أرقام 4×4 / 4x4 keypad','serial-input':'زمور التحكم النصي / Text-controlled buzzer',fallback:'مكوّن إلكتروني / Electronic component'};
const STATE_STORAGE_KEY='csci445-state-v1';
function mergeStateValues(target,source){if(!source||typeof source!=='object'||Array.isArray(source))return target;Object.keys(source).forEach(key=>{const value=source[key];if(value&&typeof value==='object'&&!Array.isArray(value))target[key]=mergeStateValues(target[key]&&typeof target[key]==='object'?target[key]:{},value);else target[key]=value;});return target;}
function saveStateMemory(){try{localStorage.setItem(STATE_STORAGE_KEY,JSON.stringify(stateMemory));}catch(error){console.warn('Unable to save CSCI445 project state:',error);}}
function restoreStateMemory(){try{const raw=localStorage.getItem(STATE_STORAGE_KEY);if(!raw)return;const saved=JSON.parse(raw);if(!saved||typeof saved!=='object'||Array.isArray(saved))throw new Error('Saved project state must be an object');Object.keys(saved).forEach(key=>{if(stateMemory[key]&&typeof stateMemory[key]==='object')mergeStateValues(stateMemory[key],saved[key]);else stateMemory[key]=saved[key];});}catch(error){console.warn('Unable to restore CSCI445 project state:',error);}}
window.addEventListener('beforeunload',saveStateMemory);


        Object.assign(projectDatabase, {
            'segment': {
                title: '7-Segment Display',
                panelName: '🔢 تحكم شاشة 7-Segment',
                get note() { return CM().type + '  •  مقاومة 220Ω لكل سيجمنت  •  الدبوس ' + CM().pin + ' إلى ' + CM().rail; },
                imageUrl: IMG['segment'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة الأطراف والسيريال والاختبار (داخل void setup)',
                loopTitle: '🔄 متن قراءة الأوامر والعد التلقائي (داخل void loop)',
                wiring: () => [],
                buildControls: () => `
                    <div class="input-group"><label>عدد الشاشات:</label>${qStep(segCount(), 'setDisplayCount(segCount()-1)', 'setDisplayCount(segCount()+1)', 'setDisplayCount(parseInt(this.value)||1)')}</div>
                    <div class="input-group"><label>أول منفذ (Pin Start = سيجمنت a، من 2 إلى 7):</label><input type="text" id="inp-seg-pin" value="${stateMemory['segment'].pinStart}" oninput="updateState('segment', 'pinStart', this.value)"></div>
                    ${segCount() > 2 || segStart() + 7 * segCount() - 1 > 19 ? '<div class="reg-hint" style="color:#b45309">⚠️ التوصيل المباشر يحتاج 7 منافذ لكل شاشة، والأردوينو أونو ما بيكفي لهالعدد. الكود بيتولّد، لكن للتنفيذ الفعلي استخدم 74HC595 (3 منافذ فقط لأي عدد).</div>' : ''}<div class="input-group"><label>زمن التغيير التلقائي (ms):</label><input type="number" id="inp-seg-delay" value="${stateMemory['segment'].delay}" oninput="updateState('segment', 'delay', this.value)"></div>`,
                generate: () => buildCode('seg', segCount(), { pinStart: segStart(), delay: stateMemory['segment'].delay })
            },
            'shift-reg': {
                title: '74HC595 Shift Register + 7-Segment',
                panelName: '⚡ تحكم مسجل الإزاحة',
                get note() { return CM().type + '  •  D11 / D12 / D13  •  ' + CM().pin + ' عبر R 1k إلى ' + CM().rail; },
                imageUrl: IMG['shift-reg'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة الأطراف والسيريال والاختبار (داخل void setup)',
                loopTitle: '🔄 متن قراءة الأوامر والعد التلقائي (داخل void loop)',
                wiring: () => [],
                buildControls: () => `
                    <div class="input-group"><label>عدد الشرائح / الشاشات:</label>${regStepperHtml()}</div>
                    <div class="input-group"><label>منفذ البيانات (dataPin - SER الرجل 14):</label><input type="text" id="inp-sr-data" value="${stateMemory['shift-reg'].dataPin}" oninput="updateState('shift-reg', 'dataPin', this.value)"></div>
                    <div class="input-group"><label>منفذ القفل (latchPin - RCLK الرجل 12):</label><input type="text" id="inp-sr-latch" value="${stateMemory['shift-reg'].latchPin}" oninput="updateState('shift-reg', 'latchPin', this.value)"></div>
                    <div class="input-group"><label>منفذ الساعة (clockPin - SRCLK الرجل 11):</label><input type="text" id="inp-sr-clock" value="${stateMemory['shift-reg'].clockPin}" oninput="updateState('shift-reg', 'clockPin', this.value)"></div>
                    <div class="input-group"><label>زمن التغيير التلقائي (ms):</label><input type="number" id="inp-sr-delay" value="${stateMemory['shift-reg'].delay}" oninput="updateState('shift-reg', 'delay', this.value)"></div>`,
                generate: () => buildCode('shift', shiftCount(), stateMemory['shift-reg'])
            },
            'lcd': {
                title: 'شاشة LCD 16x2 (16 حرف × سطرين)',
                panelName: '📟 تحكم شاشة LCD 16x2',
                get note() { return stateMemory['lcd'].method === 'i2c' ? 'مع وحدة I2C  •  SDA = A4 ، SCL = A5  •  4 أسلاك فقط' : 'بدون I2C  •  RS ، E ، D4 إلى D7  •  6 منافذ رقمية + بوتنشيومتر 10k للتباين'; },
                imageUrl: '',
                hasImage: false,
                setupTitle: '⚙️ متن تهيئة الشاشة والرموز المخصصة (داخل void setup)',
                loopTitle: '🔄 متن عرض الشاشات بالتتابع (داخل void loop)',
                wiring: () => stateMemory['lcd'].method === 'i2c' ? [
                    '• GND في وحدة I2C ⟵ GND في الأردوينو.',
                    '• VCC في وحدة I2C ⟵ 5V في الأردوينو.',
                    '• SDA في وحدة I2C ⟵ A4 (أو رجل SDA) في الأردوينو UNO.',
                    '• SCL في وحدة I2C ⟵ A5 (أو رجل SCL) في الأردوينو UNO.',
                    '• المكتبة المطلوبة: LiquidCrystal I2C (من Library Manager).',
                    ...(lcdUnits() > 1 ? ['• ' + lcdUnits() + ' شاشات: وصّل كل الشاشات بنفس GND وVCC وSDA(A4) وSCL(A5) على التوازي (Bus واحد)، وغيّر عنوان I2C لكل شاشة ليختلف عن غيرها.'] : []),
                    '• إذا بقيت الشاشة مضيئة بدون أحرف: دوّر البوتنشيومتر الأزرق خلف الشاشة (التباين) أو جرّب العنوان 0x3F بدل 0x27.'
                ] : [
                    '• رجل 1 (VSS) ⟵ GND.',
                    '• رجل 2 (VDD) ⟵ 5V.',
                    '• رجل 3 (V0) ⟵ منتصف بوتنشيومتر 10k (طرفاه: 5V و GND) للتحكم بالتباين.',
                    '• رجل 4 (RS) ⟵ المنفذ ' + stateMemory['lcd'].rs + '.',
                    '• رجل 5 (RW) ⟵ GND (للكتابة فقط).',
                    '• رجل 6 (E) ⟵ المنفذ ' + stateMemory['lcd'].en + '.',
                    '• الأرجل 7 إلى 10 (D0 إلى D3) ⟵ ❌ لا توصّل (نستعمل وضع 4-bit).',
                    '• رجل 11 (D4) ⟵ ' + stateMemory['lcd'].d4 + ' ، رجل 12 (D5) ⟵ ' + stateMemory['lcd'].d5 + ' ، رجل 13 (D6) ⟵ ' + stateMemory['lcd'].d6 + ' ، رجل 14 (D7) ⟵ ' + stateMemory['lcd'].d7 + '.',
                    '• رجل 15 (A) ⟵ 5V عبر مقاومة 220Ω (الإضاءة الخلفية).',
                    '• رجل 16 (K) ⟵ GND.'
                ],
                buildControls: () => lcdControls(),
                generate: () => lcdGenerate()
            },
            'servo': {
                title: 'محرك السيرفو الميكانيكي المستقل (Standalone Servo)',
                panelName: '⚙️ تحكم حركة السيرفو',
                note: 'المتن الداخلي الصافي لسهولة الدمج.',
                imageUrl: IMG['servo'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة السيرفو (داخل void setup)',
                loopTitle: '🔄 متن حركة السيرفو (داخل void loop)',
                wiring: () => ['• السلك البني/الأسود: للأرضي GND.', '• السلك الأحمر: للطاقة 5V.', '• السلك البرتقالي: إشارة المنفذ المحدد.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ إشارة السيرفو:</label><input type="text" id="inp-servo-pin" value="${stateMemory['servo'].pin}" oninput="updateState('servo', 'pin', this.value)"></div>
                    <div class="input-group"><label>سرعة الخطوة (delay ms):</label><input type="number" id="inp-servo-delay" value="${stateMemory['servo'].delay}" oninput="updateState('servo', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `#include <Servo.h>\n\nServo baseServo;\nconst int servoPin = ${stateMemory['servo'].pin};`,
                    setup: `  baseServo.attach(servoPin);\n  baseServo.write(0);\n  delay(500);`,
                    loop: `  for (int angle = 0; angle <= 180; angle++) {\n    baseServo.write(angle);\n    delay(${stateMemory['servo'].delay});\n  }`
                })
            },
            'ldr': {
                title: 'مستشعر رصد شدة الضوء (LDR Photoresistor)',
                panelName: '☀️ تحكم مستشعر الضوء',
                note: 'المتن الصافي مهيأ تماماً للنسخ.',
                imageUrl: IMG['ldr'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة حساس الضوء (داخل void setup)',
                loopTitle: '🔄 متن قراءة الضوء (داخل void loop)',
                wiring: () => ['• الطرف الأول للحساس: لخط الطاقة 5V.', '• الطرف الثاني: للمنفذ المختار.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ القراءة:</label><input type="text" id="inp-ldr-pin" value="${stateMemory['ldr'].pin}" oninput="updateState('ldr', 'pin', this.value)"></div>
                    <div class="input-group"><label>معدل تكرار البث (delay ms):</label><input type="number" id="inp-ldr-delay" value="${stateMemory['ldr'].delay}" oninput="updateState('ldr', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int ldrPin = ${stateMemory['ldr'].pin};\nint ldrValue = 0;`,
                    setup: `  Serial.begin(9600);\n  pinMode(ldrPin, INPUT);`,
                    loop: `  ldrValue = analogRead(ldrPin);\n  Serial.println(ldrValue);\n  delay(${stateMemory['ldr'].delay});`
                })
            },
            'dht': {
                title: 'مستشعر الحرارة والرطوبة المناخي (DHT11)',
                panelName: '🌡️ تحكم الرطوبة والحرارة',
                note: 'كود المتن الداخلي محمي ومنظم.',
                imageUrl: IMG['dht'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة المناخ (داخل void setup)',
                loopTitle: '🔄 متن بث الحرارة (داخل void loop)',
                wiring: () => ['• الطرف اليمين: طاقة 5V.', '• الطرف الأوسط (DATA): للمنفذ المحدد.', '• الطرف اليسار: أرضي GND.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ إشارة الـ DHT:</label><input type="text" id="inp-dht-pin" value="${stateMemory['dht'].pin}" oninput="updateState('dht', 'pin', this.value)"></div>
                    <div class="input-group"><label>زمن الانتظار (delay ms):</label><input type="number" id="inp-dht-delay" value="${stateMemory['dht'].delay}" oninput="updateState('dht', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `#include <DHT.h>\n#define DHTPIN ${stateMemory['dht'].pin}\n#define DHTTYPE DHT11\nDHT dht(DHTPIN, DHTTYPE);`,
                    setup: `  Serial.begin(9600);\n  dht.begin();`,
                    loop: `  float t = dht.readTemperature();\n  Serial.println(t);\n  delay(${stateMemory['dht'].delay});`
                })
            },
            'ultra': {
                title: 'مستشعر المسافة الأمامي (Ultrasonic HC-SR04)',
                panelName: '📏 تحكم الرادار الصوتي',
                note: 'متن الأسطر البرمجية الصافية للمسافات.',
                imageUrl: IMG['ultra'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة الرادار (داخل void setup)',
                loopTitle: '🔄 متن قياس المسافة (داخل void loop)',
                wiring: () => ['• طرف GND: للأرضي.', '• طرفا Trig و Echo: للمنافذ المحددة.', '• طرف VCC: لـ 5V.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ مرسل النبضات (Trig):</label><input type="text" id="inp-ultra-trig" value="${stateMemory['ultra'].trig}" oninput="updateState('ultra', 'trig', this.value)"></div>
                    <div class="input-group"><label>منفذ مستقبل الصدى (Echo):</label><input type="text" id="inp-ultra-echo" value="${stateMemory['ultra'].echo}" oninput="updateState('ultra', 'echo', this.value)"></div>
                    <div class="input-group"><label>نافذة دورة القياس (delay ms):</label><input type="number" id="inp-ultra-delay" value="${stateMemory['ultra'].delay}" oninput="updateState('ultra', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int trigPin = ${stateMemory['ultra'].trig};\nconst int echoPin = ${stateMemory['ultra'].echo};\nlong duration; int distance;`,
                    setup: `  pinMode(trigPin, OUTPUT); pinMode(echoPin, INPUT);\n  Serial.begin(9600);`,
                    loop: `  digitalWrite(trigPin, LOW); delayMicroseconds(2);\n  digitalWrite(trigPin, HIGH); delayMicroseconds(10); digitalWrite(trigPin, LOW);\n  duration = pulseIn(echoPin, HIGH);\n  distance = duration * 0.0343 / 2;\n  Serial.println(distance);\n  delay(${stateMemory['ultra'].delay});`
                })
            },
            'pir': {
                title: 'مستشعر رصد الحركة (PIR Motion Sensor)',
                panelName: '🚶 تحكم مستشعر الحركة',
                note: 'مراقبة الحركة الرقمية والاستجابة اللحظية.',
                imageUrl: IMG['pir'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة حساس PIR (داخل void setup)',
                loopTitle: '🔄 متن فحص الحركة (داخل void loop)',
                wiring: () => ['• طرف GND: للأرضي.', '• طرف VCC: لـ 5V.', '• طرف Signal: للمنفذ المحدد.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ إشارة الحساس:</label><input type="text" id="inp-pir-pin" value="${stateMemory['pir'].pin}" oninput="updateState('pir', 'pin', this.value)"></div>
                    <div class="input-group"><label>معدل الفحص (delay ms):</label><input type="number" id="inp-pir-delay" value="${stateMemory['pir'].delay}" oninput="updateState('pir', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int pirPin = ${stateMemory['pir'].pin};\nint motionState = 0;`,
                    setup: `  Serial.begin(9600);\n  pinMode(pirPin, INPUT);`,
                    loop: `  motionState = digitalRead(pirPin);\n  if (motionState == HIGH) { Serial.println("Motion!"); }\n  delay(${stateMemory['pir'].delay});`
                })
            },
            'keypad': {
                title: 'لوحة الأرقام 4×4 (Keypad)',
                panelName: '🔢 تحكم لوحة الأرقام',
                note: 'لوحة 16 زراً بـ 8 أسلاك (4 صفوف + 4 أعمدة). تحتاج مكتبة Keypad (Sketch ▸ Include Library ▸ Manage Libraries).',
                imageUrl: IMG['keypad'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة لوحة الأرقام (داخل void setup)',
                loopTitle: '🔄 متن قراءة الأزرار (داخل void loop)',
                wiring: () => ['• أسلاك الشريط الثمانية بالترتيب: R1 R2 R3 R4 C1 C2 C3 C4.', `• الصفوف: R1←${stateMemory['keypad'].r1} ، R2←${stateMemory['keypad'].r2} ، R3←${stateMemory['keypad'].r3} ، R4←${stateMemory['keypad'].r4}`, `• الأعمدة: C1←${stateMemory['keypad'].c1} ، C2←${stateMemory['keypad'].c2} ، C3←${stateMemory['keypad'].c3} ، C4←${stateMemory['keypad'].c4}`, '• لا تحتاج 5V ولا GND.'],
                buildControls: () => keypadControls(),
                generate: () => kpadGenerate()
            },
            'buzzer': {
                title: 'نظام الزمور الصوتي والنغمات',
                panelName: '🚨 تحكم نغمات الزمور',
                note: 'تم إبعاد الملاحق الهيكلية لسهولة الدمج.',
                imageUrl: IMG['buzzer'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة الزمور (داخل void setup)',
                loopTitle: '🔄 متن رنين الزمور (داخل void loop)',
                wiring: () => ['• الطرف الطويل (الموجب): للمنفذ المختار.', '• الطرف القصير (السالب): للأرضي GND.'],
                buildControls: () => `
                    ${buzzModeBar('buzzer')}<div class="input-group"><label>منفذ الزمور:</label><input type="text" id="inp-buzzer-pin" value="${stateMemory['buzzer'].pin}" oninput="updateState('buzzer', 'pin', this.value)"></div>
                    <div class="input-group"><label>طول النغمة (ms):</label><input type="number" id="inp-buzzer-dur" value="${stateMemory['buzzer'].duration}" oninput="updateState('buzzer', 'duration', this.value)"></div>
                    <div class="input-group"><label>زمن السكون (delay ms):</label><input type="number" id="inp-buzzer-delay" value="${stateMemory['buzzer'].delay}" oninput="updateState('buzzer', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int buzzerPin = ${stateMemory['buzzer'].pin};`,
                    setup: `  pinMode(buzzerPin, OUTPUT);`,
                    loop: `  tone(buzzerPin, 440, ${stateMemory['buzzer'].duration});\n  delay(${stateMemory['buzzer'].delay});`
                })
            },
            'led': {
                title: 'تأثير التنفس الضوئي النبضي (PWM Breathing LED)',
                panelName: '💡 تحكم الإضاءة النبضية',
                note: 'حلقة الـ for الداخلية فقط.',
                imageUrl: IMG['led'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة الصمام (داخل void setup)',
                loopTitle: '🔄 متن نبض الصمام (داخل void loop)',
                wiring: () => ['• الطرف الطويل (الموجب): للمنفذ PWM المحدد.', '• الطرف القصير: للأرضي عبر مقاومة.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ الإضاءة:</label><input type="text" id="inp-led-pin" value="${stateMemory['led'].pin}" oninput="updateState('led', 'pin', this.value)"></div>
                    <div class="input-group"><label>تأخير التدرج (delay ms):</label><input type="number" id="inp-led-delay" value="${stateMemory['led'].delay}" oninput="updateState('led', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int ledPin = ${stateMemory['led'].pin};`,
                    setup: `  pinMode(ledPin, OUTPUT);`,
                    loop: `  for (int b = 0; b <= 255; b++) { analogWrite(ledPin, b); delay(${stateMemory['led'].delay}); }\n  for (int b = 255; b >= 0; b--) { analogWrite(ledPin, b); delay(${stateMemory['led'].delay}); }`
                })
            },
            'rgb': {
                title: 'صمام الألوان الثنائي متعدد القنوات (RGB LED)',
                panelName: '🎨 تحكم ألوان الـ RGB',
                note: 'تحكم الألوان عبر منافذ PWM.',
                imageUrl: IMG['rgb'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة أطراف RGB (داخل void setup)',
                loopTitle: '🔄 متن التبديل بين الألوان (داخل void loop)',
                wiring: () => ['• الأطراف الثلاثة الجانبية: للأحمر، الأخضر، والأزرق.', '• الطرف الطويل المشترك: للأرضي أو الطاقة.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ الأحمر (PWM):</label><input type="text" id="inp-rgb-r" value="${stateMemory['rgb'].redPin}" oninput="updateState('rgb', 'redPin', this.value)"></div>
                    <div class="input-group"><label>منفذ الأخضر (PWM):</label><input type="text" id="inp-rgb-g" value="${stateMemory['rgb'].greenPin}" oninput="updateState('rgb', 'greenPin', this.value)"></div>
                    <div class="input-group"><label>منفذ الأزرق (PWM):</label><input type="text" id="inp-rgb-b" value="${stateMemory['rgb'].bluePin}" oninput="updateState('rgb', 'bluePin', this.value)"></div>
                    <div class="input-group"><label>زمن التنقل (delay ms):</label><input type="number" id="inp-rgb-delay" value="${stateMemory['rgb'].delay}" oninput="updateState('rgb', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int redPin = ${stateMemory['rgb'].redPin};\nconst int greenPin = ${stateMemory['rgb'].greenPin};\nconst int bluePin = ${stateMemory['rgb'].bluePin};\n\nvoid setColor(int r, int g, int b) {\n  analogWrite(redPin, r);\n  analogWrite(greenPin, g);\n  analogWrite(bluePin, b);\n}`,
                    setup: `  pinMode(redPin, OUTPUT); pinMode(greenPin, OUTPUT); pinMode(bluePin, OUTPUT);`,
                    loop: `  setColor(255, 0, 0); delay(${stateMemory['rgb'].delay});\n  setColor(0, 255, 0); delay(${stateMemory['rgb'].delay});`
                })
            },
            'button': {
                title: 'منطق الإشارة النبضية (Indicator Button Logic)',
                panelName: '🔘 تحكم الزر والمؤشر',
                note: 'برمجية الشرط الداخلي الصافي.',
                imageUrl: IMG['button'],
                hasImage: true,
                setupTitle: '⚙️ متن تهيئة مفتاح التحكم (داخل void setup)',
                loopTitle: '🔄 متن فحص حالة الزر (داخل void loop)',
                wiring: () => ['• طرف الزر الأول: للمنفذ المحدد.', '• طرف الزر الثاني: للأرضي GND.'],
                buildControls: () => `
                    <div class="input-group"><label>منفذ الزر:</label><input type="text" id="inp-btn-pin" value="${stateMemory['button'].btnPin}" oninput="updateState('button', 'btnPin', this.value)"></div>
                    <div class="input-group"><label>منفذ المصباح:</label><input type="text" id="inp-btnled-pin" value="${stateMemory['button'].ledPin}" oninput="updateState('button', 'ledPin', this.value)"></div>`,
                generate: () => ({
                    global: `const int btnPin = ${stateMemory['button'].btnPin};\nconst int ledPin = ${stateMemory['button'].ledPin};\nint state = 0;`,
                    setup: `  pinMode(ledPin, OUTPUT); pinMode(btnPin, INPUT_PULLUP);`,
                    loop: `  state = digitalRead(btnPin);\n  if (state == LOW) { digitalWrite(ledPin, HIGH); } else { digitalWrite(ledPin, LOW); }`
                })
            },
            'serial-input': {
                title: 'منطق استقبال النصوص المتقدمة وهزات الزمور',
                panelName: '📥 إعدادات شروط النصوص',
                note: 'قراءة النصوص الكاملة والممتدة مثل (.ad).',
                imageUrl: IMG['buzzer'],
                hasImage: true,
                setupTitle: '⚙️ متن دالة تهيئة النصوص (داخل void setup)',
                loopTitle: '🔄 متن مقارنة النصوص (داخل void loop)',
                wiring: () => ['• الطرف الموجب للزمور يتصل بالمنفذ الحر المختار.'],
                buildControls: () => `
                    ${buzzModeBar('serial-input')}<div class="input-group"><label>منفذ الزمور:</label><input type="text" id="param-si-pin" value="${stateMemory['serial-input'].pin}" oninput="updateState('serial-input', 'pin', this.value)"></div>
                    <div class="input-group"><label>نص الشرط الأول:</label><input type="text" id="param-cmd-on" value="${stateMemory['serial-input'].cmdOn}" oninput="updateState('serial-input', 'cmdOn', this.value)"></div>
                    <div class="input-group"><label>نص الشرط الثاني:</label><input type="text" id="param-cmd-off" value="${stateMemory['serial-input'].cmdOff}" oninput="updateState('serial-input', 'cmdOff', this.value)"></div>
                    <div class="input-group"><label>سرعة الهزة (ms):</label><input type="number" id="param-si-delay" value="${stateMemory['serial-input'].delay}" oninput="updateState('serial-input', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `const int buzzerPin = ${stateMemory['serial-input'].pin};\nString inputCommand = "";`,
                    setup: `  Serial.begin(9600);\n  pinMode(buzzerPin, OUTPUT);`,
                    loop: `  if (Serial.available() > 0) {\n    inputCommand = Serial.readStringUntil('\\n');\n    inputCommand.trim();\n    if (inputCommand == "${stateMemory['serial-input'].cmdOn}") {\n      tone(buzzerPin, 600, ${stateMemory['serial-input'].delay});\n    }\n  }`
                })
            },
            'pure-random': {
                title: 'منطق المسح والتوليد الرياضي العشوائي الكامل',
                panelName: '🎲 محرك العشوائية',
                note: 'توليد أرقام مباغتة تماماً للاختبار.',
                imageUrl: '',
                hasImage: false,
                setupTitle: '⚙️ متن بذر العشوائية (داخل void setup)',
                loopTitle: '🔄 متن توليد النطاقات (داخل void loop)',
                wiring: () => ['• يوصى بترك المنفذ التماثلي A5 حراً ليعمل كـ Antenna لتوليد قيم مشوشة وعشوائية.'],
                buildControls: () => `
                    <div class="input-group"><label>أقل قيمة:</label><input type="number" id="param-rand-min" value="${stateMemory['pure-random'].min}" oninput="updateState('pure-random', 'min', this.value)"></div>
                    <div class="input-group"><label>أعلى قيمة:</label><input type="number" id="param-rand-max" value="${stateMemory['pure-random'].max}" oninput="updateState('pure-random', 'max', this.value)"></div>
                    <div class="input-group"><label>معدل التوليد (ms):</label><input type="number" id="param-rand-delay" value="${stateMemory['pure-random'].delay}" oninput="updateState('pure-random', 'delay', this.value)"></div>`,
                generate: () => ({
                    global: `int generatedValue;`,
                    setup: `  Serial.begin(9600);\n  randomSeed(analogRead(A5));`,
                    loop: `  generatedValue = random(${stateMemory['pure-random'].min}, ${parseInt(stateMemory['pure-random'].max) + 1});\n  Serial.println(generatedValue);\n  delay(${stateMemory['pure-random'].delay});`
                })
            }
        });
