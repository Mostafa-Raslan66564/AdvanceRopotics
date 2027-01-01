function initMergeSystem() {
// ===== إضافة: دمج القطع المختارة في كود أردوينو واحد (تعليق عربي بجانب كل سطر) =====
        const MERGE_PARTS = [   // القطع المتاحة للدمج: المعرف، الاسم، المتغيرات التي قد تتعارض، منافذها
            { id: 'servo', name: 'محرك السيرفو', names: ['baseServo', 'servoPin'], pins: s => [['السيرفو', s.pin]] },
            { id: 'ldr', name: 'مستشعر الضوء LDR', names: ['ldrPin', 'ldrValue'], pins: s => [['LDR', s.pin]] },
            { id: 'gas', name: 'حساس الغاز MQ-2 / MQ-135', names: ['gasPin', 'gasAlarmPin', 'gasThreshold', 'gasDangerThreshold', 'gasValue'], pins: s => [['AO', s.pin], ['إنذار الغاز', s.buzzerPin]] },
            { id: 'dht', name: 'مستشعر الحرارة والرطوبة', names: ['DHTPIN', 'DHTTYPE', 'dht'], pins: s => [['DHT', s.pin]] },
            { id: 'ultra', name: 'مستشعر المسافة', names: ['trigPin', 'echoPin', 'duration', 'distance'], pins: s => [['Trig', s.trig], ['Echo', s.echo]] },
            { id: 'pir', name: 'مستشعر الحركة PIR', names: ['pirPin', 'motionState'], pins: s => [['PIR', s.pin]] },
            { id: 'buzzer', name: 'الزمور (نغمات تلقائية)', names: ['buzzerPin'], pins: s => [['الزمور', s.pin]] },
            { id: 'led', name: 'التنفس الضوئي', names: ['ledPin'], pins: s => [['LED', s.pin]] },
            { id: 'rgb', name: 'صمام RGB', names: ['redPin', 'greenPin', 'bluePin', 'setColor'], pins: s => [['أحمر', s.redPin], ['أخضر', s.greenPin], ['أزرق', s.bluePin]] },
            { id: 'button', name: 'الزر والمصباح', names: ['btnPin', 'ledPin', 'state'], pins: s => [['الزر', s.btnPin], ['مصباح الزر', s.ledPin]] },
            { id: 'serial-input', hidden: true, name: 'الزمور (أوامر نصية)', names: ['buzzerPin', 'inputCommand'], pins: s => [['زمور الأوامر', s.pin]] },
            { id: 'keypad', name: 'لوحة الأرقام 4×4', names: ['ROWS', 'COLS', 'keys', 'rowPins', 'colPins', 'keypad'], pins: s => [['R1', s.r1], ['R2', s.r2], ['R3', s.r3], ['R4', s.r4], ['C1', s.c1], ['C2', s.c2], ['C3', s.c3], ['C4', s.c4]] },
            { id: 'pure-random', name: 'التوليد العشوائي', names: ['generatedValue'], pins: () => [] }
        ];
        stateMemory['merge'] = { sel: {}, qty: {}, inst: {} };   // القطع المحددة + عدد كل قطعة + حالة النسخ الإضافية (منافذ كل نسخة)
        const MERGE_MAXQ = new Proxy({}, { get: () => Infinity });   // بدون أي حد أقصى لعدد القطع
        const MERGE_LOCALS = { dht: ['t'], keypad: ['key'] };   // متغيرات محلية داخل loop يجب إعادة تسميتها في النسخ الإضافية
        const mergeQty = id => Math.max(1, Math.min(MERGE_MAXQ[id] || 8, parseInt(stateMemory['merge'].qty[id]) || 1));
        const mergeQtyOf = id => mergeQty(id === 'serial-input' ? 'buzzer' : id);   // الأوامر النصية: نسخة واحدة فقط (كلها تقرأ نفس السيريال)
        function mergeUsedPins() {   // كل المنافذ المستخدمة حالياً من كل النسخ الموجودة
            const m = stateMemory['merge'], u = new Set();
            MERGE_PARTS.filter(p => mergeOn(p.id)).forEach(p => {
                for (let k = 1; k <= mergeQtyOf(p.id); k++) { const st = k === 1 ? stateMemory[p.id] : m.inst[p.id + '#' + k]; if (st) p.pins(st).forEach(([n, v]) => u.add(String(v).trim().toUpperCase())); }
            });
            return u;
        }
        function mergeInstState(id, k) {   // حالة النسخة رقم k (النسخة 1 = صفحة القطعة نفسها). النسخ الجديدة تأخذ أول منافذ حرة تلقائياً
            if (k === 1) return stateMemory[id];
            const m = stateMemory['merge'], key = id + '#' + k;
            if (!m.inst[key]) {
                const st = Object.assign({}, stateMemory[id]), used = mergeUsedPins();
                const PWM = ['3', '5', '6', '9', '10', '11'], DIG = ['2', '4', '7', '8', '12', '13', 'A1', 'A2', 'A3', 'A4', 'A5', '3', '5', '6', '9', '10', '11'], ANA = ['A1', 'A2', 'A3', 'A4', 'A5', 'A0'];
                const fields = id === 'ldr' ? [['pin', 2]] : (MERGE_FIELDS[id] || []);
                fields.forEach(([f, t]) => { const free = (t === 2 ? ANA : t === 1 ? PWM : DIG).find(x => !used.has(x)); if (free) { st[f] = free; used.add(free); } });
                m.inst[key] = st;
            }
            return m.inst[key];
        }
        function mergeInsts() {   // كل نسخ القطع المختارة (قطعة × عددها). كل نسخة تحمل st (إعداداتها) و key و k
            const out = [];
            MERGE_PARTS.filter(p => mergeOn(p.id)).forEach(p => {
                const q = mergeQtyOf(p.id);
                for (let k = 1; k <= q; k++) out.push(Object.assign({}, p, { name: p.name + (q > 1 ? ' #' + k : ''), st: mergeInstState(p.id, k), key: k === 1 ? p.id : p.id + '#' + k, k, n: q }));
            });
            return out;
        }
        function mergeWith(id, k, fn) {   // يشغّل مولّد القطعة وهو يقرأ إعدادات النسخة k
            if (k === 1) return fn();
            const real = stateMemory[id]; stateMemory[id] = mergeInstState(id, k);
            try { return fn(); } finally { stateMemory[id] = real; }
        }
        function mergeQtyStep(id, d) {   // زر + / − لعدد القطعة
            const m = stateMemory['merge'], q = Math.max(1, Math.min(MERGE_MAXQ[id] || 8, mergeQty(id) + d));
            m.qty[id] = q;
            Object.keys(m.inst).forEach(key => { const [b, k] = key.split('#'); if ((b === id || (id === 'buzzer' && b === 'serial-input')) && +k > q) delete m.inst[key]; });
            mergeRefresh();
        }
        function mergeStepper(id, on) {
            if (!on) return '';
            const q = mergeQty(id), mx = MERGE_MAXQ[id] || 8;
            if (mx <= 1) return '';
            return `<div class="mp-qty">${qStep(q, `mergeQtyStep('${id}',-1)`, `mergeQtyStep('${id}',1)`, `mergeQtyStep('${id}',(parseInt(this.value)||1)-${q})`)}</div>`;
        }

        const AR_NAMES = { servoPin: 'السيرفو', ldrPin: 'حساس الضوء', gasPin: 'حساس الغاز', gasAlarmPin: 'منبه حساس الغاز', trigPin: 'مرسل الموجات Trig', echoPin: 'مستقبل الصدى Echo', pirPin: 'حساس الحركة', buzzerPin: 'الزمور', ledPin: 'المصباح', redPin: 'اللون الأحمر', greenPin: 'اللون الأخضر', bluePin: 'اللون الأزرق', btnPin: 'الزر' };
        const AR_RULES = [      // قواعد التعليق: [نمط السطر، التعليق العربي]
            [/^#include <Servo\.h>/, 'تضمين مكتبة السيرفو'],
            [/^#include <Keypad\.h>/, 'تضمين مكتبة لوحة الأرقام Keypad'],
            [/^const byte ROWS/, 'عدد صفوف اللوحة 4'],
            [/^const byte COLS/, 'عدد أعمدة اللوحة 4'],
            [/^char keys/, 'مصفوفة رموز الأزرار حسب مكانها'],
            [/^\{'.*\},?$/, 'صف من رموز الأزرار'],
            [/^};$/, 'إغلاق المصفوفة'],
            [/^byte rowPins/, 'منافذ الصفوف R1 إلى R4'],
            [/^byte colPins/, 'منافذ الأعمدة C1 إلى C4'],
            [/^Keypad keypad/, 'إنشاء كائن لوحة الأرقام'],
            [/keypad\.getKey/, 'قراءة الزر المضغوط (0 إذا لا يوجد)'],
            [/^if \(key\)/, 'إذا ضُغط زر'],
            [/Serial\.print\(/, 'طباعة نص ثابت على السيريال'],
            [/^#include <DHT\.h>/, 'تضمين مكتبة حساس DHT'],
            [/^#define DHTPIN/, 'تعريف منفذ حساس الحرارة'],
            [/^#define DHTTYPE/, 'تحديد نوع الحساس DHT11'],
            [/^DHT \w+\(/, 'إنشاء كائن الحساس'],
            [/^Servo \w+;/, 'إنشاء كائن السيرفو'],
            [/^const int gasThreshold/, 'عتبة التحذير من الغاز (قراءة خام)'],
            [/^const int gasDangerThreshold/, 'عتبة الخطر من الغاز (قراءة خام)'],
            [/^const int gasAlarmPin/, 'منفذ زمور إنذار الغاز'],
            [/^const int (\w+) =/, m => 'رقم منفذ ' + (AR_NAMES[m[1]] || m[1])],
            [/^int ldrValue/, 'متغير يحفظ قراءة الضوء'],
            [/^int gasValue/, 'متغير يحفظ قراءة الغاز الخام'],
            [/^long duration; int distance/, 'متغيران لزمن الصدى والمسافة'],
            [/^int motionState/, 'متغير يحفظ حالة الحركة'],
            [/^int state/, 'متغير يحفظ حالة الزر'],
            [/^String inputCommand/, 'نص يحفظ الأمر المستلم'],
            [/^int generatedValue/, 'متغير يحفظ الرقم العشوائي'],
            [/^void setColor/, 'دالة لضبط ألوان RGB'],
            [/analogWrite\(redPin, r\)/, 'ضبط شدة الأحمر'],
            [/analogWrite\(greenPin, g\)/, 'ضبط شدة الأخضر'],
            [/analogWrite\(bluePin, b\)/, 'ضبط شدة الأزرق'],
            [/baseServo\.attach/, 'ربط السيرفو بمنفذه'],
            [/baseServo\.write\(0\)/, 'تحريك السيرفو إلى الزاوية 0'],
            [/for \(int angle/, 'حلقة تحريك السيرفو من 0 إلى 180'],
            [/baseServo\.write\(angle\)/, 'تحريك السيرفو للزاوية الحالية'],
            [/pinMode\(/, l => 'ضبط المنافذ: ' + [...l.matchAll(/pinMode\((\w+), (\w+)\)/g)].map(x => (AR_NAMES[x[1]] || x[1]) + (x[2] === 'OUTPUT' ? ' خرج' : x[2] === 'INPUT_PULLUP' ? ' دخل مع مقاومة داخلية' : ' دخل')).join('، ')],
            [/Serial\.begin/, 'تشغيل الاتصال التسلسلي'],
            [/dht\.begin/, 'تشغيل حساس الحرارة'],
            [/randomSeed/, 'بذر العشوائية من منفذ A5 الحر'],
            [/ldrValue = analogRead/, 'قراءة قيمة الضوء'],
            [/gasValue = analogRead/, 'قراءة خرج حساس الغاز التماثلي (0–1023)'],
            [/Serial\.print\(gasValue\)/, 'طباعة القراءة الخام للغاز'],
            [/gasValue >= gasDangerThreshold/, 'فحص تجاوز عتبة الخطر'],
            [/gasValue >= gasThreshold/, 'فحص تجاوز عتبة التحذير'],
            [/float t = dht/, 'قراءة درجة الحرارة'],
            [/digitalWrite\(trigPin, HIGH\)/, 'إرسال نبضة 10 ميكروثانية ثم إيقافها'],
            [/digitalWrite\(trigPin, LOW\)/, 'إيقاف المرسل وانتظار 2 ميكروثانية'],
            [/pulseIn/, 'قياس زمن عودة الصدى'],
            [/distance = duration/, 'حساب المسافة بالسنتيمتر'],
            [/motionState = digitalRead/, 'قراءة حالة الحركة'],
            [/if \(motionState/, 'طباعة Motion عند اكتشاف حركة'],
            [/tone\(buzzerPin, 440/, 'إصدار نغمة 440 هرتز'],
            [/tone\(buzzerPin, 600/, 'إصدار نغمة 600 هرتز'],
            [/b <= 255/, 'زيادة الإضاءة تدريجياً'],
            [/b >= 0/, 'تخفيض الإضاءة تدريجياً'],
            [/setColor\(255, 0, 0\)/, 'لون أحمر ثم انتظار'],
            [/setColor\(0, 255, 0\)/, 'لون أخضر ثم انتظار'],
            [/state = digitalRead/, 'قراءة حالة الزر'],
            [/if \(state == LOW\)/, 'عند الضغط يضيء المصباح وإلا ينطفئ'],
            [/Serial\.available/, 'هل وصلت بيانات من السيريال؟'],
            [/readStringUntil/, 'قراءة الأمر حتى نهاية السطر'],
            [/\.trim\(\)/, 'حذف المسافات الزائدة من الأمر'],
            [/if \(inputCommand ==/, 'مقارنة الأمر المستلم بالشرط'],
            [/generatedValue = random/, 'توليد رقم عشوائي ضمن النطاق'],
            [/Serial\.println/, l => 'طباعة ' + (l.match(/println\((\w+|"[^"]*")\)/) || [0, 'القيمة'])[1] + ' على السيريال'],
            [/^\s*delay\((\d+)\);\s*$/, m => 'انتظار ' + m[1] + ' ملي ثانية'],
            [/^\s*}\s*$/, 'إغلاق الكتلة']
        ];
        function arComment(line) {   // يرجع تعليقاً عربياً للسطر، أو نصاً فارغاً
            const t = line.trim();
            if (!t) return '';
            for (const [re, c] of AR_RULES) {
                const m = t.match(re);
                if (m) return typeof c === 'function' ? c(re.source.startsWith('pinMode') || re.source.startsWith('Serial\\.println') ? t : m) : c;
            }
            return 'سطر من كود القطعة';
        }
        function mergeBuild() {   // يبني global / setup / loop المدمجة من القطع المحددة
            const used = new Set(), out = { global: [], setup: [], loop: [] }, includes = [];
            let needSerial = false;
            mergeInsts().forEach(p => {
                const g = mergeWith(p.id, p.k, () => projectDatabase[p.id].generate()), share = mergeShares(p.id);   // share: يستخدم زمور القطعة الأخرى
                const ren = {};
                const sfx = '_' + p.id.replace(/[^a-z0-9]/gi, '') + (p.k > 1 ? p.k : '');   // لاحقة تميّز النسخ الإضافية (مثال: servoPin_servo2)
                p.names.filter(n => !(share && n === 'buzzerPin')).forEach(n => { if (p.k > 1 || used.has(n)) { ren[n] = n + sfx; used.add(ren[n]); } else used.add(n); });
                if (p.k > 1) (MERGE_LOCALS[p.id] || []).forEach(n => { ren[n] = n + sfx; });
                const fix = l => Object.keys(ren).reduce((s, n) => s.replace(new RegExp('\\b' + n + '\\b', 'g'), ren[n]), l);
                ['global', 'setup', 'loop'].forEach(sec => {
                    const lines = [('// ===== ' + p.name + (share ? ' (نفس الزمور بدون توصيل إضافي)' : '') + ' =====')];
                    g[sec].split('\n').forEach(l => {
                        if (!l.trim() && lines.length === 1) return;   // تجاهل السطر الفارغ في بداية القطعة
                        if (share && (/^const int buzzerPin\b/.test(l.trim()) || l.trim() === 'pinMode(buzzerPin, OUTPUT);')) return;   // الزمور معرّف مسبقاً
                        if (/^#include/.test(l.trim())) { if (!includes.some(i => i.t === l.trim())) includes.push({ t: l.trim(), c: arComment(l) }); return; }
                        if (sec === 'setup' && l.trim() === 'Serial.begin(9600);') { needSerial = true; return; }
                        const c = l.includes('//') ? '' : arComment(l);   // لا نكرر التعليق إذا كان السطر يحمل تعليقه
                        lines.push(fix(l) + (c ? '   // ' + c : ''));
                    });
                    out[sec].push(lines.join('\n'));
                });
            });
            if (!out.global.length) return { global: '// اختر قطعة أو أكثر من لوحة التحكم اليسرى', setup: '', loop: '' };
            const inc = includes.map(i => i.t + '   // ' + i.c).join('\n');
            return {
                global: (inc ? inc + '\n\n' : '') + out.global.join('\n\n'),
                setup: (needSerial ? '  Serial.begin(9600);   // تشغيل الاتصال التسلسلي (مرة واحدة فقط)\n\n' : '') + out.setup.join('\n\n'),
                loop: out.loop.join('\n\n')
            };
        }
        const MERGE_ICONS = { servo: '⚙️', ldr: '☀️', gas: '💨', dht: '🌡️', ultra: '📏', pir: '🚶', buzzer: '🚨', led: '💡', rgb: '🎨', button: '🔘', 'serial-input': '📥', 'pure-random': '🎲', keypad: '🔢' };
        const MERGE_FIELDS = {   // حقول المنافذ لكل قطعة: [اسم الحقل، هل يحتاج PWM؟]
            servo: [['pin', 0]], gas: [['pin', 2], ['buzzerPin', 0]], dht: [['pin', 0]], ultra: [['trig', 0], ['echo', 0]], pir: [['pin', 0]], buzzer: [['pin', 0]],
            keypad: [['r1', 0], ['r2', 0], ['r3', 0], ['r4', 0], ['c1', 0], ['c2', 0], ['c3', 0], ['c4', 0]],
            led: [['pin', 1]], rgb: [['redPin', 1], ['greenPin', 1], ['bluePin', 1]], button: [['btnPin', 0], ['ledPin', 0]], 'serial-input': [['pin', 0]]
        };
        const MERGE_MS = {   // زمن الانتظار التقريبي لكل قطعة داخل loop (بالملي ثانية)
            servo: s => 181 * (+s.delay || 0), ldr: s => +s.delay || 0, gas: s => +s.delay || 0, dht: s => +s.delay || 0, ultra: s => +s.delay || 0, pir: s => +s.delay || 0,
            buzzer: s => +s.delay || 0, led: s => 512 * (+s.delay || 0), rgb: s => 2 * (+s.delay || 0), button: () => 0, keypad: () => 0, 'serial-input': () => 0, 'pure-random': s => +s.delay || 0
        };
        stateMemory['merge'].bmode = 'tone';   // وضع الزمور: tone نغمات تلقائية / cmd أوامر نصية
        function mergeOn(id) {   // هل القطعة داخلة بالدمج فعلاً؟ (الزمور وضع واحد فقط)
            const m = stateMemory['merge'];
            if (id === 'buzzer') return !!m.sel.buzzer && m.bmode !== 'cmd';
            if (id === 'serial-input') return !!m.sel.buzzer && m.bmode === 'cmd';
            return !!m.sel[id];
        }
        function mergeEff(id) { return id === 'buzzer' && stateMemory['merge'].bmode === 'cmd' ? 'serial-input' : id; }   // القطعة الفعلية خلف بطاقة الزمور
        function mergeMode(m) { stateMemory['merge'].bmode = m; mergeRefresh(); }
        function mergeShares(id) { return false; }   // لم يعد هناك زمور مشترك: يدخل وضع واحد فقط
        function mergePins(p) { return mergeShares(p.id) ? [] : p.pins(p.st || stateMemory[p.id]); }   // منافذ القطعة (فارغة إذا تشارك زمور غيرها)
        function mergeWiresOf(id) { return mergeShares(id) ? { w: [], pw: [] } : MERGE_WIRES[id]; }   // أسلاك القطعة (فارغة إذا مشاركة)
        function mergePinMap() {   // خريطة المنافذ المستخدمة: المنفذ -> أسماء القطع
            const map = {};
            mergeInsts().forEach(p => mergePins(p).forEach(([n, v]) => {
                const k = String(v).trim().toUpperCase(); (map[k] = map[k] || []).push(p.id);
            }));
            return map;
        }
        function mergeRefresh() {   // إعادة رسم البطاقات والكود
            document.getElementById('dynamic-inputs').innerHTML = projectDatabase['merge'].buildControls();
            renderProjectCode();
            notifyPortConflicts(mergePinMap());
            saveStateMemory();
        }
        function mergeToggle(id, v) {
            stateMemory['merge'].sel[id] = v;
            mergeRefresh();
            if (v) notifyUser('تم تحديث مجموعة القطع المدمجة.', { type: 'success' });
        }
        function mergeAll(v) { MERGE_PARTS.forEach(p => stateMemory['merge'].sel[p.id] = v); mergeRefresh(); }
        function mergeFixPins() {   // حل تعارض المنافذ تلقائياً مع احترام أطراف PWM
            const PWM = ['3', '5', '6', '9', '10', '11'], DIG = ['2', '4', '7', '8', '12', '13', '3', '5', '6', '9', '10', '11', 'A1', 'A2', 'A3', 'A4', 'A5'], ANA = ['A1', 'A2', 'A3', 'A4', 'A5', 'A0'];
            const used = new Set(); let changed = 0;
            mergeInsts().forEach(p => {
                (mergeShares(p.id) ? [] : (MERGE_FIELDS[p.id] || [])).forEach(([f, pwm]) => {
                    const cur = String(p.st[f]).trim().toUpperCase();
                    if (used.has(cur)) {
                        const free = (pwm === 2 ? ANA : pwm ? PWM : DIG).find(x => !used.has(x));
                        if (free) { p.st[f] = free; changed++; }
                    }
                    used.add(String(p.st[f]).trim().toUpperCase());
                });
                mergePins(p).forEach(([n, v]) => used.add(String(v).trim().toUpperCase()));
            });
            showToast(changed ? '🛠️ تم تغيير ' + changed + ' منفذ لحل التعارض' : '✅ لا يوجد تعارض في المنافذ');
            mergeRefresh();
        }
        function mergeDownload() {   // تنزيل الكود كملف .ino جاهز لبرنامج Arduino IDE
            const blob = new Blob([mergeFullCode()], { type: 'text/plain;charset=utf-8' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'merged_parts.ino';
            document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            showToast('⬇️ تم تنزيل merged_parts.ino');
            notifyUser('اكتمل دمج القطع وتم تنزيل كود Arduino.', { type: 'success', web: true });
        }
        const MERGE_WIRES = {   // لكل قطعة: أسلاك الإشارة [الحقل، اسم الطرف في القطعة، النوع d/p/a] + أسلاك الطاقة [طرف القطعة، يتوصل بـ]
            servo: { w: [['pin', 'السلك البرتقالي (إشارة)', 'd']], pw: [['السلك الأحمر', '5V'], ['السلك البني', 'GND']] },
            ldr: { w: [['pin', 'الطرف الثاني', 'a']], pw: [['الطرف الأول', '5V'], ['مقاومة 10kΩ من نفس الطرف الثاني', 'GND']] },
            gas: { w: [['pin', 'طرف AO (الخرج التماثلي)', 'a'], ['buzzerPin', 'إشارة زمور الإنذار', 'd']], pw: [['طرف VCC', '5V'], ['طرف GND', 'GND'], ['الزمور (الطرف الآخر)', 'GND']] },
            dht: { w: [['pin', 'الطرف الأوسط DATA', 'd']], pw: [['الطرف الأيمن +', '5V'], ['الطرف الأيسر -', 'GND']] },
            ultra: { w: [['trig', 'طرف Trig', 'd'], ['echo', 'طرف Echo', 'd']], pw: [['طرف VCC', '5V'], ['طرف GND', 'GND']] },
            pir: { w: [['pin', 'طرف Signal (OUT)', 'd']], pw: [['طرف VCC', '5V'], ['طرف GND', 'GND']] },
            buzzer: { w: [['pin', 'الطرف الطويل (+)', 'd']], pw: [['الطرف القصير (-)', 'GND']] },
            led: { w: [['pin', 'الطرف الطويل (+) عبر مقاومة 220Ω', 'p']], pw: [['الطرف القصير (-)', 'GND']] },
            rgb: { w: [['redPin', 'طرف الأحمر R', 'p'], ['greenPin', 'طرف الأخضر G', 'p'], ['bluePin', 'طرف الأزرق B', 'p']], pw: [['الطرف الطويل المشترك', 'GND']] },
            button: { w: [['btnPin', 'الطرف الأول للزر', 'd'], ['ledPin', 'الطرف الطويل للمصباح (+) عبر مقاومة', 'd']], pw: [['الطرف الثاني للزر', 'GND'], ['الطرف القصير للمصباح', 'GND']] },
            'serial-input': { w: [['pin', 'الطرف الطويل للزمور (+)', 'd']], pw: [['الطرف القصير (-)', 'GND']] },
            keypad: { w: [['r1', 'طرف R1', 'd'], ['r2', 'طرف R2', 'd'], ['r3', 'طرف R3', 'd'], ['r4', 'طرف R4', 'd'], ['c1', 'طرف C1', 'd'], ['c2', 'طرف C2', 'd'], ['c3', 'طرف C3', 'd'], ['c4', 'طرف C4', 'd']], pw: [] },
            'pure-random': { w: [], pw: [] }
        };
        function mergeSetPin(id, f, v) { const [b, k] = id.split('#'); (+k > 1 ? mergeInstState(b, +k) : stateMemory[b])[f] = v; mergeRefresh(); }   // تغيير مكان سلك (النسخة تُعرف بـ id#k)
        function mergeStep(k, v) { (stateMemory['merge'].done = stateMemory['merge'].done || {})[k] = v; }   // تذكّر الخطوات المنجزة
        function mergeDiagram(sel) {   // بطاقات توصيل: صورة القطعة + جمل واضحة «طرف كذا في القطعة ← المنفذ كذا في الأردوينو»
            const colors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#a3a3a3'];
            const lists = { d: ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', 'A1', 'A2', 'A3', 'A4', 'A5'], p: ['3', '5', '6', '9', '10', '11'], a: ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'] };
            const all = []; sel.forEach(p => mergeWiresOf(p.id).w.forEach(([f, l, t]) => all.push({ p, f, pin: String((p.st || stateMemory[p.id])[f]).trim().toUpperCase() })));
            let k = 0;
            const cards = sel.map(p => {
                const W = mergeWiresOf(p.id), img = IMG[p.id] ? `<img src="${IMG[p.id]}" alt="${p.name} / ${p.id}">` : `<span class="mw-em">${MERGE_ICONS[p.id]}</span>`;
                const rows = W.w.map(([f, l, t]) => {
                    const cur = String((p.st || stateMemory[p.id])[f]).trim().toUpperCase(), col = colors[k++ % colors.length];
                    const opts = (lists[t].includes(cur) ? lists[t] : lists[t].concat(cur)).map(o => `<option value="${o}" ${o === cur ? 'selected' : ''}>${o}${all.some(x => !(x.p === p && x.f === f) && x.pin === o) ? ' ⚠️ مستخدم' : ''}</option>`).join('');
                    return `<div class="mw-row"><i style="background:${col}"></i><span>${l}</span><em>←</em><span>منفذ</span><select onchange="mergeSetPin('${p.key || p.id}','${f}',this.value)">${opts}</select><span>في الأردوينو</span></div>`;
                }).join('');
                const pw = W.pw.map(([a, b]) => `<div class="mw-row mw-pw"><i style="background:#64748b"></i><span>${a}</span><em>←</em><span>${b} في الأردوينو</span></div>`).join('') || '';
                return `<div class="mw-card">${img}<div class="mw-body"><b>${p.name}</b>${rows}${pw}${W.w.length || W.pw.length ? '' : `<div class="mw-row">${mergeShares(p.id) ? 'يستخدم نفس الزمور المتوصّل بالأعلى — لا يحتاج أي سلك إضافي.' : 'لا يحتاج أي سلك — برمجي فقط.'}</div>`}</div></div>`;
            }).join('');
            const done = stateMemory['merge'].done || {};
            const steps = [['gnd', 'وصّل كل أسلاك GND بخط GND واحد مشترك، وكل أسلاك 5V بخط 5V واحد.']].concat(all.map(w => [(w.p.key || w.p.id) + '.' + w.f, `${w.p.name}: وصّل «${MERGE_WIRES[w.p.id].w.find(x => x[0] === w.f)[1]}» بالمنفذ ${w.pin}.`]));
            const ol = steps.map(([k2, t]) => `<li style="margin:4px 0"><label style="cursor:pointer;${done[k2] ? 'text-decoration:line-through;opacity:.6' : ''}"><input type="checkbox" ${done[k2] ? 'checked' : ''} onchange="mergeStep('${k2}',this.checked);this.parentNode.style.textDecoration=this.checked?'line-through':'none'"> ${t}</label></li>`).join('');
            return `
                <div class="mw-wrap"><div style="font-weight:800;margin-bottom:4px">🔌 شو بيتوصّل بشو (غيّر المنفذ من القائمة وبيتحدث الكود فوراً)</div>${cards}
                <div style="font-weight:800;margin-top:10px">📋 خطوات التوصيل بالترتيب</div><ol style="padding-right:20px;margin-top:6px">${ol}</ol></div>`;
        }
        function mergeFullCode() {   // الكود الكامل مع تعليق عربي بجانب كل سطر، يُستخدم عند النسخ والمشاركة
            const c = mergeBuild();
            const wrap = (t) => t.split('\n').map(l => l && !l.includes('//') ? l : l).join('\n');
            return '/* كود مدمج من القطع المختارة */\n\n' + c.global + '\n\nvoid setup() {   // تعمل مرة واحدة عند التشغيل\n' + wrap(c.setup) + '\n}\n\nvoid loop() {   // تتكرر باستمرار\n' + wrap(c.loop) + '\n}';
        }
        projectDatabase['merge'] = {
            title: 'دمج القطع المختارة في كود أردوينو واحد',
            panelName: '🧩 دمج القطع',
            note: 'اختر القطع من اللوحة اليسرى وسيُجمع كودها في ملف واحد. القيم (المنافذ والتأخير) تؤخذ من صفحة كل قطعة.',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن التهيئة المدمج (داخل void setup)',
            loopTitle: '🔄 متن التكرار المدمج (داخل void loop)',
            wiring: () => {
                const sel = mergeInsts(), pinMap = {}, w = [];
                sel.forEach(p => mergePins(p).forEach(([n, v]) => { (pinMap[String(v).trim().toUpperCase()] = pinMap[String(v).trim().toUpperCase()] || []).push(n + (p.n > 1 ? ' #' + p.k : '')); }));
                Object.keys(pinMap).filter(k => pinMap[k].length > 1).forEach(k => w.push('⚠️ المنفذ ' + k + ' مشترك بين: ' + pinMap[k].join('، ') + ' — غيّره من صفحة القطعة.'));
                if (sel.length) w.unshift(mergeDiagram(sel));   // المخطط المفصّل
                if (sel.length) {   // إحصائية: عدد القطع والأسطر وزمن الدورة
                    const ms = sel.reduce((t, p) => t + MERGE_MS[p.id](p.st), 0);
                    w.unshift('📊 ' + sel.length + ' قطع · ' + mergeFullCode().split('\n').length + ' سطر · زمن دورة loop ≈ ' + (ms / 1000).toFixed(1) + ' ث');
                }
                if (sel.length > 1) w.push('ℹ️ كل قطعة تحتفظ بتأخيرها (delay)، فتُنفَّذ القطع بالتتابع داخل loop.');
                return w;
            },
            buildControls: () => {
                const map = mergePinMap(), bad = new Set();
                Object.values(map).forEach(v => { if (v.length > 1) v.forEach(x => bad.add(x)); });
                const cards = MERGE_PARTS.filter(p => !p.hidden).map(p => {
                    const on = stateMemory['merge'].sel[p.id], q = MERGE_PARTS.find(x => x.id === mergeEff(p.id)), pins = mergePins(q).map(x => x[1]).join(' · ') || 'بدون منفذ';
                    return `<div class="mp-wrap"><button class="mp-card ${on ? 'on' : ''} ${on && bad.has(q.id) ? 'bad' : ''}" onclick="mergeToggle('${p.id}', ${!on})">
                        <span class="mp-ic">${MERGE_ICONS[p.id]}</span><b>${p.id === 'buzzer' ? 'الزمور' : p.name}</b><small>${on && bad.has(q.id) ? '⚠️ ' : ''}${pins}</small></button>${mergeStepper(p.id, on)}</div>`;
                }).join('');
                return `
                <div class="mp-grid">${cards}</div>
                <div style="margin-top:8px;padding:8px;border:1px dashed var(--border);border-radius:10px;font-size:.8rem;${stateMemory['merge'].sel['buzzer'] ? '' : 'opacity:.5'}"><b>🚨 طريقة تشغيل الزمور:</b>
                    <label style="display:flex;gap:6px;align-items:center;cursor:pointer;margin-top:4px"><input type="radio" name="mp-bz" ${stateMemory['merge'].bmode !== 'cmd' ? 'checked' : ''} onchange="mergeMode('tone')"> 🔔 نغمات تلقائية</label>
                    <label style="display:flex;gap:6px;align-items:center;cursor:pointer;margin-top:4px"><input type="radio" name="mp-bz" ${stateMemory['merge'].bmode === 'cmd' ? 'checked' : ''} onchange="mergeMode('cmd')"> 📥 أوامر نصية من السيريال</label></div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">
                    <button class="panel-btn" onclick="mergeAll(true)">تحديد الكل</button>
                    <button class="panel-btn" onclick="mergeAll(false)">إلغاء الكل</button>
                    <button class="panel-btn" onclick="mergeFixPins()">🛠️ حل تعارض المنافذ</button>
                    <button class="panel-btn" onclick="mergeDownload()">⬇️ تنزيل .ino</button>
                </div>`;
            },
            generate: () => mergeBuild()
        };
    Object.assign(window,{MERGE_PARTS,MERGE_MAXQ,MERGE_LOCALS,MERGE_ICONS,MERGE_FIELDS,MERGE_MS,MERGE_WIRES,AR_NAMES,AR_RULES,mergeQty,mergeQtyOf,mergeUsedPins,mergeInstState,mergeInsts,mergeWith,mergeQtyStep,mergeStepper,arComment,mergeBuild,mergeOn,mergeEff,mergeMode,mergeShares,mergePins,mergeWiresOf,mergePinMap,mergeRefresh,mergeToggle,mergeAll,mergeFixPins,mergeDownload,mergeSetPin,mergeStep,mergeDiagram,mergeFullCode});
}
