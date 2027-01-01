function initLinkSystem() {
// ===== إضافة: ربط القطع (مصدر ← مخرج) مع كل الخيارات الممكنة لكل زوج =====
        const LK_PARTS = {   // القطع: الاسم، الأيقونة، الأطراف [القيمة الافتراضية، النوع d رقمي / p PWM / a تماثلي]
            keypad: { n: 'لوحة الأرقام 4×4', i: '🔢', pins: { r1: ['9', 'd'], r2: ['8', 'd'], r3: ['7', 'd'], r4: ['6', 'd'], c1: ['5', 'd'], c2: ['4', 'd'], c3: ['3', 'd'], c4: ['2', 'd'] } },
            ultra: { n: 'مستشعر المسافة', i: '📏', pins: { trig: ['10', 'd'], echo: ['A3', 'd'] } },
            ldr: { n: 'مستشعر الضوء', i: '☀️', pins: { pin: ['A0', 'a'] } },
            gas: { n: 'حساس الغاز MQ-2 / MQ-135', i: '💨', pins: { pin: ['A1', 'a'] } },
            dht: { n: 'حرارة ورطوبة DHT11', i: '🌡️', pins: { pin: ['7', 'd'] } },
            pir: { n: 'مستشعر الحركة', i: '🚶', pins: { pin: ['2', 'd'] } },
            button: { n: 'زر', i: '🔘', pins: { pin: ['2', 'd'] } },
            rnd: { n: 'رقم عشوائي', i: '🎲', pins: {} },
            seg7: { n: '7-Segment خانتان (74HC595)', i: '🔟', pins: { data: ['12', 'd'], latch: ['13', 'd'], clock: ['A1', 'd'] } },
            lcd: { n: 'شاشة LCD I2C', i: '📟', pins: {}, fixed: 'SDA=A4 ، SCL=A5' },
            serial: { n: 'السيريال مونيتور', i: '💻', pins: {} },
            buzzer: { n: 'الزمور', i: '🚨', pins: { pin: ['A2', 'd'] } },
            led: { n: 'LED (سطوع PWM)', i: '💡', pins: { pin: ['10', 'p'] } },
            rgb: { n: 'RGB LED', i: '🎨', pins: { r: ['9', 'p'], g: ['10', 'p'], b: ['11', 'p'] } },
            servo: { n: 'سيرفو', i: '⚙️', pins: { pin: ['8', 'd'] } }
        };
        const LK_SRC = {   // المصادر: part، النوع (num رقم / bool حالة / key زر)، المتغير، الوحدة، المدى، كود القراءة
            keypad: { part: 'keypad', t: 'key', v: 'K', n: 'زر مضغوط', r: 'char K = keypad.getKey();   // قراءة الزر المضغوط (0 إذا لا يوجد)', g: "#include <Keypad.h>\nconst byte ROWS = 4, COLS = 4;\nchar keys[ROWS][COLS] = {{'1','2','3','A'},{'4','5','6','B'},{'7','8','9','C'},{'*','0','#','D'}};   // رموز الأزرار\nbyte rowPins[ROWS] = { {{r1}}, {{r2}}, {{r3}}, {{r4}} };   // منافذ الصفوف\nbyte colPins[COLS] = { {{c1}}, {{c2}}, {{c3}}, {{c4}} };   // منافذ الأعمدة\nKeypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);   // كائن اللوحة" },
            ultra: { part: 'ultra', t: 'num', v: 'dist', u: 'cm', lo: 2, hi: 200, n: 'المسافة', en: 'Distance', g: 'const int trigPin = {{trig}};   // منفذ Trig\nconst int echoPin = {{echo}};   // منفذ Echo', s: 'pinMode(trigPin, OUTPUT);   // Trig خرج\npinMode(echoPin, INPUT);   // Echo دخل', r: 'digitalWrite(trigPin, LOW); delayMicroseconds(2);   // تهدئة المرسل\ndigitalWrite(trigPin, HIGH); delayMicroseconds(10); digitalWrite(trigPin, LOW);   // نبضة 10 ميكروثانية\nint dist = pulseIn(echoPin, HIGH, 30000) * 0.034 / 2;   // المسافة بالسنتيمتر' },
            ldr: { part: 'ldr', t: 'num', v: 'light', u: '', lo: 0, hi: 1023, n: 'شدة الضوء', en: 'Light', r: 'int light = analogRead({{pin}});   // قراءة الضوء 0-1023' },
            gas: { part: 'gas', t: 'num', v: 'gasRaw', u: 'raw', lo: 0, hi: 1023, n: 'قراءة الغاز الخام', en: 'Gas raw', r: 'int gasRaw = analogRead({{pin}});   // قراءة MQ-2 / MQ-135 الخام 0-1023، وليست ppm معايرة' },
            dht_t: { part: 'dht', t: 'num', v: 'temp', u: 'C', lo: 15, hi: 40, n: 'درجة الحرارة', en: 'Temp', g: '#include <DHT.h>\nDHT dht({{pin}}, DHT11);   // حساس DHT11', s: 'dht.begin();   // تشغيل الحساس', r: 'int temp = dht.readTemperature();   // درجة الحرارة' },
            dht_h: { part: 'dht', t: 'num', v: 'hum', u: '%', lo: 20, hi: 90, n: 'الرطوبة', en: 'Humidity', g: '#include <DHT.h>\nDHT dht({{pin}}, DHT11);   // حساس DHT11', s: 'dht.begin();   // تشغيل الحساس', r: 'int hum = dht.readHumidity();   // الرطوبة' },
            rnd: { part: 'rnd', t: 'num', v: 'rnd', u: '', lo: 0, hi: 99, n: 'رقم عشوائي', en: 'Random', s: 'randomSeed(micros());   // بذر العشوائية من الوقت', r: 'int rnd = random({lo}, {hi} + 1);   // رقم عشوائي ضمن المدى' },
            pir: { part: 'pir', t: 'bool', v: 'motion', n: 'حركة', en: 'Motion', s: 'pinMode({{pin}}, INPUT);   // مستشعر الحركة', r: 'bool motion = digitalRead({{pin}});   // هل توجد حركة؟' },
            button: { part: 'button', t: 'bool', v: 'pressed', n: 'ضغط الزر', en: 'Button', s: 'pinMode({{pin}}, INPUT_PULLUP);   // الزر مع مقاومة داخلية', r: 'bool pressed = (digitalRead({{pin}}) == LOW);   // الزر مضغوط؟' }
        };
        const LK_CALC = 'long calcA = 0, calcCur = 0; char calcOp = 0; bool calcDone = false;   // متغيرات الحاسبة\nvoid calcKey(char k) {   // حاسبة: A + ، B - ، C * ، D / ، # يساوي ، * مسح\n  if (k >= \'0\' && k <= \'9\') { if (calcDone) { calcCur = 0; calcDone = false; } calcCur = calcCur * 10 + (k - \'0\'); }\n  else if (k >= \'A\' && k <= \'D\') { calcA = calcCur; calcCur = 0; calcOp = k; calcDone = false; }\n  else if (k == \'#\') { if (calcOp == \'A\') calcA += calcCur; else if (calcOp == \'B\') calcA -= calcCur; else if (calcOp == \'C\') calcA *= calcCur; else if (calcOp == \'D\' && calcCur != 0) calcA /= calcCur; else calcA = calcCur; calcCur = calcA; calcOp = 0; calcDone = true; }\n  else if (k == \'*\') { calcA = 0; calcCur = 0; calcOp = 0; calcDone = false; }\n}';
        const LK_OUT = {   // المخارج: part، كود عام، تهيئة
            seg7: { part: 'seg7', g: 'const int dataPin = {{data}}, latchPin = {{latch}}, clockPin = {{clock}};   // منافذ 74HC595\nconst byte SEG[10] = {0x3F,0x06,0x5B,0x4F,0x66,0x6D,0x7D,0x07,0x7F,0x6F};   // أرقام 0-9 (كاثود مشترك)\nvoid showNum(int n) {   // يعرض رقماً من خانتين\n  n = constrain(n, 0, 99);   // حصر الرقم\n  digitalWrite(latchPin, LOW);   // فتح القفل\n  shiftOut(dataPin, clockPin, MSBFIRST, SEG[n % 10]);   // الآحاد (للشريحة الثانية)\n  shiftOut(dataPin, clockPin, MSBFIRST, SEG[n / 10]);   // العشرات (للشريحة الأولى)\n  digitalWrite(latchPin, HIGH);   // تثبيت العرض\n}', s: 'pinMode(dataPin, OUTPUT); pinMode(latchPin, OUTPUT); pinMode(clockPin, OUTPUT);   // أطراف المسجل\nshowNum(0);   // البداية بصفر' },
            lcd: { part: 'lcd', g: '#include <Wire.h>\n#include <LiquidCrystal_I2C.h>\nLiquidCrystal_I2C lcd(0x27, 16, 2);   // عنوان الشاشة 0x27 (جرّب 0x3F)\nvoid lcdShow(int row, String t) {   // يكتب سطراً ويمسح الباقي\n  lcd.setCursor(0, row); lcd.print(t);   // الكتابة\n  for (int i = t.length(); i < 16; i++) lcd.print(\' \');   // تنظيف بقية السطر\n}', s: 'lcd.init(); lcd.backlight();   // تشغيل الشاشة والإضاءة' },
            serial: { part: 'serial', s: 'Serial.begin(9600);   // تشغيل السيريال' },
            buzzer: { part: 'buzzer', g: 'const int buzzPin = {{pin}};   // منفذ الزمور', s: 'pinMode(buzzPin, OUTPUT);   // الزمور خرج' },
            led: { part: 'led', g: 'const int ledPin = {{pin}};   // منفذ LED', s: 'pinMode(ledPin, OUTPUT);   // LED خرج' },
            rgb: { part: 'rgb', g: 'const int rPin = {{r}}, gPin = {{g}}, bPin = {{b}};   // منافذ RGB\nvoid setColor(int r, int g, int b) {   // ضبط اللون\n  analogWrite(rPin, r); analogWrite(gPin, g); analogWrite(bPin, b);\n}', s: 'pinMode(rPin, OUTPUT); pinMode(gPin, OUTPUT); pinMode(bPin, OUTPUT);   // أطراف RGB' },
            servo: { part: 'servo', g: '#include <Servo.h>\nServo myServo;   // كائن السيرفو', s: 'myServo.attach({{pin}});   // ربط السيرفو' }
        };
        const LK_ON = 'static bool last = false;';
        const LK_BEH = {   // الخيارات: [الوصف، الكود، كود عام إضافي]
            'num>seg7': [['اعرض القيمة كما هي (0–99)', 'showNum({V});'], ['حوّل المدى إلى 0–99', 'showNum(map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 0, 99));']],
            'num>lcd': [['اعرض القيمة مع اسمها', 'lcdShow(0, "{n}:"); lcdShow(1, String({V}) + " {u}");'], ['شريط تقدّم من 16 خانة', 'int n = map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 0, 16); String bar = ""; for (int i = 0; i < 16; i++) bar += (i < n) ? "#" : "-"; lcdShow(0, String({V}) + " {u}"); lcdShow(1, bar);']],
            'num>serial': [['اطبع القيمة', 'Serial.println(String("{n}: ") + {V} + " {u}");']],
            'num>buzzer': [['نغمة ترتفع مع القيمة', 'tone(buzzPin, map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 200, 2000), 100);'], ['إنذار إذا أكبر من الحد', 'if ({V} > {th}) tone(buzzPin, 1000, 200); else noTone(buzzPin);'], ['إنذار إذا أصغر من الحد', 'if ({V} < {th}) tone(buzzPin, 1000, 200); else noTone(buzzPin);']],
            'num>led': [['سطوع يزيد مع القيمة', 'analogWrite(ledPin, map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 0, 255));'], ['سطوع يقل مع القيمة (عكسي)', 'analogWrite(ledPin, map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 255, 0));'], ['يضيء إذا أكبر من الحد', 'digitalWrite(ledPin, {V} > {th});'], ['يضيء إذا أصغر من الحد', 'digitalWrite(ledPin, {V} < {th});']],
            'num>rgb': [['تدرج أزرق ← أحمر', 'int t = map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 0, 255); setColor(t, 0, 255 - t);'], ['أحمر فوق الحد وإلا أخضر', 'if ({V} > {th}) setColor(255, 0, 0); else setColor(0, 255, 0);']],
            'num>servo': [['زاوية تتناسب مع القيمة', 'myServo.write(map(constrain({V}, {lo}, {hi}), {lo}, {hi}, 0, 180));'], ['90° فوق الحد وإلا 0°', 'myServo.write({V} > {th} ? 90 : 0);']],
            'bool>seg7': [['عدّ عدد المرات', 'static bool last = false; static int cnt = 0; if ({V} && !last) cnt++; last = {V}; showNum(cnt);']],
            'bool>lcd': [['اكتب ON / OFF', 'lcdShow(0, "{n}"); lcdShow(1, {V} ? "ON" : "OFF");']],
            'bool>serial': [['اطبع عند تغيّر الحالة', 'static bool last = false; if ({V} != last) { Serial.println({V} ? "{n}: ON" : "{n}: OFF"); last = {V}; }']],
            'bool>buzzer': [['يرن طالما فعّال', 'if ({V}) tone(buzzPin, 1000); else noTone(buzzPin);'], ['صفارة قصيرة عند كل تفعيل', 'static bool last = false; if ({V} && !last) tone(buzzPin, 1000, 200); last = {V};']],
            'bool>led': [['يضيء طالما فعّال', 'digitalWrite(ledPin, {V});'], ['تبديل (Toggle) عند كل تفعيل', 'static bool last = false, on = false; if ({V} && !last) on = !on; last = {V}; digitalWrite(ledPin, on);']],
            'bool>rgb': [['أحمر عند التفعيل وإلا أخضر', 'if ({V}) setColor(255, 0, 0); else setColor(0, 255, 0);']],
            'bool>servo': [['90° عند التفعيل وإلا 0°', 'myServo.write({V} ? 90 : 0);']],
            'key>seg7': [['اعرض آخر رقم مضغوط', 'static int d = 0; if (K >= \'0\' && K <= \'9\') d = K - \'0\'; showNum(d);'], ['اكتب رقماً من خانتين (# يمسح)', 'static int n = 0; if (K >= \'0\' && K <= \'9\') n = (n * 10 + (K - \'0\')) % 100; if (K == \'#\') n = 0; if (K) showNum(n);'], ['آلة حاسبة: A+ B- C* D/ ، # يساوي ، * مسح', 'if (K) { calcKey(K); showNum(calcCur); }', LK_CALC]],
            'key>lcd': [['اعرض ما تكتبه (* يمسح)', 'static String t = ""; if (K == \'*\') t = ""; else if (K && t.length() < 16) t += K; if (K) { lcdShow(0, "Typed:"); lcdShow(1, t); }'], ['آلة حاسبة: A+ B- C* D/ ، # يساوي ، * مسح', 'if (K) { calcKey(K); lcdShow(0, String(calcA) + " " + (calcOp ? String((char)(calcOp == \'A\' ? \'+\' : calcOp == \'B\' ? \'-\' : calcOp == \'C\' ? \'*\' : \'/\')) : "")); lcdShow(1, String(calcCur)); }', LK_CALC]],
            'key>serial': [['اطبع كل زر', 'if (K) Serial.println(K);'], ['آلة حاسبة: A+ B- C* D/ ، # يساوي ، * مسح', 'if (K) { calcKey(K); Serial.println(calcCur); }', LK_CALC]],
            'key>buzzer': [['نقرة قصيرة مع كل زر', 'if (K) tone(buzzPin, 1000, 50);'], ['A إنذار / B إيقاف', 'if (K == \'A\') tone(buzzPin, 1000); if (K == \'B\') noTone(buzzPin);']],
            'key>led': [['A تشغيل / B إطفاء', 'if (K == \'A\') digitalWrite(ledPin, HIGH); if (K == \'B\') digitalWrite(ledPin, LOW);'], ['رقم 0–9 = السطوع', 'if (K >= \'0\' && K <= \'9\') analogWrite(ledPin, (K - \'0\') * 28);']],
            'key>rgb': [['1 أحمر ، 2 أخضر ، 3 أزرق ، 0 إطفاء', 'if (K == \'1\') setColor(255, 0, 0); if (K == \'2\') setColor(0, 255, 0); if (K == \'3\') setColor(0, 0, 255); if (K == \'0\') setColor(0, 0, 0);']],
            'key>servo': [['رقم 0–9 = الزاوية (×20)', 'if (K >= \'0\' && K <= \'9\') myServo.write((K - \'0\') * 20);'], ['اكتب زاوية 0–180 ثم #', 'static int n = 0; if (K >= \'0\' && K <= \'9\') n = n * 10 + (K - \'0\'); if (K == \'#\') { myServo.write(constrain(n, 0, 180)); n = 0; }']]
        };
        const LK_OUTS = ['seg7', 'lcd', 'serial', 'buzzer', 'led', 'rgb', 'servo'];
        stateMemory['link'] = { links: [], draft: { src: 'keypad', out: 'seg7', beh: 0 }, pins: {}, delay: '50', pwd: { code: '1234', tries: '3', lock: '10', relock: '5' } };
        Object.keys(LK_PARTS).forEach(k => { const o = {}; Object.entries(LK_PARTS[k].pins).forEach(([f, d]) => o[f] = d[0]); stateMemory['link'].pins[k] = o; });
        const lkS = () => stateMemory['link'];
        // ===== كلمة السر: قفل بأي عدد خانات (1–9) تحدده أنت، مع محاولات وقفل مؤقت وإعادة إغلاق تلقائي =====
        (() => {
            const P = 'PWD', add = (o, label, code) => LK_BEH['key>' + o].push(['🔐 ' + label, code, P]);
            add('seg7', 'قفل بكلمة سر: يعرض عدد الخانات، 88 عند الفتح، 0 عند الخطأ', 'if (pwdEvent == 1) showNum(pwdPos); if (pwdEvent == 2) showNum(88); if (pwdEvent == 3 || pwdEvent == 4) showNum(0);');
            add('lcd', 'قفل بكلمة سر: نجوم أثناء الكتابة + مفتوح / خطأ / مقفل', 'if (pwdEvent == 1 || pwdEvent == 5) { String s = ""; for (byte i = 0; i < pwdPos; i++) s += \'*\'; lcdShow(0, "Password:"); lcdShow(1, s); }\n  if (pwdEvent == 2) { lcdShow(0, "Access Granted"); lcdShow(1, "Welcome"); }\n  if (pwdEvent == 3) { lcdShow(0, "Wrong Password"); lcdShow(1, "Tries " + String(pwdTries) + "/" + String(MAX_TRIES)); }\n  if (pwdEvent == 4) { lcdShow(0, "LOCKED"); lcdShow(1, "Wait " + String(LOCKOUT_MS / 1000) + " s"); }');
            add('serial', 'قفل بكلمة سر: يطبع الحالة على السيريال', 'if (pwdEvent == 1) Serial.print(\'*\'); if (pwdEvent == 2) Serial.println(" OPEN"); if (pwdEvent == 3) Serial.println(" WRONG"); if (pwdEvent == 4) Serial.println(" LOCKED"); if (pwdEvent == 5) Serial.println(" CLOSED");');
            add('buzzer', 'قفل بكلمة سر: نقرة لكل خانة ، نغمة نجاح ، نغمة خطأ', 'if (pwdEvent == 1) tone(buzzPin, 1500, 40); if (pwdEvent == 2) tone(buzzPin, 1800, 300); if (pwdEvent == 3) tone(buzzPin, 300, 500); if (pwdEvent == 4) tone(buzzPin, 200, 1000);');
            add('led', 'قفل بكلمة سر: يضيء طالما القفل مفتوح', 'digitalWrite(ledPin, pwdOpen);');
            add('rgb', 'قفل بكلمة سر: أخضر مفتوح ، أحمر مقفل مؤقتاً ، أزرق جاهز', 'if (pwdOpen) setColor(0, 255, 0); else if (pwdTries >= MAX_TRIES) setColor(255, 0, 0); else setColor(0, 0, 255);');
            add('servo', 'قفل بكلمة سر: السيرفو يفتح الباب 90° ويغلق تلقائياً', 'myServo.write(pwdOpen ? 90 : 0);');
        })();
        const lkPwdCfg = () => { const p = lkS().pwd, n = (v, d, lo, hi) => Math.min(hi, Math.max(lo, +v || d)); return { code: p.code, tries: n(p.tries, 3, 1, 9), lock: n(p.lock, 10, 1, 600), relock: n(p.relock, 5, 1, 600) }; };
        function lkPwdG() {
            const c = lkPwdCfg();
            return `const char PASS[] = "${c.code}";   // كلمة السر
const byte PASS_LEN = ${c.code.length};   // عدد خانات كلمة السر
const byte MAX_TRIES = ${c.tries};   // عدد المحاولات الخاطئة قبل القفل المؤقت
const unsigned long LOCKOUT_MS = ${c.lock * 1000}UL;   // مدة القفل المؤقت
const unsigned long RELOCK_MS = ${c.relock * 1000}UL;   // يغلق تلقائياً بعد هذه المدة
char pwdBuf[PASS_LEN + 1]; byte pwdPos = 0, pwdTries = 0;   // ما كُتب حتى الآن + عدد الأخطاء
bool pwdOpen = false; unsigned long pwdT = 0;   // هل القفل مفتوح + وقت آخر حدث
byte pwdEvent = 0;   // 0 لا شيء ، 1 خانة ، 2 مفتوح ، 3 خطأ ، 4 مقفل مؤقتاً ، 5 أُغلق
void pwdUpdate(char k) {   // تُستدعى كل دورة مع الزر المضغوط
  pwdEvent = 0;
  if (pwdOpen && millis() - pwdT > RELOCK_MS) { pwdOpen = false; pwdEvent = 5; }   // إغلاق تلقائي
  if (pwdTries >= MAX_TRIES) { if (millis() - pwdT < LOCKOUT_MS) { if (k) pwdEvent = 4; return; } pwdTries = 0; }   // القفل المؤقت
  if (!k) return;
  if (k == '*') { pwdPos = 0; pwdOpen = false; pwdEvent = 5; return; }   // * تمسح وتغلق
  if (pwdPos < PASS_LEN) { pwdBuf[pwdPos++] = k; pwdEvent = 1; }   // خانة جديدة
  if (pwdPos == PASS_LEN) {   // اكتملت الخانات: فحص تلقائي
    pwdBuf[pwdPos] = 0; pwdPos = 0;
    if (strcmp(pwdBuf, PASS) == 0) { pwdOpen = true; pwdTries = 0; pwdT = millis(); pwdEvent = 2; }
    else { pwdTries++; pwdT = millis(); pwdEvent = (pwdTries >= MAX_TRIES) ? 4 : 3; }
  }
}`;
        }
        function lkPwd(k, v) {
            const p = lkS().pwd;
            if (k === 'code') { const c = String(v).toUpperCase().replace(/[^0-9A-D]/g, '').slice(0, 9); if (c) p.code = c; }
            else if (k === 'len') { let c = p.code.slice(0, +v); while (c.length < +v) c += '123456789'[c.length % 9]; p.code = c; }
            else p[k] = v;
            lkRefresh();
        }
        function lkPwdBox() {
            if (!(lkS().draft.src === 'keypad' || lkS().links.some(l => l.src === 'keypad'))) return '';
            const p = lkS().pwd, c = lkPwdCfg(), st = 'padding:3px;border-radius:6px;border:1px solid var(--border);background:var(--bg-main);color:var(--text-main);width:52px';
            const used = lkS().links.some(l => LK_BEH[lkType(l) + '>' + l.out][l.beh] && lkBeh(l)[2] === 'PWD');
            return `<div style="margin-top:8px;border:1px dashed var(--border);border-radius:10px;padding:8px;font-size:.78rem;${used ? '' : 'opacity:.7'}"><b>🔐 كلمة السر</b> ${used ? '' : '(تُستعمل عند اختيار «🔐 قفل بكلمة سر»)'}
                <div style="margin-top:4px">الخانات (0–9 أو A–D): <input value="${p.code}" maxlength="9" onchange="lkPwd('code',this.value)" style="${st};width:110px;letter-spacing:2px;text-align:center"> عدد الخانات: <select onchange="lkPwd('len',this.value)" style="${st}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option ${n === p.code.length ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
                <div style="margin-top:4px;display:flex;gap:8px;flex-wrap:wrap"><label>المحاولات <input type="number" value="${c.tries}" onchange="lkPwd('tries',this.value)" style="${st}"></label><label>قفل مؤقت (ث) <input type="number" value="${c.lock}" onchange="lkPwd('lock',this.value)" style="${st}"></label><label>إغلاق تلقائي (ث) <input type="number" value="${c.relock}" onchange="lkPwd('relock',this.value)" style="${st}"></label></div>
                <div style="margin-top:4px;color:var(--text-muted)">يفحص تلقائياً عند اكتمال الخانات ، * تمسح وتغلق.</div></div>`;
        }
        const lkType = l => LK_SRC[l.src].t;
        const lkBeh = l => LK_BEH[lkType(l) + '>' + l.out][l.beh] || LK_BEH[lkType(l) + '>' + l.out][0];
        function lkParts() {   // القطع المستخدمة فعلاً
            const s = new Set(); lkS().links.forEach(l => { s.add(LK_SRC[l.src].part); s.add(l.out); }); return [...s];
        }
        function lkFill(t, part, extra) {   // تعويض {{منفذ}} من القطعة و{V} من الربط
            return t.replace(/\{\{(\w+)\}\}/g, (m, k) => (lkS().pins[part] || {})[k] ?? m).replace(/\{(V|lo|hi|th|u|n)\}/g, (m, k) => extra && extra[k] !== undefined ? extra[k] : m);
        }
        function lkEx(l) {
            const s = LK_SRC[l.src], lo = l.lo ?? s.lo, hi = l.hi ?? s.hi;
            const defaultThreshold = s.part === 'gas' ? (+stateMemory.gas.threshold || 400) : Math.round((lo + hi) / 2);
            return { V: s.v, lo, hi, th: l.th ?? defaultThreshold, u: s.u || '', n: s.en || s.n };
        }
        function lkBuild() {
            const L = lkS().links, G = [], S = [], R = [], B = [], seen = new Set(), srcDone = new Set();
            const add = (arr, t, tag) => { if (t && !seen.has(tag + t)) { seen.add(tag + t); arr.push(t); } };
            L.forEach(l => {
                const s = LK_SRC[l.src], o = LK_OUT[l.out], ex = lkEx(l);
                if (!srcDone.has(l.src)) { srcDone.add(l.src); add(G, s.g && lkFill(s.g, s.part), 'g'); add(S, s.s && lkFill(s.s, s.part, ex), 's'); add(R, s.r && lkFill(s.r, s.part, ex), 'r'); }
                add(G, o.g && lkFill(o.g, o.part), 'g'); add(S, o.s && lkFill(o.s, o.part), 's');
            });
            L.forEach(l => {
                const s = LK_SRC[l.src], b = lkBeh(l); if (b[2] === 'PWD') { add(G, lkPwdG(), 'g'); add(R, 'pwdUpdate(K);   // معالجة كلمة السر والمحاولات', 'r'); } else if (b[2]) add(G, b[2], 'g');
                B.push('{   // ' + s.n + ' ← ' + b[0] + '\n  ' + lkFill(b[1], 'x', lkEx(l)) + '\n}');
            });
            const inc = a => a.slice().sort((x, y) => (y.startsWith('#include') ? 1 : 0) - (x.startsWith('#include') ? 1 : 0));
            return { global: inc(G).join('\n') || '// أضف ربطاً من اللوحة اليسرى', setup: S.join('\n') || '// لا يوجد', loop: R.concat(B).concat(L.length ? ['delay(' + lkS().delay + ');   // راحة قصيرة بين الدورات'] : []).join('\n') || '// لا يوجد' };
        }
        function lkFull() { const c = lkBuild(); return '/* ربط القطع: مصدر ← مخرج */\n\n' + c.global + '\n\nvoid setup() {   // تعمل مرة واحدة\n  ' + c.setup.split('\n').join('\n  ') + '\n}\n\nvoid loop() {   // تتكرر باستمرار\n  ' + c.loop.split('\n').join('\n  ') + '\n}'; }
        function lkRefresh() {
            document.getElementById('dynamic-inputs').innerHTML = projectDatabase['link'].buildControls();
            renderProjectCode();
            notifyPortConflicts(lkUsedPins());
            saveStateMemory();
        }
        function lkDraft(k, v) { const d = lkS().draft; d[k] = k === 'beh' ? +v : v; if (k !== 'beh') d.beh = 0; if (d.src && d.out) { const t = LK_SRC[d.src].t; } lkRefresh(); }
        function lkAdd() {
            const d = lkS().draft;
            lkS().links.push({ src: d.src, out: d.out, beh: d.beh, ...(d.src === 'gas' ? { th: +stateMemory.gas.threshold || 400 } : {}) });
            lkAuto();
            lkRefresh();
            notifyUser('تمت إضافة الربط بين المصدر والمخرج.', { type: 'success', web: true });
        }
        function lkAddAll() {   // يضيف كل الخيارات الممكنة لهذا الزوج دفعة واحدة
            const d = lkS().draft, a = LK_BEH[LK_SRC[d.src].t + '>' + d.out];
            a.forEach((x, i) => lkS().links.push({ src: d.src, out: d.out, beh: i, ...(d.src === 'gas' ? { th: +stateMemory.gas.threshold || 400 } : {}) }));
            lkAuto(); lkRefresh();
            notifyUser('تمت إضافة خيارات الربط المتاحة.', { type: 'success', web: true });
        }
        function lkGasPreset(out) {
            const behavior = out === 'buzzer' ? 1 : 0;
            lkS().links.push({ src: 'gas', out, beh: behavior, th: +stateMemory.gas.threshold || 400 });
            lkAuto();
            lkRefresh();
            notifyUser(out === 'buzzer' ? 'تم ربط حساس الغاز بإنذار الزمور.' : 'تم ربط حساس الغاز بشاشة LCD.', { type: 'success', web: true });
        }
        function lkDel(i) { lkS().links.splice(i, 1); lkRefresh(); }
        function lkSet(i, k, v) { lkS().links[i][k] = v === '' ? undefined : +v; lkRefresh(); }
        function lkPin(p, f, v) { lkS().pins[p][f] = v.trim().toUpperCase(); lkRefresh(); }
        function lkDelay(v) { lkS().delay = String(Math.max(0, +v || 0)); lkRefresh(); }
        const LK_POOL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', 'A0', 'A1', 'A2', 'A3'], LK_PWM = ['3', '5', '6', '9', '10', '11'];
        function lkUsedPins() { const m = {}; lkParts().forEach(p => Object.entries(LK_PARTS[p].pins).forEach(([f, d]) => { const v = String(lkS().pins[p][f]).toUpperCase(); (m[v] = m[v] || []).push(LK_PARTS[p].n); })); return m; }
        function lkAuto() {   // توزيع المنافذ تلقائياً: التماثلي أولاً، ثم PWM، والرقمي يفضّل المنافذ غير التماثلية
            const used = new Set(lkParts().includes('lcd') ? ['A4', 'A5'] : []), pool = LK_POOL.concat(lkParts().includes('lcd') ? [] : ['A4', 'A5']);
            const rank = k => k === 'a' ? 0 : k === 'p' ? 1 : 2, all = [];
            lkParts().forEach(p => Object.entries(LK_PARTS[p].pins).forEach(([f, [def, kind]]) => all.push({ p, f, kind })));
            all.sort((x, y) => (x.p === 'keypad' ? -1 : 0) - (y.p === 'keypad' ? -1 : 0) || rank(x.kind) - rank(y.kind));
            all.forEach(({ p, f, kind }) => {
                const ok = x => !used.has(x) && (kind === 'p' ? LK_PWM.includes(x) : kind === 'a' ? x[0] === 'A' && x.length === 2 && +x[1] < 6 : true);
                let v = String(lkS().pins[p][f]).toUpperCase(); if (!ok(v)) v = pool.find(x => ok(x) && (kind !== 'd' || x[0] !== 'A')) || pool.find(ok) || v;
                lkS().pins[p][f] = v; used.add(v);
            });
        }
        projectDatabase['link'] = {
            title: 'ربط القطع: اختر مصدراً ومخرجاً وكل الخيارات الممكنة بينهما',
            panelName: '🔗 ربط القطع',
            note: 'اختر قطعة إدخال (لوحة أرقام، مستشعر...) وقطعة إخراج (7-Segment، LCD، زمور...) وسيظهر لك كل ما يمكن عمله بينهما. أضف عدة ربطات وسيُدمج الكود كله في ملف واحد.',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن التهيئة (داخل void setup)',
            loopTitle: '🔄 متن التكرار (داخل void loop)',
            wiring: () => {
                const w = [], m = lkUsedPins();
                Object.keys(m).filter(k => m[k].length > 1).forEach(k => w.push('⚠️ المنفذ ' + k + ' مشترك بين: ' + m[k].join('، ') + ' — اضغط «توزيع المنافذ تلقائياً»، وإذا بقي التعارض فمنافذ UNO ما بتكفي (لوحة الأرقام لحالها بتاخد 8): قلّل القطع أو استعمل Mega.'));
                lkParts().forEach(p => { const P = LK_PARTS[p], pins = Object.keys(P.pins).map(f => f.toUpperCase() + '→' + lkS().pins[p][f]).join(' ، ') || P.fixed || 'بدون أسلاك'; w.push(P.i + ' ' + P.n + ': ' + pins + (P.pins.pin || P.pins.data || P.pins.trig ? '' : '')); });
                if (lkParts().includes('lcd')) w.push('📟 الشاشة: GND وVCC(5V) وSDA←A4 وSCL←A5 (مكتبة LiquidCrystal I2C).');
                if (lkParts().includes('seg7')) w.push('🔟 الشريحتان متسلسلتان: Q7S في الأولى ← SER في الثانية، و SRCLK وRCLK مشتركان.');
                if (lkParts().includes('buzzer')) w.push('ℹ️ tone() يعطّل PWM على D3 وD11 — لا تضع LED/RGB عليهما مع الزمور.');
                if (lkParts().includes('servo') && (lkParts().includes('led') || lkParts().includes('rgb'))) w.push('ℹ️ مكتبة Servo تعطّل PWM على D9 وD10.');
                return w.length ? w : ['أضف ربطاً لتظهر التوصيلات.'];
            },
            buildControls: () => {
                const d = lkS().draft, sel = (v, opts, key) => `<select onchange="lkDraft('${key}',this.value)" style="width:100%;padding:6px;margin:2px 0;border-radius:8px;border:1px solid var(--border);background:var(--bg-main);color:var(--text-main);font-family:inherit">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
                const srcOpts = Object.entries(LK_SRC).map(([k, s]) => [k, LK_PARTS[s.part].i + ' ' + (s.part === 'dht' ? s.n + ' (DHT)' : LK_PARTS[s.part].n)]);
                const outOpts = LK_OUTS.map(k => [k, LK_PARTS[k].i + ' ' + LK_PARTS[k].n]);
                const behs = LK_BEH[LK_SRC[d.src].t + '>' + d.out].map((b, i) => [i, b[0]]);
                const cards = lkS().links.map((l, i) => {
                    const s = LK_SRC[l.src], b = lkBeh(l), num = s.t === 'num', inp = (k, v, lab) => `<label style="font-size:.72rem">${lab} <input type="number" value="${v}" onchange="lkSet(${i},'${k}',this.value)" style="width:56px;padding:3px;border-radius:6px;border:1px solid var(--border);background:var(--bg-main);color:var(--text-main)"></label>`;
                    return `<div style="border:1px solid var(--border);border-radius:10px;padding:8px;margin-top:6px;font-size:.78rem"><b>${LK_PARTS[s.part].i} ${s.n} ← ${LK_PARTS[l.out].i} ${LK_PARTS[l.out].n}</b><br>${b[0]}
                        ${num ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">${inp('lo', l.lo ?? s.lo, 'من')}${inp('hi', l.hi ?? s.hi, 'إلى')}${inp('th', lkEx(l).th, 'الحد')}</div>` : ''}
                        <button class="panel-btn" style="margin-top:4px" onclick="lkDel(${i})">🗑 حذف</button></div>`;
                }).join('');
                const pinRows = lkParts().filter(p => Object.keys(LK_PARTS[p].pins).length).map(p => `<div style="font-size:.74rem;margin-top:4px"><b>${LK_PARTS[p].i}</b> ${Object.keys(LK_PARTS[p].pins).map(f => `${f.toUpperCase()} <input value="${lkS().pins[p][f]}" onchange="lkPin('${p}','${f}',this.value)" style="width:38px;padding:2px;border-radius:6px;border:1px solid var(--border);background:var(--bg-main);color:var(--text-main)">`).join(' ')}</div>`).join('');
                return `<div style="font-size:.8rem"><b>1) المصدر (الإدخال)</b>${sel(d.src, srcOpts, 'src')}<b>2) المخرج (الإخراج)</b>${sel(d.out, outOpts, 'out')}<b>3) ماذا يحدث بينهما؟ (${behs.length} خيار)</b>${sel(d.beh, behs, 'beh')}</div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="panel-btn" onclick="lkAdd()">➕ أضف هذا الربط</button><button class="panel-btn" onclick="lkAddAll()">➕ أضف كل خيارات هذا الزوج</button></div>
                    <div class="gas-link-shortcuts"><b>🚨 ربط سريع لحساس الغاز:</b><button class="panel-btn" onclick="lkGasPreset('buzzer')">إنذار بالزمور فوق الحد</button><button class="panel-btn" onclick="lkGasPreset('lcd')">عرض القراءة على LCD</button></div>
                    ${cards}${lkPwdBox()}${pinRows ? '<div style="margin-top:8px;border-top:1px dashed var(--border);padding-top:6px"><b style="font-size:.78rem">📌 المنافذ</b>' + pinRows + '</div>' : ''}
                    <div style="margin-top:8px;font-size:.78rem">⏱️ راحة بين الدورات (ms): <input type="number" value="${lkS().delay}" onchange="lkDelay(this.value)" style="width:60px;padding:3px;border-radius:6px;border:1px solid var(--border);background:var(--bg-main);color:var(--text-main)"></div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="panel-btn" onclick="lkAuto();lkRefresh()">🛠️ توزيع المنافذ تلقائياً</button><button class="panel-btn" onclick="lkS().links=[];lkRefresh()">إلغاء الكل</button><button class="panel-btn" onclick="downloadIno()">⬇️ تنزيل .ino</button></div>`;
            },
            generate: () => lkBuild()
        };
    Object.assign(window,{LK_PARTS,LK_SRC,LK_CALC,LK_OUT,LK_ON,LK_BEH,LK_OUTS,LK_POOL,LK_PWM,lkS,lkPwdCfg,lkPwdG,lkPwd,lkPwdBox,lkType,lkBeh,lkParts,lkFill,lkEx,lkBuild,lkFull,lkRefresh,lkDraft,lkAdd,lkAddAll,lkDel,lkSet,lkPin,lkDelay,lkUsedPins,lkAuto,lkGasPreset});
}
