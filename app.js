
        let currentProject = 'segment';
        let segType = 'anode';                       // نوع الشاشة: anode (أنود) أو cathode (كاثود) — الافتراضي أنود
        const isAnode = () => segType === 'anode';
        const CM = () => isAnode()
            ? { pin: 'A', rail: '5V', col: '#dc2626', type: 'Common Anode', ar: 'أنود مشترك' }
            : { pin: 'K', rail: 'GND', col: '#64748b', type: 'Common Cathode', ar: 'كاثود مشترك' };



        function setPanelState(side, closed) {
            const isRight = side === 'right';
            const panel = document.getElementById(isRight ? 'right-sidebar' : 'left-panel');
            const main = document.getElementById('main-content');
            const btn = document.getElementById(isRight ? 'toggle-right-btn' : 'toggle-left-btn');
            panel.classList.toggle('hidden-panel', closed);
            main.classList.toggle(isRight ? 'expand-right' : 'expand-left', closed);
            document.body.classList.toggle(side + '-closed', closed);
            btn.setAttribute('aria-expanded', String(!closed));
            try { localStorage.setItem('panel-' + side, closed ? 'closed' : 'open'); } catch (e) { }
        }

        function toggleLeftPanel() { setPanelState('left', !document.body.classList.contains('left-closed')); }
        function toggleRightPanel() { setPanelState('right', !document.body.classList.contains('right-closed')); }

        function restorePanels() {
            const narrow = window.innerWidth < 1100;
            ['left', 'right'].forEach(side => {
                let v = null;
                try { v = localStorage.getItem('panel-' + side); } catch (e) { }
                setPanelState(side, v ? v === 'closed' : narrow);
            });
        }


        function toggleTheme() {
            const body = document.body;
            const btn = document.getElementById('theme-btn');
            body.classList.toggle('dark-mode');
            btn.innerHTML = body.classList.contains('dark-mode') ? '☀️ تحويل للوضع العادي' : '🌙 تحويل للوضع الليلي';
            localStorage.setItem('theme', body.classList.contains('dark-mode') ? 'dark' : 'light');
        }

        function loadSavedTheme() {
            let theme = 'light';
            try { theme = localStorage.getItem('theme') === 'dark' ? 'dark' : 'light'; }
            catch (error) { console.warn('Unable to restore theme preference:', error); }
            document.body.classList.toggle('dark-mode', theme === 'dark');
            document.getElementById('theme-btn').innerHTML = theme === 'dark' ? '☀️ تحويل للوضع العادي' : '🌙 تحويل للوضع الليلي';
        }

        function buzzModeBar(cur) {   // التبديل بين وضعي الزمور داخل نفس الصفحة
            return `<div style="display:flex;gap:6px;margin-bottom:8px"><button class="panel-btn ${cur === 'buzzer' ? 'master' : ''}" onclick="switchProject('buzzer')">🔔 نغمات تلقائية</button><button class="panel-btn ${cur === 'serial-input' ? 'master' : ''}" onclick="switchProject('serial-input')">📥 أوامر نصية</button></div>`;
        }
        /* ---------- عدّاد موحّد (− رقم ＋) لكل أماكن "العدد" في الموقع ---------- */
        // dec / inc / set = نصوص JS تُنفَّذ عند الضغط (استخدم علامات اقتباس مفردة داخلها)
        function qStep(v, dec, inc, set, minV = 1) {
            v = Math.max(minV, parseInt(v) || minV);
            return `<span class="qs"><button type="button" aria-label="-" ${v <= minV ? 'disabled' : ''} onclick="${dec}">−</button>` +
                `<input type="number" min="${minV}" value="${v}" onchange="${set}"><button type="button" aria-label="+" onclick="${inc}">＋</button></span>`;
        }
        // Base project definitions are loaded from state.js.


        registerGasProject();
        initMergeSystem();
        initLinkSystem();

        // ===== الرسومات التفاعلية (صفحتان: 7-Segment ومسجل الإزاحة) =====
        const diagramProjects = ['segment', 'shift-reg'];
        let currentDiagram = 1;
        const SEGCOL = ['#f43f5e', '#f97316', '#eab308', '#16a34a', '#0ea5e9', '#6366f1', '#a855f7', '#64748b'];
        const SEGNAME = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'DP'];
        const QPIN = [15, 1, 2, 3, 4, 5, 6, 7];
        const COL_DATA = '#c026d3', COL_CLK = '#d97706', COL_LATCH = '#16a34a', COL_5V = '#dc2626', COL_GND = '#64748b', COL_CHAIN = '#2563eb';
        const RED = '#dc2626';

        const dgT = (x, y, t, a = 'middle', col = 'currentColor', ex = '') => `<text x="${x}" y="${y}" text-anchor="${a}" fill="${col}" ${ex}>${t}</text>`;
        const dgD = (x, y, col) => `<circle cx="${x}" cy="${y}" r="4" fill="${col}"/>`;
        const dgG = (t, d, inner, id = '') => `<g class="dg-g" ${id ? `data-id="${id}" ` : ''}data-t="${t}" data-d="${d}">${inner}</g>`;
        const dgLine = (x1, y1, x2, y2, col, w = 2) => `<line class="v" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="${w}"/>`;
        const dgBox = (x, y, w, h, t, d, ex = '', id = '') => dgG(t, d, `<rect class="v" x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="currentColor" fill-opacity="0.07" stroke="currentColor" stroke-width="2" ${ex}/>`, id);
        const dgPoly = (id, pts, col, t, d, w = 2) => {
            const ps = pts.map(q => q.join(',')).join(' ');
            return dgG(t, d, `<polyline class="v" points="${ps}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linejoin="round"/><polyline points="${ps}" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke"/>`, id);
        };
        const dgStub = (x1, x2, y) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="currentColor" stroke-width="2" opacity="0.6"/>`;
        const dgNm = (x, y, t, a, bold, col = 'currentColor') => dgT(x, y + 4, t, a, col, `font-size="11" ${bold ? 'font-weight="800"' : 'opacity="0.65"'}`);
        const dgSvg = (vb, minW, inner) => `<svg viewBox="${vb}" style="width:100%;min-width:${minW}px;height:auto;direction:ltr;color:var(--text-main);font-family:'Segoe UI',system-ui,sans-serif;font-size:13px">${inner}</svg>`;

        function dgPins() {
            const m = stateMemory['shift-reg'];
            const f = v => { v = String(v).trim(); return /^\d+$/.test(v) ? 'D' + v : v; };
            return { d: f(m.dataPin), l: f(m.latchPin), c: f(m.clockPin) };
        }
        function segStart() { const mx = segCount() > 2 ? 2 : segCount() === 2 ? 6 : 7; const v = parseInt(stateMemory['segment'].pinStart); return Math.min(mx, Math.max(2, isNaN(v) ? 2 : v)); }
        const REG_MAX = Infinity;   // بدون حد أقصى لعدد الشرائح
        const shiftCount = () => Math.min(REG_MAX, Math.max(1, parseInt(stateMemory['shift-reg'].count) || 1));
        const segCount = () => Math.max(1, parseInt(stateMemory['segment'].count) || 1);   // بدون حد أقصى
        const pinLabel = p => (p >= 14 && p <= 19) ? 'A' + (p - 14) : 'D' + p;   // بعد A5 نكمل D20, D21 ... (أردوينو ميغا)
        let currentChip = 0;

        // ---------- معلومات التلميحات (مسجل الإزاحة) ----------
        function dgPinInfo(name, p, k = 0, n = 1) {
            const chip = 'U' + (k + 2), tag = n > 1 ? ' (' + chip + ')' : '';
            const all = Array.from({ length: n }, (_, i) => 'U' + (i + 2)).join(' و ');
            switch (name) {
                case 'SER': return ['SER — الرجل 14' + tag, k === 0 ? 'من: الأردوينو ' + p.d + ' (Data)' : 'من: الرجل 9 (Q7S) في U' + (k + 1)];
                case 'SRCLK': return ['SRCLK — الرجل 11' + tag, 'من: الأردوينو ' + p.c + ' (Clock)' + (n > 1 ? '|مشترك بين: ' + all : '')];
                case 'RCLK': return ['RCLK — الرجل 12' + tag, 'من: الأردوينو ' + p.l + ' (Latch)' + (n > 1 ? '|مشترك بين: ' + all : '')];
                case 'OE': return ['OE — الرجل 13' + tag, 'إلى: GND'];
                case 'SRCLR': return ['SRCLR — الرجل 10' + tag, 'إلى: 5V'];
                case 'VCC': return ['VCC — الرجل 16' + tag, 'إلى: 5V'];
                case 'GND': return ['GND — الرجل 8' + tag, 'إلى: GND'];
                case 'Q7S': return k < n - 1 ? ['Q7S — الرجل 9' + tag, 'إلى: الرجل 14 (SER) في U' + (k + 3)] : ['Q7S — الرجل 9' + tag, '❌ غير موصول'];
            }
            return [name, ''];
        }
        function dgSegInfo(i, k = 0, n = 1) {
            if (i === 7) return ['Q7 (الرجل 7) والدبوس P', '❌ غير موصولين'];
            return ['Q' + i + ' ⟶ ' + SEGNAME[i] + (n > 1 ? ' (DIGIT' + (k + 1) + ')' : ''), 'من: الرجل ' + QPIN[i] + ' (Q' + i + ') في U' + (k + 2) + '|إلى: السيجمنت ' + SEGNAME[i] + ' في DIGIT' + (k + 1) + '|مباشرة بدون مقاومة'];
        }

        // ================= مسجل الإزاحة: مخطط مطابق لـ Tinkercad =================
        function diagramShift() {
            const gid = dgG, poly = dgPoly, stub = dgStub, nm = dgNm;
            let s = '';
            s += poly('5v', [[246, 97], [886, 97]], COL_5V, 'خط 5V', 'من: رجل 5V في الأردوينو|إلى: VCC وSRCLR في U2' + (isAnode() ? ' وطرف R1' : ''), 3);
            (isAnode() ? [246, 450, 558, 573, 838] : [246, 558, 573, 838]).forEach(x => s += dgD(x, 97, COL_5V));
            s += `<polyline points="550,80 558,66 566,80" fill="none" stroke="${COL_5V}" stroke-width="2"/>` + dgT(558, 56, 'U1_5V', 'middle', COL_5V, 'font-weight="700"');
            s += poly('gndrail', [[isAnode() ? 589 : 450, 487], [935, 487]], COL_GND, 'خط GND', 'يجمع: GND الأردوينو وOE وGND في U2' + (isAnode() ? '' : ' وطرف R1'), 3);
            [589, 683, 855].forEach(x => s += dgD(x, 487, COL_GND));
            s += `<polyline points="675,500 683,514 691,500" fill="none" stroke="${COL_GND}" stroke-width="2"/>` + dgT(683, 534, 'U1_GND', 'middle', COL_GND, 'font-weight="700"');
            s += dgBox(620, 148, 145, 266, 'Arduino UNO (U1)', 'المستعمل: 5V وGND وD11 وD12 وD13|باقي الأرجل ❌') + dgT(692, 140, 'U1 · Arduino UNO');
            const L = [['VIN', 158], ['5V', 174], ['3.3V', 190], ['AREF', 220], ['IOREF', 236], ['RES', 252], ['A0', 284], ['A1', 299], ['A2', 315], ['A3', 330], ['A4', 346], ['A5', 361], ['GND', 393]];
            const R = [['RX', 158], ['TX', 174], ['D2', 190], ['D3', 205], ['D4', 220], ['D5', 236], ['D6', 252], ['D7', 268], ['D8', 284], ['D9', 299], ['D10', 315], ['D11', 330], ['D12', 346], ['D13', 361], ['SDA', 377], ['SCL', 393]];
            L.forEach(([n, y]) => { s += stub(602, 620, y) + nm(628, y, n, 'start', n === '5V' || n === 'GND'); });
            R.forEach(([n, y]) => { s += stub(765, 782, y) + nm(757, y, n, 'end', n === 'D11' || n === 'D12' || n === 'D13'); });
            s += poly('ard5v', [[573, 97], [573, 174], [620, 174]], COL_5V, '5V ⟶ خط 5V', 'من: رجل 5V في الأردوينو|إلى: خط 5V');
            s += poly('ardgnd', [[620, 393], [589, 393], [589, 487]], COL_GND, 'GND ⟶ خط GND', 'من: رجل GND في الأردوينو|إلى: خط GND');
            // U2
            s += dgBox(964, 222, 126, 171, 'U2 · 74HC595', 'تقود الشاشة DIGIT1') + dgT(1027, 214, 'U2');
            const U2L = [['VCC', 237], ['OE', 268], ['RCLK', 284], ['SRCLR', 315], ['SRCLK', 331], ['SER', 347], ['GND', 378]];
            U2L.forEach(([n, y]) => { s += stub(946, 964, y) + nm(972, y, n, 'start', true); });
            for (let i = 0; i < 7; i++) { const y = 237 + 15.7 * i; s += stub(1090, 1108, y) + nm(1082, y, 'Q' + i, 'end', true); }
            s += gid('Q7 (الرجل 7)', '❌ غير موصول', stub(1090, 1108, 346.9) + nm(1082, 346.9, 'Q7 ✕', 'end', true, RED), 'q7');
            s += gid('Q7S (الرجل 9)', '❌ غير موصول', stub(1090, 1108, 378) + nm(1082, 378, 'Q7S ✕', 'end', true, RED), 'q7s');
            const p = dgPins();
            s += poly('d11', [[782, 330], [808, 330], [808, 340], [918, 340], [918, 347], [964, 347]], COL_DATA, 'D11 ⟶ SER (14)', 'من: Arduino D11|إلى: SER في U2', 3);
            s += poly('d12', [[782, 346], [870, 346], [870, 284], [964, 284]], COL_LATCH, 'D12 ⟶ RCLK (12)', 'من: Arduino D12|إلى: RCLK في U2', 3);
            s += poly('d13', [[782, 361], [930, 361], [930, 331], [964, 331]], COL_CLK, 'D13 ⟶ SRCLK (11)', 'من: Arduino D13|إلى: SRCLK في U2', 3);
            s += poly('vcc', [[964, 237], [838, 237], [838, 97]], COL_5V, 'VCC (16) ⟵ 5V', 'U2 VCC إلى خط 5V', 3);
            s += poly('srclr', [[964, 315], [886, 315], [886, 97]], COL_5V, 'SRCLR (10) ⟵ 5V', 'U2 SRCLR إلى خط 5V', 3);
            s += poly('oe', [[964, 268], [855, 268], [855, 487]], COL_GND, 'OE (13) ⟶ GND', 'U2 OE إلى خط GND', 3);
            s += poly('gnd', [[964, 378], [935, 378], [935, 487]], COL_GND, 'GND (8) ⟶ GND', 'U2 GND إلى خط GND', 3);
            // DIGIT1
            s += dgBox(1340, 255, 60, 93, 'DIGIT1', CM().type + '|a-g من U2|' + CM().pin + ' إلى R1 ثم ' + CM().rail + '|P و' + CM().pin + ' الثاني ❌') + dgT(1370, 247, 'DIGIT1');
            ['a', 'b', 'c', 'd', 'e'].forEach((n, i) => { const y = 263 + 16 * i; s += stub(1322, 1340, y) + nm(1348, y, n, 'start', true); });
            [['f', 263], ['g', 279], [CM().pin, 311]].forEach(([n, y]) => { s += stub(1400, 1418, y) + nm(1392, y, n, 'end', true); });
            s += gid('الدبوس P', '❌ غير موصول', stub(1400, 1418, 295) + nm(1392, 295, 'P ✕', 'end', true, RED), 'p');
            s += gid('الدبوس ' + CM().pin + ' الثاني', '❌ غير موصول', stub(1400, 1418, 327) + nm(1392, 327, CM().pin + ' ✕', 'end', true, RED), 'k2');
            const segPts = [
                [[1090, 237], [1213, 237], [1213, 263], [1340, 263]],
                [[1090, 252.7], [1197, 252.7], [1197, 279], [1340, 279]],
                [[1090, 268.4], [1181, 268.4], [1181, 295], [1340, 295]],
                [[1090, 284.1], [1165, 284.1], [1165, 311], [1340, 311]],
                [[1090, 299.8], [1149, 299.8], [1149, 327], [1340, 327]],
                [[1090, 315.5], [1137, 315.5], [1137, 440], [1465, 440], [1465, 263], [1400, 263]],
                [[1090, 331.2], [1121, 331.2], [1121, 455], [1447, 455], [1447, 279], [1400, 279]]
            ];
            segPts.forEach((pts, i) => { const [t, d] = dgSegInfo(i); s += poly('q' + i, pts, SEGCOL[i], t, d, 2); });
            s += poly('k', [[1400, 311], [1432, 311], [1432, 470], [542, 470], [542, 300], [512, 300]], CM().col, CM().pin + ' ⟶ R1', 'من: الدبوس ' + CM().pin + '|إلى: R1 (1k)', 3);
            s += dgG('مقاومة R1 (1k)', 'بين ' + CM().pin + ' وخط ' + CM().rail, `<rect class="v" x="480" y="291" width="32" height="18" fill="var(--bg-card)" stroke="currentColor" stroke-width="2"/>`) + dgT(496, 286, 'R1', 'middle') + dgT(496, 324, '1k', 'middle', 'currentColor', 'font-size="11"');
            s += poly('r1gnd', [[480, 300], [450, 300], [450, isAnode() ? 97 : 487]], CM().col, 'R1 ⟶ ' + CM().rail, 'من: طرف R1|إلى: خط ' + CM().rail, 3);
            // U3 + DIGIT2 (غير مستعملتين)
            let u = dgBox(278, 222, 127, 171, 'U3 (غير مستخدمة)', '❌ لا توصّل شيئاً') + dgT(341, 214, 'U3');
            U2L.forEach(([n, y]) => { u += stub(260, 278, y) + nm(286, y, n, 'start', false); });
            for (let i = 0; i < 8; i++) { const y = 237 + 15.7 * i; u += stub(405, 423, y) + nm(397, y, 'Q' + i, 'end', false); }
            u += stub(405, 423, 378) + nm(397, 378, 'Q7S', 'end', false);
            u += dgPoly('u3vcc', [[278, 237], [231, 237], [231, 97], [246, 97]], COL_5V, 'U3 VCC ⟵ 5V', 'في المخطط فقط', 3);
            u += dgPoly('u3srclr', [[278, 315], [248, 315], [248, 97]], COL_5V, 'U3 SRCLR ⟵ 5V', 'في المخطط فقط', 3);
            u += dgBox(120, 255, 60, 93, 'DIGIT2 (غير مستخدمة)', '❌ لا توصّل شيئاً') + dgT(150, 247, 'DIGIT2');
            s += `<g opacity="0.45">${u}</g>` + dgT(341, 420, 'غير مستخدمة ❌', 'middle', 'currentColor', 'font-size="12" opacity="0.7"') + dgT(150, 372, 'غير مستخدمة ❌', 'middle', 'currentColor', 'font-size="12" opacity="0.7"');
            return dgSvg('100 30 1400 520', 1000, s);
        }

        // ================= مسجل الإزاحة: عدة شرائح (2 أو 3) =================
        function diagramShiftMulti() {
            const n = shiftCount(), p = dgPins(), last = (n - 1) * 270, pos = Array.from({ length: n }, (_, i) => ['آحاد', 'عشرات', 'مئات', 'آلاف', 'عشرات الآلاف', 'مئات الآلاف'][i] || 'خانة ' + (i + 1)).reverse();
            let s = '';
            s += dgBox(5, 55, 100, 110, 'Arduino UNO (U1)', 'يرسل 3 إشارات فقط: Data وClock وLatch') + dgT(55, 40, 'Arduino UNO');
            s += dgPoly('d11', [[105, 80], [250, 80]], COL_DATA, p.d + ' ⟶ SER (14)', 'من: Arduino ' + p.d + '|إلى: SER في U2 فقط', 3) + dgT(98, 84, p.d, 'end') + dgT(165, 73, 'DATA', 'start', COL_DATA, 'font-size="11"');
            s += dgPoly('d13', [[105, 105], [250, 105]], COL_CLK, p.c + ' ⟶ SRCLK (11)', 'من: Arduino ' + p.c + '|إلى: SRCLK في كل الشرائح', 3) + dgT(98, 109, p.c, 'end') + dgT(165, 98, 'CLOCK', 'start', COL_CLK, 'font-size="11"');
            s += dgPoly('d12', [[105, 130], [250, 130]], COL_LATCH, p.l + ' ⟶ RCLK (12)', 'من: Arduino ' + p.l + '|إلى: RCLK في كل الشرائح', 3) + dgT(98, 134, p.l, 'end') + dgT(165, 123, 'LATCH', 'start', COL_LATCH, 'font-size="11"');
            s += dgPoly('d13', [[125, 105], [125, last + 105]], COL_CLK, 'خط Clock المشترك', 'يوزّع ' + p.c + ' على كل الشرائح', 3) + dgD(125, 105, COL_CLK);
            s += dgPoly('d12', [[145, 130], [145, last + 130]], COL_LATCH, 'خط Latch المشترك', 'يوزّع ' + p.l + ' على كل الشرائح', 3) + dgD(145, 130, COL_LATCH);
            const pinRows = [['SER', 14, 80], ['SRCLK', 11, 105], ['RCLK', 12, 130], ['OE', 13, 155], ['SRCLR', 10, 180], ['VCC', 16, 205], ['GND', 8, 230]];
            for (let k = 0; k < n; k++) {
                const oy = k * 270, chip = 'U' + (k + 2);
                if (k > 0) {
                    s += dgPoly('d13', [[125, oy + 105], [250, oy + 105]], COL_CLK, 'Clock ⟶ ' + chip, 'فرع إلى SRCLK في ' + chip, 3) + dgD(125, oy + 105, COL_CLK);
                    s += dgPoly('d12', [[145, oy + 130], [250, oy + 130]], COL_LATCH, 'Latch ⟶ ' + chip, 'فرع إلى RCLK في ' + chip, 3) + dgD(145, oy + 130, COL_LATCH);
                }
                s += dgBox(250, oy + 50, 120, 200, chip + ' · 74HC595', 'يقود DIGIT' + (k + 1) + ' (خانة ال' + pos[k] + ')') + dgT(310, oy + 42, chip + ' · 74HC595');
                pinRows.forEach(([nm, pn, y]) => {
                    const [t, d] = dgPinInfo(nm, p, k, n);
                    s += dgG(t, d, `<rect x="252" y="${oy + y - 9}" width="64" height="18" fill="transparent"/>` + dgT(256, oy + y + 4, nm + ' ' + pn, 'start', 'currentColor', 'font-size="11"'));
                    const lid = nm.toLowerCase() + '_' + k;
                    if (nm === 'OE' || nm === 'GND') s += dgPoly(lid, [[232, oy + y], [250, oy + y]], COL_GND, t, d, 3) + dgT(228, oy + y + 4, 'GND', 'end', COL_GND);
                    if (nm === 'SRCLR' || nm === 'VCC') s += dgPoly(lid, [[232, oy + y], [250, oy + y]], COL_5V, t, d, 3) + dgT(228, oy + y + 4, '5V', 'end', COL_5V);
                });
                for (let i = 0; i < 8; i++) {
                    const y = oy + 75 + 22 * i;
                    s += dgT(364, y + 4, 'Q' + i + ' (' + QPIN[i] + ')', 'end', 'currentColor', 'font-size="11"');
                    if (i < 7) {
                        const [t, d] = dgSegInfo(i, k, n);
                        s += dgPoly('q' + i + '_' + k, [[370, y], [560, y]], SEGCOL[i], t, d, 2) + dgT(566, y + 4, SEGNAME[i], 'start', SEGCOL[i], 'font-weight="700"');
                    } else {
                        s += dgG('Q7 (الرجل 7)', '❌ غير موصول', dgStub(370, 400, y) + dgT(406, y + 4, '✕', 'start', RED, 'font-weight="800"'), 'q7_' + k) + dgG('الدبوس P', '❌ غير موصول', dgT(566, y + 4, 'P ✕', 'start', RED, 'font-size="11" font-weight="800"'), 'p_' + k);
                    }
                }
                s += dgBox(560, oy + 50, 100, 200, 'DIGIT' + (k + 1) + ' (' + pos[k] + ')', CM().type + '|a-g من ' + chip + '|' + CM().pin + ' إلى R' + (k + 1) + ' ثم ' + CM().rail) + dgT(610, oy + 42, 'DIGIT' + (k + 1) + ' (' + pos[k] + ')');
                s += dgPoly('k_' + k, [[610, oy + 250], [610, oy + 262]], CM().col, 'الدبوس ' + CM().pin + ' (DIGIT' + (k + 1) + ')', 'إلى: المقاومة R' + (k + 1) + ' (1k) ثم ' + CM().rail, 3);
                s += dgG('مقاومة R' + (k + 1) + ' (1k)', 'بين ' + CM().pin + ' و' + CM().rail, `<rect class="v" x="600" y="${oy + 262}" width="20" height="28" fill="var(--bg-card)" stroke="currentColor" stroke-width="2"/>`) + dgT(630, oy + 280, 'R' + (k + 1) + ' 1k', 'start', 'currentColor', 'font-size="11"');
                s += dgPoly('kgnd_' + k, [[610, oy + 290], [610, oy + 303]], CM().col, 'R' + (k + 1) + ' ⟶ ' + CM().rail, 'من: طرف R' + (k + 1) + '|إلى: ' + CM().rail, 3);
                s += dgT(590, oy + 244, CM().pin, 'end') + dgT(610, oy + 317, CM().rail, 'middle', CM().col);
                if (k < n - 1) {
                    const pts = [[310, oy + 250], [310, oy + 262], [235, oy + 262], [235, oy + 350], [250, oy + 350]];
                    s += dgPoly('chain_' + k, pts, COL_CHAIN, 'Q7S ' + chip + ' ⟶ SER U' + (k + 3), 'من: الرجل 9 (Q7S) في ' + chip + '|إلى: الرجل 14 (SER) في U' + (k + 3), 3);
                    s += dgT(300, oy + 278, 'Q7S (9)', 'end') + dgT(318, oy + 278, '→ SER (14) U' + (k + 3), 'start', COL_CHAIN);
                } else {
                    s += dgG('Q7S (الرجل 9)', '❌ غير موصول', dgT(300, oy + 266, 'Q7S (9) ✕', 'end', RED, 'font-size="11" font-weight="800"'), 'q7s_' + k);
                }
            }
            return dgSvg('0 20 800 ' + (320 + 270 * (n - 1)), 700, s);
        }

        // ================= مسجل الإزاحة: أرجل الشريحة (صف علوي + صف سفلي) =================
        function diagramShiftClose() {
            const p = dgPins(), n = shiftCount(), k = Math.min(currentChip, n - 1), chip = 'U' + (k + 2);
            const idf = b => n === 1 ? b : b + '_' + k;
            const X = i => 150 + 100 * i;
            let s = dgT(500, 40, '74HC595 ' + (n > 1 ? chip + ' ' : '') + '— منظر علوي (الشق يسار)', 'middle', 'currentColor', 'font-weight="700"');
            s += dgBox(100, 210, 800, 120, '74HC595 (' + chip + ')', 'صف علوي: الأرجل 16 إلى 9|صف سفلي: الأرجل 1 إلى 8') + `<path d="M100 258 a12 12 0 0 1 0 24" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="120" cy="316" r="4" fill="currentColor"/>` + dgT(500, 278, '74HC595', 'middle', 'currentColor', 'font-size="22" font-weight="800" opacity="0.35"');
            const serT = k === 0 ? p.d : 'Q7S ' + 'U' + (k + 1), q7sT = k < n - 1 ? 'SER U' + (k + 3) : '❌';
            const top = [[16, 'VCC', '5V', COL_5V, idf('vcc'), dgPinInfo('VCC', p, k, n)], [15, 'Q0', 'a', SEGCOL[0], idf('q0'), dgSegInfo(0, k, n)], [14, 'SER', serT, COL_DATA, k === 0 ? 'd11' : 'chain_' + (k - 1), dgPinInfo('SER', p, k, n)], [13, 'OE', 'GND', COL_GND, idf('oe'), dgPinInfo('OE', p, k, n)],
            [12, 'RCLK', p.l, COL_LATCH, 'd12', dgPinInfo('RCLK', p, k, n)], [11, 'SRCLK', p.c, COL_CLK, 'd13', dgPinInfo('SRCLK', p, k, n)], [10, 'SRCLR', '5V', COL_5V, idf('srclr'), dgPinInfo('SRCLR', p, k, n)], [9, 'Q7S', q7sT, k < n - 1 ? COL_CHAIN : RED, k < n - 1 ? 'chain_' + k : idf('q7s'), dgPinInfo('Q7S', p, k, n)]];
            const bot = [1, 2, 3, 4, 5, 6].map(i => [i, 'Q' + i, SEGNAME[i], SEGCOL[i], idf('q' + i), dgSegInfo(i, k, n)]).concat([[7, 'Q7', '❌', RED, idf('q7'), dgSegInfo(7, k, n)], [8, 'GND', 'GND', COL_GND, idf('gnd'), dgPinInfo('GND', p, k, n)]]);
            const draw = (arr, isTop) => arr.forEach(([num, nm, tg, col, id, [t, d]], i) => {
                const x = X(i), yb = isTop ? 210 : 330, dir = isTop ? -1 : 1, ye = yb + dir * 70;
                s += dgG(t, d,
                    `<rect x="${x - 45}" y="${isTop ? 90 : 320}" width="90" height="${isTop ? 130 : 140}" fill="transparent"/>` +
                    dgLine(x, yb, x, ye, col, 4) + `<line x1="${x}" y1="${yb}" x2="${x}" y2="${ye}" stroke="transparent" stroke-width="16" pointer-events="stroke"/>` + dgD(x, ye, col) +
                    `<circle cx="${x}" cy="${yb + dir * 20}" r="11" fill="var(--accent)"/>` + dgT(x, yb + dir * 20 + 4, String(num), 'middle', '#fff', 'font-size="12" font-weight="800"') +
                    dgT(x, isTop ? ye - 10 : ye + 22, nm, 'middle', 'currentColor', 'font-size="12" opacity="0.8"') +
                    dgT(x, isTop ? ye - 32 : ye + 46, tg, 'middle', col, 'font-size="17" font-weight="800"'), id);
            });
            draw(top, true); draw(bot, false);
            return dgSvg('0 20 1000 440', 760, s);
        }

        // ================= 7-Segment مباشر: المخطط (شاشة أو شاشتان) =================
        function diagramSeg() {
            const n = segCount(), s0 = segStart(), idk = (b, k) => n === 1 ? b : b + '_' + k;
            const yOf = q => 168 + 16 * q;
            const GY = 540;
            const lastPin = Math.max(19, s0 + 7 * n - 1), boxH = Math.max(360, yOf(lastPin) + 30 - 150);   // الصندوق يكبر مع عدد المنافذ
            const stepX = Math.min(24, 300 / (7 * n));                                                  // تقارب الأسلاك العمودية عند العدد الكبير
            let s = '';
            s += dgBox(60, 150, 140, boxH, n > 2 ? 'Arduino (Mega) (U1)' : 'Arduino UNO (U1)', 'المستعمل: ' + pinLabel(s0) + ' إلى ' + pinLabel(s0 + 7 * n - 1) + ' و' + CM().rail) + dgT(130, 140, 'U1 · Arduino UNO');
            s += dgStub(200, 218, 168) + dgNm(192, 168, 'RX', 'end', false) + dgStub(200, 218, 184) + dgNm(192, 184, 'TX', 'end', false);
            for (let q = 2; q <= lastPin; q++) { const used = q >= s0 && q < s0 + 7 * n; s += dgStub(200, 218, yOf(q)) + dgNm(192, yOf(q), pinLabel(q), 'end', used); }
            s += dgStub(42, 60, 500) + dgNm(68, 500, CM().rail, 'start', true, CM().col);
            for (let k = 0; k < n; k++) {
                const DY = k * 300, nm = n > 1 ? 'DIGIT' + (k + 1) : 'DIGIT';
                s += dgBox(700, 232 + DY, 60, 100, nm + ' (7-Segment)', CM().type + '|a-g من المقاومات|' + CM().pin + ' إلى ' + CM().rail + '|P و' + CM().pin + ' الثاني ❌') + dgT(730, 224 + DY, nm);
                ['a', 'b', 'c', 'd', 'e'].forEach((l, i) => { const y = 250 + 16 * i + DY; s += dgStub(682, 700, y) + dgNm(708, y, l, 'start', true); });
                [['f', 250], ['g', 266], [CM().pin, 298]].forEach(([l, y]) => { s += dgStub(760, 778, y + DY) + dgNm(752, y + DY, l, 'end', true); });
                s += dgG('الدبوس P', '❌ غير موصول', dgStub(760, 778, 282 + DY) + dgNm(752, 282 + DY, 'P ✕', 'end', true, RED), idk('p', k));
                s += dgG('الدبوس ' + CM().pin + ' الثاني', '❌ غير موصول', dgStub(760, 778, 314 + DY) + dgNm(752, 314 + DY, CM().pin + ' ✕', 'end', true, RED), idk('k2', k));
                for (let i = 0; i < 7; i++) {
                    const j = 7 * k + i, y0 = yOf(s0 + j), xv = 620 - stepX * j;
                    let pts;
                    if (i < 5) { const yd = 250 + 16 * i + DY; pts = [[218, y0], [xv, y0], [xv, yd], [682, yd]]; }
                    else if (i === 5) pts = [[218, y0], [xv, y0], [xv, 475 + DY], [880, 475 + DY], [880, 250 + DY], [778, 250 + DY]];
                    else pts = [[218, y0], [xv, y0], [xv, 490 + DY], [860, 490 + DY], [860, 266 + DY], [778, 266 + DY]];
                    s += dgPoly('w' + j, pts, SEGCOL[i], pinLabel(s0 + j) + ' ⟶ R' + (j + 1) + ' ⟶ ' + SEGNAME[i] + (n > 1 ? ' (' + nm + ')' : ''), 'من: Arduino ' + pinLabel(s0 + j) + '|عبر: مقاومة 220Ω|إلى: السيجمنت ' + SEGNAME[i], 2);
                }
                if (k === 0) s += dgPoly(idk('k', 0), [[778, 298], [840, 298], [840, GY]], CM().col, CM().pin + ' ⟶ ' + CM().rail, 'من: الدبوس ' + CM().pin + '|إلى: خط ' + CM().rail, 3);
                else {
                    s += dgPoly(idk('k', k), [[778, 298 + DY], [840, 298 + DY], [840, 340 + DY]], CM().col, CM().pin + ' ⟶ ' + CM().rail + ' (' + nm + ')', 'من: الدبوس ' + CM().pin + '|إلى: ' + CM().rail, 3);
                    s += isAnode()
                        ? dgT(840, 366 + DY, '5V', 'middle', COL_5V, 'font-weight="700"') + dgLine(840, 340 + DY, 840, 350 + DY, COL_5V, 3)
                        : `<polyline points="832,${352 + DY} 840,${366 + DY} 848,${352 + DY}" fill="none" stroke="${COL_GND}" stroke-width="2"/>` + dgT(840, 386 + DY, 'GND', 'middle', COL_GND, 'font-weight="700"') + dgLine(840, 340 + DY, 840, 352 + DY, COL_GND, 3);
                }
            }
            for (let j = 0; j < 7 * n; j++) {
                const y0 = yOf(s0 + j);
                s += dgG('مقاومة R' + (j + 1) + ' (220Ω)', 'تحمي السيجمنت ' + SEGNAME[j % 7], `<rect class="v" x="232" y="${y0 - 7}" width="54" height="14" rx="3" fill="var(--bg-card)" stroke="currentColor" stroke-width="1.5"/>`) + dgT(259, y0 + 3.5, 'R' + (j + 1) + ' 220Ω', 'middle', 'currentColor', 'font-size="9"');
            }
            s += dgPoly('gnd', [[42, 500], [30, 500], [30, GY], [840, GY]], CM().col, CM().rail + ' ⟶ ' + CM().pin, 'من: رجل ' + CM().rail + ' في الأردوينو|إلى: الدبوس ' + CM().pin, 3);
            s += dgD(840, GY, CM().col) + dgD(435, GY, CM().col) + (isAnode()
                ? dgT(435, GY + 30, '5V', 'middle', COL_5V, 'font-weight="700"')
                : `<polyline points="427,${GY + 12} 435,${GY + 26} 443,${GY + 12}" fill="none" stroke="${COL_GND}" stroke-width="2"/>` + dgT(435, GY + 46, 'GND', 'middle', COL_GND, 'font-weight="700"'));
            return dgSvg('10 110 900 ' + Math.max(470 + 300 * (n - 1), boxH + 60), 800, s);
        }

        // ================= 7-Segment مباشر: الأرجل (صف علوي + صف سفلي) =================
        function diagramSegClose() {
            const n = segCount(), s0 = segStart(), k = Math.min(currentChip, n - 1);
            const idk = (b) => n === 1 ? b : b + '_' + k;
            const X = i => 300 + 100 * i;
            let s = dgT(500, 100, '7-Segment' + (n > 1 ? ' DIGIT' + (k + 1) : '') + (isAnode() ? ' (5161BS) — منظر علوي' : ' (5161AS) — منظر علوي'), 'middle', 'currentColor', 'font-weight="700"');
            s += dgBox(250, 230, 500, 100, '7-Segment', 'صف علوي: الأرجل 10 إلى 6|صف سفلي: الأرجل 1 إلى 5');
            const geo = [[10, 2, 40, 8], [50, 10, 8, 35], [50, 55, 8, 35], [10, 90, 40, 8], [2, 55, 8, 35], [2, 10, 8, 35], [10, 46, 40, 8]];
            const kk = 0.8, ox = 476, oy = 240;
            geo.forEach((g, i) => { const j = 7 * k + i; s += dgG(SEGNAME[i] + ' ⟵ ' + pinLabel(s0 + j), 'عبر: مقاومة R' + (j + 1) + ' (220Ω)', `<rect class="v" x="${ox + g[0] * kk}" y="${oy + g[1] * kk}" width="${g[2] * kk}" height="${g[3] * kk}" rx="2" fill="${SEGCOL[i]}" fill-opacity="1"/>`, 'w' + j); });
            s += dgT(ox + 64 * kk + 6, oy + 96 * kk + 4, '✕', 'middle', RED, 'font-size="12" font-weight="800"');
            const segPin = i => { const j = 7 * k + i; return [pinLabel(s0 + j), SEGCOL[i], 'w' + j, [pinLabel(s0 + j) + ' ⟶ R' + (j + 1) + ' ⟶ ' + SEGNAME[i], 'من: Arduino ' + pinLabel(s0 + j) + '|عبر: مقاومة 220Ω|إلى: السيجمنت ' + SEGNAME[i]]]; };
            const top = [[10, 'g', ...segPin(6)], [9, 'f', ...segPin(5)], [8, CM().pin, '❌', RED, idk('k2'), ['الدبوس ' + CM().pin + ' الثاني', '❌ غير موصول']], [7, 'a', ...segPin(0)], [6, 'b', ...segPin(1)]];
            const bot = [[1, 'e', ...segPin(4)], [2, 'd', ...segPin(3)], [3, CM().pin, CM().rail, CM().col, idk('k'), ['الدبوس ' + CM().pin, 'إلى: ' + CM().rail + ' (' + CM().type + ')']], [4, 'c', ...segPin(2)], [5, 'P', '❌', RED, idk('p'), ['الدبوس P (النقطة)', '❌ غير موصول']]];
            const draw = (arr, isTop) => arr.forEach(([num, nm, tg, col, id, [t, d]], i) => {
                const x = X(i), yb = isTop ? 230 : 330, dir = isTop ? -1 : 1, ye = yb + dir * 70;
                s += dgG(t, d,
                    `<rect x="${x - 45}" y="${isTop ? 110 : 320}" width="90" height="${isTop ? 130 : 140}" fill="transparent"/>` +
                    dgLine(x, yb, x, ye, col, 4) + `<line x1="${x}" y1="${yb}" x2="${x}" y2="${ye}" stroke="transparent" stroke-width="16" pointer-events="stroke"/>` + dgD(x, ye, col) +
                    `<circle cx="${x}" cy="${yb + dir * 20}" r="11" fill="var(--accent)"/>` + dgT(x, yb + dir * 20 + 4, String(num), 'middle', '#fff', 'font-size="12" font-weight="800"') +
                    dgT(x, isTop ? ye - 10 : ye + 22, nm, 'middle', 'currentColor', 'font-size="12" opacity="0.8"') +
                    dgT(x, isTop ? ye - 32 : ye + 46, tg, 'middle', col, 'font-size="17" font-weight="800"'), id);
            });
            draw(top, true); draw(bot, false);
            return dgSvg('150 80 700 400', 640, s);
        }

        // ================= كود الأردوينو لعدة خانات (شرائح أو شاشات) =================
        // ============================================================
        //  جدول الأنماط: كل رقم/حرف = السيجمنتات المضاءة (a..g)
        // ============================================================
        const SEG_TABLE = [
            ['0', 'abcdef'], ['1', 'bc'], ['2', 'abdeg'], ['3', 'abcdg'], ['4', 'bcfg'], ['5', 'acdfg'],
            ['6', 'acdefg'], ['7', 'abc'], ['8', 'abcdefg'], ['9', 'abcdfg'],
            ['A', 'abcefg'], ['b', 'cdefg'], ['C', 'adef'], ['d', 'bcdeg'], ['E', 'adefg'], ['F', 'aefg']
        ];
        // lsb=true  : a = bit7 ... g = bit1 ، p = bit0   (shiftOut مع LSBFIRST)
        // lsb=false : a = bit0 ... g = bit6               (أطراف مباشرة أو MSBFIRST)
        const segByte = (segs, lsb) => [...segs].reduce((v, ch) => {
            const i = ch.charCodeAt(0) - 97;
            return v | (1 << (lsb ? 7 - i : i));
        }, 0);
        const binStr = (v, pre) => pre + v.toString(2).padStart(8, '0');
        const numStr = (v, pre) => numFmt === 'hex' ? '0x' + v.toString(16).toUpperCase().padStart(2, '0') : binStr(v, pre);

        // ============================================================
        //  مولّد الكود الموحّد (شاشة واحدة أو عدة شاشات - مباشر أو 74HC595)
        // ============================================================
        function buildCode(kind, n, m) {
            const isShift = kind === 'shift', pre = isShift ? 'B' : '0b';
            const wide = n > (numFmt === 'hex' ? 7 : 9);   // أكبر من حدّ long (32 بت): نخزّن الرقم كأرقام نصّية
            const maxV = wide ? 0 : Math.pow(numFmt === 'hex' ? 16 : 10, n) - 1;
            const maxTxt = wide ? (numFmt === 'hex' ? 'F' : '9').repeat(n) : (numFmt === 'hex' ? maxV.toString(16).toUpperCase() : String(maxV));
            const delayMs = parseInt(m.delay) || 1000;
            const an = isAnode();
            const inv = v => an ? (v ^ (isShift ? 0xFF : 0x7F)) : v;   // الأنود: نعكس البتات (0 = يضيء)
            const arr = SEG_TABLE.map(([s, segs], i) =>
                '  ' + numStr(inv(segByte(segs, isShift)), pre) + (i < 15 ? ',' : ' ') + ' // ' + s).join('\n');
            const hx = numFmt === 'hex';
            const BLANK = hx ? (an ? (isShift ? '0xFF' : '0x7F') : '0x00') : an ? (isShift ? 'B11111111' : '0b01111111') : '0';
            const blankLine = `const byte BLANK = ${BLANK};   // كل السيجمنتات مطفأة`;
            const ONE = isShift ? (hx ? (an ? '~(0x80 >> i)' : '0x80 >> i') : an ? '~(B10000000 >> i)' : 'B10000000 >> i') : (an ? '(~(1 << i)) & 0x7F' : '1 << i');
            const ALL = hx ? (isShift ? (an ? '0x01' : '0xFE') : (an ? '0x00' : '0x7F')) : isShift ? (an ? 'B00000001' : 'B11111110') : (an ? '0b00000000' : '0b01111111');
            const anNote = an ? '\n// Common Anode: الدبوس المشترك A على 5V ، والبت 0 = السيجمنت يضيء ، والبت 1 = يطفئ (القيم معكوسة)' : '';
            const hexNote = numFmt === 'hex' ? '\n// القيم مكتوبة بالنظام الست عشري HEX (0x..): كل قيمة بايت واحد = خانتان ست عشريتان' : '';
            const cmds = '//  Serial Monitor:  ' + (n === 1 ? '0-9 رقم ، A-F حرف' : '0-' + maxTxt + (numFmt === 'hex' ? ' (HEX)' : '') + ' رقم') +
                ' ، + عد تصاعدي ، - عد تنازلي ، s ايقاف ، c مسح ، t اختبار';

            // ---------- (1) المتغيرات العامة ----------
            let head;
            if (isShift) {
                head = `// ============================================================
//  ${n === 1 ? '74HC595 + شاشة 7-Segment' : n + ' شرائح 74HC595 متسلسلة + ' + n + ' شاشات'} (${CM().type})
//  dataPin -> SER (14) ، latchPin -> RCLK (12) ، clockPin -> SRCLK (11)${n > 1 ? '\n//  Q7S (9) في كل شريحة -> SER (14) في التي بعدها ، والشاشة الأولى = الأعلى قيمة' : ''}
${cmds}
// ============================================================
int dataPin = ${m.dataPin};   //Serial
int latchPin = ${m.latchPin};  //Latch
int clockPin = ${m.clockPin};  //Shift

// ترتيب البتات: B a b c d e f g p  (الارسال LSBFIRST ، النقطة p غير موصولة)${anNote}${hexNote}`;
            } else {
                head = `// ============================================================
//  ${n === 1 ? 'شاشة 7-Segment' : n + ' شاشات 7-Segment'} مباشرة على الأردوينو (${CM().type})
//  pinStart ... pinStart+6 = a b c d e f g ${n > 1 ? '(الشاشة الثانية تبدأ من pinStart+7)' : ''}
//  مقاومة 220 اوم لكل سيجمنت ، والدبوس ${CM().pin} إلى ${CM().rail}
${cmds}
// ============================================================
int pinStart = ${m.pinStart};   // المنفذ المتصل بالسيجمنت a

// ترتيب البتات: bit0 = a ... bit6 = g${anNote}${hexNote}`;
            }

            let body;
            if (n === 1) {
                body = `
byte arrSSD[16] = {
${arr}
};
${blankLine}

int cur = 0;                      // الرقم الظاهر حالياً
int mode = 0;                     // 0=يدوي  1=تصاعدي  2=تنازلي
const int LIMIT = 16;             // حد العد التلقائي (16 = من 0 الى F ، 10 = من 0 الى 9)
const unsigned long stepDelay = ${delayMs};   // زمن العد التلقائي (ms)
unsigned long lastStep = 0;

// ---------- ترسل نمطاً واحداً للشاشة ----------
${isShift
                        ? `void printOut(byte x) {
  digitalWrite(latchPin, LOW);
  shiftOut(dataPin, clockPin, LSBFIRST, x); //or MSBFIRST
  digitalWrite(latchPin, HIGH);
}`
                        : `void printOut(byte x) {
  for (int i = 0; i < 7; i++) digitalWrite(pinStart + i, bitRead(x, i));
}`}

${hx ? `// ---------- يطبع القيمة على السيريال بالصيغ HEX و DEC و BIN ----------
void report(long v) {
  Serial.print("HEX: 0x"); Serial.print(v, HEX);
  Serial.print("   DEC: "); Serial.print(v);
  Serial.print("   BIN: "); Serial.println(v, BIN);
}

` : ''}// ---------- تعرض رقم 0-15 ، والفحص يمنع الخروج من حدود المصفوفة ----------
void show(int k) {
  if (k < 0 || k > 15) return;
  cur = k;
  printOut(arrSSD[k]);${hx ? '\n  report(k);' : ''}
}

// ---------- اختبار: كل سيجمنت على حدة ثم الكل ثم يطفئ ----------
void selfTest() {
  for (int i = 0; i < 7; i++) { printOut(${ONE}); delay(200); }
  printOut(${ALL}); delay(400);
  printOut(BLANK);
}`;
            } else {
                const pOut = isShift
                    ? `// seg[0] = الآحاد (يُرسل أولاً فيصل إلى آخر شريحة)
void printOut(byte seg[]) {
  digitalWrite(latchPin, LOW);
  for (int i = 0; i < N; i++) shiftOut(dataPin, clockPin, LSBFIRST, seg[i]); //or MSBFIRST
  digitalWrite(latchPin, HIGH);
}`
                    : `// seg[0] = الآحاد (آخر شاشة) ... seg[N-1] = الشاشة الأولى
void printOut(byte seg[]) {
  for (int i = 0; i < N; i++) {
    int d = N - 1 - i;                 // رقم الشاشة (0 = الأولى)
    for (int b = 0; b < 7; b++) digitalWrite(pinStart + 7 * d + b, bitRead(seg[i], b));
  }
}`;
                if (wide) body = `
byte arrSSD[16] = {
${arr}
};
${blankLine}

const int N = ${n};                 // عدد الخانات (أكبر من 9 فلا يكفي long ، فنخزّن الرقم كأرقام نصّية)
const int BASE = ${hx ? 16 : 10};
char digits[N + 1];               // digits[0] = الشاشة الأولى (الأعلى قيمة) ... digits[N-1] = الآحاد
int mode = 0;                     // 0=يدوي  1=تصاعدي  2=تنازلي
const unsigned long stepDelay = ${delayMs};   // زمن العد التلقائي (ms)
unsigned long lastStep = 0;

${pOut}

int digitVal(char c) { return c <= '9' ? c - '0' : c - 'A' + 10; }

// ---------- تعرض digits[] بدون أصفار على اليسار ----------
void showDigits() {
  byte seg[N];
  int lead = N - 1;                                   // أول خانة غير صفر
  for (int i = 0; i < N - 1; i++) if (digits[i] != '0') { lead = i; break; }
  for (int i = 0; i < N; i++) {                       // i = 0 هي الآحاد
    int idx = N - 1 - i;
    seg[i] = (idx >= lead) ? arrSSD[digitVal(digits[idx])] : BLANK;
  }
  printOut(seg);
  Serial.println(digits);
}

// ---------- تقرأ رقماً نصّياً وتحاذيه على اليمين ----------
void setValue(String t) {
  t.trim(); t.toUpperCase();
  for (int i = 0; i < N; i++) digits[i] = '0';
  digits[N] = 0;
  int j = N - 1;
  for (int i = t.length() - 1; i >= 0 && j >= 0; i--) {
    char c = t[i];
    if ((c >= '0' && c <= '9') || (c >= 'A' && c <= 'F')) { if (digitVal(c) < BASE) digits[j--] = c; }
  }
  showDigits();
}

// ---------- زيادة / نقصان 1 مع الحمل بين الخانات (يلفّ عند الحد) ----------
void stepValue(int dir) {
  for (int i = N - 1; i >= 0; i--) {
    int v = digitVal(digits[i]) + dir;
    if (v >= 0 && v < BASE) { digits[i] = v < 10 ? '0' + v : 'A' + v - 10; break; }
    v = (v + BASE) % BASE;
    digits[i] = v < 10 ? '0' + v : 'A' + v - 10;       // ونكمل الحمل للخانة الأعلى
  }
  showDigits();
}

// ---------- نفس النمط لكل الخانات ----------
void fill(byte x) {
  byte seg[N];
  for (int i = 0; i < N; i++) seg[i] = x;
  printOut(seg);
}

// ---------- اختبار: كل سيجمنت على حدة ثم الكل ثم يطفئ ----------
void selfTest() {
  for (int i = 0; i < 7; i++) { fill(${ONE}); delay(200); }
  fill(${ALL}); delay(400);
  fill(BLANK);
}`;
                else body = `
byte arrSSD[16] = {
${arr}
};
${blankLine}

const int N = ${n};                 // عدد الخانات
const long MAX_VALUE = ${hx ? '0x' + maxV.toString(16).toUpperCase() : maxV};     // أكبر رقم يمكن عرضه
long value = 0;                   // الرقم الظاهر حالياً
int mode = 0;                     // 0=يدوي  1=تصاعدي  2=تنازلي
const unsigned long stepDelay = ${delayMs};   // زمن العد التلقائي (ms)
unsigned long lastStep = 0;

${pOut}

${hx ? `// ---------- يطبع القيمة على السيريال بالصيغ HEX و DEC و BIN ----------
void report(long v) {
  Serial.print("HEX: 0x"); Serial.print(v, HEX);
  Serial.print("   DEC: "); Serial.print(v);
  Serial.print("   BIN: "); Serial.println(v, BIN);
}

` : ''}// ---------- تعرض رقماً من 0 الى MAX_VALUE بدون أصفار على اليسار ----------
void showNumber(long k) {
  k = constrain(k, 0, MAX_VALUE);
  value = k;
  byte seg[N];
  long p = 1;
  for (int i = 0; i < N; i++) {
    seg[i] = (k >= p || i == 0) ? arrSSD[(k / p) % ${hx ? 16 : 10}] : BLANK;
    p *= ${hx ? 16 : 10};
  }
  printOut(seg);${hx ? '\n  report(k);' : ''}
}

// ---------- نفس النمط لكل الخانات ----------
void fill(byte x) {
  byte seg[N];
  for (int i = 0; i < N; i++) seg[i] = x;
  printOut(seg);
}

// ---------- اختبار: كل سيجمنت على حدة ثم الكل ثم يطفئ ----------
void selfTest() {
  for (int i = 0; i < 7; i++) { fill(${ONE}); delay(200); }
  fill(${ALL}); delay(400);
  fill(BLANK);
}`;
            }

            // ---------- (2) setup ----------
            const pins = isShift
                ? '  pinMode(latchPin, OUTPUT);\n  pinMode(dataPin, OUTPUT);\n  pinMode(clockPin, OUTPUT);'
                : '  for (int i = 0; i < ' + (7 * n) + '; i++) pinMode(pinStart + i, OUTPUT);';
            const setup = `${pins}
  Serial.begin(9600);${n > 1 ? '\n  Serial.setTimeout(50);   // حتى لا ينتظر parseInt ثانية كاملة' : ''}
  selfTest();              // اختبار ذاتي عند التشغيل
  ${n === 1 ? 'show(0);' : wide ? 'setValue("0");' : 'showNumber(0);'}`;

            // ---------- (3) loop ----------
            const loop = n === 1
                ? `  if (Serial.available() > 0) {
    char c = Serial.read();
    if (c >= '0' && c <= '9')      { mode = 0; show(c - '0'); }        // رقم
    else if (c >= 'A' && c <= 'F') { mode = 0; show(c - 'A' + 10); }   // حرف hex
    else if (c == '+') mode = 1;                                      // عد تصاعدي
    else if (c == '-') mode = 2;                                      // عد تنازلي
    else if (c == 's') mode = 0;                                      // ايقاف
    else if (c == 'c') { mode = 0; printOut(BLANK); }                     // مسح
    else if (c == 't') { mode = 0; selfTest(); show(cur); }           // اختبار
  }

  // العد التلقائي بدون delay حتى يبقى السيريال يعمل
  if (mode != 0 && millis() - lastStep >= stepDelay) {
    lastStep = millis();
    show((cur + (mode == 1 ? 1 : LIMIT - 1)) % LIMIT);
  }`
                : wide ? `  if (Serial.available() > 0) {
    char c = Serial.peek();
    if ((c >= '0' && c <= '9')${hx ? " || (c >= 'A' && c <= 'F')" : ''}) {   // رقم طويل كنص (ينتهي بـ Enter)
      mode = 0;
      setValue(Serial.readStringUntil('\\n'));
    }
    else {
      c = Serial.read();
      if (c == '+') mode = 1;                                     // عد تصاعدي
      else if (c == '-') mode = 2;                                // عد تنازلي
      else if (c == 's') mode = 0;                                // ايقاف
      else if (c == 'c') { mode = 0; fill(BLANK); }                   // مسح
      else if (c == 't') { mode = 0; selfTest(); showDigits(); }      // اختبار
    }
  }

  // العد التلقائي بدون delay حتى يبقى السيريال يعمل
  if (mode != 0 && millis() - lastStep >= stepDelay) {
    lastStep = millis();
    stepValue(mode == 1 ? 1 : -1);
  }`
                : `  if (Serial.available() > 0) {
    char c = Serial.peek();
    ${hx ? "if ((c >= '0' && c <= '9') || (c >= 'A' && c <= 'F')) {   // رقم ست عشري (حروف كبيرة)\n      mode = 0;\n      String s = Serial.readStringUntil('\\n');\n      s.trim();\n      showNumber(strtol(s.c_str(), NULL, 16));\n    }" : "if (c >= '0' && c <= '9') { mode = 0; showNumber(Serial.parseInt()); }   // رقم"}
    else {
      c = Serial.read();
      if (c == '+') mode = 1;                                     // عد تصاعدي
      else if (c == '-') mode = 2;                                // عد تنازلي
      else if (c == 's') mode = 0;                                // ايقاف
      else if (c == 'c') { mode = 0; fill(BLANK); }                   // مسح
      else if (c == 't') { mode = 0; selfTest(); showNumber(value); }   // اختبار
    }
  }

  // العد التلقائي بدون delay حتى يبقى السيريال يعمل
  if (mode != 0 && millis() - lastStep >= stepDelay) {
    lastStep = millis();
    showNumber((value + (mode == 1 ? 1 : MAX_VALUE)) % (MAX_VALUE + 1));
  }`;

            return { global: head + '\n' + body, setup, loop };
        }

        // ============================================================
        //  جدول الأنماط التفاعلي (اضغط على أي قيمة لنسخها)
        // ============================================================
        let patOrder = 'msb', patAnode = false, patCustom = '';
        const patMask = () => currentProject === 'segment' ? 0x7F : 0xFF;
        const patPre = () => currentProject === 'shift-reg' ? 'B' : '0b';
        function patVal(segs) {
            let v = segByte(segs, patOrder === 'lsb');
            if (isAnode()) v ^= patMask();
            return v;
        }
        const patFmt = v => ({
            bin: binStr(v, patPre()),
            hex: '0x' + v.toString(16).toUpperCase().padStart(2, '0'),
            dec: String(v)
        });
        function patSvg(segs) {
            const R = { a: [4, 1, 14, 3], b: [18, 4, 3, 14], c: [18, 21, 3, 14], d: [4, 35, 14, 3], e: [1, 21, 3, 14], f: [1, 4, 3, 14], g: [4, 18, 14, 3] };
            return '<svg viewBox="0 0 22 39" width="22" height="39" style="color:var(--text-main)">' +
                Object.keys(R).map(k => `<rect x="${R[k][0]}" y="${R[k][1]}" width="${R[k][2]}" height="${R[k][3]}" rx="1" fill="${segs.includes(k) ? '#ef4444' : 'currentColor'}" opacity="${segs.includes(k) ? 1 : 0.12}"/>`).join('') + '</svg>';
        }
        const patCell = t => `<td class="pat-copy" onclick="copyVal('${t}')" title="اضغط للنسخ">${t}</td>`;
        function setPatOrder(o) { patOrder = o; renderPatterns(); }
        function togglePatAnode() { setSegType(isAnode() ? 'cathode' : 'anode'); }
        function togglePatSeg(ch) {
            patCustom = patCustom.includes(ch) ? patCustom.replace(ch, '') : patCustom + ch;
            patCustom = [...'abcdefg'].filter(c => patCustom.includes(c)).join('');
            renderPatterns();
        }
        function copyVal(t) {
            clipWrite(t).then(() => showToast('📋 تم نسخ: ' + t));
        }
        function copyPatArray() {
            const rows = SEG_TABLE.map(([s, g], i) => '  ' + patFmt(patVal(g))[numFmt] + (i < 15 ? ',' : ' ') + ' // ' + s).join('\n');
            copyVal('byte arrSSD[16] = {\n' + rows + '\n};');
        }
        function renderPatterns() {
            const box = document.getElementById('pat-view');
            if (!box) return;
            const lsb = patOrder === 'lsb';
            let h = '<div class="diagram-btns">' +
                `<button class="diagram-btn ${lsb ? 'active' : ''}" onclick="setPatOrder('lsb')">LSBFIRST (a = bit7)</button>` +
                `<button class="diagram-btn ${!lsb ? 'active' : ''}" onclick="setPatOrder('msb')">MSBFIRST / مباشر (a = bit0)</button>` +
                `<button class="diagram-btn active" onclick="togglePatAnode()">${isAnode() ? 'Common Anode (معكوس)' : 'Common Cathode'}</button>` +
                '<button class="diagram-btn" onclick="copyPatArray()">📋 نسخ المصفوفة كاملة</button></div>';
            h += '<div style="overflow-x:auto"><table class="pat-table"><tr><th>الرمز</th><th>الشكل</th><th>السيجمنتات</th><th>Binary</th><th>Hex</th><th>Dec</th></tr>';
            SEG_TABLE.forEach(([s, g]) => {
                const f = patFmt(patVal(g));
                h += `<tr><td class="pat-sym">${s}</td><td>${patSvg(g)}</td><td>${g.toUpperCase().split('').join(' ')}</td>${patCell(f.bin)}${patCell(f.hex)}${patCell(f.dec)}</tr>`;
            });
            h += '</table></div>';
            const cf = patFmt(patVal(patCustom));
            h += '<div class="pat-custom"><b>🛠️ شكل مخصص (مثل H أو L أو P):</b> اختر السيجمنتات المضاءة<div class="diagram-btns">' +
                [...'abcdefg'].map(c => `<button class="diagram-btn ${patCustom.includes(c) ? 'active' : ''}" onclick="togglePatSeg('${c}')">${c.toUpperCase()}</button>`).join('') + '</div>' +
                `<div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">${patSvg(patCustom)}<table class="pat-table"><tr>${patCell(cf.bin)}${patCell(cf.hex)}${patCell(cf.dec)}</tr></table></div></div>`;
            box.innerHTML = h;
            document.getElementById('pat-note').innerHTML = '💡 الجدول يتبع نوع الشاشة المختار في الأعلى (' + CM().type + '). ' + (isAnode() ? 'في الأنود: البت 0 = السيجمنت يضيء (القيم معكوسة).' : 'في الكاثود: البت 1 = السيجمنت يضيء.') + ' اضغط على أي قيمة لنسخها.';
        }

        // ================= دليل التوصيل بالترتيب =================
        const stepChecked = {};
        function stepGroups() {
            if (currentProject === 'segment') {
                const n = segCount(), s0 = segStart(), idk = (b, k) => n === 1 ? b : b + '_' + k;
                const groups = [];
                for (let k = 0; k < n; k++) {
                    const rows = Array.from({ length: 7 }, (_, i) => { const j = 7 * k + i; return { k: 'w' + j, pin: pinLabel(s0 + j), name: 'R' + (j + 1) + ' (220Ω)', to: 'الدبوس ' + SEGNAME[i], id: 'w' + j }; });
                    rows.push({ k: 'k' + k, pin: CM().pin, name: 'الدبوس المشترك الأول', to: CM().rail, id: idk('k', k) });
                    rows.push({ k: 'k2' + k, pin: CM().pin, name: 'الدبوس المشترك الثاني', no: true, id: idk('k2', k) });
                    rows.push({ k: 'p' + k, pin: 'P', name: 'النقطة', no: true, id: idk('p', k) });
                    groups.push({ t: (n > 1 ? (k + 1) + '️⃣ الشاشة DIGIT' + (k + 1) : '1️⃣ الأردوينو ⟶ مقاومة ⟶ الشاشة'), rows });
                }
                groups.push({ t: (n + 1) + '️⃣ ' + (isAnode() ? 'الطاقة 5V' : 'الأرضي'), rows: [{ k: 'gnd', pin: CM().rail, name: 'رجل ' + CM().rail + ' في الأردوينو', to: 'الدبوس ' + CM().pin + ' (كل الشاشات)', id: 'gnd' }] });
                return groups;
            }
            const p = dgPins(), n = shiftCount();
            if (n === 1) {
                const u2 = [
                    [1, 'Q1', 'الدبوس b', 'q1'], [2, 'Q2', 'الدبوس c', 'q2'], [3, 'Q3', 'الدبوس d', 'q3'],
                    [4, 'Q4', 'الدبوس e', 'q4'], [5, 'Q5', 'الدبوس f', 'q5'], [6, 'Q6', 'الدبوس g', 'q6'],
                    [7, 'Q7', null, 'q7'], [8, 'GND', 'خط GND', 'gnd'], [9, 'Q7S', null, 'q7s'], [10, 'SRCLR', 'خط 5V', 'srclr'],
                    [11, 'SRCLK', 'الأردوينو ' + p.c, 'd13'], [12, 'RCLK', 'الأردوينو ' + p.l, 'd12'],
                    [13, 'OE', 'خط GND', 'oe'], [14, 'SER', 'الأردوينو ' + p.d, 'd11'],
                    [15, 'Q0', 'الدبوس a', 'q0'], [16, 'VCC', 'خط 5V', 'vcc']
                ];
                const seg = [['a', 'Q0', 15, 'q0'], ['b', 'Q1', 1, 'q1'], ['c', 'Q2', 2, 'q2'], ['d', 'Q3', 3, 'q3'], ['e', 'Q4', 4, 'q4'], ['f', 'Q5', 5, 'q5'], ['g', 'Q6', 6, 'q6']];
                return [
                    {
                        t: '1️⃣ الأردوينو — الطاقة', rows: [
                            { k: 'a5v', pin: '5V', name: 'الأردوينو', to: 'خط 5V', id: 'ard5v' },
                            { k: 'agnd', pin: 'GND', name: 'الأردوينو', to: 'خط GND', id: 'ardgnd' }]
                    },
                    {
                        t: '2️⃣ الأردوينو — الإشارات', rows: [
                            { k: 'd11', pin: p.d, name: 'Data', to: 'الرجل 14 (SER) في U2', id: 'd11' },
                            { k: 'd12', pin: p.l, name: 'Latch', to: 'الرجل 12 (RCLK) في U2', id: 'd12' },
                            { k: 'd13', pin: p.c, name: 'Clock', to: 'الرجل 11 (SRCLK) في U2', id: 'd13' },
                            { k: 'aoth', pin: '—', name: 'باقي الأرجل', no: true, id: '' }]
                    },
                    {
                        t: '3️⃣ الشريحة U2 — من الرجل 1 إلى 16', rows:
                            u2.map(([nn, nm, to, id]) => to ? { k: 'u2-' + nn, pin: nn, name: nm, to, id } : { k: 'u2-' + nn, pin: nn, name: nm, no: true, id })
                    },
                    {
                        t: '4️⃣ الشاشة DIGIT1', rows:
                            seg.map(([sg, q, pn, id]) => ({ k: 'd1-' + sg, pin: sg, name: '', to: q + ' (الرجل ' + pn + ')', id }))
                                .concat([{ k: 'd1-p', pin: 'P', name: '', no: true, id: 'p' },
                                { k: 'd1-k', pin: CM().pin, name: '', to: 'R1', id: 'k' },
                                { k: 'd1-k2', pin: CM().pin, name: '', no: true, id: 'k2' }])
                    },
                    {
                        t: '5️⃣ المقاومة R1 (1k)', rows: [
                            { k: 'r1a', pin: 'طرف 1', name: '', to: 'الدبوس ' + CM().pin, id: 'k' },
                            { k: 'r1b', pin: 'طرف 2', name: '', to: 'خط ' + CM().rail, id: 'r1gnd' }]
                    },
                    {
                        t: '6️⃣ U3 و DIGIT2', rows: [
                            { k: 'u3', pin: 'U3', name: 'كل الأرجل', no: true, id: '' },
                            { k: 'd2', pin: 'DIGIT2', name: 'كل الأرجل', no: true, id: '' }]
                    }
                ];
            }
            // عدة شرائح
            const g = [];
            g.push({
                t: '1️⃣ الأردوينو', rows: [
                    { k: 'a5v', pin: '5V', name: 'الأردوينو', to: 'خط 5V (كل الشرائح)', id: '' },
                    { k: 'agnd', pin: 'GND', name: 'الأردوينو', to: 'خط GND (كل الشرائح)', id: '' },
                    { k: 'd11', pin: p.d, name: 'Data', to: 'الرجل 14 (SER) في U2 فقط', id: 'd11' },
                    { k: 'd12', pin: p.l, name: 'Latch', to: 'الرجل 12 (RCLK) في كل الشرائح', id: 'd12' },
                    { k: 'd13', pin: p.c, name: 'Clock', to: 'الرجل 11 (SRCLK) في كل الشرائح', id: 'd13' }]
            });
            for (let k = 0; k < n; k++) {
                const chip = 'U' + (k + 2), id = b => b + '_' + k;
                const rows = [
                    [1, 'Q1', 'الدبوس b', id('q1')], [2, 'Q2', 'الدبوس c', id('q2')], [3, 'Q3', 'الدبوس d', id('q3')], [4, 'Q4', 'الدبوس e', id('q4')], [5, 'Q5', 'الدبوس f', id('q5')], [6, 'Q6', 'الدبوس g', id('q6')],
                    [7, 'Q7', null, id('q7')], [8, 'GND', 'خط GND', id('gnd')],
                    [9, 'Q7S', k < n - 1 ? 'الرجل 14 (SER) في U' + (k + 3) : null, k < n - 1 ? 'chain_' + k : id('q7s')],
                    [10, 'SRCLR', 'خط 5V', id('srclr')], [11, 'SRCLK', 'الأردوينو ' + p.c, 'd13'], [12, 'RCLK', 'الأردوينو ' + p.l, 'd12'], [13, 'OE', 'خط GND', id('oe')],
                    [14, 'SER', k === 0 ? 'الأردوينو ' + p.d : 'الرجل 9 (Q7S) في U' + (k + 1), k === 0 ? 'd11' : 'chain_' + (k - 1)],
                    [15, 'Q0', 'الدبوس a', id('q0')], [16, 'VCC', 'خط 5V', id('vcc')]
                ].map(([nn, nm, to, i2]) => to ? { k: chip + '-' + nn, pin: nn, name: nm, to, id: i2 } : { k: chip + '-' + nn, pin: nn, name: nm, no: true, id: i2 });
                g.push({ t: (k + 2) + '️⃣ الشريحة ' + chip + ' — من الرجل 1 إلى 16', rows });
            }
            for (let k = 0; k < n; k++) {
                const id = b => b + '_' + k;
                const seg = [['a', 'Q0', 15], ['b', 'Q1', 1], ['c', 'Q2', 2], ['d', 'Q3', 3], ['e', 'Q4', 4], ['f', 'Q5', 5], ['g', 'Q6', 6]];
                g.push({
                    t: (n + 2 + k) + '️⃣ الشاشة DIGIT' + (k + 1) + ' + المقاومة R' + (k + 1), rows:
                        seg.map(([sg, q, pn], i) => ({ k: 'D' + k + sg, pin: sg, name: '', to: q + ' (الرجل ' + pn + ') في U' + (k + 2), id: id('q' + i) }))
                            .concat([{ k: 'D' + k + 'p', pin: 'P', name: '', no: true, id: id('p') },
                            { k: 'D' + k + 'k', pin: CM().pin, name: '', to: 'R' + (k + 1) + ' (1k)', id: id('k') },
                            { k: 'D' + k + 'r', pin: 'R' + (k + 1), name: 'الطرف الثاني', to: 'خط ' + CM().rail, id: id('kgnd') }])
                });
            }
            return g;
        }
        function renderSteps() {
            const groups = stepGroups();
            let total = 0, done = 0, h = '';
            groups.forEach(g => {
                h += `<div class="st-group"><div class="st-title">${g.t}</div><table>`;
                g.rows.forEach(r => {
                    const key = currentProject + ':' + r.k, chk = !!stepChecked[key];
                    if (!r.no) { total++; if (chk) done++; }
                    h += `<tr class="st-row ${chk ? 'st-done' : ''}" onclick="focusStep('${r.id}')"><td style="width:34px;text-align:center"><input type="checkbox" ${chk ? 'checked' : ''} onclick="event.stopPropagation()" onchange="toggleStep('${key}', this.checked)"></td><td style="width:90px;text-align:center"><span class="st-pin">${r.pin}</span></td><td>${r.name}</td><td class="st-act">${r.no ? '<span class="st-no">❌ لا توصّل</span>' : '<span class="st-ok">✅</span> <b>' + r.to + '</b>'}</td></tr>`;
                });
                h += '</table></div>';
            });
            document.getElementById('steps-view').innerHTML = h;
            document.getElementById('steps-progress').textContent = '✅ ' + done + ' / ' + total;
        }
        function toggleStep(key, v) { stepChecked[key] = v; renderSteps(); }
        function focusStep(id) {
            if (!id) return;
            if (currentDiagram !== 1) { currentDiagram = 1; renderDiagram(); }
            const v = document.getElementById('diagram-view');
            v.querySelectorAll('.dg-flash').forEach(e => e.classList.remove('dg-flash'));
            const els = v.querySelectorAll('[data-id="' + id + '"]');
            els.forEach(e => e.classList.add('dg-flash'));
            setTimeout(() => els.forEach(e => e.classList.remove('dg-flash')), 4000);
            document.getElementById('diagram-block').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        function setChip(k) { currentChip = k; renderDiagram(); }

        function renderDiagram() {
            const view = document.getElementById('diagram-view');
            const note = document.getElementById('diagram-note');
            const isSeg = currentProject === 'segment';
            const n = isSeg ? segCount() : shiftCount();
            if (currentChip >= n) currentChip = 0;
            document.getElementById('dg-btn-2').textContent = isSeg ? '🔍 أرجل الشاشة' : '🔍 أرجل الشريحة';
            let chooser = '';
            if (currentDiagram === 2 && n > 1) {
                chooser = '<div class="diagram-btns">' + Array.from({ length: n }, (_, k) => `<button class="diagram-btn ${k === currentChip ? 'active' : ''}" onclick="setChip(${k})">${isSeg ? 'DIGIT' + (k + 1) : 'U' + (k + 2)}</button>`).join('') + '</div>';
            }
            if (currentDiagram === 1) view.innerHTML = isSeg ? diagramSeg() : (n > 1 ? diagramShiftMulti() : diagramShift());
            else view.innerHTML = chooser + (isSeg ? diagramSegClose() : diagramShiftClose());
            note.innerHTML = '💡 مرّر الماوس (أو المس) على أي سلك أو رجل' + (isSeg ? '' : ' &nbsp;|&nbsp; <b style="color:#dc2626">✕</b> = غير موصول');
            document.getElementById('dg-btn-1').classList.toggle('active', currentDiagram === 1);
            document.getElementById('dg-btn-2').classList.toggle('active', currentDiagram === 2);
        }

        function showDiagram(n) { currentDiagram = n; renderDiagram(); }

        function updateDiagramBlock() {
            updateLcdBlock();
            const blk = document.getElementById('diagram-block');
            const sb = document.getElementById('steps-block');
            const pb = document.getElementById('pattern-block');
            if (diagramProjects.includes(currentProject)) { blk.style.display = 'block'; sb.style.display = 'block'; pb.style.display = 'block'; renderDiagram(); renderSteps(); renderPatterns(); }
            else { blk.style.display = 'none'; sb.style.display = 'none'; pb.style.display = 'none'; }
        }

        // تفعيل التلميحات عند تمرير الماوس أو اللمس
        (function () {
            const view = document.getElementById('diagram-view'), tip = document.getElementById('dg-tip');
            const show = e => {
                const g = e.target.closest ? e.target.closest('.dg-g') : null;
                if (!g) { tip.style.display = 'none'; return; }
                tip.innerHTML = '<b>' + g.dataset.t + '</b><br>' + g.dataset.d.split('|').join('<br>');
                tip.style.display = 'block';
                const w = tip.offsetWidth, h = tip.offsetHeight;
                let x = e.clientX + 14, y = e.clientY + 14;
                if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
                if (y + h > window.innerHeight - 8) y = e.clientY - h - 14;
                tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
            };
            view.addEventListener('mousemove', show);
            view.addEventListener('click', show);
            view.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
        })();


        /* =====================================================================
           استوديو شاشة LCD: شاشات متعددة بمدد مختلفة + رموز مخصصة (قلب...) بأي حجم
           ===================================================================== */
        const LCD_COLS = 16, LCD_SLOTS = 8, LCD_MAX_SCREENS = 10;
        const lcd = () => stateMemory['lcd'];
        const lcdEsc = t => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        let lcdPaint = null, lcdPlayTimer = null, lcdPlayIdx = null;

        /* ---------- الرموز (بكسلات) ---------- */
        const lcdFromRows = rows => rows.map(r => r.split('').map(c => (c === '1' || c === '█') ? 1 : 0));
        const LCD_PRESETS_1x1 = {
            heart: ['00000', '01010', '11111', '11111', '11111', '01110', '00100', '00000'],
            smile: ['00000', '01010', '01010', '00000', '10001', '01110', '00000', '00000'],
            arrow: ['00000', '00100', '00010', '11111', '00010', '00100', '00000', '00000'],
            check: ['00000', '00001', '00011', '10110', '11100', '01000', '00000', '00000'],
            star: ['00100', '10101', '01110', '11111', '01110', '10101', '00100', '00000']
        };
        const LCD_HEART_10x16 = ['·██····██·', '████··████', '██████████', '██████████', '██████████', '██████████', '██████████', '·████████·', '·████████·', '··██████··', '··██████··', '···████···', '···████···', '····██····', '····██····', '··········'];

        function lcdBlank(w, h) { return Array.from({ length: h * 8 }, () => Array(w * 5).fill(0)); }

        function lcdHeart(w, h) {
            if (w === 1 && h === 1) return lcdFromRows(LCD_PRESETS_1x1.heart);
            if (w === 2 && h === 2) return lcdFromRows(LCD_HEART_10x16);
            const W = w * 5, H = h * 8, px = lcdBlank(w, h);
            for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
                const x = ((i + 0.5) / W * 2 - 1) * 1.22, y = (1 - (j + 0.5) / H * 2) * 1.18 + 0.12;
                px[j][i] = (Math.pow(x * x + y * y - 1, 3) - x * x * Math.pow(y, 3)) <= 0 ? 1 : 0;
            }
            return px;
        }

        function lcdResize(px, w, h) {
            const n = lcdBlank(w, h);
            for (let y = 0; y < Math.min(n.length, px.length); y++) for (let x = 0; x < Math.min(n[0].length, px[0].length); x++) n[y][x] = px[y][x];
            return n;
        }

        const lcdUsed = () => lcd().symbols.reduce((a, s) => a + s.w * s.h, 0);
        function lcdBase(i) { let b = 0; for (let k = 0; k < i; k++) b += lcd().symbols[k].w * lcd().symbols[k].h; return b; }

        function lcdSlotBytes(s, cx, cy) {
            const out = [];
            for (let y = 0; y < 8; y++) out.push('0b' + s.px[cy * 8 + y].slice(cx * 5, cx * 5 + 5).join(''));
            return out;
        }

        /* ---------- محتوى الشاشات ---------- */
        function lcdLineCells(text) {
            const out = [], syms = lcd().symbols; text = String(text || '');
            let i = 0;
            while (i < text.length && out.length < LCD_COLS) {
                const m = /^\{(\d+)\}/.exec(text.slice(i));
                if (m) {
                    const k = +m[1] - 1, s = syms[k];
                    if (s && s.h === 1) {
                        const b = lcdBase(k);
                        for (let x = 0; x < s.w && out.length < LCD_COLS; x++) out.push({ s: b + x });
                        i += m[0].length; continue;
                    }
                }
                out.push({ c: text[i] }); i++;
            }
            return out;
        }

        function lcdLineWidth(text) {
            const syms = lcd().symbols; let n = 0, i = 0; text = String(text || '');
            while (i < text.length) {
                const m = /^\{(\d+)\}/.exec(text.slice(i));
                const s = m && syms[+m[1] - 1];
                if (m && s && s.h === 1) { n += s.w; i += m[0].length; } else { n++; i++; }
            }
            return n;
        }

        function lcdGrid(sc) {
            const g = [sc.l1, sc.l2].map(t => { const c = lcdLineCells(t); while (c.length < LCD_COLS) c.push({ c: ' ' }); return c; });
            (sc.syms || []).forEach(p => {
                const s = lcd().symbols[p.id]; if (!s) return;
                const b = lcdBase(p.id);
                for (let cy = 0; cy < s.h; cy++) for (let cx = 0; cx < s.w; cx++) {
                    const col = p.col + cx, row = p.row + cy;
                    if (col < LCD_COLS && row < 2) g[row][col] = { s: b + cy * s.w + cx };
                }
            });
            return g;
        }

        function lcdMs(sc) {
            const v = parseFloat(sc.dur);
            const ms = Math.round((isNaN(v) ? 1000 : v) * (sc.unit === 's' ? 1000 : 1));
            return Math.max(1, ms);
        }
        const lcdMsLabel = ms => ms >= 1000 && ms % 1000 === 0 ? ms / 1000 + ' ثانية' : ms + ' ملي ثانية';

        /* ---------- توليد الكود ---------- */
        function lcdScreenCode(sc, idx, total) {
            const q = t => String(t).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
            const L = [], syms = lcd().symbols, multi = total > 1;
            if (multi) L.push(`  // ===== الشاشة ${idx + 1} =====`);
            L.push('  lcd.clear();');
            [sc.l1, sc.l2].forEach((text, r) => {
                const cells = lcdLineCells(text); if (!cells.length) return;
                L.push(`  lcd.setCursor(0, ${r});`);
                let buf = ''; const flush = () => { if (buf) { L.push(`  lcd.print("${q(buf)}");`); buf = ''; } };
                cells.forEach(c => { if (c.c !== undefined) buf += c.c; else { flush(); L.push(`  lcd.write(byte(${c.s}));   // رمز مخصص`); } });
                flush();
            });
            (sc.syms || []).forEach(p => {
                const s = syms[p.id]; if (!s) return;
                const b = lcdBase(p.id);
                for (let cy = 0; cy < s.h; cy++) {
                    const w = Math.min(s.w, LCD_COLS - p.col); if (w <= 0 || p.row + cy > 1) continue;
                    L.push(`  lcd.setCursor(${p.col}, ${p.row + cy});   // ${s.name || 'رمز ' + (p.id + 1)}`);
                    for (let cx = 0; cx < w; cx++) L.push(`  lcd.write(byte(${b + cy * s.w + cx}));`);
                }
            });
            if (multi) { const ms = lcdMs(sc); L.push(`  delay(${ms});   // ${lcdMsLabel(ms)}`); }
            return L;
        }

        const LCD_ADDRS = ['0x27', '0x26', '0x25', '0x24', '0x23', '0x22', '0x21', '0x20', '0x3F', '0x3E', '0x3D', '0x3C', '0x3B', '0x3A', '0x39', '0x38'];
        const lcdUnits = () => { const m = lcd(); return m.method === 'i2c' ? Math.max(1, parseInt(m.count) || 1) : 1; };
        const lcdAddrOf = k => { const m = lcd(); return ((m.addrs || {})[k] || (k === 1 ? (m.addr || '0x27') : LCD_ADDRS[(k - 1) % 16])).trim(); };
        // يكرّر كل سطر يبدأ بـ lcd. على كل الشاشات المرقّمة lcd1 ... lcdN
        const lcdFan = (lines, N) => N <= 1 ? lines : lines.flatMap(l => /^\s*lcd\./.test(l) ? Array.from({ length: N }, (_, k) => l.replace('lcd.', 'lcd' + (k + 1) + '.')) : [l]);
        function lcdGenerate() {
            const m = lcd(), i = m.method === 'i2c', syms = m.symbols, N = lcdUnits();
            let g = i
                ? `#include <Wire.h>\n#include <LiquidCrystal_I2C.h>   // مكتبة LiquidCrystal I2C\n\n` + (N === 1
                    ? `LiquidCrystal_I2C lcd(${(m.addr || '0x27').trim()}, 16, 2);   // العنوان ، 16 عمود ، سطران`
                    : Array.from({ length: N }, (_, k) => `LiquidCrystal_I2C lcd${k + 1}(${lcdAddrOf(k + 1)}, 16, 2);   // الشاشة ${k + 1}`).join('\n') + `\n// ${N} شاشات على نفس SDA/SCL ، لكل شاشة عنوان I2C مختلف (من لحامات A0 A1 A2)`)
                : `#include <LiquidCrystal.h>\n\nconst int rs = ${m.rs}, en = ${m.en}, d4 = ${m.d4}, d5 = ${m.d5}, d6 = ${m.d6}, d7 = ${m.d7};\nLiquidCrystal lcd(rs, en, d4, d5, d6, d7);`;
            const decl = [], create = [];
            syms.forEach((s, k) => {
                const b = lcdBase(k), label = String(s.name || 'رمز ' + (k + 1)).replace(/[\r\n]+/g, ' ');
                for (let cy = 0; cy < s.h; cy++) for (let cx = 0; cx < s.w; cx++) {
                    const slot = b + cy * s.w + cx, nm = (s.w * s.h === 1) ? `sym${k + 1}` : `sym${k + 1}_${cy * s.w + cx}`;
                    decl.push(`byte ${nm}[8] = {${lcdSlotBytes(s, cx, cy).join(', ')}};   // ${label}` + (s.w * s.h > 1 ? ` (جزء ${cy * s.w + cx + 1} من ${s.w * s.h})` : '') + ` ← خانة ${slot}`);
                    create.push(`  lcd.createChar(${slot}, ${nm});`);
                }
            });
            if (decl.length) g += `\n\n// رموز مخصصة: كل خانة 5×8 بكسل (الحد الأقصى ${LCD_SLOTS} خانات)\n` + decl.join('\n');
            let su = lcdFan((i ? '  lcd.init();\n  lcd.backlight();' : '  lcd.begin(16, 2);').split('\n'), N).join('\n');
            if (create.length) su += '\n\n  // تحميل الرموز المخصصة (يجب أن يكون قبل الكتابة)\n' + lcdFan(create, N).join('\n');
            const total = m.screens.length;
            let lp;
            if (total === 1) { su += '\n\n' + lcdFan(lcdScreenCode(m.screens[0], 0, 1), N).join('\n'); lp = '  // الشاشة ثابتة وقد كُتبت في setup، لا حاجة لتحديثها هنا.'; }
            else lp = m.screens.map((sc, k) => lcdFan(lcdScreenCode(sc, k, total), N).join('\n')).join('\n\n');
            return { global: g, setup: su, loop: lp };
        }

        /* ---------- لوحة التحكم اليسرى: هل خلف الشاشة قطعة؟ ---------- */
        function lcdUnitsSet(n) {
            lcd().count = String(Math.max(1, parseInt(n) || 1));
            document.getElementById('dynamic-inputs').innerHTML = projectDatabase['lcd'].buildControls();
            renderProjectCode();
        }
        function lcdAddrSet(k, v) { (lcd().addrs = lcd().addrs || {})[k] = v; renderProjectCode(); }
        function lcdControls() {
            const m = lcd(), i = m.method === 'i2c';
            const inp = (k, label) => `<div class="input-group"><label>${label}</label><input type="text" id="inp-lcd-${k}" value="${lcdEsc(m[k])}" oninput="updateState('lcd', '${k}', this.value)"></div>`;
            return `<div class="input-group"><label>هل يوجد خلف الشاشة قطعة صغيرة (وحدة I2C)؟</label>
                <div class="seg-control lcd-yn">
                    <button class="${i ? 'on' : ''}" onclick="updateState('lcd', 'method', 'i2c')">✅ نعم، يوجد</button>
                    <button class="${!i ? 'on' : ''}" onclick="updateState('lcd', 'method', 'par')">❌ لا، لا يوجد</button>
                </div></div>
                <div class="lcd-hint">${i
                    ? '✅ <b>نعم</b>: ستوصّل 4 أسلاك فقط (GND، VCC، SDA، SCL).'
                    : '❌ <b>لا</b>: ستوصّل 6 منافذ رقمية + بوتنشيومتر 10k للتباين.'}<br>
                    💡 كيف أعرف؟ إذا رأيت لوحة صغيرة ملحومة خلف الشاشة بأربعة أسلاك فالجواب «نعم»، وإذا رأيت 16 رجلاً مكشوفة فالجواب «لا».</div>` +
                (i ? `<div class="input-group"><label>عدد شاشات LCD I2C:</label>${qStep(lcdUnits(), 'lcdUnitsSet(lcdUnits()-1)', 'lcdUnitsSet(lcdUnits()+1)', 'lcdUnitsSet(this.value)')}</div>` +
                    (lcdUnits() === 1 ? inp('addr', 'عنوان I2C (غالباً 0x27 أو 0x3F):')
                        : Array.from({ length: lcdUnits() }, (_, k) => `<div class="input-group"><label>عنوان الشاشة ${k + 1} (lcd${k + 1}):</label><input type="text" value="${lcdEsc(lcdAddrOf(k + 1))}" oninput="lcdAddrSet(${k + 1}, this.value)"></div>`).join('') +
                          `<div class="reg-hint">كل شاشة تحتاج عنواناً مختلفاً. الشاشات المتشابهة غالباً 0x27؛ غيّر لحامات A0/A1/A2 خلف كل وحدة I2C (حتى 8 بوحدة PCF8574 و8 بوحدة PCF8574A). لأكثر من 16 شاشة استعمل TCA9548A.</div>`)
                    : inp('rs', 'منفذ RS:') + inp('en', 'منفذ E:') + inp('d4', 'منفذ D4:') + inp('d5', 'منفذ D5:') + inp('d6', 'منفذ D6:') + inp('d7', 'منفذ D7:'));
        }

        /* ---------- المعاينة ---------- */
        function lcdCellHtml(c) {
            if (c.s === undefined) return `<div class="lcd-cell"><span>${c.c === ' ' ? '&nbsp;' : lcdEsc(c.c)}</span></div>`;
            // رمز مخصص: نحدد الخانة (slot) ونرسمها
            let k = 0, rem = c.s;
            const syms = lcd().symbols;
            while (k < syms.length && rem >= syms[k].w * syms[k].h) { rem -= syms[k].w * syms[k].h; k++; }
            const s = syms[k]; if (!s) return '<div class="lcd-cell"></div>';
            const cx = rem % s.w, cy = Math.floor(rem / s.w);
            let rects = '';
            for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) if (s.px[cy * 8 + y][cx * 5 + x]) rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
            return `<div class="lcd-cell"><svg viewBox="0 0 5 8" preserveAspectRatio="none">${rects}</svg></div>`;
        }

        function lcdPreview() {
            const el = document.getElementById('lcd-preview'); if (!el) return;
            const m = lcd(), idx = lcdPlayIdx != null ? lcdPlayIdx : m.cur, sc = m.screens[idx]; if (!sc) return;
            el.innerHTML = lcdGrid(sc).map(row => row.map(lcdCellHtml).join('')).join('');
            const lab = document.getElementById('lcd-preview-label');
            if (lab) lab.textContent = `الشاشة ${idx + 1} من ${m.screens.length}` + (m.screens.length > 1 ? ` • تبقى ${lcdMsLabel(lcdMs(sc))}` : '');
            const warn = [];
            [sc.l1, sc.l2].forEach((t, r) => {
                const w = lcdLineWidth(t), c = document.getElementById('lcd-c' + (r + 1));
                if (c) { c.textContent = w + '/16'; c.classList.toggle('bad', w > 16); }
                if (w > 16) warn.push(`السطر ${r + 1} أطول من 16 خانة وسيُقصّ.`);
                if (/[^\x20-\x7E]/.test(t)) warn.push(`السطر ${r + 1} فيه أحرف عربية أو خاصة: الشاشة لا تعرضها، اكتب بالإنجليزية.`);
            });
            (sc.syms || []).forEach(p => { const s = m.symbols[p.id]; if (s && p.col + s.w > LCD_COLS) warn.push('رمز موضوع يتجاوز آخر العمود وسيُقصّ.'); });
            const wEl = document.getElementById('lcd-warn');
            if (wEl) wEl.innerHTML = warn.map(w => '⚠️ ' + w).join('<br>');
            const used = document.getElementById('lcd-slots');
            if (used) used.textContent = `الذاكرة: ${lcdUsed()} من ${LCD_SLOTS} خانات رموز`;
        }

        function lcdPlay() {
            const m = lcd(), btn = document.getElementById('lcd-play');
            if (lcdPlayTimer) { clearTimeout(lcdPlayTimer); lcdPlayTimer = null; lcdPlayIdx = null; if (btn) btn.textContent = '▶ تشغيل المعاينة'; lcdPreview(); return; }
            if (btn) btn.textContent = '⏹ إيقاف';
            lcdPlayIdx = 0;
            const step = () => {
                if (lcdPlayIdx == null) return;
                lcdPreview();
                const ms = Math.min(4000, Math.max(120, lcdMs(m.screens[lcdPlayIdx])));
                lcdPlayTimer = setTimeout(() => { lcdPlayIdx = (lcdPlayIdx + 1) % m.screens.length; step(); }, ms);
            };
            step();
        }

        function lcdStopPlay() { if (lcdPlayTimer) { clearTimeout(lcdPlayTimer); lcdPlayTimer = null; } lcdPlayIdx = null; const b = document.getElementById('lcd-play'); if (b) b.textContent = '▶ تشغيل المعاينة'; }
        function lcdLight() { renderProjectCode(); lcdPreview(); }
        function lcdFull() { lcdStopPlay(); renderProjectCode(); renderLcdStudio(); }

        /* ---------- محرر الشاشات ---------- */
        function lcdAddScreen() {
            const m = lcd(); if (m.screens.length >= LCD_MAX_SCREENS) { showToast('الحد الأقصى ' + LCD_MAX_SCREENS + ' شاشات'); return; }
            m.screens.push({ l1: '', l2: '', dur: '2', unit: 's', syms: [] }); m.cur = m.screens.length - 1; lcdFull();
        }
        function lcdDupScreen() {
            const m = lcd(); if (m.screens.length >= LCD_MAX_SCREENS) { showToast('الحد الأقصى ' + LCD_MAX_SCREENS + ' شاشات'); return; }
            m.screens.splice(m.cur + 1, 0, JSON.parse(JSON.stringify(m.screens[m.cur]))); m.cur++; lcdFull();
        }
        function lcdDelScreen() {
            const m = lcd(); if (m.screens.length <= 1) return;
            m.screens.splice(m.cur, 1); m.cur = Math.min(m.cur, m.screens.length - 1); lcdFull();
        }
        function lcdSelScreen(i) { lcd().cur = i; lcdStopPlay(); renderLcdStudio(); }
        let lcdFocusLine = 1;
        function lcdFocus(n) { lcdFocusLine = n; }
        function lcdLine(n, v) { lcd().screens[lcd().cur]['l' + n] = v; lcdLight(); }
        function lcdDur(v) { lcd().screens[lcd().cur].dur = v; lcdLight(); }
        function lcdUnit(v) { lcd().screens[lcd().cur].unit = v; lcdLight(); }

        function lcdInsertToken(n) {
            const el = document.getElementById('lcd-l' + lcdFocusLine), tok = '{' + n + '}';
            const a = el.selectionStart == null ? el.value.length : el.selectionStart, b = el.selectionEnd == null ? a : el.selectionEnd;
            el.value = el.value.slice(0, a) + tok + el.value.slice(b);
            el.focus(); el.setSelectionRange(a + tok.length, a + tok.length);
            lcdLine(lcdFocusLine, el.value);
        }

        function lcdAddPlaced() {
            const m = lcd(); if (!m.symbols.length) { showToast('أنشئ رمزاً أولاً'); return; }
            m.screens[m.cur].syms.push({ id: 0, col: 0, row: 0 }); lcdFull();
        }
        function lcdPlacedSet(pi, key, v) {
            const m = lcd(), p = m.screens[m.cur].syms[pi]; if (!p) return;
            p[key] = Math.max(0, Math.min(key === 'col' ? LCD_COLS - 1 : (key === 'row' ? 1 : m.symbols.length - 1), parseInt(v) || 0));
            if (m.symbols[p.id] && m.symbols[p.id].h === 2) p.row = 0;
            if (key === 'col') lcdLight(); else lcdFull();
        }
        function lcdPlacedDel(pi) { const m = lcd(); m.screens[m.cur].syms.splice(pi, 1); lcdFull(); }

        /* ---------- محرر الرموز ---------- */
        function lcdSelSym(i) { lcd().curSym = i; renderLcdStudio(); }

        function lcdNewSym(kind) {
            const m = lcd();
            const w = kind === 'big' ? 2 : 1, h = kind === 'big' ? 2 : 1;
            if (lcdUsed() + w * h > LCD_SLOTS) { showToast(`لا توجد خانات كافية (المتبقي ${LCD_SLOTS - lcdUsed()})`); return; }
            const s = { name: kind === 'big' ? 'قلب كبير' : 'رمز جديد', w, h, px: kind === 'big' ? lcdHeart(2, 2) : lcdBlank(1, 1) };
            m.symbols.push(s); m.curSym = m.symbols.length - 1;
            if (kind === 'big') { const sc = m.screens[m.cur]; sc.syms.push({ id: m.curSym, col: 7, row: 0 }); showToast('أُضيف قلب كبير ووُضع في منتصف الشاشة الحالية'); }
            lcdFull();
        }

        function lcdSymName(v) { const s = lcd().symbols[lcd().curSym]; if (s) { s.name = v; lcdLight(); const chip = document.querySelector('.lcd-chip.active'); if (chip) chip.firstChild.nodeValue = (lcd().curSym + 1) + ': ' + (v || 'رمز') + ' '; } }

        function lcdSymSize(w, h) {
            const m = lcd(), s = m.symbols[m.curSym]; if (!s) return;
            if (lcdUsed() - s.w * s.h + w * h > LCD_SLOTS) { showToast(`لا توجد خانات كافية لهذا الحجم (المتاح ${LCD_SLOTS - lcdUsed() + s.w * s.h})`); renderLcdStudio(); return; }
            s.px = lcdResize(s.px, w, h); s.w = w; s.h = h;
            m.screens.forEach(sc => sc.syms.forEach(p => { if (p.id === m.curSym && h === 2) p.row = 0; }));
            lcdFull();
        }

        function lcdSymAction(a) {
            const m = lcd(), s = m.symbols[m.curSym]; if (!s) return;
            if (a === 'clear') s.px = lcdBlank(s.w, s.h);
            else if (a === 'fill') s.px = s.px.map(r => r.map(() => 1));
            else if (a === 'invert') s.px = s.px.map(r => r.map(v => v ? 0 : 1));
            else if (a === 'heart') s.px = lcdHeart(s.w, s.h);
            else if (LCD_PRESETS_1x1[a] && s.w === 1 && s.h === 1) s.px = lcdFromRows(LCD_PRESETS_1x1[a]);
            lcdFull();
        }

        function lcdDelSym() {
            const m = lcd(), k = m.curSym; if (!m.symbols[k]) return;
            m.symbols.splice(k, 1);
            m.screens.forEach(sc => {
                sc.syms = sc.syms.filter(p => p.id !== k).map(p => ({ ...p, id: p.id > k ? p.id - 1 : p.id }));
                const fix = t => String(t).replace(/\{(\d+)\}/g, (all, n) => (+n === k + 1 ? '' : (+n > k + 1 ? '{' + (+n - 1) + '}' : all)));
                sc.l1 = fix(sc.l1); sc.l2 = fix(sc.l2);
            });
            m.curSym = Math.max(0, Math.min(m.curSym, m.symbols.length - 1));
            lcdFull();
        }

        function lcdPxSet(x, y, v) {
            const s = lcd().symbols[lcd().curSym]; if (!s || s.px[y] == null || s.px[y][x] === v) return;
            s.px[y][x] = v;
            const c = document.querySelector(`#lcd-px [data-x="${x}"][data-y="${y}"]`); if (c) c.classList.toggle('on', !!v);
            lcdLight();
        }
        function lcdPxDown(e) {
            const c = e.target.closest ? e.target.closest('[data-x]') : null; if (!c) return;
            e.preventDefault();
            const s = lcd().symbols[lcd().curSym], x = +c.dataset.x, y = +c.dataset.y;
            lcdPaint = s.px[y][x] ? 0 : 1; lcdPxSet(x, y, lcdPaint);
        }
        document.addEventListener('pointermove', e => {
            if (lcdPaint === null) return;
            const el = document.elementFromPoint(e.clientX, e.clientY), c = el && el.closest ? el.closest('#lcd-px [data-x]') : null;
            if (c) lcdPxSet(+c.dataset.x, +c.dataset.y, lcdPaint);
        });
        ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { lcdPaint = null; }));

        /* ---------- بناء الواجهة ---------- */
        function renderLcdStudio() {
            const box = document.getElementById('lcd-studio'); if (!box) return;
            const m = lcd();
            m.cur = Math.max(0, Math.min(m.cur, m.screens.length - 1));
            m.curSym = Math.max(0, Math.min(m.curSym, m.symbols.length - 1));
            const sc = m.screens[m.cur], s = m.symbols[m.curSym];

            const tabs = m.screens.map((_, i) => `<button class="diagram-btn ${i === m.cur ? 'active' : ''}" onclick="lcdSelScreen(${i})">شاشة ${i + 1}</button>`).join('') +
                `<button class="diagram-btn" onclick="lcdAddScreen()">＋ شاشة</button>`;

            const tokenBtns = m.symbols.map((t, i) => t.h === 1
                ? `<button class="lcd-mini" onclick="lcdInsertToken(${i + 1})" title="إدراج الرمز ${i + 1} في النص">${lcdEsc(t.name || 'رمز')} <code>{${i + 1}}</code></button>` : '').join('');

            const placed = sc.syms.map((p, pi) => {
                const ps = m.symbols[p.id];
                return `<div class="lcd-placed">
                    <select onchange="lcdPlacedSet(${pi}, 'id', this.value)">${m.symbols.map((t, i) => `<option value="${i}" ${i === p.id ? 'selected' : ''}>${i + 1}: ${lcdEsc(t.name || 'رمز')} (${t.w}×${t.h})</option>`).join('')}</select>
                    <label>عمود <input type="number" min="0" max="15" value="${p.col}" oninput="lcdPlacedSet(${pi}, 'col', this.value)"></label>
                    <label>سطر <select onchange="lcdPlacedSet(${pi}, 'row', this.value)" ${ps && ps.h === 2 ? 'disabled' : ''}><option value="0" ${p.row === 0 ? 'selected' : ''}>1</option><option value="1" ${p.row === 1 ? 'selected' : ''}>2</option></select></label>
                    <button class="lcd-mini danger" onclick="lcdPlacedDel(${pi})">✕</button></div>`;
            }).join('');

            const chips = m.symbols.map((t, i) => `<button class="diagram-btn lcd-chip ${i === m.curSym ? 'active' : ''}" onclick="lcdSelSym(${i})">${i + 1}: ${lcdEsc(t.name || 'رمز')} <small>(${t.w}×${t.h})</small></button>`).join('');
            const cell = s ? Math.max(12, Math.min(34, Math.floor(230 / (s.w * 5)))) : 30;
            let grid = '';
            if (s) for (let y = 0; y < s.h * 8; y++) for (let x = 0; x < s.w * 5; x++)
                grid += `<div data-x="${x}" data-y="${y}" class="px ${s.px[y][x] ? 'on' : ''} ${x % 5 === 4 && x < s.w * 5 - 1 ? 'bx' : ''} ${y % 8 === 7 && y < s.h * 8 - 1 ? 'by' : ''}"></div>`;
            const opt = (n, cur, max) => Array.from({ length: max }, (_, i) => `<option value="${i + 1}" ${cur === i + 1 ? 'selected' : ''}>${i + 1}</option>`).join('');

            box.innerHTML = `
                <div class="lcd-title">📟 استوديو الشاشة: ماذا تكتب، كم تبقى، وما الرموز</div>
                <div class="lcd-cols">
                  <div class="lcd-col">
                    <div class="lcd-label">🖥️ معاينة الشاشة <span id="lcd-preview-label"></span></div>
                    <div class="lcd-screen" id="lcd-preview"></div>
                    <div class="lcd-row"><button class="diagram-btn" id="lcd-play" onclick="lcdPlay()">${lcdPlayTimer ? '⏹ إيقاف' : '▶ تشغيل المعاينة'}</button>
                      <span class="lcd-muted">المعاينة تقصّر الأزمنة الطويلة إلى 4 ثوانٍ</span></div>
                    <div class="lcd-label">🗂️ الشاشات (تتبدّل بالتتابع بعد مدة كل واحدة)</div>
                    <div class="diagram-btns">${tabs}</div>
                    <div class="lcd-fields">
                      <div class="input-group"><label>السطر الأول <span class="lcd-count" id="lcd-c1"></span></label>
                        <input type="text" id="lcd-l1" value="${lcdEsc(sc.l1)}" onfocus="lcdFocus(1)" oninput="lcdLine(1, this.value)"></div>
                      <div class="input-group"><label>السطر الثاني <span class="lcd-count" id="lcd-c2"></span></label>
                        <input type="text" id="lcd-l2" value="${lcdEsc(sc.l2)}" onfocus="lcdFocus(2)" oninput="lcdLine(2, this.value)"></div>
                      <div class="lcd-muted">${tokenBtns ? 'إدراج رمز داخل النص: ' + tokenBtns : 'ارسم رمزاً من اليمين ثم أدرجه هنا.'}</div>
                      <div class="lcd-dur">
                        <div class="input-group"><label>مدة بقاء هذه الشاشة${m.screens.length < 2 ? ' (تُستعمل عند وجود أكثر من شاشة)' : ''}:</label>
                          <input type="number" min="1" step="any" id="lcd-dur" value="${lcdEsc(sc.dur)}" oninput="lcdDur(this.value)"></div>
                        <div class="input-group"><label>الوحدة:</label>
                          <select onchange="lcdUnit(this.value)"><option value="ms" ${sc.unit === 'ms' ? 'selected' : ''}>ملي ثانية (ms)</option><option value="s" ${sc.unit === 's' ? 'selected' : ''}>ثانية</option></select></div>
                      </div>
                      <div class="lcd-label">📍 رموز موضوعة في مكان محدد (مناسبة للرموز الكبيرة)</div>
                      ${placed || '<div class="lcd-muted">لا يوجد.</div>'}
                      <div class="lcd-row"><button class="lcd-mini" onclick="lcdAddPlaced()">＋ وضع رمز في الشاشة</button>
                        <button class="lcd-mini" onclick="lcdDupScreen()">⧉ نسخ الشاشة</button>
                        <button class="lcd-mini danger" onclick="lcdDelScreen()" ${m.screens.length < 2 ? 'disabled' : ''}>🗑 حذف الشاشة</button></div>
                      <div class="lcd-warn" id="lcd-warn"></div>
                    </div>
                  </div>
                  <div class="lcd-col">
                    <div class="lcd-label">🎨 الرموز المخصصة <span class="lcd-muted" id="lcd-slots"></span></div>
                    <div class="diagram-btns">${chips}</div>
                    <div class="lcd-row"><button class="lcd-mini" onclick="lcdNewSym('small')">＋ رمز جديد</button>
                      <button class="lcd-mini" onclick="lcdNewSym('big')">❤ قلب كبير 2×2</button></div>
                    ${s ? `
                    <div class="lcd-fields">
                      <div class="input-group"><label>اسم الرمز:</label><input type="text" value="${lcdEsc(s.name)}" oninput="lcdSymName(this.value)"></div>
                      <div class="lcd-dur">
                        <div class="input-group"><label>العرض (خانات):</label><select onchange="lcdSymSize(+this.value, ${s.h})">${opt('w', s.w, 3)}</select></div>
                        <div class="input-group"><label>الارتفاع (سطور):</label><select onchange="lcdSymSize(${s.w}, +this.value)">${opt('h', s.h, 2)}</select></div>
                      </div>
                      <div class="lcd-muted">كلما كبّرت العرض والارتفاع صار الرمز أكبر على الشاشة، لكنه يستهلك خانات أكثر (${s.w * s.h} من أصل ${LCD_SLOTS}). اضغط أو اسحب على المربعات للرسم.</div>
                      <div class="px-wrap"><div id="lcd-px" class="px-grid" style="--cell:${cell}px; grid-template-columns: repeat(${s.w * 5}, var(--cell));" onpointerdown="lcdPxDown(event)">${grid}</div></div>
                      <div class="lcd-row">
                        <button class="lcd-mini" onclick="lcdSymAction('heart')">❤ قلب</button>
                        ${s.w === 1 && s.h === 1 ? `<button class="lcd-mini" onclick="lcdSymAction('smile')">🙂 وجه</button><button class="lcd-mini" onclick="lcdSymAction('arrow')">➡ سهم</button><button class="lcd-mini" onclick="lcdSymAction('check')">✔ صح</button><button class="lcd-mini" onclick="lcdSymAction('star')">★ نجمة</button>` : ''}
                        <button class="lcd-mini" onclick="lcdSymAction('invert')">◐ عكس</button>
                        <button class="lcd-mini" onclick="lcdSymAction('fill')">⬛ تعبئة</button>
                        <button class="lcd-mini" onclick="lcdSymAction('clear')">⬜ مسح</button>
                        <button class="lcd-mini danger" onclick="lcdDelSym()">🗑 حذف الرمز</button>
                      </div>
                    </div>` : '<div class="lcd-muted" style="margin-top:10px;">لا توجد رموز بعد. اضغط «رمز جديد» أو «قلب كبير».</div>'}
                  </div>
                </div>`;
            lcdPreview();
        }

        function lcdInitDefaults() {
            const m = lcd();
            m.symbols = [{ name: 'قلب', w: 1, h: 1, px: lcdFromRows(LCD_PRESETS_1x1.heart) }];
            m.screens = [
                { l1: 'Hello World', l2: 'I {1} Arduino', dur: '2', unit: 's', syms: [] },
                { l1: 'Screen 2', l2: 'Delay = 500 ms', dur: '500', unit: 'ms', syms: [] }
            ];
            m.cur = 0; m.curSym = 0;
        }

        function updateLcdBlock() {
            updateLcdWiring();
            const el = document.getElementById('lcd-studio'); if (!el) return;
            if (currentProject === 'lcd') { el.style.display = 'block'; if (!el.dataset.built) { el.dataset.built = '1'; renderLcdStudio(); } }
            else { el.style.display = 'none'; lcdStopPlay(); }
        }
        lcdInitDefaults();



        /* =====================================================================
           كيفية وضع التوصيلات: مخطط تفاعلي + خطوات مرتبة (مع I2C وبدونه)
           ===================================================================== */
        let lcdWireSel = -1, lcdWireSig = '';
        const lcdStepDone = {};

        function lcdWireRows() {
            const m = lcd(), D = p => 'D' + String(p).trim();
            if (m.method === 'i2c') return [
                { pin: 'GND', t: 'GND', c: '#475569', d: 'الأرضي: وصّله بأي رجل GND في الأردوينو (سلك أسود).' },
                { pin: 'VCC', t: '5V', c: '#dc2626', d: 'التغذية 5 فولت من الأردوينو (سلك أحمر).' },
                { pin: 'SDA', t: 'A4', c: '#2563eb', d: 'خط البيانات: A4 في UNO و Nano (في Mega هو الرجل 20، وفي الغالب مكتوب SDA على اللوحة).' },
                { pin: 'SCL', t: 'A5', c: '#ca8a04', d: 'خط الساعة: A5 في UNO و Nano (في Mega هو الرجل 21، وفي الغالب مكتوب SCL على اللوحة).' }
            ];
            return [
                { n: 1, pin: 'VSS', t: 'GND', c: '#475569', d: 'الأرضي (GND) للشاشة.' },
                { n: 2, pin: 'VDD', t: '5V', c: '#dc2626', d: 'تغذية الشاشة 5 فولت.' },
                { n: 3, pin: 'V0', t: 'POT 10k', pot: true, c: '#0d9488', d: 'التباين: وصّله بالرجل الوسطى للبوتنشيومتر 10k (طرفاه الآخران: أحدهما 5V والآخر GND). دوّره حتى تظهر الأحرف.' },
                { n: 4, pin: 'RS', t: D(m.rs), c: '#2563eb', d: 'RS: يحدد هل المرسَل أمر أم حرف. يوصّل بالمنفذ ' + D(m.rs) + '.' },
                { n: 5, pin: 'RW', t: 'GND', c: '#475569', d: 'RW: يوصّل بـ GND دائماً لأننا نكتب على الشاشة فقط.' },
                { n: 6, pin: 'E', t: D(m.en), c: '#0891b2', d: 'E (Enable): نبضة تُثبّت البيانات. يوصّل بالمنفذ ' + D(m.en) + '.' },
                { n: 7, pin: 'D0', nc: true, d: 'D0: لا توصّل (نعمل بوضع 4-bit).' },
                { n: 8, pin: 'D1', nc: true, d: 'D1: لا توصّل.' },
                { n: 9, pin: 'D2', nc: true, d: 'D2: لا توصّل.' },
                { n: 10, pin: 'D3', nc: true, d: 'D3: لا توصّل.' },
                { n: 11, pin: 'D4', t: D(m.d4), c: '#16a34a', d: 'D4: خط بيانات، يوصّل بالمنفذ ' + D(m.d4) + '.' },
                { n: 12, pin: 'D5', t: D(m.d5), c: '#ca8a04', d: 'D5: خط بيانات، يوصّل بالمنفذ ' + D(m.d5) + '.' },
                { n: 13, pin: 'D6', t: D(m.d6), c: '#9333ea', d: 'D6: خط بيانات، يوصّل بالمنفذ ' + D(m.d6) + '.' },
                { n: 14, pin: 'D7', t: D(m.d7), c: '#ea580c', d: 'D7: خط بيانات، يوصّل بالمنفذ ' + D(m.d7) + '.' },
                { n: 15, pin: 'A', t: '5V', c: '#dc2626', res: true, d: 'A (الإضاءة الخلفية +): وصّله بـ 5V عبر مقاومة 220Ω حتى لا تحترق الإضاءة.' },
                { n: 16, pin: 'K', t: 'GND', c: '#475569', d: 'K (الإضاءة الخلفية −): وصّله بـ GND.' }
            ];
        }

        function lcdWireSvg(rows, i2c) {
            const rh = i2c ? 58 : 30, top = 56, W = 640, H = top + rows.length * rh + 14;
            let s = `<svg class="lcd-wire-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="مخطط توصيل شاشة LCD">`;
            s += `<rect x="8" y="${top - 26}" width="196" height="${rows.length * rh + 16}" rx="12" class="lw-body"/>`;
            s += `<text x="106" y="${top - 38}" text-anchor="middle" class="lw-t b">${i2c ? 'وحدة I2C (خلف الشاشة)' : 'شاشة LCD 16×2 (الأرجل)'}</text>`;
            s += `<rect x="436" y="${top - 26}" width="196" height="${rows.length * rh + 16}" rx="12" class="lw-body"/>`;
            s += `<text x="534" y="${top - 38}" text-anchor="middle" class="lw-t b">ARDUINO UNO</text>`;
            rows.forEach((r, i) => {
                const y = top + i * rh + rh / 2 - 10, sel = i === lcdWireSel;
                s += `<g class="lw-row ${sel ? 'sel' : ''}" onclick="lcdWireClick(${i})">`;
                if (sel) s += `<rect x="4" y="${y - rh / 2 + 4}" width="632" height="${rh - 2}" rx="8" class="lw-hl"/>`;
                s += `<text x="190" y="${y + 4}" text-anchor="end" class="lw-t">${r.pin}</text>`;
                s += `<circle cx="218" cy="${y}" r="11" fill="${r.nc ? '#94a3b8' : r.c}"/><text x="218" y="${y + 4}" text-anchor="middle" class="lw-n">${r.n || i + 1}</text>`;
                if (r.nc) {
                    s += `<line x1="231" y1="${y}" x2="300" y2="${y}" stroke="#94a3b8" stroke-width="3" stroke-dasharray="5 5"/>`;
                    s += `<text x="320" y="${y + 6}" fill="#dc2626" style="font:800 18px sans-serif">✕</text><text x="344" y="${y + 4}" class="lw-t m">غير موصول</text>`;
                } else {
                    s += `<line x1="231" y1="${y}" x2="446" y2="${y}" stroke="transparent" stroke-width="22"/>`;
                    s += `<line x1="231" y1="${y}" x2="446" y2="${y}" stroke="${r.c}" stroke-width="${sel ? 7 : 4}" stroke-linecap="round"/>`;
                    if (r.res) s += `<rect x="296" y="${y - 7}" width="56" height="14" rx="3" fill="#fde68a" stroke="#92400e"/><text x="324" y="${y + 4}" text-anchor="middle" style="font:700 10px sans-serif;fill:#451a03">220Ω</text>`;
                    const tw = r.pot ? 108 : 70;
                    s += `<rect x="452" y="${y - 11}" width="${tw}" height="22" rx="6" fill="${r.c}"/><text x="${452 + tw / 2}" y="${y + 4}" text-anchor="middle" style="font:800 12px sans-serif;fill:#fff">${lcdEsc(r.t)}</text>`;
                    if (r.pot) s += `<text x="${452 + tw + 6}" y="${y + 4}" class="lw-t m">المنتصف</text>`;
                }
                s += `</g>`;
            });
            return s + '</svg>';
        }

        function lcdWireSteps() {
            const m = lcd(), D = p => 'D' + String(p).trim();
            if (m.method === 'i2c') return [
                ['i0', 'افصل الأردوينو عن الكهرباء (كابل USB) قبل أي توصيل.'],
                ['i1', '⚫ GND: من رجل GND في وحدة I2C إلى GND في الأردوينو.'],
                ['i2', '🔴 VCC: من رجل VCC في وحدة I2C إلى 5V في الأردوينو.'],
                ['i3', '🔵 SDA: من رجل SDA في وحدة I2C إلى A4 في الأردوينو.'],
                ['i4', '🟡 SCL: من رجل SCL في وحدة I2C إلى A5 في الأردوينو.'],
                ['i5', 'ثبّت مكتبة LiquidCrystal I2C من Library Manager ثم ارفع الكود.'],
                ['i6', 'إن أضاءت الشاشة بدون أحرف: دوّر البوتنشيومتر الأزرق الصغير خلف الشاشة، أو غيّر العنوان إلى 0x3F.']
            ];
            return [
                ['p0', 'افصل الأردوينو عن الكهرباء (كابل USB) قبل أي توصيل، وركّب الشاشة بحيث تكون أرجلها 1 إلى 16 واضحة.'],
                ['p1', '⚫ GND: الأرجل 1 (VSS) و 5 (RW) و 16 (K) كلها إلى GND.'],
                ['p2', '🔴 5V: الرجل 2 (VDD) إلى 5V.'],
                ['p3', '🎛️ التباين: بوتنشيومتر 10k، طرف إلى 5V وطرف إلى GND، والرجل الوسطى إلى رجل 3 (V0).'],
                ['p4', `🔵 RS (رجل 4) إلى ${D(m.rs)}، و E (رجل 6) إلى ${D(m.en)}.`],
                ['p5', `📶 البيانات: D4 (رجل 11) إلى ${D(m.d4)}، D5 (رجل 12) إلى ${D(m.d5)}، D6 (رجل 13) إلى ${D(m.d6)}، D7 (رجل 14) إلى ${D(m.d7)}.`],
                ['p6', '💡 الإضاءة: رجل 15 (A) إلى 5V عبر مقاومة 220Ω.'],
                ['p7', '❌ الأرجل 7 إلى 10 (D0 إلى D3): اتركها بدون توصيل.'],
                ['p8', 'ارفع الكود ثم دوّر البوتنشيومتر حتى تظهر الأحرف بوضوح.']
            ];
        }

        function lcdWireClick(i) { lcdWireSel = (lcdWireSel === i) ? -1 : i; lcdWireSig = ''; updateLcdWiring(true); }
        function lcdStepTog(k, v) { lcdStepDone[k] = v; updateLcdWiring(true); }

        function updateLcdWiring(force) {
            const box = document.getElementById('lcd-wiring'); if (!box) return;
            if (currentProject !== 'lcd') { box.style.display = 'none'; return; }
            box.style.display = 'block';
            const m = lcd(), sig = [m.method, m.addr, m.rs, m.en, m.d4, m.d5, m.d6, m.d7, lcdWireSel].join('|');
            if (!force && sig === lcdWireSig && box.dataset.built) return;
            lcdWireSig = sig; box.dataset.built = '1';
            const i2c = m.method === 'i2c', rows = lcdWireRows(), steps = lcdWireSteps();
            const done = steps.filter(([k]) => lcdStepDone[k]).length;
            const sel = rows[lcdWireSel];
            box.innerHTML = `
                <div class="lcd-title">🔌 كيفية وضع التوصيلات ${i2c ? '(مع قطعة I2C خلف الشاشة)' : '(بدون I2C: توصيل مباشر)'}</div>
                <div class="lcd-muted">اضغط على أي سلك لتظهر تفاصيله. ${i2c ? '4 أسلاك فقط.' : '12 سلكاً (الأرجل 7 إلى 10 تُترك فارغة).'}</div>
                <div class="lw-wrap">${lcdWireSvg(rows, i2c)}</div>
                <div class="lw-info">${sel ? `<b>${i2c ? sel.pin : 'رجل ' + sel.n + ' (' + sel.pin + ')'}</b> ${sel.nc ? '' : '⟵ <b>' + lcdEsc(sel.t) + '</b>'}<br>${lcdEsc(sel.d)}` : '👆 اضغط على سلك في الرسم لتعرف أين يتوصل ولماذا.'}</div>
                <div class="lcd-label">📋 الخطوات بالترتيب <span class="lcd-muted">(${done} من ${steps.length} تمّت)</span></div>
                <div class="lw-bar"><div style="width:${Math.round(done / steps.length * 100)}%"></div></div>
                <div class="lw-steps">${steps.map(([k, t], n) => `<label class="lw-step ${lcdStepDone[k] ? 'done' : ''}"><input type="checkbox" ${lcdStepDone[k] ? 'checked' : ''} onchange="lcdStepTog('${k}', this.checked)"><span class="lw-num">${n + 1}</span><span>${lcdEsc(t)}</span></label>`).join('')}</div>`;
        }

        function updateState(project, key, value) {
            stateMemory[project][key] = value;
            saveStateMemory();
            if (key === 'count') renderModeBar();
            if (project === 'lcd' && key === 'method') {
                document.getElementById('dynamic-inputs').innerHTML = projectDatabase['lcd'].buildControls();
                document.getElementById('project-note').innerText = projectDatabase['lcd'].note;
            }
            renderProjectCode();
        }

        function formatCodeSection(codeText) {
            if (!codeText) return '';
            return codeText.split('\n').map((line) => {
                return `<div class="code-line">
                    <span class="line-number" data-notr>#</span>
                    <span class="code-content">${escapeHtml(line)}</span>
                </div>`;
            }).join('');
        }

        function updateLineNumbers() {
            document.querySelectorAll('.code-container').forEach(container => {
                container.querySelectorAll('.code-line').forEach((row, idx) => {
                    row.querySelector('.line-number').innerText = idx + 1;
                });
            });
        }

        function escapeHtml(text) {
            return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        }

        function copySingleLine(element) {
            const row = element.closest('.code-line');
            const codeText = row.querySelector('.code-content').innerText;
            clipWrite(codeText).then(() => {
                showToast(`📋 تم نسخ السطر رقم [${element.innerText}]!`);
            });
        }

        const isDisplayProject = id => id === 'segment' || id === 'shift-reg';

        // شريط الاختيار: مباشر / 74HC595  +  عدد الشاشات أو الشرائح
        function renderModeBar() {
            const bar = document.getElementById('mode-bar');
            if (!isDisplayProject(currentProject)) { bar.style.display = 'none'; return; }
            bar.style.display = 'flex';
            document.getElementById('mode-type').innerHTML =
                `<button class="${isAnode() ? 'on' : ''}" onclick="setSegType('anode')">➕ Common Anode (أنود)</button>` +
                `<button class="${!isAnode() ? 'on' : ''}" onclick="setSegType('cathode')">➖ Common Cathode (كاثود)</button>`;
            document.getElementById('mode-fmt').innerHTML =
                `<button class="${numFmt === 'bin' ? 'on' : ''}" onclick="setNumFmt('bin')">🔢 ثنائي (Binary)</button>` +
                `<button class="${numFmt === 'hex' ? 'on' : ''}" onclick="setNumFmt('hex')">🔣 ست عشري (HEX)</button>`;
            const isSeg = currentProject === 'segment';
            const cur = parseInt(stateMemory[currentProject].count) || 1;
            document.getElementById('mode-method').innerHTML =
                `<button class="${isSeg ? 'on' : ''}" onclick="setDisplayMode('segment')">🔌 مباشر على الأردوينو</button>` +
                `<button class="${!isSeg ? 'on' : ''}" onclick="setDisplayMode('shift-reg')">⚡ عبر مسجل الإزاحة 74HC595</button>`;
            document.getElementById('mode-count-label').textContent = isSeg ? 'عدد الشاشات:' : 'عدد الشرائح / الشاشات:';
            const opts = [[1, 'شاشة واحدة'], [2, 'شاشتان']];
            if (isSeg) {
                document.getElementById('mode-count').innerHTML = qStep(cur, 'setDisplayCount(segCount()-1)', 'setDisplayCount(segCount()+1)', 'setDisplayCount(parseInt(this.value)||1)');
            } else {
                const rn = shiftCount();
                const lbl = rn === 1 ? 'شريحة واحدة' : rn === 2 ? 'شريحتان' : rn + ' شرائح';
                document.getElementById('mode-count').innerHTML = qStep(rn, 'bumpRegs(-1)', 'bumpRegs(1)', 'setDisplayCount(parseInt(this.value)||1)');
            }
        }

        // التبديل بين الوضعين مع الحفاظ على العدد المختار
        function setDisplayMode(mode) {
            if (mode === currentProject) return;
            const max = Infinity;
            const c = Math.min(max, parseInt(stateMemory[currentProject].count) || 1);
            stateMemory[mode].count = String(c);
            currentChip = 0;
            switchProject(mode);
        }

        function setSegType(t) {
            segType = t;
            renderModeBar();
            document.getElementById('project-note').innerText = projectDatabase[currentProject].note;
            renderProjectCode();
        }

        function setDisplayCount(n) {
            n = Math.max(1, parseInt(n) || 1);
            stateMemory[currentProject].count = String(n);
            currentChip = 0;
            document.getElementById('dynamic-inputs').innerHTML = projectDatabase[currentProject].buildControls();
            renderModeBar();
            renderProjectCode();
        }

        function switchProject(projectId) {
            currentProject = projectId;
            document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
            document.getElementById(isDisplayProject(projectId) ? 'btn-display' : projectId === 'serial-input' ? 'btn-buzzer' : `btn-${projectId}`).classList.add('active');

            const proj = projectDatabase[projectId];

            document.getElementById('project-title').innerText = proj.title;
            document.getElementById('panel-title').innerText = proj.panelName;
            document.getElementById('project-note').innerText = proj.note;

            const imgBlock = document.getElementById('image-block');
            const wiringBlock = document.getElementById('wiring-block');
            const isDiagram = diagramProjects.includes(projectId) || projectId === 'lcd';
            wiringBlock.style.display = isDiagram ? 'none' : '';

            // صورة المكوّن في رأس الصفحة (صفحة 7-Segment ومسجل الإزاحة)
            const hImg = document.getElementById('header-img');
            if (isDiagram && proj.hasImage) {
                hImg.onerror = () => {
                    if (hImg.getAttribute('src') !== IMG.fallback) {
                        hImg.alt = IMG_ALT.fallback;
                        hImg.src = IMG.fallback;
                    } else {
                        hImg.style.display = 'none';
                    }
                };
                hImg.onload = () => { hImg.style.display = ''; };
                hImg.alt = IMG_ALT[projectId] || IMG_ALT.fallback;
                hImg.src = encodeURI(proj.imageUrl || IMG.fallback);
            } else {
                hImg.style.display = 'none';
            }

            if (proj.hasImage && !isDiagram) {
                imgBlock.style.display = 'flex';
                wiringBlock.classList.remove('no-image');
                const img = document.getElementById('project-image');
                img.onerror = () => {
                    if (img.getAttribute('src') !== IMG.fallback) {
                        img.alt = IMG_ALT.fallback;
                        img.src = IMG.fallback;
                    } else {
                        imgBlock.style.display = 'none';
                        wiringBlock.classList.add('no-image');
                    }
                };
                img.alt = IMG_ALT[projectId] || IMG_ALT.fallback;
                img.src = encodeURI(proj.imageUrl || IMG.fallback);
            } else {
                imgBlock.style.display = 'none';
                wiringBlock.classList.add('no-image');
            }

            document.getElementById('dynamic-inputs').innerHTML = proj.buildControls();
            document.getElementById('title-setup').innerHTML = `<span>■</span> ${proj.setupTitle}`;
            document.getElementById('title-loop').innerHTML = `<span>■</span> ${proj.loopTitle}`;

            patOrder = projectId === 'shift-reg' ? 'lsb' : 'msb';   // الترتيب الافتراضي للجدول
            renderModeBar();
            renderProjectCode();
        }

        function renderProjectCode() {
            const proj = projectDatabase[currentProject];
            const codeData = proj.generate();
            const wiringData = proj.wiring();

            document.getElementById('code-global').innerHTML = formatCodeSection(codeData.global);
            document.getElementById('code-setup').innerHTML = formatCodeSection(codeData.setup);
            document.getElementById('code-loop').innerHTML = formatCodeSection(codeData.loop);

            updateLineNumbers();
            document.getElementById('wiring-list').innerHTML = wiringData.map(item => `<li>${item}</li>`).join('');
            updateDiagramBlock();
        }

        function getRawSectionText(id) {
            let text = [];
            document.getElementById(id).querySelectorAll('.code-content').forEach(span => {
                text.push(span.innerText);
            });
            return text.join('\n');
        }

        function copySection(type) {
            const idMap = { 'global': 'code-global', 'setup': 'code-setup', 'loop': 'code-loop' };
            const rawText = getRawSectionText(idMap[type]);
            clipWrite(rawText).then(() => {
                showToast("تم نسخ المتن المحدد بالكامل!");
            });
        }

        function generateFullCodeString() {
            if (currentProject === 'merge') return mergeFullCode(); if (currentProject === 'link') return lkFull();   // إضافة: كود الدمج الكامل بتعليقات عربية
            return `/* ${L('كود مشروع متكامل', 'Complete project code')}: ${LANG === 'en' ? trText(projectDatabase[currentProject].title) : projectDatabase[currentProject].title} */\n\n${getRawSectionText('code-global')}\n\nvoid setup() {\n${getRawSectionText('code-setup')}\n}\n\nvoid loop() {\n${getRawSectionText('code-loop')}\n}`;
        }

        function copyFullCode() {
            clipWrite(generateFullCodeString()).then(() => {
                showToast("📋 تم نسخ الكود متكاملاً!");
            });
        }

        async function shareFullCode() {
            const textToShare = generateFullCodeString();
            if (navigator.share) {
                try {
                    await navigator.share({ title: `كود مشروع الأردوينو`, text: textToShare });
                    showToast("🚀 تم فتح قائمة التطبيقات بنجاح!");
                } catch (err) { }
            } else {
                clipWrite(textToShare).then(() => {
                    showToast("📋 تم نسخ الكود بالكامل تلقائياً!");
                });
            }
        }

        function showToast(msg) {
            const t = document.getElementById('toast'); t.innerText = msg; t.classList.add('show');
            setTimeout(() => t.classList.remove('show'), 2500);
        }

        /* =====================================================================
           إضافات (v2): تحويل اللغة عربي/إنجليزي • ريجستر بزر + / − • نسخ عدة أسطر بالسحب
           • لوحة أوامر Ctrl+K • اختصارات • تنزيل .ino • نسخ Markdown
           ===================================================================== */
        let LANG = 'ar';
        try { LANG = localStorage.getItem('lang') === 'en' ? 'en' : 'ar'; } catch (e) { }
        const L = (ar, en) => LANG === 'en' ? en : ar;
        const AR_RE = /[\u0600-\u06FF]/;
        const AR_CH = '\\u0621-\\u065F\\u0670-\\u06D3';
        const I18N_ATTRS = ['title', 'placeholder', 'alt', 'aria-label', 'data-tip', 'data-t', 'data-d'];
        const EN_PH = [["إخفاء / إظهار لوحة التحكم (P)", "Hide / show control panel (P)"], ["إخفاء أو إظهار لوحة التحكم", "Hide or show control panel"], ["إخفاء / إظهار القائمة (M)", "Hide / show menu (M)"], ["إخفاء أو إظهار القائمة", "Hide or show menu"], ["الروبوتات المتطورة - جاري التحميل...", "Advanced Robotics - loading..."], ["الروبوتات المتطورة", "Robotics course platform"], ["منصة CSCI445", "CSCI445 Platform"], ["اضغط للتخطي", "Click to skip"], ["المكونات والحساسات الأساسية", "Core components & sensors"], ["شاشة 7-Segment + مسجل الإزاحة (74HC595)", "7-Segment display + Shift Register (74HC595)"], ["شاشة 7-Segment +", "7-Segment display +"], ["مسجل الإزاحة", "Shift Register"], ["شاشة LCD 16x2 (مع I2C / بدون I2C)", "LCD 16x2 display (with / without I2C)"], ["شاشة LCD 16x2 (16 حرف × سطرين)", "LCD 16x2 display (16 characters × 2 lines)"], ["شاشة LCD 16x2", "LCD 16x2 display"], ["محرك السيرفو المستقل", "Standalone servo motor"], ["مستشعر الضوء (LDR)", "Light sensor (LDR)"], ["مستشعر الحرارة والرطوبة", "Temperature & humidity sensor"], ["مستشعر المسافة اللحظي", "Live distance sensor"], ["مستشعر الحركة (PIR)", "Motion sensor (PIR)"], ["الزمور (نغمات / أوامر نصية)", "Buzzer (tones / text commands)"], ["تأثير التنفس الضوئي", "Breathing light effect"], ["صمام الألوان (RGB LED)", "Color LED (RGB LED)"], ["منطق الإشارة النبضية", "Pulse-signal logic"], ["التحكم بالزمور والأوامر النصية", "Buzzer control & text commands"], ["التوليد والمسح العشوائي", "Random generate & clear"], ["لوحة الأرقام 4×4 (Keypad)", "4×4 Keypad"], ["لوحة الأرقام 4×4", "4×4 Keypad"], ["دمج القطع في كود واحد", "Merge parts into one sketch"], ["تحويل للوضع الليلي", "Switch to dark mode"], ["تحويل للوضع العادي", "Switch to light mode"], ["لوحة تحكم المشروع", "Project control panel"], ["نسخ الكود كاملاً (Copy All)", "Copy full code (Copy All)"], ["إرسال مباشر إلى التطبيقات", "Share directly to apps"], ["جاري تحميل البيانات...", "Loading data..."], ["نوع الشاشة:", "Display type:"], ["طريقة التوصيل:", "Wiring method:"], ["العدد:", "Count:"], ["دليل التوصيل الحرفي والرمزي الشامل (مخططك الهندسي):", "Complete literal & symbolic wiring guide (your schematic):"], ["صورة المكوّن", "Component image"], ["مخطط التوصيل", "Wiring diagram"], ["📐 مخطط التوصيل", "📐 Wiring diagram"], ["🔍 الأرجل", "🔍 Pins"], ["دليل التوصيل بالترتيب خطوة بخطوة", "Step-by-step wiring guide"], ["✅ وصّل", "✅ Connect"], ["❌ لا توصّل", "❌ Do not connect"], ["اضغط على السطر لتضيء الوصلة في الرسم", "click a row to highlight the wire in the drawing"], ["جدول الأنماط الجاهزة — اضغط على أي قيمة لنسخها", "Ready-made pattern table — click any value to copy it"], ["المتغيرات والمكتبات العامة (Global Section)", "Global variables & libraries (Global Section)"], ["متن دالة التهيئة (داخل void setup)", "Setup function body (inside void setup)"], ["متن دالة التكرار المستمر (داخل void loop)", "Continuous loop body (inside void loop)"], ["تم النسخ بنجاح!", "Copied successfully!"], ["أنود مشترك", "Common Anode"], ["كاثود مشترك", "Common Cathode"], ["(أنود)", "(Anode)"], ["(كاثود)", "(Cathode)"], ["نغمات تلقائية", "Automatic tones"], ["أوامر نصية من السيريال", "Text commands from Serial"], ["أوامر نصية", "Text commands"], ["تحكم شاشة 7-Segment", "7-Segment control"], ["تحكم مسجل الإزاحة", "Shift register control"], ["متن تهيئة الأطراف والسيريال والاختبار (داخل void setup)", "Pins, Serial & self-test setup (inside void setup)"], ["متن قراءة الأوامر والعد التلقائي (داخل void loop)", "Command reading & auto-count (inside void loop)"], ["مقاومة 220Ω لكل سيجمنت", "220Ω resistor per segment"], ["الدبوس", "pin"], ["عبر R 1k إلى", "through R 1k to"], ["عدد الشاشات:", "Number of displays:"], ["شاشة واحدة (7 منافذ)", "One display (7 ports)"], ["شاشتان (14 منفذ)", "Two displays (14 ports)"], ["أول منفذ (Pin Start = سيجمنت a، من 2 إلى 7):", "First port (Pin Start = segment a, from 2 to 7):"], ["زمن التغيير التلقائي (ms):", "Auto-change time (ms):"], ["عدد الشرائح / الشاشات:", "Number of chips / displays:"], ["شريحة واحدة + شاشة (مثل مخططك)", "One chip + one display (like your schematic)"], ["شريحتان + شاشتان", "Two chips + two displays"], ["ثلاث شرائح + ثلاث شاشات", "Three chips + three displays"], ["منفذ البيانات (dataPin - SER الرجل 14):", "Data port (dataPin - SER pin 14):"], ["منفذ القفل (latchPin - RCLK الرجل 12):", "Latch port (latchPin - RCLK pin 12):"], ["منفذ الساعة (clockPin - SRCLK الرجل 11):", "Clock port (clockPin - SRCLK pin 11):"], ["مع وحدة I2C  •  SDA = A4 ، SCL = A5  •  4 أسلاك فقط", "With I2C module  •  SDA = A4, SCL = A5  •  only 4 wires"], ["بدون I2C  •  RS ، E ، D4 إلى D7  •  6 منافذ رقمية + بوتنشيومتر 10k للتباين", "Without I2C  •  RS, E, D4 to D7  •  6 digital ports + 10k potentiometer for contrast"], ["تحكم شاشة LCD 16x2", "LCD 16x2 control"], ["متن تهيئة الشاشة والرموز المخصصة (داخل void setup)", "Display & custom-symbol setup (inside void setup)"], ["متن عرض الشاشات بالتتابع (داخل void loop)", "Screens shown in sequence (inside void loop)"], ["• GND في وحدة I2C ⟵ GND في الأردوينو.", "• GND on the I2C module ⟵ GND on the Arduino."], ["• VCC في وحدة I2C ⟵ 5V في الأردوينو.", "• VCC on the I2C module ⟵ 5V on the Arduino."], ["• SDA في وحدة I2C ⟵ A4 (أو رجل SDA) في الأردوينو UNO.", "• SDA on the I2C module ⟵ A4 (or the SDA pin) on the Arduino UNO."], ["• SCL في وحدة I2C ⟵ A5 (أو رجل SCL) في الأردوينو UNO.", "• SCL on the I2C module ⟵ A5 (or the SCL pin) on the Arduino UNO."], ["• المكتبة المطلوبة: LiquidCrystal I2C (من Library Manager).", "• Required library: LiquidCrystal I2C (from Library Manager)."], ["• إذا بقيت الشاشة مضيئة بدون أحرف: دوّر البوتنشيومتر الأزرق خلف الشاشة (التباين) أو جرّب العنوان 0x3F بدل 0x27", "• If the screen is lit but shows no characters: turn the blue potentiometer behind the screen (contrast) or try address 0x3F instead of 0x27"], ["• رجل 1 (VSS) ⟵ GND.", "• Pin 1 (VSS) ⟵ GND."], ["• رجل 2 (VDD) ⟵ 5V.", "• Pin 2 (VDD) ⟵ 5V."], ["• رجل 3 (V0) ⟵ منتصف بوتنشيومتر 10k (طرفاه: 5V و GND) للتحكم بالتباين.", "• Pin 3 (V0) ⟵ middle of a 10k potentiometer (its ends: 5V and GND) to control contrast."], ["• رجل 4 (RS) ⟵ المنفذ", "• Pin 4 (RS) ⟵ port"], ["• رجل 5 (RW) ⟵ GND (للكتابة فقط).", "• Pin 5 (RW) ⟵ GND (write-only)."], ["• رجل 6 (E) ⟵ المنفذ", "• Pin 6 (E) ⟵ port"], ["• الأرجل 7 إلى 10 (D0 إلى D3) ⟵ ❌ لا توصّل (نستعمل وضع 4-bit).", "• Pins 7 to 10 (D0 to D3) ⟵ ❌ do not connect (we use 4-bit mode)."], ["• رجل 11 (D4) ⟵", "• Pin 11 (D4) ⟵"], ["، رجل 12 (D5) ⟵", ", pin 12 (D5) ⟵"], ["، رجل 13 (D6) ⟵", ", pin 13 (D6) ⟵"], ["، رجل 14 (D7) ⟵", ", pin 14 (D7) ⟵"], ["• رجل 15 (A) ⟵ 5V عبر مقاومة 220Ω (الإضاءة الخلفية).", "• Pin 15 (A) ⟵ 5V through a 220Ω resistor (backlight)."], ["• رجل 16 (K) ⟵ GND.", "• Pin 16 (K) ⟵ GND."], ["محرك السيرفو الميكانيكي المستقل (Standalone Servo)", "Standalone mechanical servo motor"], ["تحكم حركة السيرفو", "Servo motion control"], ["المتن الداخلي الصافي لسهولة الدمج.", "Clean inner body, easy to merge."], ["متن تهيئة السيرفو (داخل void setup)", "Servo setup (inside void setup)"], ["متن حركة السيرفو (داخل void loop)", "Servo motion (inside void loop)"], ["• السلك البني/الأسود: للأرضي GND.", "• Brown/black wire: to GND."], ["• السلك الأحمر: للطاقة 5V.", "• Red wire: to 5V power."], ["• السلك البرتقالي: إشارة المنفذ المحدد.", "• Orange wire: signal to the selected port."], ["منفذ إشارة السيرفو:", "Servo signal port:"], ["سرعة الخطوة (delay ms):", "Step speed (delay ms):"], ["مستشعر رصد شدة الضوء (LDR Photoresistor)", "Light-intensity sensor (LDR Photoresistor)"], ["تحكم مستشعر الضوء", "Light sensor control"], ["المتن الصافي مهيأ تماماً للنسخ.", "Clean body, fully ready to copy."], ["متن تهيئة حساس الضوء (داخل void setup)", "Light sensor setup (inside void setup)"], ["متن قراءة الضوء (داخل void loop)", "Light reading (inside void loop)"], ["• الطرف الأول للحساس: لخط الطاقة 5V.", "• First sensor leg: to the 5V rail."], ["• الطرف الثاني: للمنفذ المختار.", "• Second leg: to the chosen port."], ["منفذ القراءة:", "Reading port:"], ["معدل تكرار البث (delay ms):", "Broadcast rate (delay ms):"], ["مستشعر الحرارة والرطوبة المناخي (DHT11)", "Climate temperature & humidity sensor (DHT11)"], ["تحكم الرطوبة والحرارة", "Humidity & temperature control"], ["كود المتن الداخلي محمي ومنظم.", "Inner body code is protected and organized."], ["متن تهيئة المناخ (داخل void setup)", "Climate setup (inside void setup)"], ["متن بث الحرارة (داخل void loop)", "Temperature broadcast (inside void loop)"], ["• الطرف اليمين: طاقة 5V.", "• Right leg: 5V power."], ["• الطرف الأوسط (DATA): للمنفذ المحدد.", "• Middle leg (DATA): to the selected port."], ["• الطرف اليسار: أرضي GND.", "• Left leg: GND."], ["منفذ إشارة الـ DHT:", "DHT signal port:"], ["زمن الانتظار (delay ms):", "Wait time (delay ms):"], ["مستشعر المسافة الأمامي (Ultrasonic HC-SR04)", "Front distance sensor (Ultrasonic HC-SR04)"], ["تحكم الرادار الصوتي", "Sonar radar control"], ["متن الأسطر البرمجية الصافية للمسافات.", "Clean code lines for distances."], ["متن تهيئة الرادار (داخل void setup)", "Radar setup (inside void setup)"], ["متن قياس المسافة (داخل void loop)", "Distance measurement (inside void loop)"], ["• طرف GND: للأرضي.", "• GND pin: to ground."], ["• طرفا Trig و Echo: للمنافذ المحددة.", "• Trig and Echo pins: to the selected ports."], ["• طرف VCC: لـ 5V.", "• VCC pin: to 5V."], ["منفذ مرسل النبضات (Trig):", "Pulse transmitter port (Trig):"], ["منفذ مستقبل الصدى (Echo):", "Echo receiver port (Echo):"], ["نافذة دورة القياس (delay ms):", "Measurement cycle window (delay ms):"], ["مستشعر رصد الحركة (PIR Motion Sensor)", "Motion-detection sensor (PIR Motion Sensor)"], ["تحكم مستشعر الحركة", "Motion sensor control"], ["مراقبة الحركة الرقمية والاستجابة اللحظية.", "Digital motion monitoring with instant response."], ["متن تهيئة حساس PIR (داخل void setup)", "PIR sensor setup (inside void setup)"], ["متن فحص الحركة (داخل void loop)", "Motion check (inside void loop)"], ["• طرف Signal: للمنفذ المحدد.", "• Signal pin: to the selected port."], ["منفذ إشارة الحساس:", "Sensor signal port:"], ["معدل الفحص (delay ms):", "Check rate (delay ms):"], ["لوحة 16 زراً بـ 8 أسلاك (4 صفوف + 4 أعمدة). تحتاج مكتبة Keypad (Sketch ▸ Include Library ▸ Manage Libraries).", "16 buttons with 8 wires (4 rows + 4 columns). Needs the Keypad library (Sketch ▸ Include Library ▸ Manage Libraries)."], ["تحكم لوحة الأرقام", "Keypad control"], ["متن تهيئة لوحة الأرقام (داخل void setup)", "Keypad setup (inside void setup)"], ["متن قراءة الأزرار (داخل void loop)", "Button reading (inside void loop)"], ["• أسلاك الشريط الثمانية بالترتيب: R1 R2 R3 R4 C1 C2 C3 C4.", "• The ribbon's eight wires in order: R1 R2 R3 R4 C1 C2 C3 C4."], ["• الصفوف: R1←", "• Rows: R1←"], ["• الأعمدة: C1←", "• Columns: C1←"], ["• لا تحتاج 5V ولا GND.", "• No 5V or GND needed."], ["نظام الزمور الصوتي والنغمات", "Buzzer & tones system"], ["تحكم نغمات الزمور", "Buzzer tone control"], ["تم إبعاد الملاحق الهيكلية لسهولة الدمج.", "Structural extras removed for easy merging."], ["متن تهيئة الزمور (داخل void setup)", "Buzzer setup (inside void setup)"], ["متن رنين الزمور (داخل void loop)", "Buzzer ringing (inside void loop)"], ["• الطرف الطويل (الموجب): للمنفذ المختار.", "• Long leg (positive): to the chosen port."], ["• الطرف القصير (السالب): للأرضي GND.", "• Short leg (negative): to GND."], ["منفذ الزمور:", "Buzzer port:"], ["طول النغمة (ms):", "Tone length (ms):"], ["زمن السكون (delay ms):", "Silence time (delay ms):"], ["تأثير التنفس الضوئي النبضي (PWM Breathing LED)", "Pulsing breathing-light effect (PWM Breathing LED)"], ["تحكم الإضاءة النبضية", "Pulsing light control"], ["حلقة الـ for الداخلية فقط.", "Inner for-loop only."], ["متن تهيئة الصمام (داخل void setup)", "LED setup (inside void setup)"], ["متن نبض الصمام (داخل void loop)", "LED pulse (inside void loop)"], ["• الطرف الطويل (الموجب): للمنفذ PWM المحدد.", "• Long leg (positive): to the selected PWM port."], ["• الطرف القصير: للأرضي عبر مقاومة.", "• Short leg: to GND through a resistor."], ["منفذ الإضاءة:", "Light port:"], ["تأخير التدرج (delay ms):", "Fade delay (delay ms):"], ["صمام الألوان الثنائي متعدد القنوات (RGB LED)", "Multi-channel color LED (RGB LED)"], ["تحكم ألوان الـ RGB", "RGB color control"], ["تحكم الألوان عبر منافذ PWM.", "Color control through PWM ports."], ["متن تهيئة أطراف RGB (داخل void setup)", "RGB pins setup (inside void setup)"], ["متن التبديل بين الألوان (داخل void loop)", "Switching between colors (inside void loop)"], ["• الأطراف الثلاثة الجانبية: للأحمر، الأخضر، والأزرق.", "• The three side legs: red, green and blue."], ["• الطرف الطويل المشترك: للأرضي أو الطاقة.", "• The long common leg: to GND or power."], ["منفذ الأحمر (PWM):", "Red port (PWM):"], ["منفذ الأخضر (PWM):", "Green port (PWM):"], ["منفذ الأزرق (PWM):", "Blue port (PWM):"], ["زمن التنقل (delay ms):", "Transition time (delay ms):"], ["منطق الإشارة النبضية (Indicator Button Logic)", "Pulse-signal logic (Indicator Button Logic)"], ["تحكم الزر والمؤشر", "Button & indicator control"], ["برمجية الشرط الداخلي الصافي.", "Clean inner condition logic."], ["متن تهيئة مفتاح التحكم (داخل void setup)", "Control switch setup (inside void setup)"], ["متن فحص حالة الزر (داخل void loop)", "Button state check (inside void loop)"], ["• طرف الزر الأول: للمنفذ المحدد.", "• First button leg: to the selected port."], ["• طرف الزر الثاني: للأرضي GND.", "• Second button leg: to GND."], ["منفذ الزر:", "Button port:"], ["منفذ المصباح:", "Lamp port:"], ["منطق استقبال النصوص المتقدمة وهزات الزمور", "Advanced text-reception logic & buzzer vibrations"], ["إعدادات شروط النصوص", "Text condition settings"], ["قراءة النصوص الكاملة والممتدة مثل (.ad).", "Reads full and extended texts such as (.ad)."], ["متن دالة تهيئة النصوص (داخل void setup)", "Text-handling setup (inside void setup)"], ["متن مقارنة النصوص (داخل void loop)", "Text comparison (inside void loop)"], ["• الطرف الموجب للزمور يتصل بالمنفذ الحر المختار.", "• The buzzer's positive leg connects to the chosen free port."], ["نص الشرط الأول:", "First condition text:"], ["نص الشرط الثاني:", "Second condition text:"], ["سرعة الهزة (ms):", "Vibration speed (ms):"], ["منطق المسح والتوليد الرياضي العشوائي الكامل", "Full random mathematical scan & generation logic"], ["محرك العشوائية", "Randomness engine"], ["توليد أرقام مباغتة تماماً للاختبار.", "Generates completely unpredictable numbers for testing."], ["متن بذر العشوائية (داخل void setup)", "Random seeding (inside void setup)"], ["متن توليد النطاقات (داخل void loop)", "Range generation (inside void loop)"], ["• يوصى بترك المنفذ التماثلي A5 حراً ليعمل كـ Antenna لتوليد قيم مشوشة وعشوائية.", "• Leave analog port A5 floating so it acts as an antenna producing noisy random values."], ["أقل قيمة:", "Minimum value:"], ["أعلى قيمة:", "Maximum value:"], ["معدل التوليد (ms):", "Generation rate (ms):"], ["محرك السيرفو", "Servo motor"], ["السيرفو", "Servo"], ["مستشعر الضوء LDR", "Light sensor LDR"], ["مستشعر الحرارة والرطوبة DHT11", "Temperature & humidity sensor DHT11"], ["مستشعر المسافة", "Distance sensor"], ["مستشعر الحركة PIR", "Motion sensor PIR"], ["الزمور (نغمات تلقائية)", "Buzzer (automatic tones)"], ["الزمور (أوامر نصية)", "Buzzer (text commands)"], ["زمور الأوامر", "Command buzzer"], ["الزمور", "Buzzer"], ["التنفس الضوئي", "Breathing light"], ["صمام RGB", "RGB LED"], ["أحمر", "Red"], ["أخضر", "Green"], ["أزرق", "Blue"], ["الزر والمصباح", "Button & lamp"], ["مصباح الزر", "Button lamp"], ["الزر", "Button"], ["التوليد العشوائي", "Random generation"], ["حساس الضوء", "Light sensor"], ["مرسل الموجات Trig", "Wave transmitter Trig"], ["مستقبل الصدى Echo", "Echo receiver Echo"], ["حساس الحركة", "Motion sensor"], ["المصباح", "Lamp"], ["اللون الأحمر", "Red color"], ["اللون الأخضر", "Green color"], ["اللون الأزرق", "Blue color"], ["تضمين مكتبة السيرفو", "Include the Servo library"], ["تضمين مكتبة لوحة الأرقام Keypad", "Include the Keypad library"], ["عدد صفوف اللوحة 4", "Keypad has 4 rows"], ["عدد أعمدة اللوحة 4", "Keypad has 4 columns"], ["مصفوفة رموز الأزرار حسب مكانها", "Button symbols by position"], ["صف من رموز الأزرار", "A row of button symbols"], ["إغلاق المصفوفة", "Close the array"], ["منافذ الصفوف R1 إلى R4", "Row ports R1 to R4"], ["منافذ الأعمدة C1 إلى C4", "Column ports C1 to C4"], ["إنشاء كائن لوحة الأرقام", "Create the keypad object"], ["قراءة الزر المضغوط (0 إذا لا يوجد)", "Read the pressed button (0 if none)"], ["إذا ضُغط زر", "If a button was pressed"], ["طباعة نص ثابت على السيريال", "Print a fixed text on Serial"], ["تضمين مكتبة حساس DHT", "Include the DHT sensor library"], ["تعريف منفذ حساس الحرارة", "Define the temperature sensor port"], ["تحديد نوع الحساس DHT11", "Set the sensor type to DHT11"], ["إنشاء كائن الحساس", "Create the sensor object"], ["إنشاء كائن السيرفو", "Create the servo object"], ["رقم منفذ", "Port number"], ["متغير يحفظ قراءة الضوء", "Variable holding the light reading"], ["متغيران لزمن الصدى والمسافة", "Variables for echo time and distance"], ["متغير يحفظ حالة الحركة", "Variable holding the motion state"], ["متغير يحفظ حالة الزر", "Variable holding the button state"], ["نص يحفظ الأمر المستلم", "String holding the received command"], ["متغير يحفظ الرقم العشوائي", "Variable holding the random number"], ["دالة لضبط ألوان RGB", "Function to set the RGB colors"], ["ضبط شدة الأحمر", "Set red intensity"], ["ضبط شدة الأخضر", "Set green intensity"], ["ضبط شدة الأزرق", "Set blue intensity"], ["ربط السيرفو بمنفذه", "Attach the servo to its port"], ["تحريك السيرفو إلى الزاوية 0", "Move the servo to angle 0"], ["حلقة تحريك السيرفو من 0 إلى 180", "Loop moving the servo from 0 to 180"], ["تحريك السيرفو للزاوية الحالية", "Move the servo to the current angle"], ["ضبط المنافذ:", "Set the ports:"], ["دخل مع مقاومة داخلية", "input with internal pull-up"], ["خرج", "output"], ["دخل", "input"], ["تشغيل الاتصال التسلسلي (مرة واحدة فقط)", "Start serial communication (once only)"], ["تشغيل الاتصال التسلسلي", "Start serial communication"], ["تشغيل حساس الحرارة", "Start the temperature sensor"], ["بذر العشوائية من منفذ A5 الحر", "Seed randomness from the floating A5 port"], ["قراءة قيمة الضوء", "Read the light value"], ["قراءة درجة الحرارة", "Read the temperature"], ["إرسال نبضة 10 ميكروثانية ثم إيقافها", "Send a 10 microsecond pulse then stop it"], ["إيقاف المرسل وانتظار 2 ميكروثانية", "Stop the transmitter and wait 2 microseconds"], ["قياس زمن عودة الصدى", "Measure the echo return time"], ["حساب المسافة بالسنتيمتر", "Calculate the distance in centimeters"], ["قراءة حالة الحركة", "Read the motion state"], ["طباعة Motion عند اكتشاف حركة", "Print Motion when movement is detected"], ["إصدار نغمة 440 هرتز", "Play a 440 Hz tone"], ["إصدار نغمة 600 هرتز", "Play a 600 Hz tone"], ["زيادة الإضاءة تدريجياً", "Gradually increase brightness"], ["تخفيض الإضاءة تدريجياً", "Gradually decrease brightness"], ["لون أحمر ثم انتظار", "Red color then wait"], ["لون أخضر ثم انتظار", "Green color then wait"], ["قراءة حالة الزر", "Read the button state"], ["عند الضغط يضيء المصباح وإلا ينطفئ", "Lamp lights when pressed, otherwise off"], ["هل وصلت بيانات من السيريال؟", "Has data arrived from Serial?"], ["قراءة الأمر حتى نهاية السطر", "Read the command until end of line"], ["حذف المسافات الزائدة من الأمر", "Trim extra spaces from the command"], ["مقارنة الأمر المستلم بالشرط", "Compare the received command with the condition"], ["توليد رقم عشوائي ضمن النطاق", "Generate a random number within the range"], ["طباعة", "Print"], ["القيمة", "the value"], ["على السيريال", "on Serial"], ["انتظار", "Wait"], ["ملي ثانية", "milliseconds"], ["إغلاق الكتلة", "Close the block"], ["سطر من كود القطعة", "A line of the part's code"], ["(نفس الزمور بدون توصيل إضافي)", "(same buzzer, no extra wiring)"], ["تعمل مرة واحدة عند التشغيل", "Runs once at startup"], ["تتكرر باستمرار", "Repeats continuously"], ["كود مدمج من القطع المختارة", "Merged code from the selected parts"], ["اختر قطعة أو أكثر من لوحة التحكم اليسرى", "Pick one or more parts from the left control panel"], ["تم تغيير", "changed"], ["منفذ لحل التعارض", "port(s) to resolve the conflict"], ["✅ لا يوجد تعارض في المنافذ", "✅ No port conflicts"], ["🛠️ ", "🛠️ "], ["⬇️ تم تنزيل merged_parts.ino", "⬇️ Downloaded merged_parts.ino"], ["السلك البرتقالي (إشارة)", "Orange wire (signal)"], ["السلك الأحمر", "Red wire"], ["السلك البني", "Brown wire"], ["مقاومة 10kΩ من نفس الطرف الثاني", "10kΩ resistor from the same second leg"], ["الطرف الثاني", "Second leg"], ["الطرف الأول للزر", "First button leg"], ["الطرف الثاني للزر", "Second button leg"], ["الطرف الأول", "First leg"], ["الطرف الأوسط DATA", "Middle leg DATA"], ["الطرف الأيمن +", "Right leg +"], ["الطرف الأيسر -", "Left leg -"], ["طرف Trig", "Trig pin"], ["طرف Echo", "Echo pin"], ["طرف VCC", "VCC pin"], ["طرف GND", "GND pin"], ["طرف Signal (OUT)", "Signal pin (OUT)"], ["الطرف الطويل للمصباح (+) عبر مقاومة", "Long lamp leg (+) through a resistor"], ["الطرف القصير للمصباح", "Short lamp leg"], ["الطرف الطويل للزمور (+)", "Long buzzer leg (+)"], ["الطرف الطويل (+) عبر مقاومة 220Ω", "Long leg (+) through a 220Ω resistor"], ["الطرف الطويل (+)", "Long leg (+)"], ["الطرف القصير (-)", "Short leg (-)"], ["طرف الأحمر R", "Red pin R"], ["طرف الأخضر G", "Green pin G"], ["طرف الأزرق B", "Blue pin B"], ["الطرف الطويل المشترك", "Long common leg"], ["طرف R", "Pin R"], ["طرف C", "Pin C"], ["منفذ", "port"], ["في الأردوينو", "on the Arduino"], ["وصّل كل أسلاك GND بخط GND واحد مشترك، وكل أسلاك 5V بخط 5V واحد.", "Join all GND wires to one common GND rail and all 5V wires to one 5V rail."], ["وصّل «", "Connect “"], ["» بالمنفذ", "” to port"], ["🔌 شو بيتوصّل بشو (غيّر المنفذ من القائمة وبيتحدث الكود فوراً)", "🔌 What connects to what (change a port from the list and the code updates instantly)"], ["📋 خطوات التوصيل بالترتيب", "📋 Wiring steps in order"], ["دمج القطع المختارة في كود أردوينو واحد", "Merge the selected parts into one Arduino sketch"], ["🧩 دمج القطع", "🧩 Merge parts"], ["اختر القطع من اللوحة اليسرى وسيُجمع كودها في ملف واحد. القيم (المنافذ والتأخير) تؤخذ من صفحة كل قطعة.", "Pick parts from the left panel and their code is combined into one file. Values (ports and delays) are taken from each part's page."], ["متن التهيئة المدمج (داخل void setup)", "Merged setup body (inside void setup)"], ["متن التكرار المدمج (داخل void loop)", "Merged loop body (inside void loop)"], ["⚠️ المنفذ", "⚠️ Port"], ["مشترك بين:", "shared by:"], ["— غيّره من صفحة القطعة.", "— change it from the part's page."], ["قطع ·", "parts ·"], ["سطر · زمن دورة loop ≈", "lines · loop cycle time ≈"], ["ℹ️ كل قطعة تحتفظ بتأخيرها (delay)، فتُنفَّذ القطع بالتتابع داخل loop.", "ℹ️ Each part keeps its own delay, so parts run one after another inside loop."], ["بدون منفذ", "no port"], ["🚨 طريقة تشغيل الزمور:", "🚨 Buzzer mode:"], ["📥 أوامر نصية من السيريال", "📥 Text commands from Serial"], ["تحديد الكل", "Select all"], ["إلغاء الكل", "Deselect all"], ["🛠️ حل تعارض المنافذ", "🛠️ Resolve port conflicts"], ["⬇️ تنزيل .ino", "⬇️ Download .ino"], ["SER — الرجل 14", "SER — pin 14"], ["SRCLK — الرجل 11", "SRCLK — pin 11"], ["RCLK — الرجل 12", "RCLK — pin 12"], ["OE — الرجل 13", "OE — pin 13"], ["SRCLR — الرجل 10", "SRCLR — pin 10"], ["VCC — الرجل 16", "VCC — pin 16"], ["GND — الرجل 8", "GND — pin 8"], ["Q7S — الرجل 9", "Q7S — pin 9"], ["من: الأردوينو", "from: Arduino"], ["من: الرجل 9 (Q7S) في", "from: pin 9 (Q7S) on"], ["إلى: الرجل 14 (SER) في", "to: pin 14 (SER) on"], ["|مشترك بين:", "|shared by:"], ["إلى: GND", "to: GND"], ["إلى: 5V", "to: 5V"], ["❌ غير موصولين", "❌ not connected"], ["❌ غير موصول", "❌ not connected"], ["غير موصول", "not connected"], ["Q7 (الرجل 7) والدبوس P", "Q7 (pin 7) and pin P"], ["Q7 (الرجل 7)", "Q7 (pin 7)"], ["Q7S (الرجل 9)", "Q7S (pin 9)"], ["من: الرجل", "from: pin"], [") في U", ") on U"], ["|إلى: السيجمنت", "|to: segment"], ["في DIGIT", "on DIGIT"], ["|مباشرة بدون مقاومة", "|directly, no resistor"], ["خط 5V", "5V rail"], ["خط GND", "GND rail"], ["من: رجل 5V في الأردوينو|إلى: VCC وSRCLR في U2", "from: Arduino 5V pin|to: VCC and SRCLR on U2"], ["وطرف R1", "and R1 leg"], ["يجمع: GND الأردوينو وOE وGND في U2", "joins: Arduino GND, OE and GND on U2"], ["المستعمل: 5V وGND وD11 وD12 وD13|باقي الأرجل ❌", "used: 5V, GND, D11, D12, D13|other pins ❌"], ["من: رجل GND في الأردوينو|إلى: خط GND", "from: Arduino GND pin|to: GND rail"], ["من: رجل 5V في الأردوينو|إلى: خط 5V", "from: Arduino 5V pin|to: 5V rail"], ["5V ⟶ خط 5V", "5V ⟶ 5V rail"], ["GND ⟶ خط GND", "GND ⟶ GND rail"], ["تقود الشاشة DIGIT1", "drives display DIGIT1"], ["من: Arduino", "from: Arduino"], ["|إلى: SER في U2", "|to: SER on U2"], ["|إلى: RCLK في U2", "|to: RCLK on U2"], ["|إلى: SRCLK في U2", "|to: SRCLK on U2"], ["U2 VCC إلى خط 5V", "U2 VCC to 5V rail"], ["U2 SRCLR إلى خط 5V", "U2 SRCLR to 5V rail"], ["U2 OE إلى خط GND", "U2 OE to GND rail"], ["U2 GND إلى خط GND", "U2 GND to GND rail"], ["|a-g من U2|", "|a-g from U2|"], ["إلى R1 ثم", "to R1 then"], ["الثاني ❌", "second ❌"], ["الدبوس P", "pin P"], ["مقاومة R1 (1k)", "resistor R1 (1k)"], ["بين", "between"], ["من: طرف R1|إلى: خط", "from: R1 leg|to: rail"], ["U3 (غير مستخدمة)", "U3 (unused)"], ["❌ لا توصّل شيئاً", "❌ connect nothing"], ["في المخطط فقط", "in the diagram only"], ["DIGIT2 (غير مستخدمة)", "DIGIT2 (unused)"], ["غير مستخدمة ❌", "unused ❌"], ["عشرات", "tens"], ["آحاد", "ones"], ["مئات", "hundreds"], ["آلاف", "thousands"], ["يرسل 3 إشارات فقط: Data وClock وLatch", "sends only 3 signals: Data, Clock and Latch"], ["|إلى: SER في U2 فقط", "|to: SER on U2 only"], ["|إلى: SRCLK في كل الشرائح", "|to: SRCLK on every chip"], ["|إلى: RCLK في كل الشرائح", "|to: RCLK on every chip"], ["خط Clock المشترك", "Shared Clock line"], ["خط Latch المشترك", "Shared Latch line"], ["يوزّع", "distributes"], ["على كل الشرائح", "to every chip"], ["فرع إلى SRCLK في", "branch to SRCLK on"], ["فرع إلى RCLK في", "branch to RCLK on"], ["يقود DIGIT", "drives DIGIT"], ["(خانة ال", "(the "], ["إلى: المقاومة R", "to: resistor R"], ["— منظر علوي (الشق يسار)", "— top view (notch on the left)"], ["(5161BS) — منظر علوي", "(5161BS) — top view"], ["(5161AS) — منظر علوي", "(5161AS) — top view"], ["صف علوي: الأرجل 16 إلى 9|صف سفلي: الأرجل 1 إلى 8", "top row: pins 16 to 9|bottom row: pins 1 to 8"], ["صف علوي: الأرجل 10 إلى 6|صف سفلي: الأرجل 1 إلى 5", "top row: pins 10 to 6|bottom row: pins 1 to 5"], ["المستعمل:", "used:"], ["|عبر: مقاومة 220Ω|إلى: السيجمنت", "|through: 220Ω resistor|to: segment"], ["|a-g من المقاومات|", "|a-g from the resistors|"], ["تحمي السيجمنت", "protects the segment"], ["في الأردوينو|إلى: الدبوس", "on the Arduino|to: pin"], ["عبر: مقاومة R", "through: resistor R"], ["الدبوس P (النقطة)", "pin P (dot)"], ["|إلى: خط", "|to: rail"], ["من: رجل", "from: pin"], ["جدول الأنماط: كل رقم/حرف = السيجمنتات المضاءة (a..g)", "Pattern table: each digit/letter = the lit segments (a..g)"], ["الأنود: نعكس البتات (0 = يضيء)", "Anode: invert the bits (0 = lit)"], ["كل السيجمنتات مطفأة", "all segments off"], ["الدبوس المشترك A على 5V ، والبت 0 = السيجمنت يضيء ، والبت 1 = يطفئ (القيم معكوسة)", "common pin A on 5V, bit 0 = segment lit, bit 1 = off (values inverted)"], ["0-9 رقم ، A-F حرف", "0-9 number, A-F letter"], ["، + عد تصاعدي ، - عد تنازلي ، s ايقاف ، c مسح ، t اختبار", ", + count up, - count down, s stop, c clear, t test"], ["---------- (1) المتغيرات العامة ----------", "---------- (1) Global variables ----------"], ["ترتيب البتات: B a b c d e f g p  (الارسال LSBFIRST ، النقطة p غير موصولة)", "Bit order: B a b c d e f g p  (sent LSBFIRST, dot p not connected)"], ["مباشرة على الأردوينو (", "directly on the Arduino ("], ["مقاومة 220 اوم لكل سيجمنت ، والدبوس", "220 ohm resistor per segment, and pin"], ["المنفذ المتصل بالسيجمنت a", "port connected to segment a"], ["ترتيب البتات: bit0 = a ... bit6 = g", "Bit order: bit0 = a ... bit6 = g"], ["الرقم الظاهر حالياً", "currently displayed number"], ["0=يدوي  1=تصاعدي  2=تنازلي", "0=manual  1=up  2=down"], ["حد العد التلقائي (16 = من 0 الى F ، 10 = من 0 الى 9)", "auto-count limit (16 = from 0 to F, 10 = from 0 to 9)"], ["زمن العد التلقائي (ms)", "auto-count time (ms)"], ["---------- ترسل نمطاً واحداً للشاشة ----------", "---------- sends one pattern to the display ----------"], ["---------- تعرض رقم 0-15 ، والفحص يمنع الخروج من حدود المصفوفة ----------", "---------- shows a number 0-15, the check prevents going out of array bounds ----------"], ["---------- اختبار: كل سيجمنت على حدة ثم الكل ثم يطفئ ----------", "---------- test: each segment alone, then all, then off ----------"], ["seg[0] = الآحاد (يُرسل أولاً فيصل إلى آخر شريحة)", "seg[0] = ones digit (sent first so it reaches the last chip)"], ["seg[0] = الآحاد (آخر شاشة) ... seg[N-1] = الشاشة الأولى", "seg[0] = ones digit (last display) ... seg[N-1] = first display"], ["رقم الشاشة (0 = الأولى)", "display index (0 = first)"], ["عدد الخانات", "number of digits"], ["أكبر رقم يمكن عرضه", "largest displayable number"], ["---------- تعرض رقماً من 0 الى MAX_VALUE بدون أصفار على اليسار ----------", "---------- shows a number from 0 to MAX_VALUE without leading zeros ----------"], ["---------- نفس النمط لكل الخانات ----------", "---------- same pattern for every digit ----------"], ["اختبار ذاتي عند التشغيل", "self-test at startup"], ["عد تصاعدي", "count up"], ["عد تنازلي", "count down"], ["ايقاف", "stop"], ["مسح", "clear"], ["اختبار", "test"], ["حرف hex", "hex letter"], ["العد التلقائي بدون delay حتى يبقى السيريال يعمل", "Auto-count without delay so Serial keeps working"], ["رقم", "number"], ["📋 تم نسخ:", "📋 Copied:"], ["MSBFIRST / مباشر (a = bit0)", "MSBFIRST / direct (a = bit0)"], ["📋 نسخ المصفوفة كاملة", "📋 Copy the whole array"], ["الرمز", "Symbol"], ["الشكل", "Shape"], ["السيجمنتات", "Segments"], ["🛠️ شكل مخصص (مثل H أو L أو P):", "🛠️ Custom shape (like H, L or P):"], ["اختر السيجمنتات المضاءة", "Choose the lit segments"], ["💡 الجدول يتبع نوع الشاشة المختار في الأعلى (", "💡 The table follows the display type chosen above ("], ["في الأنود: البت 0 = السيجمنت يضيء (القيم معكوسة).", "In anode: bit 0 = segment lit (values inverted)."], ["في الكاثود: البت 1 = السيجمنت يضيء.", "In cathode: bit 1 = segment lit."], ["اضغط على أي قيمة لنسخها.", "Click any value to copy it."], ["الدبوس المشترك الأول", "First common pin"], ["الدبوس المشترك الثاني", "Second common pin"], ["النقطة", "dot"], ["الشاشة DIGIT", "display DIGIT"], ["الأردوينو ⟶ مقاومة ⟶ الشاشة", "Arduino ⟶ resistor ⟶ display"], ["الطاقة 5V", "5V power"], ["الأرضي", "ground"], ["(كل الشاشات)", "(all displays)"], ["الدبوس ", "pin "], ["الأردوينو — الطاقة", "Arduino — power"], ["الأردوينو — الإشارات", "Arduino — signals"], ["الرجل 14 (SER) في U2", "Pin 14 (SER) on U2"], ["الرجل 12 (RCLK) في U2", "Pin 12 (RCLK) on U2"], ["الرجل 11 (SRCLK) في U2", "Pin 11 (SRCLK) on U2"], ["باقي الأرجل", "Other pins"], ["الشريحة U2 — من الرجل 1 إلى 16", "Chip U2 — from pin 1 to 16"], ["الشاشة DIGIT1", "Display DIGIT1"], ["المقاومة R1 (1k)", "Resistor R1 (1k)"], ["طرف 1", "Leg 1"], ["طرف 2", "Leg 2"], ["U3 و DIGIT2", "U3 and DIGIT2"], ["كل الأرجل", "All pins"], ["الأردوينو", "Arduino"], ["خط 5V (كل الشرائح)", "5V rail (all chips)"], ["خط GND (كل الشرائح)", "GND rail (all chips)"], ["الرجل 14 (SER) في U2 فقط", "Pin 14 (SER) on U2 only"], ["الرجل 12 (RCLK) في كل الشرائح", "Pin 12 (RCLK) on every chip"], ["الرجل 11 (SRCLK) في كل الشرائح", "Pin 11 (SRCLK) on every chip"], ["الرجل 14 (SER) في U", "Pin 14 (SER) on U"], ["الرجل 9 (Q7S) في U", "Pin 9 (Q7S) on U"], ["— من الرجل 1 إلى 16", "— from pin 1 to 16"], ["الشريحة", "Chip"], ["+ المقاومة R", "+ resistor R"], ["🔍 أرجل الشاشة", "🔍 Display pins"], ["🔍 أرجل الشريحة", "🔍 Chip pins"], ["💡 مرّر الماوس (أو المس) على أي سلك أو رجل", "💡 Hover (or touch) any wire or pin"], ["= غير موصول", "= not connected"], ["ثانية", "second(s)"], ["ملي ثانية (ms)", "milliseconds (ms)"], ["// ===== الشاشة", "// ===== Screen"], ["رمز مخصص", "custom symbol"], ["مكتبة LiquidCrystal I2C", "LiquidCrystal I2C library"], ["العنوان ، 16 عمود ، سطران", "address, 16 columns, 2 rows"], ["(جزء", "(part"], ["من", "of"], ["← خانة", "← slot"], ["رموز مخصصة: كل خانة 5×8 بكسل (الحد الأقصى", "Custom symbols: each slot is 5×8 pixels (maximum"], ["خانات)", "slots)"], ["تحميل الرموز المخصصة (يجب أن يكون قبل الكتابة)", "Load the custom symbols (must come before writing)"], ["الشاشة ثابتة وقد كُتبت في setup، لا حاجة لتحديثها هنا.", "The screen is static and was written in setup, no update needed here."], ["هل يوجد خلف الشاشة قطعة صغيرة (وحدة I2C)؟", "Is there a small module (I2C unit) behind the screen?"], ["✅ نعم، يوجد", "✅ Yes, there is"], ["❌ لا، لا يوجد", "❌ No, there isn't"], ["نعم", "Yes"], [": ستوصّل 4 أسلاك فقط (GND، VCC، SDA، SCL).", ": you will connect only 4 wires (GND, VCC, SDA, SCL)."], ["لا", "No"], [": ستوصّل 6 منافذ رقمية + بوتنشيومتر 10k للتباين.", ": you will connect 6 digital ports + a 10k potentiometer for contrast."], ["💡 كيف أعرف؟ إذا رأيت لوحة صغيرة ملحومة خلف الشاشة بأربعة أسلاك فالجواب «نعم»", "💡 How do I know? If you see a small board soldered behind the screen with four wires the answer is “Yes”"], ["عنوان I2C (غالباً 0x27 أو 0x3F):", "I2C address (usually 0x27 or 0x3F):"], ["منفذ RS:", "RS port:"], ["منفذ E:", "E port:"], ["منفذ D4:", "D4 port:"], ["منفذ D5:", "D5 port:"], ["منفذ D6:", "D6 port:"], ["منفذ D7:", "D7 port:"], ["الشاشة", "Screen"], ["• تبقى", "• remaining"], ["السطر", "Line"], ["أطول من 16 خانة وسيُقصّ.", "is longer than 16 cells and will be truncated."], ["فيه أحرف عربية أو خاصة: الشاشة لا تعرضها، اكتب بالإنجليزية.", "contains Arabic or special characters: the screen can't show them, write in English."], ["رمز موضوع يتجاوز آخر العمود وسيُقصّ.", "A placed symbol goes past the last column and will be cut."], ["الذاكرة:", "Memory:"], ["خانات رموز", "symbol slots"], ["▶ تشغيل المعاينة", "▶ Play preview"], ["⏹ إيقاف", "⏹ Stop"], ["الحد الأقصى", "Maximum"], ["شاشات", "screens"], ["أنشئ رمزاً أولاً", "Create a symbol first"], ["لا توجد خانات كافية (المتبقي", "Not enough slots (remaining"], ["قلب كبير", "Big heart"], ["رمز جديد", "New symbol"], ["أُضيف قلب كبير ووُضع في منتصف الشاشة الحالية", "A big heart was added and placed in the middle of the current screen"], ["لا توجد خانات كافية لهذا الحجم (المتاح", "Not enough slots for this size (available"], ["＋ شاشة", "＋ Screen"], ["عمود", "column"], ["سطر", "line"], ["📟 استوديو الشاشة: ماذا تكتب، كم تبقى، وما الرموز", "📟 Screen studio: what to write, how much is left, and the symbols"], ["🖥️ معاينة الشاشة", "🖥️ Screen preview"], ["المعاينة تقصّر الأزمنة الطويلة إلى 4 ثوانٍ", "The preview shortens long durations to 4 seconds"], ["🗂️ الشاشات (تتبدّل بالتتابع بعد مدة كل واحدة)", "🗂️ Screens (switch in sequence after each one's duration)"], ["السطر الأول", "First line"], ["السطر الثاني", "Second line"], ["مدة بقاء هذه الشاشة", "How long this screen stays"], ["الوحدة:", "Unit:"], ["📍 رموز موضوعة في مكان محدد (مناسبة للرموز الكبيرة)", "📍 Symbols placed at a fixed position (good for big symbols)"], ["＋ وضع رمز في الشاشة", "＋ Place a symbol on the screen"], ["⧉ نسخ الشاشة", "⧉ Duplicate screen"], ["🗑 حذف الشاشة", "🗑 Delete screen"], ["🎨 الرموز المخصصة", "🎨 Custom symbols"], ["＋ رمز جديد", "＋ New symbol"], ["❤ قلب كبير 2×2", "❤ Big heart 2×2"], ["اسم الرمز:", "Symbol name:"], ["العرض (خانات):", "Width (cells):"], ["الارتفاع (سطور):", "Height (lines):"], ["كلما كبّرت العرض والارتفاع صار الرمز أكبر على الشاشة، لكنه يستهلك خانات أكثر (", "The larger the width and height, the bigger the symbol on screen, but it uses more slots ("], ["من أصل", "out of"], ["). اضغط أو اسحب على المربعات للرسم.", "). Click or drag over the squares to draw."], ["❤ قلب", "❤ Heart"], ["◐ عكس", "◐ Invert"], ["⬛ تعبئة", "⬛ Fill"], ["⬜ مسح", "⬜ Clear"], ["🗑 حذف الرمز", "🗑 Delete symbol"], ["لا توجد رموز بعد. اضغط «رمز جديد» أو «قلب كبير».", "No symbols yet. Click “New symbol” or “Big heart”."], ["قلب", "Heart"], ["كيفية وضع التوصيلات: مخطط تفاعلي + خطوات مرتبة (مع I2C وبدونه)", "How to wire: interactive diagram + ordered steps (with and without I2C)"], ["الأرضي: وصّله بأي رجل GND في الأردوينو (سلك أسود).", "Ground: connect it to any GND pin on the Arduino (black wire)."], ["التغذية 5 فولت من الأردوينو (سلك أحمر).", "5-volt supply from the Arduino (red wire)."], ["خط البيانات: A4 في UNO و Nano (في Mega هو الرجل 20، وفي الغالب مكتوب SDA على اللوحة).", "Data line: A4 on UNO and Nano (on Mega it is pin 20, and usually SDA is printed on the board)."], ["خط الساعة: A5 في UNO و Nano (في Mega هو الرجل 21، وفي الغالب مكتوب SCL على اللوحة).", "Clock line: A5 on UNO and Nano (on Mega it is pin 21, and usually SCL is printed on the board)."], ["الأرضي (GND) للشاشة.", "Display ground (GND)."], ["تغذية الشاشة 5 فولت.", "Display 5-volt supply."], ["التباين: وصّله بالرجل الوسطى للبوتنشيومتر 10k (طرفاه الآخران: أحدهما 5V والآخر GND). دوّره حتى تظهر", "Contrast: connect it to the middle pin of a 10k potentiometer (its other two ends: one to 5V, the other to GND). Turn it until"], ["RS: يحدد هل المرسَل أمر أم حرف. يوصّل بالمنفذ", "RS: decides whether what is sent is a command or a character. Connect to port"], ["RW: يوصّل بـ GND دائماً لأننا نكتب على الشاشة فقط.", "RW: always connect to GND because we only write to the screen."], ["E (Enable): نبضة تُثبّت البيانات. يوصّل بالمنفذ", "E (Enable): a pulse that latches the data. Connect to port"], ["D0: لا توصّل (نعمل بوضع 4-bit).", "D0: do not connect (we use 4-bit mode)."], ["D1: لا توصّل.", "D1: do not connect."], ["D2: لا توصّل.", "D2: do not connect."], ["D3: لا توصّل.", "D3: do not connect."], ["خط بيانات، يوصّل بالمنفذ", "data line, connect to port"], ["A (الإضاءة الخلفية +): وصّله بـ 5V عبر مقاومة 220Ω حتى لا تحترق الإضاءة.", "A (backlight +): connect it to 5V through a 220Ω resistor so the backlight doesn't burn out."], ["K (الإضاءة الخلفية −): وصّله بـ GND.", "K (backlight −): connect it to GND."], ["المنتصف", "middle"], ["افصل الأردوينو عن الكهرباء (كابل USB) قبل أي توصيل، وركّب الشاشة بحيث تكون أرجلها 1 إلى 16 واضحة.", "Unplug the Arduino from power (USB cable) before any wiring, and place the screen so its pins 1 to 16 are clearly visible."], ["افصل الأردوينو عن الكهرباء (كابل USB) قبل أي توصيل.", "Unplug the Arduino from power (USB cable) before any wiring."], ["⚫ GND: من رجل GND في وحدة I2C إلى GND في الأردوينو.", "⚫ GND: from the GND pin on the I2C module to GND on the Arduino."], ["🔴 VCC: من رجل VCC في وحدة I2C إلى 5V في الأردوينو.", "🔴 VCC: from the VCC pin on the I2C module to 5V on the Arduino."], ["🔵 SDA: من رجل SDA في وحدة I2C إلى A4 في الأردوينو.", "🔵 SDA: from the SDA pin on the I2C module to A4 on the Arduino."], ["🟡 SCL: من رجل SCL في وحدة I2C إلى A5 في الأردوينو.", "🟡 SCL: from the SCL pin on the I2C module to A5 on the Arduino."], ["ثبّت مكتبة LiquidCrystal I2C من Library Manager ثم ارفع الكود.", "Install the LiquidCrystal I2C library from Library Manager, then upload the code."], ["إن أضاءت الشاشة بدون أحرف: دوّر البوتنشيومتر الأزرق الصغير خلف الشاشة، أو غيّر العنوان إلى 0x3F.", "If the screen lights up with no characters: turn the small blue potentiometer behind the screen, or change the address to 0x3F."], ["⚫ GND: الأرجل 1 (VSS) و 5 (RW) و 16 (K) كلها إلى GND.", "⚫ GND: pins 1 (VSS), 5 (RW) and 16 (K) all to GND."], ["🔴 5V: الرجل 2 (VDD) إلى 5V.", "🔴 5V: pin 2 (VDD) to 5V."], ["🎛️ التباين: بوتنشيومتر 10k، طرف إلى 5V وطرف إلى GND، والرجل الوسطى إلى رجل 3 (V0).", "🎛️ Contrast: 10k potentiometer, one end to 5V and one to GND, middle pin to pin 3 (V0)."], ["🔵 RS (رجل 4) إلى", "🔵 RS (pin 4) to"], ["، و E (رجل 6) إلى", ", and E (pin 6) to"], ["📶 البيانات: D4 (رجل 11) إلى", "📶 Data: D4 (pin 11) to"], ["، D5 (رجل 12) إلى", ", D5 (pin 12) to"], ["، D6 (رجل 13) إلى", ", D6 (pin 13) to"], ["، D7 (رجل 14) إلى", ", D7 (pin 14) to"], ["💡 الإضاءة: رجل 15 (A) إلى 5V عبر مقاومة 220Ω.", "💡 Backlight: pin 15 (A) to 5V through a 220Ω resistor."], ["❌ الأرجل 7 إلى 10 (D0 إلى D3): اتركها بدون توصيل.", "❌ Pins 7 to 10 (D0 to D3): leave them unconnected."], ["ارفع الكود ثم دوّر البوتنشيومتر حتى تظهر الأحرف بوضوح.", "Upload the code, then turn the potentiometer until the characters show clearly."], ["🔌 كيفية وضع التوصيلات", "🔌 How to wire"], ["اضغط على أي سلك لتظهر تفاصيله.", "Click any wire to see its details."], ["👆 اضغط على سلك في الرسم لتعرف أين يتوصل ولماذا.", "👆 Click a wire in the drawing to learn where it connects and why."], ["📋 الخطوات بالترتيب", "📋 Steps in order"], ["تمّت)", "done)"], ["المنتصف", "middle"], ["📋 تم نسخ السطر رقم [", "📋 Copied line number ["], ["➕ Common Anode (أنود)", "➕ Common Anode"], ["➖ Common Cathode (كاثود)", "➖ Common Cathode"], ["🔌 مباشر على الأردوينو", "🔌 Direct on the Arduino"], ["⚡ عبر مسجل الإزاحة 74HC595", "⚡ Via 74HC595 shift register"], ["شاشة واحدة", "One display"], ["شاشتان", "Two displays"], ["شريحة واحدة", "One chip"], ["شريحتان", "Two chips"], ["ثلاث شرائح", "Three chips"], ["شرائح", "chips"], ["شريحة", "chip"], ["تم نسخ المتن المحدد بالكامل!", "The selected section was copied in full!"], ["كود مشروع متكامل:", "Complete project code:"], ["📋 تم نسخ الكود متكاملاً!", "📋 Full code copied!"], ["كود مشروع الأردوينو", "Arduino project code"], ["🚀 تم فتح قائمة التطبيقات بنجاح!", "🚀 App share menu opened!"], ["📋 تم نسخ الكود بالكامل تلقائياً!", "📋 Full code copied automatically!"], ["الأرجل", "pins"], ["الرجل", "pin"], ["رجل", "pin"], ["المنفذ", "port"], ["المنافذ", "ports"], ["السيجمنت", "segment"], ["الأردوينو", "Arduino"], ["إلى", "to"], ["🧮 لوحة الأرقام — الأرقام 0–9 ثابتة، اضغط أي زر آخر لتغيير وظيفته", "🧮 Keypad — digits 0–9 are fixed, click any other key to change its function"], ["الأرقام 0–9 ثابتة: كل زر يكتب رقمه ولا يتغير. اختر زراً آخر (A B C D * #) لتغيير وظيفته.", "Digits 0–9 are fixed: each key types its own number and never changes. Pick another key (A B C D * #) to change its function."], ["الرسمة الكبيرة للوحة موجودة في أعلى الصفحة: اضغط أي زر فيها لتغيير وظيفته.", "The big keypad drawing is at the top of the page: click any key in it to change its function."], ["كتابة الرمز", "Type the symbol"], ["مسح الكل", "Clear all"], ["حذف خانة", "Delete digit"], ["جمع", "Add"], ["طرح", "Subtract"], ["ضرب في", "Multiply by"], ["ضرب", "Multiply"], ["قسمة على", "Divide by"], ["قسمة", "Divide"], ["يساوي", "Equals"], ["تصفير", "Zero"], ["زيادة بمقدار", "Increase by"], ["إنقاص بمقدار", "Decrease by"], ["فاصلة", "Point"], ["عكس الإشارة", "Sign ±"], ["طباعة HEX", "Print HEX"], ["طباعة نص", "Print text"], ["∑ جمع أرقام", "∑ Sum numbers"], ["الجملة الحسابية الكاملة مثل: 10 + 20 +", "the full expression, like: 10 + 20 +"], ["ضغطت عملية ثانية: نبدّل العملية السابقة", "a second operation key was pressed: replace the previous operation"], ["وضع لوحة الأرقام:", "Keypad mode:"], ["🧮 أوامر الأزرار", "🧮 Key commands"], ["قوالب جاهزة:", "Ready templates:"], ["🧮 آلة حاسبة", "🧮 Calculator"], ["🔢 تجميع أرقام", "🔢 Collect digits"], ["➕ عدّاد", "➕ Counter"], ["وظيفة كل زر:", "Function of each key:"], ["إضافة للنص (أرقام جنب بعض)", "Append to text (digits side by side)"], ["مسح الكل (Clear)", "Clear all"], ["حذف آخر خانة", "Delete last digit"], ["تصفير الرقم الحالي", "Reset current number to zero"], ["زيادة الرقم بمقدار…", "Increase number by…"], ["إنقاص الرقم بمقدار…", "Decrease number by…"], ["ضرب الرقم في…", "Multiply number by…"], ["قسمة الرقم على…", "Divide number by…"], ["جمع (+) رقمين", "Add (+) two numbers"], ["طرح (−) رقمين", "Subtract (−) two numbers"], ["ضرب (×) رقمين", "Multiply (×) two numbers"], ["قسمة (÷) رقمين", "Divide (÷) two numbers"], ["يساوي (=)", "Equals (=)"], ["فاصلة عشرية (.)", "Decimal point (.)"], ["عكس الإشارة (±)", "Toggle sign (±)"], ["طباعة القيمة HEX / DEC / BIN", "Print value as HEX / DEC / BIN"], ["طباعة نص مخصص…", "Print custom text…"], ["بدون عمل", "Do nothing"], ["المقدار", "Amount"], ["النص", "Text"], ["الأرقام تُكتب جنب بعض (12، 345…) والعمليات تُحسب بالترتيب.", "Digits are typed side by side (12, 345…) and operations are calculated in order."], ["متغيرات الحاسبة / تجميع الأرقام", "Calculator / digit-collection variables"], ["الرقم الذي تكتبه الآن (الأرقام تتجاور جنب بعض)", "the number you are typing now (digits sit side by side)"], ["النتيجة المخزنة من العملية السابقة", "result stored from the previous operation"], ["العملية المعلقة (+ - * /) أو 0 إذا لا توجد", "pending operation (+ - * /) or 0 if none"], ["صحيح بعد يساوي ، ليبدأ الرقم التالي رقماً جديداً", "true after equals, so the next digit starts a new number"], ["تحويل الرقم إلى نص: صحيح بدون فاصلة ، وإلا خانتان عشريتان", "convert a number to text: integer without a point, otherwise two decimals"], ["طباعة الحالة الحالية على السيريال مثل: 12 + 34", "print the current state on Serial, like: 12 + 34"], ["إضافة رمز الزر المضغوط إلى الرقم الحالي", "append the pressed key to the current number"], ["تطبيق العملية المعلقة على acc و entry (ترجع false عند القسمة على صفر)", "apply the pending operation to acc and entry (returns false on divide by zero)"], ["زر عملية: يخزن الرقم الحالي وينتظر الرقم الثاني", "operation key: stores the current number and waits for the second one"], ["زر يساوي: يحسب النتيجة ويطبعها", "equals key: calculates the result and prints it"], ["يطبع القيمة على السيريال بالصيغ HEX و DEC و BIN", "prints the value on Serial as HEX, DEC and BIN"], ["رقم ست عشري (حروف كبيرة)", "hexadecimal number (uppercase letters)"], ["صيغة الأرقام:", "Number format:"], ["🔢 ثنائي (Binary)", "🔢 Binary"], ["🔣 ست عشري (HEX)", "🔣 Hexadecimal (HEX)"], ["قيم الأزرار:", "Key values:"], ["عادي (رموز)", "Normal (symbols)"], ["HEX (ست عشري)", "HEX (hexadecimal)"], ["القيم مكتوبة بالنظام الست عشري HEX (0x..): كل قيمة بايت واحد = خانتان ست عشريتان", "Values are written in hexadecimal HEX (0x..): each value is one byte = two hex digits"], ["تحويل الزر إلى قيمته الست عشرية: 0-9 ثم A-D = 10-13 ، * = 14 (E) ، # = 15 (F)", "Convert the key to its hexadecimal value: 0-9, then A-D = 10-13, * = 14 (E), # = 15 (F)"], ["Advanced Robotics - الروبوتات المتطورة", "Advanced Robotics"], ["⌘ الأوامر", "⌘ Commands"], ["الأوامر", "Commands"], ["تبديل اللغة (L)", "Switch language (L)"], ["لوحة الأوامر (Ctrl+K)", "Command palette (Ctrl+K)"], ["اضغط للنسخ", "Click to copy"], ["معكوس", "inverted"], ["شرائح 74HC595 متسلسلة +", "chained 74HC595 chips +"], ["شريحة 74HC595 متسلسلة +", "chained 74HC595 chip +"], ["74HC595 + شاشة 7-Segment", "74HC595 + 7-Segment display"], ["شاشات 7-Segment مباشرة على الأردوينو (", "7-Segment displays directly on the Arduino ("], ["شاشة 7-Segment مباشرة على الأردوينو (", "7-Segment display directly on the Arduino ("], ["شاشات 7-Segment", "7-Segment displays"], ["شاشة 7-Segment", "7-Segment display"], ["Q7S (9) في كل شريحة -> SER (14) في التي بعدها ، والشاشة الأولى = الأعلى قيمة", "Q7S (9) on each chip -> SER (14) on the next one, and the first display = highest place value"], ["(الشاشة الثانية تبدأ من pinStart+7)", "(the second display starts at pinStart+7)"], ["حتى لا ينتظر parseInt ثانية كاملة", "so parseInt doesn't wait a full second"], ["مئات الآلاف", "hundred-thousands"], ["عشرات الآلاف", "ten-thousands"], ["الآلاف", "thousands"], ["الثاني", "second"], ["الثانية", "second"], ["الأولى", "first"], ["لا يحتاج أي سلك — برمجي فقط.", "No wires needed — software only."], ["يستخدم نفس الزمور المتوصّل بالأعلى — لا يحتاج أي سلك إضافي.", "Uses the same buzzer wired above — no extra wire needed."], ["مستخدم", "in use"], ["وإذا رأيت 16 رجلاً مكشوفة فالجواب «لا».", "and if you see 16 exposed pins the answer is “No”."], ["(مع قطعة I2C خلف الشاشة)", "(with an I2C module behind the screen)"], ["(بدون I2C: توصيل مباشر)", "(without I2C: direct wiring)"], ["وحدة I2C (خلف الشاشة)", "I2C module (behind the screen)"], ["خلف الشاشة", "behind the screen"], ["4 أسلاك فقط.", "Only 4 wires."], ["12 سلكاً (الأرجل 7 إلى 10 تُترك فارغة).", "12 wires (pins 7 to 10 are left empty)."], ["12 سلكاً (pins 7 to 10 تُترك فارغة).", "12 wires (pins 7 to 10 are left empty)."], ["تُترك فارغة", "are left empty"], ["شاشة LCD 16×2", "LCD 16×2 display"], ["إدراج رمز داخل النص:", "Insert a symbol into the text:"], ["ارسم رمزاً من اليمين ثم أدرجه هنا.", "Draw a symbol on the right, then insert it here."], ["لا يوجد.", "None."], ["لا يوجد", "None"], ["في النص", "in the text"], ["إدراج", "Insert"], ["وجه", "Face"], ["سهم", "Arrow"], ["صح", "Check"], ["نجمة", "Star"], ["رمز", "Symbol"], ["شاشة", "Screen"], ["ثم", "then"], ["يجمع:", "joins:"]];
        const EN_RX = [["الزر «(.)» يعمل:", "Key “$1” does:"], ["\\+ (\\d+) شاشات", "+ $1 displays"], ["(?:ال)?مقاومة (R\\d+)", "resistor $1"], ["منفذ الصف (R\\d)", "Row $1 port"], ["منفذ العمود (C\\d)", "Column $1 port"], ["(\\d)\\s*ث(?![\\u0621-\\u065F\\u0670-\\u06D3])", "$1 s"], ["(?<![\\u0621-\\u065F\\u0670-\\u06D3])و(?=[A-Za-z0-9])", " and ", 1], ["\\(جزء (\\d+) من (\\d+)\\)", "(part $1 of $2)"], ["← خانة (\\d+)", "← slot $1"], ["الشاشة (\\d+) من (\\d+)", "Screen $1 of $2"], ["(\\d+) من (\\d+) تمّت", "$1 of $2 done"], ["الذاكرة: (\\d+) من (\\d+) خانات رموز", "Memory: $1 of $2 symbol slots"], ["(?:ال)?رمز (\\d+)", "Symbol $1"]];
        const EN_WD = [["و", "and"], ["من", "from"], ["في", "in"], ["إلى", "to"], ["مع", "with"], ["لا", "not"], ["نعم", "Yes"], ["أو", "or"], ["على", "on"], ["عبر", "through"]];
        let _phRe = null, _rxRe = null, _rx2Re = null, _wdRe = null;
        function enPrep() {
            if (_phRe) return;
            const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
            const isL = c => /[\u0621-\u065F\u0670-\u06D3]/.test(c);
            _phRe = EN_PH.slice().sort((a, b) => b[0].length - a[0].length).map(([a, e]) => {
                const short = a.replace(/[^\u0600-\u06FF]/g, '').length <= 4 && !/[A-Za-z0-9]/.test(a);
                const src = (short && isL(a[0]) ? '(?<![' + AR_CH + '])' : '') + esc(a) + (short && isL(a[a.length - 1]) ? '(?![' + AR_CH + '])' : '');
                return [new RegExp(src, 'g'), e];
            });
            _rxRe = EN_RX.filter(r => !r[2]).map(([s, e]) => [new RegExp(s, 'g'), e]);
            _rx2Re = EN_RX.filter(r => r[2]).map(([s, e]) => [new RegExp(s, 'g'), e]);
            _wdRe = EN_WD.map(([a, e]) => [new RegExp('(?<![' + AR_CH + '])' + esc(a) + '(?![' + AR_CH + '])', 'g'), e]);
        }
        function trText(s) {
            if (!AR_RE.test(s)) return s;
            enPrep();
            let o = s;
            for (const [re, e] of _rxRe) o = o.replace(re, e);
            for (const [re, e] of _phRe) { if (AR_RE.test(o)) o = o.replace(re, e); else break; }
            for (const [re, e] of _rx2Re) { if (AR_RE.test(o)) o = o.replace(re, e); else break; }
            for (const [re, e] of _wdRe) { if (AR_RE.test(o)) o = o.replace(re, e); else break; }
            return o.replace(/،/g, ',').replace(/؛/g, ';').replace(/؟/g, '?');
        }
        const _tOrig = new WeakMap();
        function trNode(n) {
            const p = n.parentNode;
            if (!p || p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE') return;
            if (p.closest && p.closest('[data-notr]')) return;
            const rec = _tOrig.get(n);
            if (LANG === 'en') {
                if (rec && n.data === rec.t) return;
                const o = n.data;
                if (!AR_RE.test(o)) { if (rec) _tOrig.delete(n); return; }
                const t = trText(o);
                _tOrig.set(n, { o, t });
                if (t !== o) n.data = t;
            } else if (rec) {
                if (n.data === rec.t) n.data = rec.o;
                _tOrig.delete(n);
            }
        }
        function trAttrs(el) {
            if (!el.getAttribute || (el.closest && el.closest('[data-notr]'))) return;
            for (const a of I18N_ATTRS) {
                if (!el.hasAttribute(a)) continue;
                const cur = el.getAttribute(a), rec = el._ao && el._ao[a];
                if (LANG === 'en') {
                    if (rec && cur === rec.t) continue;
                    if (!AR_RE.test(cur)) { if (rec) delete el._ao[a]; continue; }
                    const t = trText(cur);
                    (el._ao = el._ao || {})[a] = { o: cur, t };
                    if (t !== cur) el.setAttribute(a, t);
                } else if (rec) {
                    if (cur === rec.t) el.setAttribute(a, rec.o);
                    delete el._ao[a];
                }
            }
        }
        function trTree(root) {
            if (!root) return;
            if (root.nodeType === 3) { trNode(root); return; }
            if (root.nodeType !== 1) return;
            trAttrs(root);
            root.querySelectorAll('[title],[placeholder],[alt],[aria-label],[data-tip],[data-t],[data-d]').forEach(trAttrs);
            const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            const list = [];
            while (w.nextNode()) list.push(w.currentNode);
            list.forEach(trNode);
        }
        const _obs = new MutationObserver(ms => {
            for (const m of ms) {
                if (m.type === 'childList') m.addedNodes.forEach(trTree);
                else if (m.type === 'characterData') trNode(m.target);
                else if (m.type === 'attributes') trAttrs(m.target);
            }
        });
        const ORIG_TITLE = document.title;
        function setLang(l) {
            LANG = l;
            try { localStorage.setItem('lang', l); } catch (e) { }
            const h = document.documentElement;
            h.lang = l; h.dir = l === 'en' ? 'ltr' : 'rtl';
            document.title = l === 'en' ? 'Advanced Robotics | CSCI445 Platform' : ORIG_TITLE;
            trTree(document.body);
            const b = document.getElementById('lang-btn');
            if (b) b.textContent = l === 'en' ? '🌐 العربية' : '🌐 English';
            if (document.getElementById('cmd-overlay').style.display === 'flex') renderPalette();
        }
        function toggleLang() {
            setLang(LANG === 'en' ? 'ar' : 'en');
            showToast(LANG === 'en' ? '🌐 Language: English' : '🌐 اللغة: العربية');
        }

        /* ---------- نسخ آمن (يعمل حتى لو الحافظة غير متاحة) ---------- */
        function clipWrite(text) {
            const fb = () => {
                const ta = document.createElement('textarea');
                ta.value = text; ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
                document.body.appendChild(ta); ta.select();
                try { document.execCommand('copy'); } catch (e) { }
                ta.remove(); return Promise.resolve();
            };
            if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(fb);
            return fb();
        }

        /* ---------- الريجستر: زر + / − (من 1 إلى REG_MAX) ---------- */
        function bumpRegs(d) {
            if (currentProject !== 'shift-reg') {
                setDisplayMode('shift-reg');
                showToast(L('⚡ تم التحويل إلى مسجل الإزاحة', '⚡ Switched to shift register mode'));
                if (!d) return;
            }
            const cur = shiftCount(), n = Math.min(REG_MAX, Math.max(1, cur + d));
            if (n === cur) { showToast(n === 1 ? L('الحد الأدنى شريحة واحدة', 'Minimum is one chip') : L('الحد الأقصى ' + REG_MAX + ' شرائح', 'Maximum is ' + REG_MAX + ' chips')); return; }
            setDisplayCount(n);
            showToast(L('⚡ عدد الشرائح: ' + n, '⚡ Chips: ' + n));
        }
        function regStepperHtml() {
            const n = shiftCount();
            return `<div class="reg-stepper">${qStep(n, 'bumpRegs(-1)', 'bumpRegs(1)', 'setDisplayCount(parseInt(this.value)||1)')}</div>
            <div class="reg-hint">عدد الخانات: ${n} • أكبر رقم يمكن عرضه: ${n > 15 ? '9 × ' + n + ' (' + n + ' خانة)' : Math.pow(10, n) - 1}</div>`;
        }

        /* ---------- نسخ عدة أسطر بالسحب على أرقام الأسطر ---------- */
        let lineNumCopy = false;
        const lineSel = { box: null, a: -1, b: -1, drag: false, moved: false, anchorBox: null, anchorIdx: -1 };
        const lineRows = box => [...box.querySelectorAll('.code-line')];
        function lineSelPaint() {
            if (!lineSel.box) return;
            const lo = Math.min(lineSel.a, lineSel.b), hi = Math.max(lineSel.a, lineSel.b);
            lineRows(lineSel.box).forEach((r, i) => r.classList.toggle('sel', i >= lo && i <= hi));
        }
        function lineSelClear() {
            document.querySelectorAll('.code-line.sel').forEach(r => r.classList.remove('sel'));
            lineSel.box = null; lineSel.a = lineSel.b = -1;
        }
        function lineSelText(withNums) {
            if (!lineSel.box) return '';
            const lo = Math.min(lineSel.a, lineSel.b), hi = Math.max(lineSel.a, lineSel.b);
            const rows = lineRows(lineSel.box).slice(lo, hi + 1);
            const pad = String(hi + 1).length;
            return rows.map((r, i) => (withNums ? String(lo + i + 1).padStart(pad, ' ') + '  ' : '') + r.querySelector('.code-content').innerText).join('\n');
        }
        function lineSelCopy() {
            if (!lineSel.box) { showToast(L('اسحب على أرقام الأسطر أولاً', 'Drag over the line numbers first')); return; }
            const lo = Math.min(lineSel.a, lineSel.b) + 1, hi = Math.max(lineSel.a, lineSel.b) + 1;
            clipWrite(lineSelText(lineNumCopy)).then(() =>
                showToast(lo === hi ? L('📋 تم نسخ السطر ' + lo, '📋 Copied line ' + lo) : L('📋 تم نسخ الأسطر ' + lo + ' → ' + hi + ' (' + (hi - lo + 1) + ' سطر)', '📋 Copied lines ' + lo + ' → ' + hi + ' (' + (hi - lo + 1) + ' lines)')));
        }
        function lineIdxAt(x, y) {
            const el = document.elementFromPoint(x, y);
            const row = el && el.closest ? el.closest('.code-line') : null;
            if (!row || !lineSel.box || !lineSel.box.contains(row)) return -1;
            return lineRows(lineSel.box).indexOf(row);
        }
        let _scrollRaf = 0, _lastY = 0, _lastX = 0;
        function lineAutoScroll() {
            if (!lineSel.drag) { _scrollRaf = 0; return; }
            const edge = 50, h = window.innerHeight;
            if (_lastY < edge) window.scrollBy(0, -(edge - _lastY) / 3);
            else if (_lastY > h - edge) window.scrollBy(0, (_lastY - (h - edge)) / 3);
            const i = lineIdxAt(_lastX, _lastY);
            if (i >= 0 && i !== lineSel.b) { lineSel.b = i; lineSelPaint(); }
            _scrollRaf = requestAnimationFrame(lineAutoScroll);
        }
        document.addEventListener('pointerdown', e => {
            const num = e.target.closest ? e.target.closest('.line-number') : null;
            if (!num) { if (!e.target.closest || !e.target.closest('.code-line.sel')) { if (!e.target.closest('#toast')) lineSelClear(); } return; }
            const box = num.closest('.code-container'), idx = lineRows(box).indexOf(num.closest('.code-line'));
            if (e.shiftKey && lineSel.anchorBox === box && lineSel.anchorIdx >= 0) { lineSel.box = box; lineSel.a = lineSel.anchorIdx; lineSel.b = idx; }
            else { lineSelClear(); lineSel.box = box; lineSel.a = lineSel.b = idx; lineSel.anchorBox = box; lineSel.anchorIdx = idx; }
            lineSel.drag = true; lineSel.moved = false; _lastX = e.clientX; _lastY = e.clientY;
            lineSelPaint();
            if (!_scrollRaf) _scrollRaf = requestAnimationFrame(lineAutoScroll);
            e.preventDefault();
        });
        document.addEventListener('pointermove', e => {
            if (!lineSel.drag) return;
            _lastX = e.clientX; _lastY = e.clientY;
            const i = lineIdxAt(e.clientX, e.clientY);
            if (i >= 0 && i !== lineSel.b) { lineSel.b = i; lineSel.moved = true; lineSelPaint(); }
        });
        function lineSelEnd() {
            if (!lineSel.drag) return;
            lineSel.drag = false;
            if (lineSel.box) lineSelCopy();
        }
        document.addEventListener('pointerup', lineSelEnd);
        document.addEventListener('pointercancel', lineSelEnd);
        document.addEventListener('copy', e => {      // Ctrl+C بعد تحديد أسطر
            const sel = window.getSelection();
            if (lineSel.box && sel && sel.isCollapsed && e.clipboardData) {
                e.clipboardData.setData('text/plain', lineSelText(lineNumCopy)); e.preventDefault();
            }
        });
        function toggleNumCopy() {
            lineNumCopy = !lineNumCopy;
            showToast(lineNumCopy ? L('🔢 النسخ مع أرقام الأسطر: مفعّل', '🔢 Copy with line numbers: ON') : L('🔢 النسخ مع أرقام الأسطر: متوقف', '🔢 Copy with line numbers: OFF'));
        }

        /* ---------- التحويل إلى HEX (الشاشة ولوحة الأرقام) ---------- */
        let numFmt = 'bin';
        try { numFmt = localStorage.getItem('numFmt') === 'hex' ? 'hex' : 'bin'; } catch (e) { }
        function setNumFmt(f) {
            numFmt = f;
            try { localStorage.setItem('numFmt', f); } catch (e) { }
            renderModeBar(); renderProjectCode();
            showToast(f === 'hex' ? L('🔣 الأرقام الآن بصيغة HEX (0x..)', '🔣 Values are now in HEX (0x..)') : L('🔢 الأرقام الآن بصيغة ثنائية (Binary)', '🔢 Values are now Binary'));
        }
        function toggleHex() {
            if (isDisplayProject(currentProject)) setNumFmt(numFmt === 'hex' ? 'bin' : 'hex');
            else if (currentProject === 'keypad') setKeypadMode(stateMemory['keypad'].mode === 'hex' ? 'normal' : 'hex');
            else showToast(L('خاصية HEX متوفرة في صفحتي الشاشة ولوحة الأرقام', 'HEX is available on the display and keypad pages'));
        }

        /* =====================================================================
           لوحة الأرقام: أوضاع (عادي / HEX / أوامر الأزرار: حاسبة، تجميع أرقام، عدّاد، مخصص)
           ===================================================================== */
        const KP_KEYS = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
        const KP_ACTS = [
            ['append', 'إضافة للنص (أرقام جنب بعض)'], ['clear', 'مسح الكل (Clear)'], ['backspace', 'حذف آخر خانة'], ['zero', 'تصفير الرقم الحالي'],
            ['add', 'زيادة الرقم بمقدار…'], ['sub', 'إنقاص الرقم بمقدار…'], ['mul', 'ضرب الرقم في…'], ['div', 'قسمة الرقم على…'],
            ['op+', 'جمع (+) رقمين'], ['op-', 'طرح (−) رقمين'], ['op*', 'ضرب (×) رقمين'], ['op/', 'قسمة (÷) رقمين'],
            ['equals', 'يساوي (=)'], ['dot', 'فاصلة عشرية (.)'], ['neg', 'عكس الإشارة (±)'], ['hex', 'طباعة القيمة HEX / DEC / BIN'],
            ['text', 'طباعة نص مخصص…'], ['none', 'بدون عمل']
        ];
        const KP_PARAM = { add: 'المقدار', sub: 'المقدار', mul: 'المقدار', div: 'المقدار', text: 'النص' };
        function kpadPreset(name) {
            const a = {};
            KP_KEYS.forEach(k => { a[k] = { a: /[0-9]/.test(k) ? 'append' : 'none', p: '' }; });
            if (name === 'calc') { a['A'].a = 'op+'; a['B'].a = 'op-'; a['C'].a = 'op*'; a['D'].a = 'op/'; a['*'].a = 'clear'; a['#'].a = 'equals'; }
            else if (name === 'collect') { ['A', 'B', 'C', 'D', '*'].forEach(k => a[k].a = 'append'); a['#'].a = 'clear'; }
            else if (name === 'sum') { a['A'].a = 'op+'; a['B'].a = 'backspace'; a['*'].a = 'clear'; a['#'].a = 'equals'; }
            else if (name === 'counter') { a['A'] = { a: 'add', p: '1' }; a['B'] = { a: 'add', p: '10' }; a['C'] = { a: 'sub', p: '1' }; a['D'].a = 'zero'; a['*'].a = 'backspace'; a['#'].a = 'clear'; }
            return a;
        }
        stateMemory['keypad'].mode = 'normal'; stateMemory['keypad'].sel = 'A';
        stateMemory['keypad'].acts = kpadPreset('calc');
        const KP_SHORT = [
            ['append', 'كتابة الرمز'], ['clear', 'مسح الكل'], ['backspace', 'حذف خانة'],
            ['op+', 'جمع'], ['op-', 'طرح'], ['op*', 'ضرب'],
            ['op/', 'قسمة'], ['equals', 'يساوي'], ['zero', 'تصفير'],
            ['add', 'زيادة بمقدار'], ['sub', 'إنقاص بمقدار'], ['mul', 'ضرب في'],
            ['div', 'قسمة على'], ['dot', 'فاصلة'], ['neg', 'عكس الإشارة'],
            ['hex', 'طباعة HEX'], ['text', 'طباعة نص'], ['none', 'بدون عمل']
        ];
        const kpIsDigit = k => /[0-9]/.test(k);
        const kpLabel = v => { const a = KP_ACTS.find(x => x[0] === v); const t = a ? a[1] : v; return LANG === 'en' ? trText(t) : t; };
        function kpadFace(k) {
            const o = stateMemory['keypad'].acts[k], p = String(o.p || '').trim();
            switch (o.a) {
                case 'append': return k;
                case 'clear': return 'C'; case 'backspace': return '⌫'; case 'zero': return '⓪';
                case 'add': return '+' + (p || '1'); case 'sub': return '−' + (p || '1');
                case 'mul': return '×' + (p || '2'); case 'div': return '÷' + (p || '2');
                case 'op+': return '+'; case 'op-': return '−'; case 'op*': return '×'; case 'op/': return '÷';
                case 'equals': return '='; case 'dot': return '.'; case 'neg': return '±';
                case 'hex': return 'HEX'; case 'text': return '“…”'; default: return '—';
            }
        }
        function kpadChipSym(a, k) {
            const m = stateMemory['keypad'], keep = m.acts[k]; const save = { a: keep.a, p: keep.p };
            keep.a = a; keep.p = ''; const f = kpadFace(k); keep.a = save.a; keep.p = save.p; return f;
        }
        function kpadStudioHtml() {
            const m = stateMemory['keypad'], sel = m.sel || 'A', o = m.acts[sel];
            const pad = KP_KEYS.map(k => {
                const f = kpadFace(k);
                return `<button type="button" class="kp-btn ${kpIsDigit(k) ? 'fixed' : ''} ${sel === k ? 'sel' : ''}" data-kp="${k}" onclick="kpadPick('${k}')"><span class="kp-face ${f.length > 3 ? 'long' : ''}">${escapeHtml(f)}</span><span class="kp-orig">${k}</span></button>`;
            }).join('');
            let picker;
            if (kpIsDigit(sel)) {
                picker = `<div class="kp-fixed"><b>${sel}</b><div>الأرقام 0–9 ثابتة: كل زر يكتب رقمه ولا يتغير. اختر زراً آخر (A B C D * #) لتغيير وظيفته.</div></div>`;
            } else {
                picker = `<div class="kp-pick-title">الزر «${sel}» يعمل:</div><div class="kp-chips">` + KP_SHORT.map(([a, t]) =>
                    `<button type="button" class="kp-chip ${o.a === a ? 'on' : ''}" onclick="kpadSetAct('${sel}','${a}')"><b>${escapeHtml(kpadChipSym(a, sel))}</b><span>${t}</span></button>`).join('') + `</div>` +
                    (KP_PARAM[o.a] ? `<input type="text" class="kp-param" value="${escapeHtml(o.p)}" placeholder="${KP_PARAM[o.a]}" oninput="kpadSetParam('${sel}', this.value)">` : '');
            }
            return `<div class="kp-studio-head">🧮 لوحة الأرقام — الأرقام 0–9 ثابتة، اضغط أي زر آخر لتغيير وظيفته</div><div class="kp-studio-body"><div class="kp-pad">${pad}</div><div class="kp-picker">${picker}</div></div>`;
        }
        function kpadStudio() {
            const box = document.getElementById('kp-studio'); if (!box) return;
            const on = currentProject === 'keypad' && stateMemory['keypad'].mode === 'custom';
            box.style.display = on ? '' : 'none';
            box.innerHTML = on ? kpadStudioHtml() : '';
        }
        const _renderProjectCodeRaw = renderProjectCode;
        renderProjectCode = function () { _renderProjectCodeRaw(); kpadStudio(); };
        function keypadControls() {
            const m = stateMemory['keypad'];
            const modeBtn = (id, t) => `<button class="panel-btn ${m.mode === id ? 'master' : ''}" onclick="setKeypadMode('${id}')">${t}</button>`;
            let h = `<div class="input-group"><label>وضع لوحة الأرقام:</label><div class="kp-modes">${modeBtn('normal', 'عادي (رموز)')}${modeBtn('hex', 'HEX (ست عشري)')}${modeBtn('custom', '🧮 أوامر الأزرار')}${modeBtn('password', '🔐 كلمة سر')}</div></div>`;
            if (m.mode === 'password') h += kpPwdFields();
            if (m.mode === 'custom') {
                const pb = (id, t) => `<button class="panel-btn" onclick="kpadApplyPreset('${id}')">${t}</button>`;
                h += `<div class="input-group"><label>قوالب جاهزة:</label><div class="kp-modes">${pb('calc', '🧮 آلة حاسبة')}${pb('sum', '∑ جمع أرقام')}${pb('collect', '🔢 تجميع أرقام')}${pb('counter', '➕ عدّاد')}</div><div class="reg-hint">الرسمة الكبيرة للوحة موجودة في أعلى الصفحة: اضغط أي زر فيها لتغيير وظيفته.</div></div>`;
            }
            return h + ['r1', 'r2', 'r3', 'r4', 'c1', 'c2', 'c3', 'c4'].map((k, i) => `<div class="input-group"><label>${i < 4 ? 'منفذ الصف R' + (i + 1) : 'منفذ العمود C' + (i - 3)}:</label><input type="text" value="${stateMemory['keypad'][k]}" oninput="updateState('keypad', '${k}', this.value)"></div>`).join('');
        }
        function kpadRefresh() {
            document.getElementById('dynamic-inputs').innerHTML = projectDatabase['keypad'].buildControls();
            renderProjectCode();
        }
        function setKeypadMode(id) {
            const m = stateMemory['keypad'];
            m.mode = id; m.hex = id === 'hex';
            if (currentProject === 'keypad') kpadRefresh();
            showToast(id === 'hex' ? L('🔣 لوحة الأرقام: عرض القيم بصيغة HEX', '🔣 Keypad: values shown in HEX') : id === 'custom' ? L('🧮 لوحة الأرقام: أوامر الأزرار', '🧮 Keypad: key commands') : id === 'password' ? L('🔐 لوحة الأرقام: قفل بكلمة سر', '🔐 Keypad: password lock') : L('🔢 لوحة الأرقام: الوضع العادي', '🔢 Keypad: normal mode'));
        }
        function setKeypadHex(v) { setKeypadMode(v ? 'hex' : 'normal'); }
        function kpadApplyPreset(n) { stateMemory['keypad'].acts = kpadPreset(n); kpadRefresh(); }
        function kpadPick(k) { stateMemory['keypad'].sel = k; kpadStudio(); }
        function kpadSetAct(k, v) {
            if (kpIsDigit(k)) return;
            stateMemory['keypad'].acts[k].a = v; renderProjectCode();
            const i = document.querySelector('#kp-studio .kp-param'); if (i) i.focus();
        }
        function kpadSetParam(k, v) {
            stateMemory['keypad'].acts[k].p = v; _renderProjectCodeRaw();
            const f = document.querySelector('[data-kp="' + k + '"] .kp-face');
            if (f) { const t = kpadFace(k); f.textContent = t; f.classList.toggle('long', t.length > 3); }
        }

        function kpadNum(p, dflt) { const n = parseFloat(String(p).replace(',', '.')); return isFinite(n) ? String(n) : dflt; }
        function kpadCaseCode(o) {
            const A = o.a;
            if (A === 'append') return ['appendKey(key);'];
            if (A === 'clear') return ['entry = ""; expr = ""; acc = 0; op = 0; justEq = false;', 'Serial.println("Cleared");'];
            if (A === 'backspace') return ['if (entry.length() > 0) entry.remove(entry.length() - 1);', 'showState();'];
            if (A === 'zero') return ['entry = "0"; justEq = false;', 'showState();'];
            if (A === 'add') return ['entry = fmt(entry.toFloat() + ' + kpadNum(o.p, '1') + '); justEq = false;', 'showState();'];
            if (A === 'sub') return ['entry = fmt(entry.toFloat() - ' + kpadNum(o.p, '1') + '); justEq = false;', 'showState();'];
            if (A === 'mul') return ['entry = fmt(entry.toFloat() * ' + kpadNum(o.p, '2') + '); justEq = false;', 'showState();'];
            if (A === 'div') { const d = kpadNum(o.p, '2'); return ['entry = fmt(entry.toFloat() / ' + (parseFloat(d) === 0 ? '1' : d) + '); justEq = false;', 'showState();']; }
            if (A === 'op+' || A === 'op-' || A === 'op*' || A === 'op/') return ["pressOp('" + A[2] + "');"];
            if (A === 'equals') return ['pressEquals();'];
            if (A === 'dot') return ['if (justEq) { entry = ""; justEq = false; }', 'if (entry.indexOf(\'.\') < 0) entry += (entry.length() > 0 ? "." : "0.");', 'showState();'];
            if (A === 'neg') return ['if (entry.startsWith("-")) entry.remove(0, 1); else entry = "-" + entry;', 'showState();'];
            if (A === 'hex') return ['{', '  long v = entry.toInt();', '  Serial.print("HEX: 0x"); Serial.print(v, HEX);', '  Serial.print("   DEC: "); Serial.print(v);', '  Serial.print("   BIN: "); Serial.println(v, BIN);', '}'];
            if (A === 'text') return ['Serial.println("' + String(o.p).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ') + '");'];
            return null;
        }
        function kpadGenerate() {
            const m = stateMemory['keypad'];
            const baseGlobal = '#include <Keypad.h>\nconst byte ROWS = 4;\nconst byte COLS = 4;\nchar keys[ROWS][COLS] = {\n  {\'1\',\'2\',\'3\',\'A\'},\n  {\'4\',\'5\',\'6\',\'B\'},\n  {\'7\',\'8\',\'9\',\'C\'},\n  {\'*\',\'0\',\'#\',\'D\'}\n};\n' +
                `byte rowPins[ROWS] = {${m.r1}, ${m.r2}, ${m.r3}, ${m.r4}};\nbyte colPins[COLS] = {${m.c1}, ${m.c2}, ${m.c3}, ${m.c4}};\nKeypad keypad = Keypad(makeKeymap(keys), rowPins, colPins, ROWS, COLS);`;
            if (m.mode === 'password') return kpPwdGenerate(baseGlobal);
            if (m.mode === 'hex') return {
                global: baseGlobal + `\n\n// تحويل الزر إلى قيمته الست عشرية: 0-9 ثم A-D = 10-13 ، * = 14 (E) ، # = 15 (F)\nint hexValue(char k) {\n  if (k >= '0' && k <= '9') return k - '0';\n  if (k >= 'A' && k <= 'D') return k - 'A' + 10;\n  if (k == '*') return 14;\n  if (k == '#') return 15;\n  return -1;\n}`,
                setup: `  Serial.begin(9600);`,
                loop: `  char key = keypad.getKey();\n  if (key) {\n    int v = hexValue(key);\n    Serial.print("Key: ");\n    Serial.print(key);\n    Serial.print("   HEX: 0x");\n    Serial.print(v, HEX);\n    Serial.print("   DEC: ");\n    Serial.println(v);\n  }`
            };
            if (m.mode !== 'custom') return {
                global: baseGlobal, setup: `  Serial.begin(9600);`,
                loop: `  char key = keypad.getKey();\n  if (key) {\n    Serial.print("Key: ");\n    Serial.println(key);\n  }`
            };
            // ---- وضع أوامر الأزرار
            const groups = [], seen = {};
            KP_KEYS.forEach(k => {
                const o = m.acts[k]; const code = kpadCaseCode(o); if (!code) return;
                const sig = o.a + '|' + o.p;
                if (seen[sig] === undefined) { seen[sig] = groups.length; groups.push({ keys: [], code }); }
                groups[seen[sig]].keys.push(k);
            });
            const used = new Set(KP_KEYS.map(k => m.acts[k].a));
            const needOps = ['op+', 'op-', 'op*', 'op/', 'equals'].some(x => used.has(x));
            let g = baseGlobal + `\n
// ---------- متغيرات الحاسبة / تجميع الأرقام ----------
String entry = "";        // الرقم الذي تكتبه الآن (الأرقام تتجاور جنب بعض)
float acc = 0;            // النتيجة المخزنة من العملية السابقة
String expr = "";         // الجملة الحسابية الكاملة مثل: 10 + 20 +
char op = 0;              // العملية المعلقة (+ - * /) أو 0 إذا لا توجد
bool justEq = false;      // صحيح بعد يساوي ، ليبدأ الرقم التالي رقماً جديداً

// ---------- تحويل الرقم إلى نص: صحيح بدون فاصلة ، وإلا خانتان عشريتان ----------
String fmt(float v) {
  if (v == (long)v) return String((long)v);
  return String(v, 2);
}

// ---------- طباعة الحالة الحالية على السيريال مثل: 12 + 34 ----------
void showState() {
  if (expr.length() == 0 && entry.length() == 0) { Serial.println("0"); return; }
  Serial.print(expr);
  Serial.println(entry);
}`;
            if (used.has('append')) g += `

// ---------- إضافة رمز الزر المضغوط إلى الرقم الحالي ----------
void appendKey(char k) {
  if (justEq) { entry = ""; justEq = false; }
  entry += k;
  showState();
}`;
            if (needOps) g += `

// ---------- تطبيق العملية المعلقة على acc و entry (ترجع false عند القسمة على صفر) ----------
bool calculate() {
  float b = entry.toFloat();
  if (op == '+') acc += b;
  else if (op == '-') acc -= b;
  else if (op == '*') acc *= b;
  else if (op == '/') {
    if (b == 0) { Serial.println("Error: divide by zero"); acc = 0; op = 0; entry = ""; expr = ""; return false; }
    acc /= b;
  }
  return true;
}

// ---------- زر عملية: يخزن الرقم الحالي وينتظر الرقم الثاني ----------
void pressOp(char o) {
  justEq = false;
  if (entry.length() > 0) {
    if (op) { if (!calculate()) return; } else acc = entry.toFloat();
    expr += entry; expr += " "; expr += o; expr += " ";
    entry = "";
  } else if (expr.length() >= 2) {
    expr.setCharAt(expr.length() - 2, o);   // ضغطت عملية ثانية: نبدّل العملية السابقة
  } else {
    expr = "0 "; expr += o; expr += " ";
    acc = 0;
  }
  op = o;
  showState();
}

// ---------- زر يساوي: يحسب النتيجة ويطبعها ----------
void pressEquals() {
  if (op && entry.length() > 0) {
    if (!calculate()) return;
    Serial.print(expr); Serial.print(entry);
    Serial.print(" = "); Serial.println(fmt(acc));
    entry = fmt(acc); acc = 0; op = 0; expr = ""; justEq = true;
  }
}`;
            const body = groups.map(gr => gr.keys.map(k => `      case '${k}':`).join('\n') + '\n' + gr.code.map(l => '        ' + l).join('\n') + '\n        break;').join('\n');
            return {
                global: g,
                setup: `  Serial.begin(9600);`,
                loop: `  char key = keypad.getKey();\n  if (key) {\n    switch (key) {\n${body}\n    }\n  }`
            };
        }

        /* =====================================================================
           شروحات عند تمرير الماوس (Hover) على كل عناصر النظام + أسطر الكود
           ===================================================================== */
        const NAV_HELP = {
            'btn-display': ['شاشة 7-Segment: تعرض رقماً أو حرفاً واحداً. توصل مباشرة بالأردوينو (7 منافذ لكل شاشة) أو عبر الشريحة 74HC595 فتكفيك 3 منافذ لأي عدد شاشات.', '7-Segment display: shows one digit or letter. Wire it directly (7 ports per display) or through a 74HC595 chip so just 3 ports drive any number of displays.'],
            'btn-lcd': ['شاشة LCD 16×2: تعرض سطرين (16 حرفاً لكل سطر). مع وحدة I2C تحتاج 4 أسلاك فقط، وبدونها 6 منافذ.', 'LCD 16×2: shows two lines of 16 characters. With an I2C module you need only 4 wires, without it 6 ports.'],
            'btn-servo': ['محرك السيرفو: يدور إلى زاوية محددة (0–180°). يُستعمل للأذرع والمقاود والأبواب.', 'Servo motor: turns to a chosen angle (0–180°). Used for arms, steering and doors.'],
            'btn-ldr': ['مستشعر الضوء LDR: مقاومة تتغير مع شدة الضوء، يقرأها الأردوينو بمنفذ تماثلي.', 'LDR light sensor: a resistor that changes with light; the Arduino reads it on an analog port.'],
            'btn-dht': ['DHT11: يقيس الحرارة والرطوبة ويرسل القراءتين بسلك بيانات واحد.', 'DHT11: measures temperature and humidity and sends both over a single data wire.'],
            'btn-ultra': ['HC-SR04: يقيس المسافة بالموجات فوق الصوتية. Trig يرسل نبضة، وEcho يستقبل الصدى.', 'HC-SR04: measures distance with ultrasound. Trig sends a pulse and Echo receives the echo.'],
            'btn-pir': ['PIR: يكتشف حركة الأجسام الدافئة (الأشخاص) ويعطي إشارة HIGH عند وجود حركة.', 'PIR: detects motion of warm bodies (people) and outputs HIGH when something moves.'],
            'btn-buzzer': ['الزمور: يُصدر نغمات بترددات مختلفة، أو يستقبل أوامر نصية من السيريال.', 'Buzzer: plays tones of different frequencies, or receives text commands from Serial.'],
            'btn-led': ['تأثير التنفس: يزيد إضاءة الصمام وينقصها تدريجياً بإشارة PWM.', 'Breathing effect: fades an LED up and down smoothly using PWM.'],
            'btn-rgb': ['RGB LED: ثلاثة صمامات (أحمر، أخضر، أزرق) تمزج بينها لتحصل على أي لون.', 'RGB LED: three LEDs (red, green, blue) you mix to get any color.'],
            'btn-button': ['الزر والمصباح: يضيء المصباح عند الضغط على الزر (منطق الشرط if).', 'Button and lamp: the lamp lights while the button is pressed (an if condition).'],
            'btn-serial-input': ['التحكم بالزمور بأوامر نصية تكتبها في شاشة السيريال.', 'Control the buzzer with text commands typed into the Serial Monitor.'],
            'btn-pure-random': ['توليد أرقام عشوائية ضمن نطاق (أقل وأعلى قيمة) تحدده أنت.', 'Generate random numbers inside a range (min and max) you choose.'],
            'btn-keypad': ['لوحة الأرقام 4×4: 16 زراً بـ 8 أسلاك فقط. اقرأ ضغطاتها واطبعها، أو حوّلها لآلة حاسبة أو عدّاد.', '4×4 keypad: 16 buttons on just 8 wires. Read the presses and print them, or turn it into a calculator or counter.'],
            'btn-merge': ['دمج القطع: اختر عدة قطع ويُجمع كودها في ملف واحد، مع كشف تعارض المنافذ.', 'Merge parts: pick several parts and their code is combined into one file, with port-conflict detection.']
        };
        const KP_ROWS = { 1: '1 2 3 A', 2: '4 5 6 B', 3: '7 8 9 C', 4: '* 0 # D' }, KP_COLS = { 1: '1 4 7 *', 2: '2 5 8 0', 3: '3 6 9 #', 4: 'A B C D' };
        function hh(ar, en) { return [ar, en]; }
        function labelOf(el) { const g = el.closest('.input-group'); const l = g && g.querySelector('label'); return l ? l.textContent.replace(/:$/, '').trim() : ''; }
        const HELP_RULES = [
            // ---- القوائم واللوحات
            [el => el.closest('#right-sidebar .nav-btn'), el => NAV_HELP[el.closest('.nav-btn').id]],
            [el => el.closest('#right-sidebar .brand'), () => hh('اسم المنصة. اختر قطعة من القائمة لتفتح صفحتها وكودها.', 'Platform name. Pick a part from the menu to open its page and code.')],
            [el => el.closest('#theme-btn'), () => hh('يبدّل بين الوضع العادي والوضع الليلي (اختصار: T).', 'Switch between light and dark mode (shortcut: T).')],
            [el => el.closest('#lang-btn'), () => hh('يحوّل الموقع كله والكود المنسوخ بين العربية والإنجليزية (اختصار: L).', 'Switches the whole site and the copied code between Arabic and English (shortcut: L).')],
            [el => el.closest('#cmd-btn'), () => hh('لوحة الأوامر: ابحث عن أي أمر ونفّذه بسرعة (Ctrl+K). اضغط ؟ لرؤية كل الاختصارات.', 'Command palette: search any command and run it fast (Ctrl+K). Press ? to see all shortcuts.')],
            [el => el.closest('#panel-title'), () => hh('إعدادات القطعة المفتوحة. غيّر أي قيمة فيتحدّث الكود فوراً.', "Settings of the open part. Change any value and the code updates instantly.")],
            [el => el.closest('[onclick^="copyFullCode"]'), () => hh('ينسخ الكود كاملاً (المتغيرات + setup + loop) جاهزاً للصق في Arduino IDE (اختصار: A).', 'Copies the full sketch (globals + setup + loop), ready to paste into the Arduino IDE (shortcut: A).')],
            [el => el.closest('[onclick^="shareFullCode"]'), () => hh('يرسل الكود إلى تطبيق آخر (واتساب، ملاحظات…) عبر قائمة المشاركة (اختصار: S).', 'Sends the code to another app (WhatsApp, Notes…) through the share menu (shortcut: S).')],
            // ---- لوحة الأرقام
            [el => el.closest('.kp-modes .panel-btn[onclick*="normal"]'), () => hh('الوضع العادي: يطبع على السيريال اسم الزر المضغوط فقط (مثل Key: 5).', 'Normal mode: just prints the pressed key on Serial (like Key: 5).')],
            [el => el.closest('.kp-modes .panel-btn[onclick*="hex"]'), () => hh('وضع HEX: يطبع قيمة الزر بالنظام الست عشري: 0–9 ثم A–D = 10–13 و* = 14 و# = 15.', 'HEX mode: prints each key as a hexadecimal value: 0–9, then A–D = 10–13, * = 14, # = 15.')],
            [el => el.closest('.kp-modes .panel-btn[onclick*="custom"]'), () => hh('أوامر الأزرار: أنت تحدد وظيفة كل زر (حاسبة، جمع، عدّاد، تجميع أرقام، نص…).', 'Key commands: you choose what each key does (calculator, sum, counter, digit collector, text…).')],
            [el => el.closest('.panel-btn[onclick*="kpadApplyPreset(\'calc\')"]'), () => hh('قالب الحاسبة: A جمع، B طرح، C ضرب، D قسمة، * مسح، # يساوي.', 'Calculator template: A add, B subtract, C multiply, D divide, * clear, # equals.')],
            [el => el.closest('.panel-btn[onclick*="kpadApplyPreset(\'sum\')"]'), () => hh('قالب الجمع: اكتب أرقاماً بينها A، ثم اضغط # ليظهر المجموع (مثل 10 + 20 + 30 = 60).', 'Sum template: type numbers separated by A, then # shows the total (like 10 + 20 + 30 = 60).')],
            [el => el.closest('.panel-btn[onclick*="kpadApplyPreset(\'collect\')"]'), () => hh('قالب التجميع: كل زر يُضاف للنص الظاهر (مثل 99)، والمربع # يمسح الكل.', 'Collect template: every key is appended to the shown text (like 99) and # clears everything.')],
            [el => el.closest('.panel-btn[onclick*="kpadApplyPreset(\'counter\')"]'), () => hh('قالب العدّاد: A يزيد 1، B يزيد 10، C ينقص 1، D يصفّر، * يحذف آخر خانة، # يمسح.', 'Counter template: A +1, B +10, C −1, D resets to zero, * deletes the last digit, # clears.')],
            [el => el.closest('.kp-btn'), el => {
                const k = el.closest('.kp-btn').dataset.kp, i = KP_KEYS.indexOf(k), pos = ' (R' + (Math.floor(i / 4) + 1) + ' / C' + (i % 4 + 1) + ')';
                if (kpIsDigit(k)) return hh('الرقم ' + k + ' ثابت: يكتب رقمه عند الضغط ولا يمكن تغييره. موضعه الفعلي' + pos + '.', 'Digit ' + k + ' is fixed: it types its own number and cannot be changed. Real position' + pos + '.');
                const o = stateMemory['keypad'].acts[k], lbl = kpLabel(o.a);
                return hh('الزر «' + k + '»' + pos + ' — وظيفته الآن: ' + lbl + (o.p ? ' (' + o.p + ')' : '') + '. اضغط عليه ثم اختر وظيفة جديدة.', 'Key “' + k + '”' + pos + ' — currently: ' + lbl + (o.p ? ' (' + o.p + ')' : '') + '. Click it, then choose a new function.');
            }],
            [el => el.closest('.kp-chip'), el => {
                const c = el.closest('.kp-chip'), idx = [...c.parentNode.children].indexOf(c), a = KP_SHORT[idx][0], k = stateMemory['keypad'].sel;
                return hh('اجعل الزر «' + k + '» يعمل: ' + kpLabel(a) + '.', 'Make key “' + k + '” do: ' + kpLabel(a) + '.');
            }],
            [el => el.closest('.kp-param'), el => { const a = stateMemory['keypad'].acts[stateMemory['keypad'].sel].a; return a === 'text' ? hh('النص الذي يُطبع على السيريال عند ضغط هذا الزر.', 'The text printed on Serial when this key is pressed.') : hh('المقدار المستعمل في العملية (مثل 10 لـ «زيادة بمقدار 10»).', 'The amount used by the operation (like 10 for “increase by 10”).'); }],
            [el => el.closest('.kp-fixed'), () => hh('الأرقام 0–9 ثابتة: كل زر يكتب رقمه.', 'Digits 0–9 are fixed: each key types its own number.')],
            [el => el.closest('#kp-studio'), () => hh('رسمة لوحة الأرقام 4×4: الأرقام ثابتة، وأي زر آخر تضغط عليه تغيّر وظيفته (+ − × ÷ = مسح …). الكود يتحدّث فوراً.', 'The 4×4 keypad drawing: digits are fixed, any other key can be clicked to change its function (+ − × ÷ = clear …). The code updates instantly.')],
            [el => { const i = el.closest('#dynamic-inputs input'); return i && /منفذ الصف R\d|منفذ العمود C\d|Row R\d port|Column C\d port/.test(labelOf(i)) ? i : null; },
            el => { const t = labelOf(el.closest('input')), r = /R(\d)/.exec(t), c = /C(\d)/.exec(t); return r ? hh('رقم منفذ الأردوينو المتصل بسلك الصف R' + r[1] + ' في لوحة الأرقام (أزراره: ' + KP_ROWS[r[1]] + ').', 'Arduino port connected to row wire R' + r[1] + ' of the keypad (its keys: ' + KP_ROWS[r[1]] + ').') : hh('رقم منفذ الأردوينو المتصل بسلك العمود C' + c[1] + ' في لوحة الأرقام (أزراره: ' + KP_COLS[c[1]] + ').', 'Arduino port connected to column wire C' + c[1] + ' of the keypad (its keys: ' + KP_COLS[c[1]] + ').'); }],
            [el => el.closest('.reg-stepper button'), el => hh('زر ＋ يضيف شريحة 74HC595 وشاشة، وزر − يحذف واحدة (من 1 إلى 6).', 'The ＋ button adds a 74HC595 chip and display, − removes one (from 1 to 6).')],
            [el => el.closest('#dynamic-inputs input, #dynamic-inputs select'), el => { const t = labelOf(el); return hh('«' + t + '» — غيّر القيمة ويتحدّث الكود والتوصيل فوراً.', '“' + t + '” — change the value and the code and wiring update instantly.'); }],
            // ---- رأس الصفحة وشريط الأوضاع
            [el => el.closest('#project-title'), () => hh('اسم القطعة المفتوحة.', 'Name of the open part.')],
            [el => el.closest('#project-note'), () => hh('ملخص عن القطعة والمكتبات التي تحتاجها.', 'Short summary of the part and the libraries it needs.')],
            [el => el.closest('#mode-type'), () => hh('نوع الشاشة: أنود مشترك (الطرف المشترك على 5V وتضيء القطعة عند LOW) أو كاثود مشترك (الطرف المشترك على GND وتضيء عند HIGH). انظر ظهر الشاشة.', 'Display type: common anode (common pin on 5V, lights on LOW) or common cathode (common pin on GND, lights on HIGH). Check the back of your display.')],
            [el => el.closest('#mode-method'), () => hh('طريقة التوصيل: مباشر (7 منافذ للشاشة الواحدة) أو عبر 74HC595 (3 منافذ فقط مهما زاد عدد الشاشات).', 'Wiring method: direct (7 ports per display) or via 74HC595 (only 3 ports however many displays).')],
            [el => el.closest('#mode-fmt'), () => hh('صيغة القيم في الكود: ثنائي (Binary مثل B00000011) أو ست عشري (HEX مثل 0x03). اختصار: H.', 'Value format in the code: Binary (like B00000011) or HEX (like 0x03). Shortcut: H.')],
            [el => el.closest('#mode-count'), () => hh('عدد الشاشات أو شرائح 74HC595. استعمل ＋ و − (أو المفتاحين + و −).', 'Number of displays or 74HC595 chips. Use ＋ and − (or the + and − keys).')],
            [el => el.closest('#mode-bar .mode-label'), () => hh('عنوان الخيار الذي بجانبه.', 'Label of the option next to it.')],
            // ---- التوصيل والمخطط
            [el => el.closest('#wiring-guide'), () => hh('ما يوصَّل بماذا بالترتيب. اتبعه وأنت تركّب الأسلاك على اللوحة.', 'What connects to what, in order. Follow it while you place the wires.')],
            [el => el.closest('#image-block'), () => hh('صورة القطعة لتتعرف على أرجلها.', 'Picture of the part so you can recognise its pins.')],
            [el => el.closest('#dg-btn-1'), () => hh('مخطط التوصيل: الأسلاك بين الأردوينو والقطع. مرّر الماوس على أي سلك لتعرف أين يذهب.', 'Wiring diagram: wires between the Arduino and the parts. Hover any wire to see where it goes.')],
            [el => el.closest('#dg-btn-2'), () => hh('أرجل القطعة: أسماء ورقم كل رجل.', 'Part pinout: the name and number of every pin.')],
            [el => el.closest('#steps-block .st-row'), () => hh('خطوة توصيل: اضغط السطر لتضيء الوصلة في الرسم، وعلّم ✓ بعد ما تنفذها.', 'A wiring step: click the row to light the wire in the drawing, tick ✓ when done.')],
            [el => el.closest('.st-ok'), () => hh('✅ سلك يجب توصيله.', '✅ A wire you must connect.')],
            [el => el.closest('.st-no'), () => hh('❌ رجل تتركها بدون توصيل.', '❌ A pin you leave unconnected.')],
            [el => el.closest('#steps-block'), () => hh('خطوات التوصيل مرتبة من الأول للأخير.', 'Wiring steps in order from first to last.')],
            [el => el.closest('.pat-custom'), () => hh('شكل مخصص: اختر السيجمنتات المضاءة لترى قيمتها فوراً.', 'Custom shape: pick the lit segments to see its value instantly.')],
            [el => el.closest('.pat-copy'), () => hh('اضغط لنسخ هذه القيمة.', 'Click to copy this value.')],
            [el => el.closest('#pattern-block'), () => hh('جدول لكل رقم وحرف: السيجمنتات المضاءة وقيمتها (Binary / HEX / Dec). اضغط أي قيمة لنسخها.', 'A table for every digit and letter: lit segments and their value (Binary / HEX / Dec). Click a value to copy it.')],
            [el => el.closest('#lcd-wiring'), () => hh('توصيلات الشاشة بالتفصيل (مع I2C أو بدونه) مع شرح سبب كل سلك.', 'Detailed screen wiring (with or without I2C) with the reason for every wire.')],
            [el => el.closest('.lcd-screen'), () => hh('معاينة الشاشة كما ستظهر فعلاً على LCD 16×2.', 'Preview of how the text will really look on the 16×2 LCD.')],
            [el => el.closest('#lcd-studio'), () => hh('استوديو الشاشة: اكتب النصوص، صمّم الرموز، ورتّب الشاشات قبل نسخ الكود.', 'Screen studio: write text, design symbols and arrange screens before copying the code.')],
            // ---- الكود
            [el => el.closest('#title-global'), () => hh('المتغيرات والمكتبات: تُكتب أعلى الملف قبل setup (include وتعريف المنافذ والدوال).', 'Globals and libraries: written at the top of the file before setup (includes, port definitions, functions).')],
            [el => el.closest('#title-setup'), () => hh('setup: تعمل مرة واحدة فقط عند تشغيل الأردوينو (تجهيز المنافذ والسيريال).', 'setup: runs only once when the Arduino starts (prepares ports and Serial).')],
            [el => el.closest('#title-loop'), () => hh('loop: تتكرر إلى الأبد (القراءة والتنفيذ المستمر).', 'loop: repeats forever (continuous reading and acting).')],
            [el => el.closest('.floating-copy-box'), el => { const m = /copySection\('(\w+)'\)/.exec(el.closest('.floating-copy-box').getAttribute('onclick') || ''); return hh('ينسخ هذا القسم فقط' + (m ? ' (' + m[1] + ')' : '') + '. للنسخ الكامل اضغط A.', 'Copies this section only' + (m ? ' (' + m[1] + ')' : '') + '. Press A to copy everything.'); }],
            [el => el.closest('.line-number'), () => hh('اضغط على رقم السطر لنسخه، أو اسحب فوق عدة أرقام لنسخ عدة أسطر. Shift لتوسيع التحديد.', 'Click a line number to copy it, or drag over several numbers to copy several lines. Shift extends the selection.')],
            [el => el.closest('.code-content'), el => codeLineHelp(el.closest('.code-content').textContent)],
            [el => el.closest('#toast'), () => null]
        ];
        // شرح أسطر الكود (الأول يطابق يربح)
        const CODE_RULES = [
            [/^\s*$/, null],
            [/^\s*\/\/\s*[-=]{3,}.*[-=]{3,}\s*$|^\s*\/\/\s*\S/, () => hh('تعليق: لا يُنفَّذ، فقط يشرح الكود لك.', 'Comment: not executed, it only explains the code to you.')],
            [/#include\s*<Keypad\.h>/, () => hh('تضمين مكتبة Keypad: تقرأ لوحة الأزرار وتتولى مسح الصفوف والأعمدة عنك.', 'Includes the Keypad library: it scans the rows and columns for you.')],
            [/#include\s*<(\w+)\.h>/, m => hh('تضمين مكتبة ' + m[1] + ': تضيف أوامر جاهزة لهذه القطعة.', 'Includes the ' + m[1] + ' library: adds ready-made commands for this part.')],
            [/#include\s*"?(\w+)/, m => hh('تضمين ملف مكتبة.', 'Includes a library file.')],
            [/const byte ROWS/, () => hh('عدد صفوف اللوحة: 4.', 'The keypad has 4 rows.')],
            [/const byte COLS/, () => hh('عدد أعمدة اللوحة: 4.', 'The keypad has 4 columns.')],
            [/char keys\[ROWS\]\[COLS\]/, () => hh('جدول رموز الأزرار حسب موضعها الفعلي على اللوحة.', 'Table of key symbols by their real position on the pad.')],
            [/^\s*\{'.'(,'.')*\},?\s*$/, () => hh('صف واحد من رموز الأزرار (من اليسار إلى اليمين).', 'One row of key symbols (left to right).')],
            [/^\s*\};\s*$/, () => hh('نهاية الجدول أو المصفوفة.', 'End of the table / array.')],
            [/byte rowPins/, () => hh('منافذ الأردوينو المتصلة بأسلاك الصفوف R1…R4.', 'Arduino ports wired to the row wires R1…R4.')],
            [/byte colPins/, () => hh('منافذ الأردوينو المتصلة بأسلاك الأعمدة C1…C4.', 'Arduino ports wired to the column wires C1…C4.')],
            [/Keypad keypad\s*=/, () => hh('إنشاء كائن اللوحة: يربط الرموز والمنافذ ويعطيك الأمر keypad.getKey().', 'Creates the keypad object: links symbols and ports and gives you keypad.getKey().')],
            [/String entry/, () => hh('entry: الرقم الذي تكتبه الآن؛ الأرقام تتجاور جنب بعض (1 ثم 2 = 12).', 'entry: the number you are typing; digits sit side by side (1 then 2 = 12).')],
            [/float acc/, () => hh('acc: النتيجة المخزنة من العملية السابقة.', 'acc: the result stored from the previous operation.')],
            [/String expr/, () => hh('expr: الجملة الحسابية الكاملة مثل 10 + 20 +.', 'expr: the full expression, like 10 + 20 +.')],
            [/char op\b/, () => hh('op: العملية المنتظرة (+ - * /) أو 0 إذا لا توجد.', 'op: the pending operation (+ - * /) or 0 if none.')],
            [/bool justEq/, () => hh('justEq: صحيح بعد «يساوي» ليبدأ الرقم التالي رقماً جديداً.', 'justEq: true after “equals”, so the next digit starts a new number.')],
            [/String fmt\(/, () => hh('fmt: تحوّل الرقم لنص: صحيح بدون فاصلة، وإلا خانتان عشريتان.', 'fmt: turns a number into text: integer without a point, else two decimals.')],
            [/void showState/, () => hh('showState: تطبع على السيريال ما كتبته حتى الآن.', 'showState: prints what you typed so far on Serial.')],
            [/void appendKey/, () => hh('appendKey: تضيف الزر المضغوط إلى نهاية الرقم الحالي.', 'appendKey: adds the pressed key to the end of the current number.')],
            [/bool calculate/, () => hh('calculate: تنفذ العملية المنتظرة على الرقمين، وترجع false عند القسمة على صفر.', 'calculate: runs the pending operation on the two numbers, returns false on divide by zero.')],
            [/void pressOp/, () => hh('pressOp: عند ضغط زر عملية تخزن الرقم الحالي وتنتظر الرقم الثاني.', 'pressOp: when an operation key is pressed it stores the current number and waits for the second.')],
            [/void pressEquals/, () => hh('pressEquals: عند ضغط «يساوي» تحسب النتيجة وتطبعها.', 'pressEquals: on “equals” it calculates the result and prints it.')],
            [/int hexValue/, () => hh('hexValue: تحوّل الزر إلى قيمته الست عشرية (0–15).', 'hexValue: converts a key to its hexadecimal value (0–15).')],
            [/pressOp\('(.)'\)/, m => hh('ضغطت زر العملية «' + m[1] + '»: يخزن الرقم وينتظر الرقم التالي.', 'The “' + m[1] + '” operation key: stores the number and waits for the next one.')],
            [/pressEquals\(\)/, () => hh('ضغطت «يساوي»: احسب الجملة كلها واعرض الناتج.', 'Pressed “equals”: calculate the whole expression and show the result.')],
            [/appendKey\(key\)/, () => hh('أضف هذا الزر إلى الرقم الذي تكتبه.', 'Append this key to the number you are typing.')],
            [/case '(.)':/, m => hh('إذا كان الزر المضغوط هو «' + m[1] + '» نفّذ الأسطر التالية.', 'If the pressed key is “' + m[1] + '”, run the following lines.')],
            [/^\s*break;/, () => hh('break: انتهت هذه الحالة، اخرج من switch.', 'break: this case is done, leave the switch.')],
            [/switch\s*\(key\)/, () => hh('switch: افحص الزر المضغوط وانتقل للحالة المناسبة.', 'switch: check the pressed key and jump to the matching case.')],
            [/char key\s*=\s*keypad\.getKey/, () => hh('اقرأ الزر المضغوط الآن. القيمة 0 تعني أنه لا يوجد زر مضغوط.', 'Read the key pressed right now. 0 means no key is pressed.')],
            [/if\s*\(key\)/, () => hh('إذا كان هناك زر مضغوط (غير صفر) نفّذ ما بداخل القوسين.', 'If a key is pressed (non-zero) run what is inside the braces.')],
            [/entry\.remove/, () => hh('احذف آخر خانة من الرقم.', 'Delete the last digit of the number.')],
            [/entry\s*=\s*"";.*Cleared|Serial\.println\("Cleared"\)/, () => hh('مسح كل شيء: الرقم والعملية والجملة.', 'Clear everything: number, operation and expression.')],
            [/Serial\.begin\((\d+)\)/, m => hh('تشغيل الاتصال بشاشة السيريال بسرعة ' + m[1] + ' بت/ثانية. اختر نفس السرعة في Serial Monitor.', 'Starts Serial communication at ' + m[1] + ' baud. Pick the same speed in the Serial Monitor.')],
            [/Serial\.available\(\)/, () => hh('هل وصلت بيانات من الكمبيوتر عبر السيريال؟', 'Has data arrived from the computer over Serial?')],
            [/Serial\.read\(/, () => hh('قراءة حرف واحد وصل عبر السيريال.', 'Read one character received over Serial.')],
            [/Serial\.print(ln)?\(/, () => hh('طباعة على شاشة السيريال (Serial Monitor) لتراها على الكمبيوتر. println تنزل سطراً جديداً.', 'Prints to the Serial Monitor so you can see it on the computer. println adds a new line.')],
            [/pinMode\(/, () => hh('pinMode: تحديد المنفذ كخرج (OUTPUT) لتتحكم به، أو دخل (INPUT) لتقرأه.', 'pinMode: sets a port as output (to drive it) or input (to read it).')],
            [/digitalWrite\(/, () => hh('digitalWrite: تعيين المنفذ HIGH (5V) أو LOW (0V).', 'digitalWrite: sets a port HIGH (5V) or LOW (0V).')],
            [/digitalRead\(/, () => hh('digitalRead: قراءة المنفذ، النتيجة HIGH أو LOW.', 'digitalRead: reads the port, the result is HIGH or LOW.')],
            [/analogRead\(/, () => hh('analogRead: قراءة جهد تماثلي والنتيجة من 0 إلى 1023.', 'analogRead: reads an analog voltage, the result is 0 to 1023.')],
            [/analogWrite\(/, () => hh('analogWrite: إشارة PWM من 0 إلى 255 للتحكم بالشدة (إضاءة/سرعة).', 'analogWrite: a PWM signal from 0 to 255 to control intensity (brightness / speed).')],
            [/delay\(/, () => hh('delay: انتظر بالمللي ثانية (1000 = ثانية) قبل السطر التالي.', 'delay: wait in milliseconds (1000 = one second) before the next line.')],
            [/millis\(\)/, () => hh('millis: الزمن منذ تشغيل الأردوينو بالمللي ثانية. تُستعمل للانتظار بدون إيقاف البرنامج.', 'millis: time since the Arduino started, in milliseconds. Used to wait without stopping the program.')],
            [/shiftOut\(/, () => hh('shiftOut: يرسل بايتاً إلى 74HC595 بت بعد بت (Data + Clock).', 'shiftOut: sends a byte to the 74HC595 bit by bit (Data + Clock).')],
            [/tone\(|noTone\(/, () => hh('tone: يُصدر نغمة بالتردد المحدد على الزمور.', 'tone: plays a note of the given frequency on the buzzer.')],
            [/pulseIn\(/, () => hh('pulseIn: يقيس طول نبضة (زمن الصدى) بالميكروثانية.', 'pulseIn: measures the length of a pulse (the echo time) in microseconds.')],
            [/\.attach\(|\.write\(/, () => hh('أوامر السيرفو: attach يربطه بمنفذ، وwrite يحركه لزاوية محددة.', 'Servo commands: attach links it to a port, write moves it to an angle.')],
            [/random\(|randomSeed\(/, () => hh('random: يولّد رقماً عشوائياً ضمن النطاق. randomSeed يغيّر نقطة البداية.', 'random: generates a random number in the range. randomSeed changes the starting point.')],
            [/^\s*(void\s+setup)/, () => hh('setup: تعمل مرة واحدة عند التشغيل.', 'setup: runs once at startup.')],
            [/^\s*(void\s+loop)/, () => hh('loop: تتكرر باستمرار.', 'loop: repeats forever.')],
            [/^\s*for\s*\(/, () => hh('حلقة for: تكرّر ما بداخلها عدداً محدداً من المرات.', 'for loop: repeats what is inside a set number of times.')],
            [/^\s*(else\s+)?if\s*\(/, () => hh('شرط if: ينفذ ما بداخله فقط إذا تحقق الشرط.', 'if condition: runs what is inside only when the condition is true.')],
            [/^\s*(const\s+)?(int|long|byte|float|bool|char|String|unsigned\s+long)\b[^(]*[=;]/, () => hh('تعريف متغير يحفظ قيمة تستعملها لاحقاً في الكود.', 'Defines a variable that stores a value you use later in the code.')],
            [/^\s*[{}]\s*$/, () => hh('بداية أو نهاية كتلة كود.', 'Start or end of a code block.')],
            [/\bseg\b|arrSSD|printOut/, () => hh('أنماط السيجمنتات: كل رقم يقابله بايت يحدد أي أجزاء الشاشة تضيء.', 'Segment patterns: each digit maps to a byte telling which display segments light up.')]
        ];
        function codeLineHelp(t) {
            t = (t || '').replace(/\s+$/, '');
            for (const [re, f] of CODE_RULES) { const m = re.exec(t); if (m) return f ? f(m) : null; }
            return null;
        }
        function helpFor(t) {
            if (!t || !t.closest) return null;
            if (t.closest('#diagram-view,#lcd-wiring svg,.lcd-wire-svg,[data-tip],#hover-tip,#cmd-overlay,#help-overlay,input[type=checkbox]')) return null;
            for (const [test, f] of HELP_RULES) {
                const hit = test(t);
                if (hit) { const r = f(t); return r ? L(r[0], r[1]) : null; }
            }
            return null;
        }
        let _helpTimer = 0, _helpX = 0, _helpY = 0, _helpTarget = null;
        function hideHelp() {
            clearTimeout(_helpTimer); _helpTarget = null;
            const el = document.getElementById('hover-tip'); if (el) el.classList.remove('on');
        }
        function showHelp(text) {
            const el = document.getElementById('hover-tip'); if (!el) return;
            el.textContent = text; el.dir = LANG === 'en' ? 'ltr' : 'rtl';
            el.classList.add('on');
            const w = el.offsetWidth, h = el.offsetHeight;
            let x = _helpX + 14, y = _helpY + 18;
            if (x + w > innerWidth - 8) x = Math.max(8, _helpX - w - 14);
            if (y + h > innerHeight - 8) y = Math.max(8, _helpY - h - 14);
            el.style.left = x + 'px'; el.style.top = y + 'px';
        }
        function initHelp() {
            const tip = document.createElement('div'); tip.id = 'hover-tip'; document.body.appendChild(tip);
            document.addEventListener('mouseover', e => {
                if (e.target === _helpTarget) return;
                hideHelp(); _helpTarget = e.target; _helpX = e.clientX; _helpY = e.clientY;
                const t = e.target;
                _helpTimer = setTimeout(() => { const txt = helpFor(t); if (txt) showHelp(txt); }, 300);
            });
            document.addEventListener('mousemove', e => { _helpX = e.clientX; _helpY = e.clientY; });
            ['mousedown', 'keydown', 'scroll', 'wheel'].forEach(ev => document.addEventListener(ev, hideHelp, true));
            document.addEventListener('mouseleave', hideHelp);
        }

        /* ---------- أدوات إضافية ---------- */
        function copyMarkdown() {
            clipWrite('```cpp\n' + generateFullCodeString() + '\n```').then(() => showToast(L('📋 تم نسخ الكود بصيغة Markdown (للصق في ChatGPT أو المنتديات)', '📋 Copied as a Markdown code block (paste into ChatGPT or forums)')));
        }
        function downloadIno() {
            if (currentProject === 'merge') { mergeDownload(); return; }
            const blob = new Blob([generateFullCodeString()], { type: 'text/plain;charset=utf-8' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob); a.download = currentProject + '.ino';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 1500);
            showToast(L('⬇️ تم تنزيل ' + currentProject + '.ino', '⬇️ Downloaded ' + currentProject + '.ino'));
        }
        let codeFs = 0.9;
        try { codeFs = parseFloat(localStorage.getItem('codeFs')) || 0.9; } catch (e) { }
        function codeFont(d) {
            codeFs = d === 0 ? 0.9 : Math.min(1.5, Math.max(0.7, +(codeFs + d * 0.1).toFixed(2)));
            document.documentElement.style.setProperty('--code-fs', codeFs + 'rem');
            try { localStorage.setItem('codeFs', String(codeFs)); } catch (e) { }
        }
        function navList() {
            return [...document.querySelectorAll('#right-sidebar .nav-btn')].filter(b => b.style.display !== 'none');
        }
        function navStep(d) {
            const l = navList(), i = l.findIndex(b => b.classList.contains('active'));
            const n = l[(i + d + l.length) % l.length]; if (n) n.click();
        }

        /* ---------- لوحة الأوامر (Ctrl+K) ---------- */
        function getCommands() {
            const c = [];
            const add = (ar, en, keys, run, kw) => c.push({ ar, en, keys: keys || '', run, kw: kw || '' });
            add('تبديل اللغة (عربي ⇄ English)', 'Switch language (Arabic ⇄ English)', 'L', toggleLang, 'language لغة انجليزي عربي english arabic');
            add('تبديل الوضع الليلي / العادي', 'Toggle dark / light mode', 'T', toggleTheme, 'theme dark light ليلي');
            add('نسخ الكود كاملاً', 'Copy full code', 'A', copyFullCode, 'copy all نسخ');
            add('نسخ المتغيرات العامة (Global)', 'Copy the Global section', '1', () => copySection('global'), 'copy global نسخ');
            add('نسخ متن setup', 'Copy the setup body', '2', () => copySection('setup'), 'copy setup نسخ');
            add('نسخ متن loop', 'Copy the loop body', '3', () => copySection('loop'), 'copy loop نسخ');
            add('نسخ الكود بصيغة Markdown (لـ ChatGPT والمنتديات)', 'Copy as Markdown code block (for ChatGPT / forums)', 'C', copyMarkdown, 'markdown chatgpt gpt forum');
            add('التحويل بين HEX وBinary (الشاشة / لوحة الأرقام)', 'Toggle HEX / Binary (display / keypad)', 'H', toggleHex, 'hex hexadecimal binary هيكسا ست عشري ثنائي');
            add('تنزيل الكود كملف .ino', 'Download as .ino file', 'D', downloadIno, 'download ino arduino تنزيل');
            add('إرسال الكود إلى تطبيق (مشاركة)', 'Share code to an app', 'S', shareFullCode, 'share مشاركة');
            add('زيادة شريحة مسجل الإزاحة (＋)', 'Add a shift register chip (＋)', '+', () => bumpRegs(1), 'register ريجستر شريحة shift 74hc595 plus');
            add('إنقاص شريحة مسجل الإزاحة (−)', 'Remove a shift register chip (−)', '-', () => bumpRegs(-1), 'register ريجستر شريحة shift 74hc595 minus');
            add('نسخ الأسطر المحددة', 'Copy the selected lines', 'Enter', lineSelCopy, 'lines أسطر');
            add('النسخ مع أرقام الأسطر: تشغيل / إيقاف', 'Copy with line numbers: on / off', 'N', toggleNumCopy, 'numbers أرقام');
            add('إلغاء تحديد الأسطر', 'Clear line selection', 'Esc', lineSelClear, 'clear');
            add('تكبير خط الكود', 'Increase code font size', '', () => codeFont(1), 'font size خط');
            add('تصغير خط الكود', 'Decrease code font size', '', () => codeFont(-1), 'font size خط');
            add('إعادة حجم الخط الافتراضي', 'Reset code font size', '', () => codeFont(0), 'font size خط');
            add('إخفاء / إظهار القائمة الجانبية', 'Toggle side menu', 'M', toggleRightPanel, 'menu');
            add('إخفاء / إظهار لوحة التحكم', 'Toggle control panel', 'P', toggleLeftPanel, 'panel');
            add('المشروع التالي', 'Next project', ']', () => navStep(1), 'next');
            add('المشروع السابق', 'Previous project', '[', () => navStep(-1), 'previous');
            add('عرض الاختصارات', 'Show keyboard shortcuts', '?', openHelp, 'help shortcuts مساعدة اختصارات');
            navList().forEach(b => {
                const name = b.textContent.replace(/\s+/g, ' ').trim();
                add('الانتقال إلى: ' + name, 'Go to: ' + name, '', () => b.click(), 'go open project ' + b.id);
            });
            return c;
        }
        let palIdx = 0, palItems = [];
        function paletteFilter(q) {
            q = q.trim().toLowerCase();
            const all = getCommands();
            if (!q) return all;
            return all.filter(c => (c.ar + ' ' + c.en + ' ' + c.kw + ' ' + c.keys).toLowerCase().includes(q));
        }
        function renderPalette() {
            const inp = document.getElementById('cmd-input');
            palItems = paletteFilter(inp.value);
            if (palIdx >= palItems.length) palIdx = Math.max(0, palItems.length - 1);
            const list = document.getElementById('cmd-list');
            list.innerHTML = palItems.length ? palItems.map((c, i) =>
                `<div class="cmd-item ${i === palIdx ? 'on' : ''}" data-i="${i}"><span>${escapeHtml(L(c.ar, c.en))}</span>${c.keys ? `<kbd>${escapeHtml(c.keys)}</kbd>` : ''}</div>`).join('')
                : `<div class="cmd-empty">${L('لا توجد أوامر مطابقة', 'No matching commands')}</div>`;
            inp.placeholder = L('اكتب أمراً… (مثال: نسخ، register، English)', 'Type a command… (e.g. copy, register, عربي)');
            const on = list.querySelector('.cmd-item.on'); if (on) on.scrollIntoView({ block: 'nearest' });
        }
        function openPalette() {
            const ov = document.getElementById('cmd-overlay'), inp = document.getElementById('cmd-input');
            ov.style.display = 'flex'; inp.value = ''; palIdx = 0; renderPalette(); setTimeout(() => inp.focus(), 0);
        }
        function closePalette() { document.getElementById('cmd-overlay').style.display = 'none'; }
        function runPalette(i) { const c = palItems[i]; if (!c) return; closePalette(); setTimeout(c.run, 0); }
        function openHelp() {
            closePalette();
            const rows = getCommands().filter(c => c.keys).map(c => `<tr><td><kbd>${escapeHtml(c.keys)}</kbd></td><td>${escapeHtml(L(c.ar, c.en))}</td></tr>`).join('');
            document.getElementById('help-body').innerHTML =
                `<table>${rows}<tr><td><kbd>Ctrl</kbd>+<kbd>K</kbd> / <kbd>/</kbd></td><td>${L('فتح لوحة الأوامر', 'Open the command palette')}</td></tr></table>
                 <p>${L('📋 <b>نسخ عدة أسطر:</b> اضغط على رقم سطر واسحب لأسفل أو لأعلى فوق الأرقام — يُنسخ المحدد تلقائياً عند الإفلات. يمكنك أيضاً الضغط على رقم ثم <kbd>Shift</kbd> + ضغط على رقم آخر.', '📋 <b>Copy several lines:</b> press a line number and drag up or down over the numbers — the selection is copied automatically on release. You can also click one number then <kbd>Shift</kbd>+click another.')}</p>`;
            document.getElementById('help-overlay').style.display = 'flex';
        }
        function closeHelp() { document.getElementById('help-overlay').style.display = 'none'; }
        document.addEventListener('keydown', e => {
            const ov = document.getElementById('cmd-overlay'), hv = document.getElementById('help-overlay');
            if (ov.style.display === 'flex') {
                if (e.key === 'Escape') { closePalette(); e.preventDefault(); }
                else if (e.key === 'ArrowDown') { palIdx = Math.min(palItems.length - 1, palIdx + 1); renderPalette(); e.preventDefault(); }
                else if (e.key === 'ArrowUp') { palIdx = Math.max(0, palIdx - 1); renderPalette(); e.preventDefault(); }
                else if (e.key === 'Enter') { runPalette(palIdx); e.preventDefault(); }
                return;
            }
            if (hv.style.display === 'flex') { if (e.key === 'Escape') closeHelp(); return; }
            if ((e.ctrlKey || e.metaKey) && e.code === 'KeyK') { openPalette(); e.preventDefault(); return; }
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            const t = e.target;
            if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
            if (e.key === 'Escape') { lineSelClear(); return; }
            if (e.key === 'Enter' && lineSel.box) { lineSelCopy(); e.preventDefault(); return; }
            if (e.key === '/' || e.key === 'ـ') { openPalette(); e.preventDefault(); return; }
            if (e.key === '?' || e.key === '؟') { openHelp(); e.preventDefault(); return; }
            const map = {
                KeyL: toggleLang, KeyT: toggleTheme, KeyM: toggleRightPanel, KeyP: toggleLeftPanel, KeyA: copyFullCode, KeyC: copyMarkdown, KeyD: downloadIno, KeyH: toggleHex, KeyS: shareFullCode, KeyN: toggleNumCopy,
                Digit1: () => copySection('global'), Digit2: () => copySection('setup'), Digit3: () => copySection('loop'),
                BracketRight: () => navStep(1), BracketLeft: () => navStep(-1),
                Equal: () => bumpRegs(1), NumpadAdd: () => bumpRegs(1), Minus: () => bumpRegs(-1), NumpadSubtract: () => bumpRegs(-1)
            };
            const f = map[e.code];
            if (f) { f(); e.preventDefault(); }
        });
        document.addEventListener('click', e => {
            const it = e.target.closest ? e.target.closest('.cmd-item') : null;
            if (it) { runPalette(+it.dataset.i); return; }
            if (e.target.id === 'cmd-overlay') closePalette();
            if (e.target.id === 'help-overlay') closeHelp();
        });
        document.addEventListener('input', e => { if (e.target.id === 'cmd-input') { palIdx = 0; renderPalette(); } });


        /* =====================================================================
           (v3) وضع «كلمة سر» في لوحة الأرقام + في الدمج، وخيار السيريال لكل قطعة
           ===================================================================== */
        stateMemory['keypad'].pwd = { code: '1234', tries: '3', lock: '10', relock: '5', okMsg: 'Opened', badMsg: 'Not opened - wrong password' };
        const kpPwdClean = c => String(c).toUpperCase().replace(/[^0-9A-D#]/g, '').slice(0, 9);
        const kpQ = t => String(t).replace(/[\r\n]+/g, ' ').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
        const kpNum = (v, d, lo, hi) => Math.min(hi, Math.max(lo, parseInt(v) || d));
        function kpPwdCfg() {
            const p = stateMemory['keypad'].pwd, code = kpPwdClean(p.code) || '1234';
            return { code, tries: kpNum(p.tries, 3, 1, 9), lock: kpNum(p.lock, 10, 1, 600), relock: kpNum(p.relock, 5, 1, 600), ok: kpQ(p.okMsg || 'Opened'), bad: kpQ(p.badMsg || 'Not opened') };
        }
        function kpPwdSet(k, v) {
            const p = stateMemory['keypad'].pwd;
            if (k === 'code') { const c = kpPwdClean(v); if (c) p.code = c; }
            else if (k === 'len') { let c = kpPwdClean(p.code).slice(0, +v); while (c.length < +v) c += '123456789'[c.length % 9]; p.code = c; }
            else p[k] = v;
            kpAfterChange();
        }
        function kpAfterChange() {
            if (currentProject === 'merge') mergeRefresh(); else kpadRefresh();
        }
        function kpPwdFields() {
            const c = kpPwdCfg(), p = stateMemory['keypad'].pwd;
            const num = (k, v, lab) => `<div class="input-group"><label>${lab}</label><input type="number" min="1" value="${v}" onchange="kpPwdSet('${k}', this.value)"></div>`;
            const txt = (k, v, lab) => `<div class="input-group"><label>${lab}</label><input type="text" value="${escapeHtml(String(v))}" onchange="kpPwdSet('${k}', this.value)"></div>`;
            return `<div style="border:1px dashed var(--accent);border-radius:12px;padding:10px;display:flex;flex-direction:column;gap:8px">
                <div style="font-weight:800;font-size:.85rem">🔐 إعدادات كلمة السر</div>
                <div class="input-group"><label>كلمة السر (أرقام 0–9 أو A–D أو #):</label><input type="text" value="${c.code}" maxlength="9" dir="ltr" style="letter-spacing:3px;text-align:center" onchange="kpPwdSet('code', this.value)"></div>
                <div class="input-group"><label>عدد الخانات (من 1 إلى 9):</label><select onchange="kpPwdSet('len', this.value)">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<option ${n === c.code.length ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
                ${num('tries', c.tries, 'عدد المحاولات الخاطئة قبل القفل المؤقت:')}
                ${num('lock', c.lock, 'مدة القفل المؤقت (ثانية):')}
                ${num('relock', c.relock, 'إغلاق تلقائي بعد الفتح (ثانية):')}
                ${txt('okMsg', p.okMsg, 'رسالة النجاح (فتح):')}
                ${txt('badMsg', p.badMsg, 'رسالة الفشل (ما فتح):')}
                <div class="reg-hint">يفحص الكلمة تلقائياً عند اكتمال الخانات • زر * يمسح ما كُتب</div></div>`;
        }
        function kpPwdGenerate(baseGlobal) {
            const c = kpPwdCfg();
            const g = baseGlobal + `

// ---------- قفل بكلمة سر ----------
const char KP_PASS[] = "${c.code}";   // كلمة السر
const byte KP_LEN = ${c.code.length};   // عدد خانات كلمة السر
const byte KP_MAX_TRIES = ${c.tries};   // محاولات خاطئة قبل القفل المؤقت
const unsigned long KP_LOCK_MS = ${c.lock * 1000}UL;   // مدة القفل المؤقت
const unsigned long KP_RELOCK_MS = ${c.relock * 1000}UL;   // إغلاق تلقائي بعد الفتح
char kpTyped[KP_LEN + 1];   // ما كُتب حتى الآن
byte kpPos = 0;   // عدد الخانات المكتوبة
byte kpTries = 0;   // عدد المحاولات الخاطئة
bool kpOpen = false;   // حالة القفل: مفتوح أو مغلق
unsigned long kpT = 0;   // وقت آخر حدث

// ---------- تُنفَّذ عند نجاح الفتح ----------
void kpOnOpen() {
  Serial.println("${c.ok}");
  // نجاح: ضع هنا ما تريد تشغيله (سيرفو، LED، زمور ...)
}

// ---------- تُنفَّذ عند كلمة سر خاطئة ----------
void kpOnWrong() {
  Serial.print("${c.bad} (");
  Serial.print(kpTries); Serial.print("/"); Serial.print(KP_MAX_TRIES); Serial.println(")");
  // فشل: ضع هنا ما تريد تشغيله (زمور إنذار ...)
}

// ---------- تُنفَّذ أثناء القفل المؤقت ----------
void kpOnLocked() {
  Serial.println("Locked - wait");
  // قفل مؤقت: لا يُقبل أي إدخال حتى تنتهي المدة
}

// ---------- تُنفَّذ عند الإغلاق ----------
void kpOnClosed() {
  Serial.println("Closed");
  // إغلاق: أعد السيرفو أو أطفئ الـ LED هنا
}`;
            const loop = `  char key = keypad.getKey();   // قراءة الزر المضغوط
  if (kpOpen && millis() - kpT > KP_RELOCK_MS) { kpOpen = false; kpOnClosed(); }   // إغلاق تلقائي
  bool kpBlocked = (kpTries >= KP_MAX_TRIES) && (millis() - kpT < KP_LOCK_MS);   // هل نحن في القفل المؤقت؟
  if (kpTries >= KP_MAX_TRIES && !kpBlocked) kpTries = 0;   // انتهى القفل: نبدأ المحاولات من جديد
  if (key) {
    if (kpBlocked) kpOnLocked();   // أثناء القفل نتجاهل الإدخال
    else if (key == '*') { kpPos = 0; Serial.println(" Cleared"); }   // * تمسح ما كُتب
    else {
      if (kpPos < KP_LEN) kpTyped[kpPos++] = key;   // خزّن الخانة
      Serial.print('*');   // نطبع نجمة بدل الرقم
      if (kpPos == KP_LEN) {   // اكتملت الخانات: فحص تلقائي
        kpTyped[kpPos] = 0; kpPos = 0;
        Serial.println();
        if (strcmp(kpTyped, KP_PASS) == 0) { kpOpen = true; kpTries = 0; kpT = millis(); kpOnOpen(); }   // صحيحة
        else { kpTries++; kpT = millis(); if (kpTries >= KP_MAX_TRIES) kpOnLocked(); else kpOnWrong(); }   // خاطئة
      }
    }
  }`;
            return { global: g, setup: `  Serial.begin(9600);`, loop };
        }

        /* ---------- خيار السيريال (Serial.print) لكل قطعة: تشغيل / إيقاف ---------- */
        const SER_DEFAULT = { servo: 'off', ldr: 'on', dht: 'on', ultra: 'on', pir: 'on', buzzer: 'off', led: 'off', rgb: 'off', button: 'off', 'pure-random': 'on', keypad: 'on' };
        const SER_NAME = { servo: 'محرك السيرفو', ldr: 'مستشعر الضوء', dht: 'الحرارة والرطوبة', ultra: 'مستشعر المسافة', pir: 'مستشعر الحركة', buzzer: 'الزمور', led: 'التنفس الضوئي', rgb: 'صمام RGB', button: 'الزر والمصباح', 'pure-random': 'التوليد العشوائي', keypad: 'لوحة الأرقام' };
        const SER_ADD = {   // طباعة جاهزة تُضاف عند التشغيل للقطع التي لا تطبع أصلاً
            servo: c => ({ ...c, setup: '  Serial.begin(9600);\n' + c.setup, loop: c.loop.replace('baseServo.write(angle);', 'baseServo.write(angle);\n    Serial.print("Angle: "); Serial.println(angle);') }),
            buzzer: c => ({ ...c, setup: '  Serial.begin(9600);\n' + c.setup, loop: c.loop.replace(/(tone\(buzzerPin, 440, \d+\);)/, '$1\n  Serial.println("Tone 440 Hz");') }),
            led: c => ({ ...c, setup: '  Serial.begin(9600);\n' + c.setup, loop: c.loop.replace(/analogWrite\(ledPin, b\);/g, 'analogWrite(ledPin, b); if (b % 51 == 0) Serial.println(b);') }),
            rgb: c => ({ ...c, setup: '  Serial.begin(9600);\n' + c.setup, loop: c.loop.replace('setColor(255, 0, 0);', 'setColor(255, 0, 0); Serial.println("Red");').replace('setColor(0, 255, 0);', 'setColor(0, 255, 0); Serial.println("Green");') }),
            button: c => ({ global: c.global + '\nint lastBtnState = HIGH;', setup: '  Serial.begin(9600);\n' + c.setup, loop: c.loop.replace('state = digitalRead(btnPin);', 'state = digitalRead(btnPin);\n  if (state != lastBtnState) { Serial.println(state == LOW ? "Pressed" : "Released"); lastBtnState = state; }') })
        };
        const serOn = id => (stateMemory[id].serial || SER_DEFAULT[id]) === 'on';
        function serStrip(c) {   // إيقاف السيريال: نحذف أوامر الطباعة وما تبقى فارغاً
            const hasP = l => /Serial\.print(ln)?\(/.test(l);
            const cut = t => t.split('\n').map(l => {
                if (!hasP(l)) return l;
                const n = l.replace(/Serial\.print(?:ln)?\([^;\n]*\);[ \t]*/g, '').replace(/[ \t]+$/, '');
                return n.trim() === '' || n.trim().startsWith('//') ? null : n;
            }).filter(l => l !== null).join('\n').replace(/^[ \t]*(?:else )?if \([^\n]*\) \{\s*\}[ \t]*\n?/gm, '').replace(/\{ +\}/g, '{ }');
            const o = { global: cut(c.global), setup: cut(c.setup), loop: cut(c.loop) };
            if (!/Serial\./.test(o.global + o.loop + o.setup.replace(/^[ \t]*Serial\.begin\(\d+\);[ \t]*\n?/gm, ''))) o.setup = o.setup.replace(/^[ \t]*Serial\.begin\(\d+\);[ \t]*\n?/gm, '');
            o.setup = o.setup.replace(/\n[ \t]*$/g, '').replace(/^\s*\n/, '');   // لا أسطر فارغة زائدة
            return o;
        }
        function serApply(id, c) {
            if (serOn(id)) return SER_ADD[id] && !stateMemory[id]._native ? SER_ADD[id](c) : c;
            return SER_ADD[id] ? c : serStrip(c);
        }
        function serRefresh() {
            if (currentProject === 'merge') mergeRefresh();
            else { document.getElementById('dynamic-inputs').innerHTML = projectDatabase[currentProject].buildControls(); renderProjectCode(); }
        }
        function setSerial(id, v) {
            stateMemory[id].serial = v; serRefresh();
            showToast(v === 'on' ? L('🖨️ الطباعة على السيريال: تشغيل', '🖨️ Serial printing: ON') : L('⛔ الطباعة على السيريال: إيقاف', '⛔ Serial printing: OFF'));
        }
        function serButtons(id) {
            const on = serOn(id);
            return `<div class="seg-control lcd-yn"><button class="${on ? 'on' : ''}" onclick="setSerial('${id}','on')">✅ تشغيل</button><button class="${!on ? 'on' : ''}" onclick="setSerial('${id}','off')">⛔ إيقاف</button></div>`;
        }
        function serBox(id) {
            return `<div class="input-group" style="border-top:1px dashed var(--border);padding-top:10px"><label>🖨️ الطباعة على السيريال مونيتور (Serial.print):</label>${serButtons(id)}<div class="reg-hint">${serOn(id) ? 'القطعة تطبع قراءتها على شاشة المونيتور' : 'القطعة لا تطبع شيئاً (تم حذف Serial.print من الكود)'}</div></div>`;
        }
        Object.keys(SER_DEFAULT).forEach(id => {
            const pr = projectDatabase[id], g0 = pr.generate, b0 = pr.buildControls;
            pr.generate = () => serApply(id, g0());
            pr.buildControls = () => b0() + serBox(id);
        });
        // ---- في صفحة الدمج: خيارات لوحة الأرقام + السيريال لكل قطعة مختارة
        function kpMergeMode(m) { stateMemory['keypad'].mode = m; stateMemory['keypad'].hex = m === 'hex'; mergeRefresh(); }
        (() => {
            const pr = projectDatabase['merge'], b0 = pr.buildControls;
            pr.buildControls = () => {
                const sel = stateMemory['merge'].sel, m = stateMemory['keypad'];
                let h = b0();
                if (sel.keypad) {
                    const mb = (id, t) => `<button class="panel-btn ${m.mode === id ? 'master' : ''}" onclick="kpMergeMode('${id}')">${t}</button>`;
                    h += `<div style="margin-top:10px;padding:8px;border:1px dashed var(--border);border-radius:10px;font-size:.8rem"><b>🔢 وضع لوحة الأرقام داخل الدمج:</b>
                        <div class="kp-modes" style="margin-top:6px">${mb('normal', 'عادي')}${mb('hex', 'HEX')}${mb('password', '🔐 كلمة سر')}</div>
                        ${m.mode === 'custom' ? '<div class="reg-hint">الوضع الحالي «أوامر الأزرار» من صفحة اللوحة.</div>' : ''}
                        ${m.mode === 'password' ? '<div style="margin-top:8px">' + kpPwdFields() + '</div>' : ''}</div>`;
                }
                const ids = MERGE_PARTS.filter(p => SER_DEFAULT[p.id] !== undefined && mergeOn(p.id)).map(p => p.id);
                if (ids.length) h += `<div style="margin-top:10px;padding:8px;border:1px dashed var(--border);border-radius:10px;font-size:.8rem"><b>🖨️ الطباعة على السيريال لكل قطعة:</b>` +
                    ids.map(id => `<div style="margin-top:6px"><div>${SER_NAME[id]}</div>${serButtons(id)}</div>`).join('') + `</div>`;
                return h;
            };
        })();
        AR_RULES.unshift(   // تعليقات عربية لدوال كلمة السر في صفحة الدمج
            [/^void kpOnOpen/, 'دالة تُنفَّذ عند نجاح الفتح'], [/^void kpOnWrong/, 'دالة تُنفَّذ عند كلمة سر خاطئة'],
            [/^void kpOnLocked/, 'دالة تُنفَّذ أثناء القفل المؤقت'], [/^void kpOnClosed/, 'دالة تُنفَّذ عند الإغلاق'],
            [/^Serial\.println\("(Opened|[^"]*)"\);$/, m => 'طباعة ' + m[1] + ' على السيريال']
        );
        HELP_RULES.unshift(
            [el => el.closest('.kp-modes .panel-btn[onclick*="password"]'), () => hh('وضع كلمة السر: قفل من 1 إلى 9 خانات. عند الصحيحة يطبع «فتح» وعند الخطأ «ما فتح»، مع عدّاد محاولات وقفل مؤقت.', 'Password mode: a 1 to 9 digit lock. Prints “Opened” on the right code and “Not opened” on a wrong one, with a try counter and temporary lockout.')],
            [el => el.closest('.seg-control button[onclick*="setSerial"]'), () => hh('تشغيل أو إيقاف أوامر Serial.print لهذه القطعة (الطباعة على شاشة السيريال مونيتور).', 'Turn Serial.print on or off for this part (printing to the Serial Monitor).')]
        );
        EN_PH.push(["🔐 كلمة سر", "🔐 Password"], ["🔐 إعدادات كلمة السر", "🔐 Password settings"], ["كلمة السر (أرقام 0–9 أو A–D أو #):", "Password (digits 0–9, A–D or #):"], ["عدد الخانات (من 1 إلى 9):", "Number of digits (1 to 9):"], ["عدد المحاولات الخاطئة قبل القفل المؤقت:", "Wrong tries before temporary lockout:"], ["مدة القفل المؤقت (ثانية):", "Temporary lockout time (seconds):"], ["إغلاق تلقائي بعد الفتح (ثانية):", "Auto-lock after opening (seconds):"], ["رسالة النجاح (فتح):", "Success message (opened):"], ["رسالة الفشل (ما فتح):", "Failure message (not opened):"], ["يفحص الكلمة تلقائياً عند اكتمال الخانات • زر * يمسح ما كُتب", "Checks automatically when all digits are typed • the * key clears what was typed"], ["🔢 وضع لوحة الأرقام داخل الدمج:", "🔢 Keypad mode inside the merge:"], ["الوضع الحالي «أوامر الأزرار» من صفحة اللوحة.", "Current mode is “Key commands” from the keypad page."], ["🖨️ الطباعة على السيريال لكل قطعة:", "🖨️ Serial printing per part:"], ["🖨️ الطباعة على السيريال مونيتور (Serial.print):", "🖨️ Printing to the Serial Monitor (Serial.print):"], ["القطعة تطبع قراءتها على شاشة المونيتور", "The part prints its reading on the Monitor"], ["القطعة لا تطبع شيئاً (تم حذف Serial.print من الكود)", "The part prints nothing (Serial.print removed from the code)"], ["✅ تشغيل", "✅ On"], ["⛔ إيقاف", "⛔ Off"], ["🔐 لوحة الأرقام: قفل بكلمة سر", "🔐 Keypad: password lock"], ["قفل بكلمة سر", "Password lock"], ["كلمة السر", "Password"], ["عدد خانات كلمة السر", "Number of password digits"], ["محاولات خاطئة قبل القفل المؤقت", "wrong tries before temporary lockout"], ["مدة القفل المؤقت", "temporary lockout time"], ["إغلاق تلقائي بعد الفتح", "auto-lock after opening"], ["ما كُتب حتى الآن", "what was typed so far"], ["عدد الخانات المكتوبة", "number of typed digits"], ["عدد المحاولات الخاطئة", "number of wrong tries"], ["حالة القفل: مفتوح أو مغلق", "lock state: open or closed"], ["وقت آخر حدث", "time of the last event"], ["تُنفَّذ عند نجاح الفتح", "Runs when the lock opens"], ["تُنفَّذ عند كلمة سر خاطئة", "Runs on a wrong password"], ["تُنفَّذ أثناء القفل المؤقت", "Runs during the temporary lockout"], ["تُنفَّذ عند الإغلاق", "Runs when the lock closes"], ["نجاح: ضع هنا ما تريد تشغيله (سيرفو، LED، زمور ...)", "success: put here what you want to run (servo, LED, buzzer ...)"], ["فشل: ضع هنا ما تريد تشغيله (زمور إنذار ...)", "failure: put here what you want to run (alarm buzzer ...)"], ["قفل مؤقت: لا يُقبل أي إدخال حتى تنتهي المدة", "temporary lockout: no input is accepted until the time ends"], ["إغلاق: أعد السيرفو أو أطفئ الـ LED هنا", "closed: return the servo or turn off the LED here"], ["قراءة الزر المضغوط", "read the pressed key"], ["إغلاق تلقائي", "auto-lock"], ["هل نحن في القفل المؤقت؟", "are we in the temporary lockout?"], ["انتهى القفل: نبدأ المحاولات من جديد", "lockout over: start the tries again"], ["أثناء القفل نتجاهل الإدخال", "during lockout we ignore input"], ["* تمسح ما كُتب", "* clears what was typed"], ["خزّن الخانة", "store the digit"], ["نطبع نجمة بدل الرقم", "print a star instead of the digit"], ["اكتملت الخانات: فحص تلقائي", "all digits typed: automatic check"], ["صحيحة", "correct"], ["خاطئة", "wrong"], ["كلمة سر", "password"]);
        EN_PH.push(
            ["💨 حساس الغاز (MQ-2 / MQ-135)", "💨 Gas sensor (MQ-2 / MQ-135)"],
            ["حساس الغاز MQ-2 / MQ-135", "Gas sensor MQ-2 / MQ-135"],
            ["🔢 عدد القطع المستخدمة (حساس الغاز MQ-2 / MQ-135):", "🔢 Number of gas sensor units in use (MQ-2 / MQ-135):"],
            ["💨 تحكم حساس الغاز", "💨 Gas sensor controls"],
            ["القراءة الخام 0–1023 وليست ppm معايرة. اترك الحساس يسخن قبل الاعتماد على النتائج.", "Raw readings are 0–1023, not calibrated ppm. Let the sensor preheat before relying on results."],
            ["⚙️ تهيئة حساس الغاز (داخل void setup)", "⚙️ Initialize gas sensor (inside void setup)"],
            ["🔄 قراءة الغاز وتصنيف الحالة (داخل void loop)", "🔄 Read gas and classify status (inside void loop)"],
            ["منفذ القراءة التماثلي (AO):", "Analog output pin (AO):"],
            ["منفذ إنذار الزمور:", "Alarm buzzer pin:"],
            ["عتبة التحذير (قراءة خام 0–1023):", "Warning threshold (raw reading 0–1023):"],
            ["عتبة الخطر (قراءة خام 0–1023):", "Danger threshold (raw reading 0–1023):"],
            ["زمن القراءة (delay ms):", "Reading interval (delay ms):"],
            ["محاكاة قراءة الحساس (0–1023 خام):", "Simulated sensor reading (raw 0–1023):"],
            ["اختبار القراءة والإشعار", "Test reading and notification"],
            ["كل قطعة إضافية تأخذ منافذ حرة تلقائياً وتقدر تغيّرها هنا.", "Additional copies are assigned free pins automatically; you can change them here."],
            ["💨 ربط سريع لحساس الغاز:", "💨 Gas sensor quick links:"],
            ["إنذار بالزمور فوق الحد", "Buzzer alarm above threshold"],
            ["عرض القراءة على LCD", "Show reading on LCD"],
            ["تم ربط حساس الغاز بإنذار الزمور.", "Gas sensor linked to buzzer alarm."],
            ["تم ربط حساس الغاز بشاشة LCD.", "Gas sensor linked to LCD."],
            ["حساس الغاز", "Gas sensor"],
            ["قراءة الغاز الخام", "Raw gas reading"],
            ["طرف AO (الخرج التماثلي)", "AO pin (analog output)"],
            ["طرف إشارة الزمور (اختياري للإنذار)", "Optional buzzer alarm signal"],
            ["طرف VCC", "VCC pin"],
            ["طرف GND", "GND pin"],
            ["• A0 / AO ⟵ المنفذ التماثلي ", "• A0 / AO ⟵ analog pin "],
            ["(الافتراضي A1 لتجنب التعارض مع LDR على A0).", "(A1 by default to avoid conflict with LDR on A0)."],
            ["DO ⟵ منفذ رقمي اختياري؛ لا يستخدمه هذا الكود لأنه يعتمد القراءة التماثلية.", "DO ⟵ Optional digital pin; unused because this code reads the analog output."],
            ["اترك MQ-2 / MQ-135 يسخن (Pre-heat) عدة دقائق على الأقل، واتبع مدة التهيئة الموصى بها من الشركة المصنّعة للحصول على قراءة مستقرة.", "Preheat the MQ-2 / MQ-135 for at least several minutes and follow the manufacturer's recommended warm-up time for stable readings."],
            ["تم تجاوز عتبة الغاز", "Gas threshold exceeded"],
            ["تعارض في المنافذ", "Pin conflict"]
        );

        /* =====================================================================
           إضافة: الروبوتات (محركات التروس + L293D + مستشعرات) ومولّد مخطط التوصيل
           ===================================================================== */
        // ---- رسومات توضيحية للقطع التي ليس لها صورة في الصفحات القديمة ----
        const ARTX = {
            l293d: () => {
                let legs = '';
                for (let i = 0; i < 8; i++) legs += `<rect x="20" y="${13 + i * 8.6}" width="12" height="4" fill="#cbd5e1"/><rect x="88" y="${13 + i * 8.6}" width="12" height="4" fill="#cbd5e1"/>`;
                return `<rect width="120" height="90" fill="#f1f5f9"/>${legs}<rect x="30" y="7" width="60" height="76" rx="4" fill="#1f2937"/><path d="M52,7 A8,8 0 0 0 68,7 Z" fill="#f1f5f9"/><circle cx="38" cy="76" r="2.5" fill="#94a3b8"/><text x="60" y="48" transform="rotate(90 60 48)" text-anchor="middle" font-size="14" font-weight="700" fill="#e2e8f0" font-family="monospace">L293D</text>`;
            },
            irrx: () => `<rect width="120" height="90" fill="#f1f5f9"/><rect x="36" y="8" width="48" height="46" rx="7" fill="#111827"/><rect x="46" y="16" width="28" height="16" rx="4" fill="#374151" stroke="#6b7280"/><text x="60" y="46" text-anchor="middle" font-size="8" fill="#9ca3af" font-family="monospace">VS1838B</text><rect x="46" y="54" width="3" height="26" fill="#cbd5e1"/><rect x="58.5" y="54" width="3" height="26" fill="#cbd5e1"/><rect x="71" y="54" width="3" height="26" fill="#cbd5e1"/><text x="47.5" y="88" text-anchor="middle" font-size="7" fill="#475569" font-family="sans-serif">OUT</text><text x="60" y="88" text-anchor="middle" font-size="7" fill="#475569" font-family="sans-serif">GND</text><text x="72.5" y="88" text-anchor="middle" font-size="7" fill="#475569" font-family="sans-serif">VCC</text>`,
            lcd: () => {
                let c = '';
                for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) c += `<rect x="${15 + i * 5.7}" y="${24 + r * 14}" width="4.4" height="9" fill="#dbeafe" opacity=".55"/>`;
                return `<rect width="120" height="90" fill="#f1f5f9"/><rect x="4" y="8" width="112" height="56" rx="4" fill="#166534"/><rect x="10" y="14" width="100" height="44" rx="2" fill="#111827"/><rect x="12" y="17" width="96" height="38" fill="#2563eb"/>${c}<rect x="34" y="66" width="52" height="14" rx="2" fill="#1d4ed8"/><text x="60" y="76" text-anchor="middle" font-size="8" fill="#fff" font-family="sans-serif">I2C</text><rect x="38" y="80" width="3" height="7" fill="#cbd5e1"/><rect x="48" y="80" width="3" height="7" fill="#cbd5e1"/><rect x="69" y="80" width="3" height="7" fill="#cbd5e1"/><rect x="79" y="80" width="3" height="7" fill="#cbd5e1"/>`;
            },
            gear: () => `<rect width="120" height="90" fill="#f1f5f9"/><rect x="8" y="40" width="16" height="8" fill="#9ca3af"/><rect x="22" y="22" width="46" height="46" rx="5" fill="#facc15" stroke="#ca8a04" stroke-width="2"/><circle cx="38" cy="45" r="11" fill="#eab308" stroke="#a16207" stroke-width="2"/><circle cx="38" cy="45" r="3" fill="#78350f"/><circle cx="57" cy="34" r="6" fill="#eab308" stroke="#a16207" stroke-width="1.5"/><rect x="68" y="30" width="34" height="30" rx="3" fill="#9ca3af" stroke="#6b7280" stroke-width="1.5"/><rect x="102" y="34" width="7" height="22" fill="#1f2937"/><path d="M104,34 C112,26 114,18 116,14" fill="none" stroke="#dc2626" stroke-width="2"/><path d="M104,56 C112,64 114,72 116,76" fill="none" stroke="#111827" stroke-width="2"/>`,
            uno: () => `<rect width="120" height="90" fill="#f1f5f9"/><rect x="10" y="12" width="104" height="66" rx="5" fill="#0e8a94" stroke="#0b6b73" stroke-width="2"/><rect x="2" y="24" width="24" height="22" fill="#cbd5e1" stroke="#94a3b8"/><rect x="2" y="56" width="20" height="16" fill="#111827"/><rect x="62" y="38" width="36" height="12" fill="#111827"/><rect x="36" y="14" width="68" height="5" fill="#111827"/><rect x="42" y="71" width="58" height="5" fill="#111827"/><circle cx="48" cy="46" r="7" fill="#e5e7eb" stroke="#9ca3af"/><text x="75" y="64" text-anchor="middle" font-size="11" font-weight="800" fill="#fff" font-family="sans-serif">UNO</text>`,
            remote: () => {
                let b = '';
                for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) b += `<circle cx="${50 + c * 10}" cy="${38 + r * 11}" r="3.6" fill="#9ca3af"/>`;
                return `<rect width="120" height="90" fill="#f1f5f9"/><rect x="38" y="6" width="44" height="80" rx="9" fill="#1f2937"/><rect x="54" y="3" width="12" height="6" rx="2" fill="#7f1d1d"/><circle cx="60" cy="22" r="5" fill="#dc2626"/>${b}`;
            }
        };
        const artUri = k => 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 90">' + ARTX[k]() + '</svg>')));
        const IMGX = {}; Object.keys(ARTX).forEach(k => IMGX[k] = artUri(k));
        function artComp(items) {   // صورة مركّبة من عدة قطع (عمودان كحد أقصى)
            const cw = 150, h = 125, cols = items.length > 3 ? 2 : items.length, rows = Math.ceil(items.length / cols); let s = '';
            items.forEach(([src, label], i) => {
                const x0 = (i % cols) * cw, y0 = Math.floor(i / cols) * h;
                s += `<rect x="${x0 + 4}" y="${y0 + 4}" width="${cw - 8}" height="${h - 8}" rx="10" fill="#ffffff" stroke="#cbd5e1"/><image href="${src}" x="${x0 + 10}" y="${y0 + 8}" width="${cw - 20}" height="90" preserveAspectRatio="xMidYMid meet"/><text x="${x0 + cw / 2}" y="${y0 + h - 14}" text-anchor="middle" font-size="12" font-weight="700" fill="#0f172a" font-family="sans-serif">${label}</text>`;
            });
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * cw} ${rows * h}">${s}</svg>`;
            return 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
        }


        // ---- حالة مشتركة لسائق المحركات L293D (كل صفحات الروبوت تستعملها) ----
        stateMemory['robot'] = { ena: '5', in1: '7', in2: '8', enb: '6', in3: '9', in4: '10', speed: '200', moveMs: '1500', stopMs: '800' };
        stateMemory['gear-ultra'] = { trig: '12', echo: '13', th: '20', backMs: '500', turnMs: '450' };
        stateMemory['irobs'] = { pin: '2', led: '13', active: 'LOW', delay: '100', drive: 'off' };
        stateMemory['ir-remote'] = { pin: '4', mode: 'robot', fwd: '0x18', back: '0x52', left: '0x8', right: '0x5A', stop: '0x1C' };
        stateMemory['robot-move'] = { cmdMs: '0' };

        const rbIn = (proj, key, label, type = 'text') => `<div class="input-group"><label>${label}</label><input type="${type}" value="${stateMemory[proj][key]}" oninput="updateState('${proj}','${key}',this.value)"></div>`;
        const rbSel = (proj, key, label, opts) => `<div class="input-group"><label>${label}</label><select onchange="rbSet('${proj}','${key}',this.value)">${opts.map(([v, t]) => `<option value="${v}" ${stateMemory[proj][key] === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;
        function rbSet(proj, key, v) {
            stateMemory[proj][key] = v;
            document.getElementById('dynamic-inputs').innerHTML = projectDatabase[proj].buildControls();
            renderProjectCode();
        }
        const rbDriverInputs = () =>
            rbIn('robot', 'ena', 'ENA — تفعيل المحرك 1 (منفذ PWM ~) — رجل 1:') +
            rbIn('robot', 'in1', 'IN1 — اتجاه المحرك 1 — رجل 2:') +
            rbIn('robot', 'in2', 'IN2 — اتجاه المحرك 1 — رجل 7:') +
            rbIn('robot', 'enb', 'ENB — تفعيل المحرك 2 (منفذ PWM ~) — رجل 9:') +
            rbIn('robot', 'in3', 'IN3 — اتجاه المحرك 2 — رجل 10:') +
            rbIn('robot', 'in4', 'IN4 — اتجاه المحرك 2 — رجل 15:') +
            rbIn('robot', 'speed', 'السرعة (0 - 255):', 'number');
        const rbWiring = () => {
            const r = stateMemory['robot'];
            return [
                '• L293D رجل 16 (VCC1) ← 5V الأردوينو (تغذية المنطق).',
                '• L293D رجل 8 (VCC2) ← موجب بطارية المحركات (6–9V). لا توصّلها بـ 5V الأردوينو.',
                '• أرجل 4 و5 و12 و13 (GND) ← GND الأردوينو + سالب البطارية. الأرضي المشترك ضروري.',
                `• رجل 1 (EN1,2) ← ENA = ${r.ena} ، رجل 2 (IN1) ← ${r.in1} ، رجل 7 (IN2) ← ${r.in2}.`,
                `• رجل 9 (EN3,4) ← ENB = ${r.enb} ، رجل 10 (IN3) ← ${r.in3} ، رجل 15 (IN4) ← ${r.in4}.`,
                '• المحرك 1 بين رجلي 3 (OUT1) و 6 (OUT2) ، والمحرك 2 بين رجلي 11 (OUT3) و 14 (OUT4).',
                '• إذا دار محرك عكس المطلوب بدّل سلكيه على مخرج L293D.',
                '• للمخطط الكامل بالرسم افتح صفحة «🔌 مولّد مخطط التوصيل».'
            ];
        };
        function rbMotorCode(r) {
            r = r || stateMemory['robot'];
            return [
                `const int ENA = ${r.ena};   // تفعيل المحرك 1 (منفذ PWM)`,
                `const int IN1 = ${r.in1};   // اتجاه المحرك 1`,
                `const int IN2 = ${r.in2};`,
                `const int ENB = ${r.enb};   // تفعيل المحرك 2 (منفذ PWM)`,
                `const int IN3 = ${r.in3};   // اتجاه المحرك 2`,
                `const int IN4 = ${r.in4};`,
                `int motorSpeed = ${r.speed};   // السرعة من 0 إلى 255`,
                ``,
                `void setMotor(int enPin, int inA, int inB, int dir) {   // dir: 1 أمام ، -1 خلف ، 0 توقف`,
                `  digitalWrite(inA, dir > 0 ? HIGH : LOW);`,
                `  digitalWrite(inB, dir < 0 ? HIGH : LOW);`,
                `  analogWrite(enPin, dir == 0 ? 0 : motorSpeed);`,
                `}`,
                `void forward()    { setMotor(ENA, IN1, IN2, 1);  setMotor(ENB, IN3, IN4, 1);  }`,
                `void backward()   { setMotor(ENA, IN1, IN2, -1); setMotor(ENB, IN3, IN4, -1); }`,
                `void turnLeft()   { setMotor(ENA, IN1, IN2, -1); setMotor(ENB, IN3, IN4, 1);  }`,
                `void turnRight()  { setMotor(ENA, IN1, IN2, 1);  setMotor(ENB, IN3, IN4, -1); }`,
                `void stopMotors() { setMotor(ENA, IN1, IN2, 0);  setMotor(ENB, IN3, IN4, 0);  }`
            ].join('\n');
        }
        const rbMotorSetup = () => ['ENA', 'IN1', 'IN2', 'ENB', 'IN3', 'IN4'].map(n => `  pinMode(${n}, OUTPUT);`).join('\n') + '\n  stopMotors();';
        const rbHex = v => { v = String(v).trim(); return /^0x[0-9a-f]+$/i.test(v) ? v : /^[0-9a-f]+$/i.test(v) ? '0x' + v : '0x00'; };

        // ---- 1) محرك التروس + L293D ----
        projectDatabase['gear'] = {
            title: 'محرك التروس مع سائق المحركات L293D (Gear Motor)',
            panelName: '⚙️ تحكم محركات التروس',
            note: 'محركان DC بتروس عبر الشريحة L293D: ENA/ENB للسرعة (PWM) و IN1..IN4 للاتجاه. بطارية المحركات منفصلة والأرضي مشترك.',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن تهيئة المنافذ (داخل void setup)',
            loopTitle: '🔄 متن تسلسل الحركات التجريبي (داخل void loop)',
            wiring: rbWiring,
            buildControls: () => rbDriverInputs() + rbIn('robot', 'moveMs', 'مدة كل حركة (ms):', 'number') + rbIn('robot', 'stopMs', 'مدة التوقف بين الحركات (ms):', 'number'),
            generate: () => {
                const r = stateMemory['robot'];
                return {
                    global: rbMotorCode(),
                    setup: '  Serial.begin(9600);\n' + rbMotorSetup(),
                    loop: [
                        `  Serial.println("Forward");  forward();   delay(${r.moveMs});`,
                        `  stopMotors();                delay(${r.stopMs});`,
                        `  Serial.println("Backward"); backward();  delay(${r.moveMs});`,
                        `  stopMotors();                delay(${r.stopMs});`,
                        `  Serial.println("Left");     turnLeft();  delay(${r.moveMs});`,
                        `  stopMotors();                delay(${r.stopMs});`,
                        `  Serial.println("Right");    turnRight(); delay(${r.moveMs});`,
                        `  stopMotors();                delay(${r.stopMs});`
                    ].join('\n')
                };
            }
        };

        // ---- 2) روبوت يتجنب العوائق: محرك تروس + مستشعر موجات فوق صوتية ----
        projectDatabase['gear-ultra'] = {
            title: 'روبوت يتجنب العوائق (Gear Motor + Ultrasonic)',
            panelName: '🚗 تحكم روبوت تجنب العوائق',
            note: 'يتحرك للأمام باستمرار، وعند اقتراب عائق أقرب من المسافة المحددة يتوقف ثم يرجع ثم يدور.',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن تهيئة المحركات والمستشعر (داخل void setup)',
            loopTitle: '🔄 متن قياس المسافة واتخاذ القرار (داخل void loop)',
            wiring: () => rbWiring().slice(0, 7).concat([
                `• HC-SR04: VCC ← 5V ، GND ← GND ، Trig ← ${stateMemory['gear-ultra'].trig} ، Echo ← ${stateMemory['gear-ultra'].echo}.`,
                '• ثبّت الحساس في مقدمة الروبوت ووجّهه للأمام.'
            ]),
            buildControls: () => rbDriverInputs() +
                rbIn('gear-ultra', 'trig', 'منفذ Trig للحساس:') +
                rbIn('gear-ultra', 'echo', 'منفذ Echo للحساس:') +
                rbIn('gear-ultra', 'th', 'مسافة التوقف (سم):', 'number') +
                rbIn('gear-ultra', 'backMs', 'مدة الرجوع للخلف (ms):', 'number') +
                rbIn('gear-ultra', 'turnMs', 'مدة الدوران (ms):', 'number'),
            generate: () => {
                const g = stateMemory['gear-ultra'];
                return {
                    global: rbMotorCode() + '\n\n' + [
                        `const int trigPin = ${g.trig};`,
                        `const int echoPin = ${g.echo};`,
                        `const int stopDistance = ${g.th};   // المسافة (سم) التي يتوقف عندها الروبوت`,
                        ``,
                        `int getDistance() {`,
                        `  digitalWrite(trigPin, LOW);  delayMicroseconds(2);`,
                        `  digitalWrite(trigPin, HIGH); delayMicroseconds(10);`,
                        `  digitalWrite(trigPin, LOW);`,
                        `  long duration = pulseIn(echoPin, HIGH, 30000);   // مهلة 30 ms`,
                        `  if (duration == 0) return 400;   // لا صدى = الطريق خالٍ`,
                        `  return duration * 0.0343 / 2;`,
                        `}`
                    ].join('\n'),
                    setup: '  Serial.begin(9600);\n  pinMode(trigPin, OUTPUT);\n  pinMode(echoPin, INPUT);\n' + rbMotorSetup(),
                    loop: [
                        `  int distance = getDistance();`,
                        `  Serial.println(distance);`,
                        `  if (distance < stopDistance) {   // عائق قريب`,
                        `    stopMotors();  delay(200);`,
                        `    backward();    delay(${g.backMs});`,
                        `    turnRight();   delay(${g.turnMs});`,
                        `    stopMotors();  delay(100);`,
                        `  } else {`,
                        `    forward();`,
                        `  }`,
                        `  delay(30);`
                    ].join('\n')
                };
            }
        };

        // ---- 3) مستشعر تجنب العقبات بالأشعة تحت الحمراء ----
        projectDatabase['irobs'] = {
            title: 'مستشعر تجنب العقبات بالأشعة تحت الحمراء (IR Obstacle Sensor)',
            panelName: '🔴 تحكم مستشعر العقبات IR',
            note: 'يرسل أشعة تحت حمراء ويلتقط انعكاسها. عند وجود عائق يضيء مؤشر الحساس ويعطي OUT = LOW غالباً. البوتنشيومتر الأزرق يضبط المدى.',
            imageUrl: IMG['irobs'], hasImage: true,
            setupTitle: '⚙️ متن تهيئة الحساس (داخل void setup)',
            loopTitle: '🔄 متن فحص العائق (داخل void loop)',
            wiring: () => {
                const s = stateMemory['irobs'];
                return [
                    '• VCC ← 5V (أو 3.3V).', '• GND ← GND.', `• OUT ← المنفذ ${s.pin}.`,
                    '• المصباح الأخضر على الحساس يضيء عند رصد عائق.',
                    '• لضبط المسافة (تقريباً 2–30 سم) دوّر البوتنشيومتر الأزرق بمفك صغير.',
                    '• الأسطح السوداء تمتص الأشعة فلا تُرصد جيداً، والأسطح البيضاء تُرصد من مسافة أبعد.'
                ].concat(s.drive === 'on' ? rbWiring().slice(0, 7) : []);
            },
            buildControls: () => {
                const s = stateMemory['irobs'];
                return rbIn('irobs', 'pin', 'منفذ OUT للحساس:') +
                    rbIn('irobs', 'led', 'منفذ مصباح التنبيه (13 = المصباح المدمج):') +
                    rbSel('irobs', 'active', 'عند وجود عائق يعطي الحساس:', [['LOW', 'LOW (الأغلب)'], ['HIGH', 'HIGH']]) +
                    rbIn('irobs', 'delay', 'معدل الفحص (ms):', 'number') +
                    rbSel('irobs', 'drive', 'تحريك الروبوت بالحساس؟', [['off', 'لا — قراءة فقط'], ['on', 'نعم — تجنب العقبات بـ L293D']]) +
                    (s.drive === 'on' ? rbDriverInputs() : '');
            },
            generate: () => {
                const s = stateMemory['irobs'], on = s.drive === 'on';
                return {
                    global: `const int irObstaclePin = ${s.pin};\nconst int ledPin = ${s.led};` + (on ? '\n\n' + rbMotorCode() : ''),
                    setup: '  Serial.begin(9600);\n  pinMode(irObstaclePin, INPUT);\n  pinMode(ledPin, OUTPUT);' + (on ? '\n' + rbMotorSetup() : ''),
                    loop: [
                        `  int value = digitalRead(irObstaclePin);`,
                        `  bool obstacle = (value == ${s.active});   // هل يوجد عائق؟`,
                        `  digitalWrite(ledPin, obstacle ? HIGH : LOW);`,
                        `  Serial.println(obstacle ? "Obstacle detected" : "Clear");`
                    ].concat(on ? [
                        `  if (obstacle) {`,
                        `    stopMotors();  delay(100);`,
                        `    backward();    delay(400);`,
                        `    turnRight();   delay(400);`,
                        `    stopMotors();`,
                        `  } else {`,
                        `    forward();`,
                        `  }`
                    ] : []).concat([`  delay(${s.delay});`]).join('\n')
                };
            }
        };

        // ---- 4) ريموت الأشعة تحت الحمراء (مكتبة IRremote 4.x) ----
        projectDatabase['ir-remote'] = {
            title: 'التحكم بالريموت (IR Receiver + IRremote 4.x)',
            panelName: '📡 تحكم ريموت IR',
            note: 'أولاً اقرأ أكواد أزرار ريموتك (وضع القراءة)، ثم اكتبها في وضع الروبوت. المكتبة: IRremote 4.5.0 (Sketch ▸ Include Library ▸ Add .ZIP Library).',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن تهيئة المستقبل (داخل void setup)',
            loopTitle: '🔄 متن فك الإشارة (داخل void loop)',
            wiring: () => {
                const s = stateMemory['ir-remote'];
                return [
                    `• مستقبل VS1838B (الجهة المنحنية للأمام، من اليسار): OUT ← المنفذ ${s.pin} ، GND ← GND ، VCC ← 5V.`,
                    '• بعض الموديولات الجاهزة ترتيب أرجلها مختلف: اتبع الطباعة على اللوحة.',
                    '• على UNO تستخدم المكتبة Timer2، فلا يعمل analogWrite على المنفذين 3 و 11. لذلك الافتراضي ENA=5 و ENB=6.',
                    '• الأكواد الافتراضية مثال لريموت 21 زراً شائع (2=أمام، 8=خلف، 4=يسار، 6=يمين، 5=توقف). تأكد من ريموتك بوضع القراءة.'
                ].concat(s.mode === 'robot' ? rbWiring().slice(0, 7) : []);
            },
            buildControls: () => {
                const s = stateMemory['ir-remote'];
                return rbIn('ir-remote', 'pin', 'منفذ OUT للمستقبل:') +
                    rbSel('ir-remote', 'mode', 'الوضع:', [['read', 'قراءة أكواد الأزرار فقط'], ['robot', 'قيادة الروبوت بالريموت']]) +
                    (s.mode === 'robot' ?
                        rbIn('ir-remote', 'fwd', 'كود زر الأمام (HEX):') + rbIn('ir-remote', 'back', 'كود زر الخلف (HEX):') +
                        rbIn('ir-remote', 'left', 'كود زر اليسار (HEX):') + rbIn('ir-remote', 'right', 'كود زر اليمين (HEX):') +
                        rbIn('ir-remote', 'stop', 'كود زر التوقف (HEX):') + rbDriverInputs() : '');
            },
            generate: () => {
                const s = stateMemory['ir-remote'], robot = s.mode === 'robot';
                const read = [
                    `  if (IrReceiver.decode()) {`,
                    `    IrReceiver.printIRResultShort(&Serial);   // البروتوكول والعنوان والأمر`,
                    `    Serial.print("Command = 0x");`,
                    `    Serial.println(IrReceiver.decodedIRData.command, HEX);`,
                    `    IrReceiver.resume();   // جاهز للإشارة التالية`,
                    `  }`
                ];
                const drive = [
                    `  if (IrReceiver.decode()) {`,
                    `    uint16_t cmd = IrReceiver.decodedIRData.command;`,
                    `    Serial.print("Command = 0x");`,
                    `    Serial.println(cmd, HEX);`,
                    `    if      (cmd == ${rbHex(s.fwd)})   forward();`,
                    `    else if (cmd == ${rbHex(s.back)})  backward();`,
                    `    else if (cmd == ${rbHex(s.left)})  turnLeft();`,
                    `    else if (cmd == ${rbHex(s.right)}) turnRight();`,
                    `    else if (cmd == ${rbHex(s.stop)})  stopMotors();`,
                    `    IrReceiver.resume();   // جاهز للإشارة التالية`,
                    `  }`
                ];
                return {
                    global: `#include <IRremote.hpp>   // مكتبة IRremote الإصدار 4.x\n\nconst int irRecvPin = ${s.pin};` + (robot ? '\n\n' + rbMotorCode() : ''),
                    setup: '  Serial.begin(9600);\n  IrReceiver.begin(irRecvPin, ENABLE_LED_FEEDBACK);   // بدء الاستقبال' + (robot ? '\n' + rbMotorSetup() : ''),
                    loop: (robot ? drive : read).join('\n')
                };
            }
        };

        // ---- 5) حركة الروبوت بأوامر السيريال ----
        projectDatabase['robot-move'] = {
            title: 'حركة الروبوت (Robot Movement)',
            panelName: '🕹️ تحكم حركة الروبوت',
            note: 'اكتب في شاشة السيريال: F أمام ، B خلف ، L يسار ، R يمين ، S توقف ، + أو − لتغيير السرعة.',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن تهيئة المحركات (داخل void setup)',
            loopTitle: '🔄 متن قراءة الأوامر وتنفيذ الحركة (داخل void loop)',
            wiring: rbWiring,
            buildControls: () => rbDriverInputs() + rbIn('robot-move', 'cmdMs', 'مدة كل حركة بالـ ms (0 = مستمرة حتى أمر جديد):', 'number'),
            generate: () => {
                const ms = parseInt(stateMemory['robot-move'].cmdMs) || 0;
                return {
                    global: rbMotorCode() + '\n\nchar command;',
                    setup: '  Serial.begin(9600);\n' + rbMotorSetup() + '\n  Serial.println("Commands: F B L R S  (+ / - speed)");',
                    loop: [
                        `  if (Serial.available()) {`,
                        `    command = toupper(Serial.read());`,
                        `    switch (command) {`,
                        `      case 'F': forward();   Serial.println("Forward");  break;`,
                        `      case 'B': backward();  Serial.println("Backward"); break;`,
                        `      case 'L': turnLeft();  Serial.println("Left");     break;`,
                        `      case 'R': turnRight(); Serial.println("Right");    break;`,
                        `      case 'S': stopMotors(); Serial.println("Stop");    break;`,
                        `      case '+': motorSpeed = min(255, motorSpeed + 25); Serial.println(motorSpeed); break;   // تُطبّق مع الحركة التالية`,
                        `      case '-': motorSpeed = max(0, motorSpeed - 25);   Serial.println(motorSpeed); break;`,
                        `      default: break;`,
                        `    }`
                    ].concat(ms > 0 ? [
                        `    if (command == 'F' || command == 'B' || command == 'L' || command == 'R') {`,
                        `      delay(${ms});`,
                        `      stopMotors();`,
                        `    }`
                    ] : []).concat([`  }`]).join('\n')
                };
            }
        };

        [['gear', [[IMGX.gear, 'Gear Motor x2'], [IMGX.l293d, 'L293D Driver'], [IMGX.uno, 'Arduino UNO']]],
        ['gear-ultra', [[IMGX.gear, 'Gear Motor x2'], [IMGX.l293d, 'L293D Driver'], [IMG.ultra, 'HC-SR04'], [IMGX.uno, 'Arduino UNO']]],
        ['ir-remote', [[IMGX.irrx, 'IR Receiver'], [IMGX.remote, 'IR Remote'], [IMGX.uno, 'Arduino UNO']]],
        ['robot-move', [[IMGX.gear, 'Gear Motor x2'], [IMGX.l293d, 'L293D Driver'], [IMGX.uno, 'Arduino UNO']]]
        ].forEach(([id, items]) => { projectDatabase[id].imageUrl = artComp(items); projectDatabase[id].hasImage = true; });

        /* =====================================================================
           مولّد مخطط التوصيل: اختر الأجهزة فيُرسم المخطط ويُوزَّع المنافذ تلقائياً
           ===================================================================== */
        const CK_PWM = ['3', '5', '6', '9', '10', '11'];
        const CK_ANA = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
        const CK_ALL = ['2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
        const ckLabel = p => /^A/.test(p) ? p : 'D' + p;
        // الأرجل: [الاسم، النوع (d رقمي / pwm / a تماثلي / fix ثابت / 5v / gnd / vbat)، وصف، المنفذ الثابت]
        const CK_DEV = {
            l293d: { a: 'سائق المحركات', n: 'سائق المحركات L293D + محركا تروس', s: 'L293D + 2 Motors', i: '🚗', c: '#2563eb', pins: [['ENA', 'pwm', 'EN1,2 · pin 1'], ['IN1', 'd', 'IN1 · pin 2'], ['IN2', 'd', 'IN2 · pin 7'], ['ENB', 'pwm', 'EN3,4 · pin 9'], ['IN3', 'd', 'IN3 · pin 10'], ['IN4', 'd', 'IN4 · pin 15'], ['VCC1', '5v', 'VCC1 · pin 16'], ['VCC2', 'vbat', 'VCC2 · pin 8'], ['GND', 'gnd', 'GND · pins 4,5,12,13']], outs: ['OUT1', 'OUT2', 'OUT3', 'OUT4'] },
            ultra: { a: 'مسافة', n: 'مستشعر مسافة HC-SR04', s: 'HC-SR04 Ultrasonic', i: '📏', c: '#0891b2', pins: [['TRIG', 'd', 'Trig'], ['ECHO', 'd', 'Echo'], ['VCC', '5v', 'VCC'], ['GND', 'gnd', 'GND']] },
            irobs: { a: 'عقبات IR', n: 'مستشعر عقبات IR', s: 'IR Obstacle Sensor', i: '🔴', c: '#dc2626', pins: [['OUT', 'd', 'OUT'], ['VCC', '5v', 'VCC'], ['GND', 'gnd', 'GND']] },
            irrx: { a: 'ريموت IR', n: 'مستقبل ريموت IR (VS1838B)', s: 'IR Receiver VS1838B', i: '📡', c: '#9333ea', pins: [['OUT', 'd', 'OUT'], ['GND', 'gnd', 'GND'], ['VCC', '5v', 'VCC']] },
            servo: { a: 'سيرفو', n: 'محرك سيرفو', s: 'Servo Motor', i: '🦾', c: '#d97706', pins: [['SIG', 'd', 'Signal (orange)'], ['VCC', '5v', 'VCC (red)'], ['GND', 'gnd', 'GND (brown)']] },
            ldr: { a: 'ضوء LDR', n: 'مستشعر ضوء LDR (+ مقاومة 10kΩ)', s: 'LDR Light Sensor', i: '☀️', c: '#ca8a04', pins: [['AO', 'a', 'Divider mid-point'], ['VCC', '5v', 'LDR leg'], ['GND', 'gnd', '10kΩ resistor']] },
            pir: { a: 'حركة PIR', n: 'مستشعر حركة PIR', s: 'PIR Motion Sensor', i: '🚶', c: '#16a34a', pins: [['OUT', 'd', 'OUT'], ['VCC', '5v', 'VCC'], ['GND', 'gnd', 'GND']] },
            dht: { a: 'حرارة', n: 'حرارة ورطوبة DHT11', s: 'DHT11 Temp/Humidity', i: '🌡️', c: '#e11d48', pins: [['DATA', 'd', 'DATA'], ['VCC', '5v', 'VCC'], ['GND', 'gnd', 'GND']] },
            buzzer: { a: 'زمور', n: 'زمور Buzzer', s: 'Buzzer', i: '🔔', c: '#7c3aed', pins: [['SIG', 'd', '+ (long leg)'], ['GND', 'gnd', '− GND']] },
            led: { a: 'LED', n: 'مصباح LED (+ مقاومة 220Ω)', s: 'LED + 220Ω', i: '💡', c: '#f59e0b', pins: [['ANODE', 'd', 'Anode via 220Ω'], ['GND', 'gnd', 'Cathode (short leg)']] },
            button: { a: 'زر', n: 'زر ضغط', s: 'Push Button', i: '🔘', c: '#475569', pins: [['PIN', 'd', 'Pin 1 (INPUT_PULLUP)'], ['GND', 'gnd', 'Pin 2']] },
            lcd: { a: 'شاشة LCD', n: 'شاشة LCD 16×2 مع I2C', s: 'LCD I2C 16×2', i: '📟', c: '#0d9488', pins: [['SDA', 'fix', 'SDA · A4', 'A4'], ['SCL', 'fix', 'SCL · A5', 'A5'], ['VCC', '5v', 'VCC'], ['GND', 'gnd', 'GND']] },
            rgb: { a: 'RGB', n: 'صمام RGB (كاثود مشترك)', s: 'RGB LED', i: '🎨', c: '#db2777', pins: [['R', 'pwm', 'R via 220Ω'], ['G', 'pwm', 'G via 220Ω'], ['B', 'pwm', 'B via 220Ω'], ['GND', 'gnd', 'Common cathode']] },
            keypad: { a: 'لوحة أرقام', n: 'لوحة أرقام 4×4', s: 'Keypad 4x4', i: '🔢', c: '#0369a1', pins: [['R1', 'd', 'Row 1'], ['R2', 'd', 'Row 2'], ['R3', 'd', 'Row 3'], ['R4', 'd', 'Row 4'], ['C1', 'd', 'Col 1'], ['C2', 'd', 'Col 2'], ['C3', 'd', 'Col 3'], ['C4', 'd', 'Col 4']] }
        };
        const ckImg = id => ({ l293d: IMGX.l293d, ultra: IMG.ultra, irobs: IMG.irobs, irrx: IMGX.irrx, servo: IMG.servo, ldr: IMG.ldr, pir: IMG.pir, dht: IMG.dht, buzzer: IMG.buzzer, led: IMG.led, button: IMG.button, lcd: IMGX.lcd, rgb: IMG.rgb, keypad: IMG.keypad, seg7: IMG.segment, sr595: IMG['shift-reg'] })[id] || '';
        stateMemory['circuit'] = { sel: { l293d: true, ultra: true }, pins: {} };
        const ckS = () => stateMemory['circuit'];
        const ckOn = () => Object.keys(CK_DEV).filter(id => ckS().sel[id]);
        function ckSigs() {
            const out = [];
            ckOn().forEach(id => CK_DEV[id].pins.forEach(p => { if (['d', 'pwm', 'a', 'fix'].includes(p[1])) out.push({ key: id + '.' + p[0], dev: id, k: p[0], t: p[1], l: p[2], fx: p[3] }); }));
            return out;
        }
        function ckAvoid() {
            const a = new Set();
            if (ckS().sel.irrx) ['3', '11'].forEach(x => a.add(x));   // IRremote يستخدم Timer2
            if (ckS().sel.servo) ['9', '10'].forEach(x => a.add(x));  // مكتبة Servo تستخدم Timer1
            return a;
        }
        const ckKindOk = (s, p) => s.t === 'a' ? CK_ANA.includes(p) : s.t === 'pwm' ? CK_PWM.includes(p) : CK_ALL.includes(p);
        function ckAuto() {   // يوزّع المنافذ الناقصة ويحافظ على اختيارات المستخدم الصالحة
            const S = ckS(), used = {}, avoid = ckAvoid(), sigs = ckSigs();
            sigs.filter(s => s.t === 'fix').forEach(s => { used[s.fx] = s.key; S.pins[s.key] = s.fx; });
            sigs.filter(s => s.t !== 'fix').forEach(s => {
                const c = S.pins[s.key];
                if (c && !used[c] && ckKindOk(s, c)) used[c] = s.key; else delete S.pins[s.key];
            });
            const pick = s => {
                if (s.t === 'a') return CK_ANA.find(p => !used[p]);
                if (s.t === 'pwm') return ['5', '6', '9', '10', '3', '11'].filter(p => !avoid.has(p)).find(p => !used[p]) || CK_PWM.find(p => !used[p]);
                return ['2', '4', '7', '8', '12', '13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', '9', '10', '3', '5', '6', '11'].find(p => !used[p]);
            };
            ['a', 'pwm', 'd'].forEach(t => sigs.filter(s => s.t === t && !S.pins[s.key]).forEach(s => {
                const p = pick(s); if (p) { S.pins[s.key] = p; used[p] = s.key; }
            }));
        }
        function ckIssues() {
            const S = ckS(), avoid = ckAvoid(), msgs = [], tips = [], bad = new Set(), m = {};
            ckSigs().forEach(s => {
                const p = S.pins[s.key];
                if (!p) { msgs.push('لا يوجد منفذ حر للإشارة ' + s.key + ' (قلّل عدد الأجهزة).'); bad.add(s.key); return; }
                (m[p] = m[p] || []).push(s.key);
                if (s.t === 'pwm' && avoid.has(p)) {
                    msgs.push(`الإشارة ${s.key} على ${ckLabel(p)}: لا يعمل analogWrite هنا مع ${ckS().sel.irrx && ['3', '11'].includes(p) ? 'مكتبة IRremote (Timer2)' : 'مكتبة Servo (Timer1)'}. غيّر المنفذ.`);
                    bad.add(s.key);
                }
            });
            Object.entries(m).forEach(([p, ks]) => { if (ks.length > 1) { msgs.push(`تعارض: المنفذ ${ckLabel(p)} مستخدم لـ ${ks.join(' و ')}.`); ks.forEach(k => bad.add(k)); } });
            if (ckS().sel.irrx && ckS().sel.buzzer) tips.push('الزمور بدالة tone() يتعارض مع IRremote لأن كليهما يستخدم Timer2.');
            if (ckS().sel.l293d) tips.push('بطارية المحركات منفصلة عن الأردوينو، لكن يجب وصل سالبها مع GND الأردوينو (أرضي مشترك).');
            if (ckS().sel.servo && ckS().sel.l293d) tips.push('السيرفو مع المحركات: الأفضل تغذية السيرفو من مصدر منفصل أو من بطارية المحركات عبر منظّم 5V.');
            return { msgs, tips, bad };
        }
        function ckSet(key, v) {   // اختيار يدوي: إذا كان المنفذ مستعملاً نبدّل بين الإشارتين
            const S = ckS(), old = S.pins[key];
            const other = ckSigs().find(s => s.key !== key && S.pins[s.key] === v);
            S.pins[key] = v;
            if (other) { if (old) S.pins[other.key] = old; else delete S.pins[other.key]; }
            ckAuto(); ckRefresh();
        }
        function ckToggle(id, v) { ckS().sel[id] = v; ckAuto(); ckRefresh(); }
        function ckReset() { ckS().pins = {}; ckAuto(); ckRefresh(); }
        function ckRefresh() { document.getElementById('dynamic-inputs').innerHTML = projectDatabase['circuit'].buildControls(); renderProjectCode(); }
        function ckLines() {
            const S = ckS();
            return ckOn().map(id => {
                const d = CK_DEV[id];
                const parts = d.pins.map(p => {
                    if (p[1] === '5v') return p[0] + ' → 5V';
                    if (p[1] === 'gnd') return p[0] + ' → GND';
                    if (p[1] === 'vbat') return p[0] + ' → + بطارية المحركات';
                    const a = S.pins[id + '.' + p[0]];
                    return p[0] + ' → ' + (a ? ckLabel(a) : '؟');
                });
                if (d.outs) parts.push('OUT1,OUT2 → المحرك 1', 'OUT3,OUT4 → المحرك 2', '− البطارية → GND مشترك');
                return d.i + ' ' + d.s + ':  ' + parts.join(' | ');
            });
        }
        function ckCopyTable() { clipWrite(ckLines().join('\n')).then(() => showToast('📋 تم نسخ جدول التوصيل')); }
        function ckDownloadSvg() {
            const el = document.getElementById('ck-svg'); if (!el) return;
            let t = new XMLSerializer().serializeToString(el)
                .replace(/var\(--bg-card\)/g, '#ffffff').replace(/var\(--border\)/g, '#94a3b8').replace(/currentColor/g, '#0f172a');
            t = '<?xml version="1.0" encoding="UTF-8"?>\n' + t.replace(/(<svg[^>]*>)/, '$1<rect width="100%" height="100%" fill="#ffffff"/>');
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([t], { type: 'image/svg+xml' })); a.download = 'circuit-diagram.svg';
            document.body.appendChild(a); a.click(); a.remove();
            setTimeout(() => URL.revokeObjectURL(a.href), 1500);
            showToast('⬇️ تم تنزيل المخطط');
        }
        function ckSvg() {
            const S = ckS(), ids = ckOn(), sigs = ckSigs(), bad = ckIssues().bad;
            const ard = ['5V', 'GND', ...CK_ALL], AX = 170, RH = 20, AY0 = 70, DW = 190, HDR = 34;
            const ay = p => AY0 + ard.indexOf(p) * RH;
            const devs = []; let yy = 40;
            ids.forEach(id => { const d = CK_DEV[id], h = HDR + Math.max(d.pins.length, 4) * RH + 8; devs.push({ id, d, y: yy, h }); yy += h + 18; });
            const hasBat = !!S.sel.l293d;
            const lane0 = 200, LS = 9, n = Math.max(sigs.length, 1);
            const vb = lane0 + LS * n + 18, b5 = vb + 14, bg = b5 + 14, devX = bg + 46;
            const pyOf = (dv, k) => dv.y + HDR + dv.d.pins.findIndex(p => p[0] === k) * RH + RH / 2;
            const ardBottom = AY0 + (ard.length - 1) * RH + RH;
            const devBottom = devs.length ? devs[devs.length - 1].y + devs[devs.length - 1].h : 100;
            const batY = Math.max(ardBottom + 20, devBottom + 10) + 14;
            const H = batY + (hasBat ? 80 : 20), W = devX + DW + (hasBat ? 170 : 24);
            const T = (x, y, t, a = 'start', ex = '') => `<text x="${x}" y="${y}" text-anchor="${a}" style="fill:currentColor" font-size="10.5" ${ex}>${lcdEsc(t)}</text>`;
            const wires = sigs.map(s => {
                const dv = devs.find(x => x.id === s.dev), a = S.pins[s.key];
                return a && ard.includes(a) ? { s, dv, a, ay: ay(a), py: pyOf(dv, s.k) } : null;
            }).filter(Boolean).sort((p, q) => p.py - q.py);
            const used = {}; wires.forEach(w => { used[w.a] = used[w.a] || CK_DEV[w.s.dev].c; });
            const pw = t => devs.flatMap(dv => dv.d.pins.filter(p => p[1] === t).map(p => pyOf(dv, p[0])));
            const y5 = pw('5v'), yg = pw('gnd'), yv = pw('vbat');
            let svg = '';
            // لوحة الأردوينو
            svg += `<rect x="20" y="40" width="150" height="${ardBottom - 40 + 6}" rx="10" style="fill:var(--bg-card);stroke:var(--border)" stroke-width="2"/>`;
            svg += T(95, 58, 'Arduino UNO', 'middle', 'font-weight="800" font-size="12"');
            ard.forEach(p => {
                const y = ay(p), u = used[p];
                const lbl = (p === '5V' || p === 'GND') ? p : ckLabel(p) + (CK_PWM.includes(p) ? ' ~' : '');
                const col = u || (p === '5V' && y5.length ? '#dc2626' : p === 'GND' && yg.length ? '#64748b' : '#94a3b8');
                svg += T(162, y + 4, lbl, 'end', u ? 'font-weight="800"' : 'opacity=".55"') + `<circle cx="${AX}" cy="${y}" r="${u ? 4.5 : 3}" fill="${col}"/>`;
            });
            // خطوط الطاقة
            if (y5.length) {
                svg += `<path d="M${AX},${ay('5V')} H${b5} V${Math.max(...y5)}" fill="none" stroke="#dc2626" stroke-width="2.5"/>`;
                y5.forEach(y => { svg += `<path d="M${b5},${y} H${devX}" fill="none" stroke="#dc2626" stroke-width="2.5"/><circle cx="${b5}" cy="${y}" r="3" fill="#dc2626"/>`; });
            }
            if (yg.length) {
                svg += `<path d="M${AX},${ay('GND')} H${bg} V${hasBat ? batY : Math.max(...yg)}" fill="none" stroke="#64748b" stroke-width="2.5"/>`;
                yg.forEach(y => { svg += `<path d="M${bg},${y} H${devX}" fill="none" stroke="#64748b" stroke-width="2.5"/><circle cx="${bg}" cy="${y}" r="3" fill="#64748b"/>`; });
            }
            if (yv.length) {
                svg += `<path d="M${vb},${Math.min(...yv)} V${batY}" fill="none" stroke="#ea580c" stroke-width="2.5"/>`;
                yv.forEach(y => { svg += `<path d="M${vb},${y} H${devX}" fill="none" stroke="#ea580c" stroke-width="2.5"/><circle cx="${vb}" cy="${y}" r="3" fill="#ea580c"/>`; });
            }
            if (hasBat) {
                svg += `<rect x="${vb - 26}" y="${batY}" width="${bg - vb + 52}" height="34" rx="6" style="fill:var(--bg-card)" stroke="#ea580c" stroke-width="2"/>`;
                svg += T(vb, batY + 22, '+', 'middle', 'font-weight="900" font-size="15"') + T(bg, batY + 22, '−', 'middle', 'font-weight="900" font-size="15"');
                svg += T((vb + bg) / 2, batY + 52, 'Motor battery 6–9V', 'middle', 'font-weight="700"');
            }
            // أسلاك الإشارة
            wires.forEach((w, i) => {
                const lx = lane0 + i * LS + LS / 2, c = CK_DEV[w.s.dev].c;
                svg += `<path d="M${AX},${w.ay} H${lx} V${w.py} H${devX}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round" ${bad.has(w.s.key) ? 'stroke-dasharray="5 3"' : ''}/>`;
            });
            // الأجهزة
            devs.forEach(dv => {
                const d = dv.d, x = devX, y = dv.y;
                svg += `<rect x="${x}" y="${y}" width="${DW}" height="${dv.h}" rx="8" style="fill:var(--bg-card)" stroke="${d.c}" stroke-width="2"/>`;
                svg += `<path d="M${x},${y + 26} V${y + 8} Q${x},${y} ${x + 8},${y} H${x + DW - 8} Q${x + DW},${y} ${x + DW},${y + 8} V${y + 26} Z" fill="${d.c}" opacity=".18"/>`;
                svg += T(x + DW / 2, y + 17, d.i + ' ' + d.s, 'middle', 'font-weight="800"');
                const im = ckImg(String(dv.id).split('#')[0]);
                if (im) {
                    const iw = d.outs ? 66 : 60, ix = x + DW - iw - 6, iy = d.outs ? y + HDR + 5 * RH : y + HDR + 4;
                    svg += `<rect x="${ix}" y="${iy}" width="${iw}" height="${iw}" rx="6" fill="#ffffff" stroke="${d.c}" stroke-width="1"/><image href="${im}" x="${ix + 2}" y="${iy + 2}" width="${iw - 4}" height="${iw - 4}" preserveAspectRatio="xMidYMid meet"/>`;
                }
                d.pins.forEach((p, i) => {
                    const py = y + HDR + i * RH + RH / 2;
                    const col = p[1] === '5v' ? '#dc2626' : p[1] === 'gnd' ? '#64748b' : p[1] === 'vbat' ? '#ea580c' : d.c;
                    svg += `<circle cx="${x}" cy="${py}" r="4.5" fill="${col}"/>` + T(x + 10, py + 4, p[2] || p[0]);
                });
                if (d.outs) {
                    const rows = [0, 1, 3, 4];
                    d.outs.forEach((o, i) => {
                        const py = y + HDR + rows[i] * RH + RH / 2;
                        svg += `<circle cx="${x + DW}" cy="${py}" r="4.5" fill="${d.c}"/>` + T(x + DW - 10, py + 4, o, 'end');
                    });
                    [[0, 1, 'محرك 1'], [2, 3, 'محرك 2']].forEach(([a, b, t]) => {
                        const y1 = y + HDR + rows[a] * RH + RH / 2, y2 = y + HDR + rows[b] * RH + RH / 2, mx = x + DW + 36, cy = (y1 + y2) / 2;
                        svg += `<path d="M${x + DW},${y1} H${mx} M${x + DW},${y2} H${mx}" fill="none" stroke="${d.c}" stroke-width="2"/>`;
                        svg += `<rect x="${mx}" y="${y1 - 12}" width="70" height="${y2 - y1 + 24}" rx="10" style="fill:var(--bg-card)" stroke="${d.c}" stroke-width="2"/>`;
                        svg += `<circle cx="${mx + 35}" cy="${cy}" r="15" fill="none" stroke="${d.c}" stroke-width="2"/>` + T(mx + 35, cy + 5, 'M', 'middle', 'font-weight="800" font-size="14"');
                        svg += T(mx + 78, cy + 4, t, 'start', 'font-weight="700"');
                    });
                }
            });
            return `<svg id="ck-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="width:100%;min-width:${W}px;height:auto;direction:ltr;font-family:'Segoe UI',system-ui,sans-serif">${svg}</svg>`;
        }
        function ckStudio() {
            const box = document.getElementById('circuit-studio'); if (!box) return;
            const on = currentProject === 'circuit';
            box.style.display = on ? 'block' : 'none';
            if (!on) { box.innerHTML = ''; return; }
            document.getElementById('wiring-block').style.display = 'none';
            ckAuto();
            const iss = ckIssues(), note = (arr, col) => arr.length ? `<div style="background:${col}1f;border:1px solid ${col};border-radius:10px;padding:8px 12px;font-size:.85rem;margin-bottom:8px">${arr.map(m => '• ' + lcdEsc(m)).join('<br>')}</div>` : '';
            if (!ckOn().length) { box.innerHTML = '<div style="font-weight:800;font-size:1.05rem">🔌 مولّد مخطط التوصيل</div><div style="margin-top:8px;color:var(--text-muted)">اختر جهازاً واحداً على الأقل من لوحة التحكم ليُرسم المخطط.</div>'; return; }
            box.innerHTML = `<div style="font-weight:800;font-size:1.05rem;margin-bottom:4px">🔌 مخطط التوصيل</div>
                <div style="font-size:.85rem;color:var(--text-muted);margin-bottom:8px">لكل جهاز لون، وأسلاكه بنفس اللون. الأحمر 5V ، الرمادي GND ، البرتقالي بطارية المحركات. غيّر أي منفذ من لوحة التحكم فيتحدّث المخطط والكود معاً.</div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px"><button class="diagram-btn" onclick="ckDownloadSvg()">⬇️ تنزيل المخطط SVG</button><button class="diagram-btn" onclick="ckCopyTable()">📋 نسخ جدول التوصيل</button></div>
                ${note(iss.msgs, '#f59e0b')}${note(iss.tips, '#2563eb')}
                <div style="overflow-x:auto">${ckSvg()}</div>
                <ul dir="ltr" style="margin-top:10px;padding-left:20px;text-align:left;font-size:.88rem;line-height:1.9">${ckLines().map(l => `<li>${lcdEsc(l)}</li>`).join('')}</ul>`;
        }
        const _renderProjectCodeCk = renderProjectCode;
        renderProjectCode = function () { _renderProjectCodeCk(); ckStudio(); };

        projectDatabase['circuit'] = {
            title: 'مولّد مخطط التوصيل (Circuit Schematic)',
            panelName: '🔌 تحكم مخطط التوصيل',
            note: 'اختر الأجهزة، فيُوزّع المنافذ ويرسم لك المخطط ويكتب كود المنافذ والتهيئة. يمكنك تغيير أي منفذ يدوياً.',
            imageUrl: '', hasImage: false,
            setupTitle: '⚙️ متن تهيئة المنافذ والمكتبات (داخل void setup)',
            loopTitle: '🔄 متن تجريبي للأجهزة المختارة (داخل void loop)',
            wiring: () => [],
            buildControls: () => {
                ckAuto();
                const S = ckS(), selStyle = 'padding:4px 6px;border-radius:6px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-main)';
                let h = `<div style="font-size:.8rem;color:var(--text-muted)">اضغط على القطعة لإضافتها أو إزالتها — توصيلها تلقائي:</div>
                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0">` +
                    Object.entries(CK_DEV).map(([id, d]) => `<div onclick="ckToggle('${id}', ${!S.sel[id]})" title="${d.n}" style="cursor:pointer;border:2px solid ${S.sel[id] ? d.c : 'var(--border)'};background:${S.sel[id] ? d.c + '22' : 'transparent'};border-radius:10px;padding:4px;text-align:center;font-size:.7rem;line-height:1.25;font-weight:${S.sel[id] ? 800 : 600}"><img src="${ckImg(id)}" alt="" style="width:100%;height:46px;object-fit:contain;border-radius:6px;background:#fff"><div>${S.sel[id] ? '✓ ' : ''}${d.a}</div></div>`).join('') + `</div>`;
                ckOn().forEach(id => {
                    const d = CK_DEV[id], rows = ckSigs().filter(s => s.dev === id);
                    if (!rows.length) return;
                    h += `<div style="border-top:1px dashed var(--border);margin-top:8px;padding-top:6px"><div style="font-weight:800;font-size:.82rem;color:${d.c}">${d.i} ${d.s}</div>` + rows.map(s => {
                        if (s.t === 'fix') return `<div style="display:flex;justify-content:space-between;font-size:.8rem;margin-top:4px"><span>${s.k}</span><b>${s.fx} (ثابت)</b></div>`;
                        const opts = (s.t === 'a' ? CK_ANA : s.t === 'pwm' ? CK_PWM : CK_ALL);
                        return `<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:.8rem;margin-top:4px"><span>${s.k}${s.t === 'pwm' ? ' (PWM ~)' : ''}</span><select style="${selStyle}" onchange="ckSet('${s.key}', this.value)">${opts.map(p => `<option value="${p}" ${S.pins[s.key] === p ? 'selected' : ''}>${ckLabel(p)}</option>`).join('')}</select></div>`;
                    }).join('') + `</div>`;
                });
                return h + `<button class="panel-btn" style="margin-top:10px" onclick="ckReset()">🔄 إعادة التوزيع التلقائي للمنافذ</button>`;
            },
            generate: () => {
                ckAuto();
                const S = ckS(), P = (d, k) => S.pins[d + '.' + k] || '2', on = id => !!S.sel[id];
                const inc = [], gl = [], su = ['  Serial.begin(9600);'], lp = [];
                if (on('irrx')) inc.push('#include <IRremote.hpp>   // مكتبة IRremote 4.x');
                if (on('servo')) inc.push('#include <Servo.h>');
                if (on('lcd')) inc.push('#include <Wire.h>', '#include <LiquidCrystal_I2C.h>');
                if (inc.length) inc.push('');
                if (on('ultra')) { gl.push(`const int trigPin = ${P('ultra', 'TRIG')};`, `const int echoPin = ${P('ultra', 'ECHO')};`); su.push('  pinMode(trigPin, OUTPUT);', '  pinMode(echoPin, INPUT);'); }
                if (on('irobs')) { gl.push(`const int irObstaclePin = ${P('irobs', 'OUT')};`); su.push('  pinMode(irObstaclePin, INPUT);'); }
                if (on('irrx')) { gl.push(`const int irRecvPin = ${P('irrx', 'OUT')};`); su.push('  IrReceiver.begin(irRecvPin, ENABLE_LED_FEEDBACK);'); }
                if (on('servo')) { gl.push(`const int servoPin = ${P('servo', 'SIG')};`, 'Servo myServo;'); su.push('  myServo.attach(servoPin);'); }
                if (on('ldr')) gl.push(`const int ldrPin = ${P('ldr', 'AO')};`);
                if (on('pir')) { gl.push(`const int pirPin = ${P('pir', 'OUT')};`); su.push('  pinMode(pirPin, INPUT);'); }
                if (on('dht')) gl.push(`const int dhtPin = ${P('dht', 'DATA')};   // يحتاج مكتبة DHT sensor library`);
                if (on('buzzer')) { gl.push(`const int buzzerPin = ${P('buzzer', 'SIG')};`); su.push('  pinMode(buzzerPin, OUTPUT);'); }
                if (on('led')) { gl.push(`const int ledPin = ${P('led', 'ANODE')};`); su.push('  pinMode(ledPin, OUTPUT);'); }
                if (on('button')) { gl.push(`const int buttonPin = ${P('button', 'PIN')};`); su.push('  pinMode(buttonPin, INPUT_PULLUP);   // الزر يعطي LOW عند الضغط'); }
                if (on('rgb')) { gl.push(`const int redPin = ${P('rgb', 'R')};`, `const int greenPin = ${P('rgb', 'G')};`, `const int bluePin = ${P('rgb', 'B')};`); su.push('  pinMode(redPin, OUTPUT);', '  pinMode(greenPin, OUTPUT);', '  pinMode(bluePin, OUTPUT);'); }
                if (on('keypad')) gl.push(`const byte rowPins[4] = {${['R1', 'R2', 'R3', 'R4'].map(k => P('keypad', k)).join(', ')}};   // مع مكتبة Keypad`, `const byte colPins[4] = {${['C1', 'C2', 'C3', 'C4'].map(k => P('keypad', k)).join(', ')}};`);
                if (on('lcd')) { gl.push('LiquidCrystal_I2C lcd(0x27, 16, 2);   // SDA = A4 ، SCL = A5'); su.push('  lcd.init();', '  lcd.backlight();'); }
                let glob = inc.concat(gl).join('\n');
                if (on('l293d')) {
                    glob += (glob ? '\n\n' : '') + rbMotorCode({ ena: P('l293d', 'ENA'), in1: P('l293d', 'IN1'), in2: P('l293d', 'IN2'), enb: P('l293d', 'ENB'), in3: P('l293d', 'IN3'), in4: P('l293d', 'IN4'), speed: '200' });
                    su.push(rbMotorSetup());
                }
                if (on('ultra')) glob += (glob ? '\n\n' : '') + ['int getDistance() {', '  digitalWrite(trigPin, LOW);  delayMicroseconds(2);', '  digitalWrite(trigPin, HIGH); delayMicroseconds(10);', '  digitalWrite(trigPin, LOW);', '  long duration = pulseIn(echoPin, HIGH, 30000);', '  if (duration == 0) return 400;   // لا صدى = الطريق خالٍ', '  return duration * 0.0343 / 2;', '}'].join('\n');
                // loop
                if (on('l293d') && on('ultra')) lp.push('  int distance = getDistance();', '  Serial.println(distance);', '  if (distance < 20) {   // عائق قريب', '    stopMotors();  delay(200);', '    backward();    delay(500);', '    turnRight();   delay(450);', '    stopMotors();', '  } else {', '    forward();', '  }');
                else if (on('l293d') && on('irobs')) lp.push(`  if (digitalRead(irObstaclePin) == LOW) {   // عائق`, '    stopMotors();  delay(100);', '    backward();    delay(400);', '    turnRight();   delay(400);', '    stopMotors();', '  } else {', '    forward();', '  }');
                else if (on('l293d')) lp.push('  forward();   delay(2000);', '  stopMotors(); delay(1000);', '  backward();  delay(2000);', '  stopMotors(); delay(1000);');
                else if (on('ultra')) lp.push('  Serial.println(getDistance());');
                if (!on('l293d') && on('irobs')) lp.push('  Serial.println(digitalRead(irObstaclePin) == LOW ? "Obstacle" : "Clear");');
                if (on('pir')) lp.push('  if (digitalRead(pirPin) == HIGH) Serial.println("Motion!");');
                if (on('ldr')) lp.push('  Serial.println(analogRead(ldrPin));');
                if (on('button')) lp.push('  if (digitalRead(buttonPin) == LOW) Serial.println("Pressed");');
                if (on('irrx')) lp.push('  if (IrReceiver.decode()) {', '    Serial.println(IrReceiver.decodedIRData.command, HEX);', '    IrReceiver.resume();', '  }');
                if (on('servo')) lp.push('  // myServo.write(90);   // حرّك السيرفو إلى زاوية');
                if (on('dht')) lp.push('  // اقرأ الحرارة والرطوبة بمكتبة DHT');
                if (!lp.length) lp.push('  // اكتب منطق برنامجك هنا');
                else lp.push('  delay(50);');
                return { global: glob, setup: su.join('\n'), loop: lp.join('\n') };
            }
        };

        Object.assign(NAV_HELP, {
            'btn-gear': ['محرك التروس مع L293D: تحكم بسرعة واتجاه محركين DC (أمام، خلف، يمين، يسار).', 'Gear motor with L293D: control the speed and direction of two DC motors (forward, back, left, right).'],
            'btn-gear-ultra': ['روبوت يتجنب العوائق: يقيس المسافة بـ HC-SR04 فيتوقف ويرجع ثم يدور عند اقتراب عائق.', 'Obstacle-avoiding robot: measures distance with an HC-SR04, then stops, backs up and turns when something is close.'],
            'btn-irobs': ['مستشعر عقبات IR: يكتشف الأجسام القريبة بانعكاس الأشعة تحت الحمراء، ويمكن ربطه بحركة الروبوت.', 'IR obstacle sensor: detects nearby objects by reflected infrared light and can drive the robot.'],
            'btn-ir-remote': ['ريموت IR: اقرأ أكواد أزرار الريموت بمكتبة IRremote ثم قُد الروبوت بها.', 'IR remote: read the remote button codes with IRremote, then drive the robot with them.'],
            'btn-robot-move': ['حركة الروبوت: أرسل أوامر F B L R S من شاشة السيريال لتحريك الروبوت.', 'Robot movement: send F B L R S from the Serial Monitor to drive the robot.'],
            'btn-circuit': ['مولّد المخطط: اختر عدة أجهزة فيُرسم لك مخطط التوصيل ويُوزَّع المنافذ ويُكتب كود التهيئة.', 'Schematic generator: pick several devices and get a wiring diagram, automatic pin assignment and setup code.']
        });

        window.onload = () => {
            restoreStateMemory();
            loadSavedTheme();
            restorePanels();
            document.documentElement.style.setProperty('--code-fs', codeFs + 'rem');
            initNotifications();
            switchProject('segment');
            _obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: I18N_ATTRS });
            initHelp();
            if (LANG === 'en') setLang('en');
        };
    


    /* ===== إضافة مستقلة: رسم تفاعلي لكل وحدة + بناء الدائرة الكاملة (لا تعدّل الكود الأصلي) ===== */
    (function () {
        const DEV = Object.assign({}, CK_DEV, { seg7: { a: '7-Segment', n: 'شاشة 7-Segment مباشرة (كاثود مشترك + 220Ω لكل سيجمنت)', s: '7-Segment', i: '🔢', c: '#dc2626', pins: [['a', 'd', 'Segment a via 220Ω'], ['b', 'd', 'Segment b via 220Ω'], ['c', 'd', 'Segment c via 220Ω'], ['d', 'd', 'Segment d via 220Ω'], ['e', 'd', 'Segment e via 220Ω'], ['f', 'd', 'Segment f via 220Ω'], ['g', 'd', 'Segment g via 220Ω'], ['COM', 'gnd', 'Common cathode']] }, sr595: { a: '74HC595', n: '74HC595 + شاشة 7-Segment (متسلسلة)', s: '74HC595 + 7-Seg', i: '⚡', c: '#7c3aed', pins: [['SER', 'd', 'DS (14) — من الأردوينو، وللشرائح التالية من QH′ (9) السابقة'], ['SRCLK', 'd', 'SH_CP (11) — مشتركة بين كل الشرائح'], ['RCLK', 'd', 'ST_CP (12) — مشتركة بين كل الشرائح'], ['VCC', '5v', 'VCC 16 + MR 10'], ['GND', 'gnd', 'GND 8 + OE 13']] }, lcdp: { a: 'LCD بدون I2C', n: 'شاشة LCD 16×2 (توصيل مباشر 4-bit)', s: 'LCD 16x2 (4-bit)', i: '📟', c: '#0d9488', pins: [['RS', 'd', 'RS · pin 4'], ['EN', 'd', 'E · pin 6'], ['D4', 'd', 'D4 · pin 11'], ['D5', 'd', 'D5 · pin 12'], ['D6', 'd', 'D6 · pin 13'], ['D7', 'd', 'D7 · pin 14'], ['VCC', '5v', 'VDD 2 + A 15'], ['GND', 'gnd', 'VSS 1 + RW 5 + K 16']] } });
        DEV.l293d = Object.assign({}, CK_DEV.l293d, { chip: true, pins: [
            ['ENA', 'pwm', '1 · EN1,2'], ['IN1', 'd', '2 · 1A'], ['OUT1', 'out', '3 · 1Y'], ['GND', 'gnd', '4 · GND'], ['GND2', 'gnd', '5 · GND'], ['OUT2', 'out', '6 · 2Y'], ['IN2', 'd', '7 · 2A'], ['VCC2', 'vbat', '8 · VCC2'],
            ['ENB', 'pwm', '9 · EN3,4'], ['IN3', 'd', '10 · 3A'], ['OUT3', 'out', '11 · 3Y'], ['GND3', 'gnd', '12 · GND'], ['GND4', 'gnd', '13 · GND'], ['OUT4', 'out', '14 · 4Y'], ['IN4', 'd', '15 · 4A'], ['VCC1', '5v', '16 · VCC1']] });
        { const ord = ['VCC', 'TRIG', 'ECHO', 'GND']; DEV.ultra = Object.assign({}, CK_DEV.ultra, { pins: CK_DEV.ultra.pins.slice().sort((a, b) => ord.indexOf(a[0].toUpperCase()) - ord.indexOf(b[0].toUpperCase())) }); }
        const FN = {
            'l293d.GND2': 'أرضي مشترك', 'l293d.GND3': 'أرضي مشترك', 'l293d.GND4': 'أرضي مشترك',
            'l293d.ENA': 'تفعيل المحرك 1 وتحديد سرعته (PWM)', 'l293d.ENB': 'تفعيل المحرك 2 وتحديد سرعته (PWM)',
            'l293d.IN1': 'اتجاه المحرك 1 (مع IN2)', 'l293d.IN2': 'اتجاه المحرك 1 (مع IN1)', 'l293d.IN3': 'اتجاه المحرك 2 (مع IN4)', 'l293d.IN4': 'اتجاه المحرك 2 (مع IN3)',
            'l293d.VCC1': 'تغذية منطق الشريحة 5V من الأردوينو', 'l293d.VCC2': 'تغذية المحركات من البطارية 6–9V (ليس من الأردوينو)', 'l293d.GND': 'أرضي مشترك: الأردوينو + سالب البطارية',
            'ultra.TRIG': 'نبضة إطلاق الموجة فوق الصوتية', 'ultra.ECHO': 'عودة الصدى (قياس زمن الرحلة)',
            'rgb.R': 'القناة الحمراء (PWM) عبر مقاومة 220Ω', 'rgb.G': 'القناة الخضراء (PWM) عبر مقاومة 220Ω', 'rgb.B': 'القناة الزرقاء (PWM) عبر مقاومة 220Ω', 'rgb.GND': 'الكاثود المشترك',
            'lcd.SDA': 'بيانات I2C (ثابت على A4)', 'lcd.SCL': 'ساعة I2C (ثابت على A5)',
            'lcdp.RS': 'اختيار سجل: أوامر / بيانات', 'lcdp.EN': 'نبضة تثبيت البيانات (Enable)', 'lcdp.D4': 'خط بيانات 4-bit', 'lcdp.D5': 'خط بيانات 4-bit', 'lcdp.D6': 'خط بيانات 4-bit', 'lcdp.D7': 'خط بيانات 4-bit',
            'lcdp.VCC': 'طاقة الشاشة والإضاءة الخلفية (V0 للتباين عبر مقاومة متغيرة 10k)', 'lcdp.GND': 'أرضي الشاشة (VSS و RW و K)',
            'irrx.OUT': 'إشارة الريموت المُستقبَلة', 'irobs.OUT': 'خرج المستشعر (LOW عند وجود عائق)'
        };
        const fnOf = (id0, p, id = String(id0).split('#')[0]) => FN[id + '.' + p[0]] || (id === 'keypad' ? (p[0][0] === 'R' ? 'صف ' + p[0][1] + ' (يُمسح بالتتابع)' : 'عمود ' + p[0][1] + ' (قراءة الضغط)') : p[1] === '5v' ? 'تغذية 5V' : p[1] === 'gnd' ? 'أرضي GND' : p[2]);
        const ARD = ['5V', 'GND', '0', '1', ...CK_ALL];
        const esc = t => lcdEsc(t), lab = p => /^A/.test(p) ? p : 'D' + p;

        const ixM = window.ixM = { n: 2, start: null, mode: 'slides' };   // عدد المحركات + أول منفذ (null = تلقائي)
        // ---- أي منافذ تستخدمها كل وحدة؟ ----
        const regClone = (id, k) => { const key = id + '#' + k; if (!DEV[key]) { const d = DEV[id]; DEV[key] = Object.assign({}, d, { a: d.a + ' #' + k, n: d.n + ' #' + k, s: d.s + ' #' + k }); } return key; };
        const expand = (ids, q) => ids.flatMap(id => { const n = Math.max(1, parseInt(q(id)) || 1), out = [id]; for (let k = 2; k <= n; k++) { const key = regClone(id, k); DEV[key].half = false; out.push(key); } return out; });
        const PGSEED = { ultra: { TRIG: 'trig', ECHO: 'echo' }, rgb: { R: 'redPin', G: 'greenPin', B: 'bluePin' }, led: { ANODE: 'pin' }, servo: { SIG: 'pin' }, ldr: { AO: 'pin' }, pir: { OUT: 'pin' }, dht: { DATA: 'pin' }, buzzer: { SIG: 'pin' }, button: { PIN: 'btnPin' } };
        function projParts(p) {   // يضيف نسخ القطع الإضافية (عدد القطع في الصفحة + سائقات المحركات الإضافية) للرسم
            let r = projParts0(p);
            if (typeof pgQtyOf !== 'function') return r;
            if (!r && PGSEED[p]) { const o = {}; for (const [pin, f] of Object.entries(PGSEED[p])) o[p + '.' + pin] = String(stateMemory[p][f]).trim(); r = { ids: [p], map: o }; }
            if (!r) return r;
            const ids = [], map = Object.assign({}, r.map);
            r.ids.forEach(id => {
                ids.push(id);
                if (id === p && PGSEED[id]) for (let k = 2; k <= pgQtyOf(id); k++) { const key = regClone(id, k), st = pgSt(id, k); DEV[key].half = false; for (const [pin, f] of Object.entries(PGSEED[id])) map[key + '.' + pin] = String(st[f]).trim(); ids.push(key); }
                if (id === 'l293d' && ixM.n > 2) for (let j = 1; j <= Math.ceil((ixM.n - 2) / 2); j++) {
                    const key = regClone('l293d', j + 1), a = pgExOf(2 * j + 1), half = (ixM.n - 2) % 2 === 1 && j === Math.ceil((ixM.n - 2) / 2);
                    DEV[key].half = half; map[key + '.ENA'] = a.en; map[key + '.IN1'] = a.a; map[key + '.IN2'] = a.b;
                    if (!half) { const b = pgExOf(2 * j + 2); map[key + '.ENB'] = b.en; map[key + '.IN3'] = b.a; map[key + '.IN4'] = b.b; }
                    ids.push(key);
                }
            });
            return { ids, map };
        }
        function projParts0(p) {
            const m = stateMemory, r = m.robot || {}, pre = (o, d) => { const x = {}; for (const k in o) x[d + '.' + k] = String(o[k]).trim(); return x; };
            const rob = pre({ ENA: r.ena, IN1: r.in1, IN2: r.in2, ENB: r.enb, IN3: r.in3, IN4: r.in4 }, 'l293d');
            if (ixM.n === 1) ['l293d.ENB', 'l293d.IN3', 'l293d.IN4'].forEach(k => delete rob[k]);
            switch (p) {
                case 'gear': case 'robot-move': return { ids: ['l293d'], map: rob };
                case 'gear-ultra': return { ids: ['l293d', 'ultra'], map: { ...rob, ...pre({ TRIG: m['gear-ultra'].trig, ECHO: m['gear-ultra'].echo }, 'ultra') } };
                case 'ultra': return { ids: ['ultra'], map: pre({ TRIG: m.ultra.trig, ECHO: m.ultra.echo }, 'ultra') };
                case 'keypad': { const k = m.keypad; return { ids: ['keypad'], map: pre({ R1: k.r1, R2: k.r2, R3: k.r3, R4: k.r4, C1: k.c1, C2: k.c2, C3: k.c3, C4: k.c4 }, 'keypad') }; }
                case 'rgb': return { ids: ['rgb'], map: pre({ R: m.rgb.redPin, G: m.rgb.greenPin, B: m.rgb.bluePin }, 'rgb') };
                case 'lcd': { const l = m.lcd; return l.method === 'i2c' ? { ids: ['lcd'], map: { 'lcd.SDA': 'A4', 'lcd.SCL': 'A5' } } : { ids: ['lcdp'], map: pre({ RS: l.rs, EN: l.en, D4: l.d4, D5: l.d5, D6: l.d6, D7: l.d7 }, 'lcdp') }; }
                case 'ir-remote': return m['ir-remote'].mode === 'robot' ? { ids: ['irrx', 'l293d'], map: { 'irrx.OUT': String(m['ir-remote'].pin), ...rob } } : { ids: ['irrx'], map: { 'irrx.OUT': String(m['ir-remote'].pin) } };
                case 'irobs': return m.irobs.drive && m.irobs.drive !== 'off' ? { ids: ['irobs', 'l293d'], map: { 'irobs.OUT': String(m.irobs.pin), ...rob } } : { ids: ['irobs'], map: { 'irobs.OUT': String(m.irobs.pin) } };
            }
            return null;
        }
        const wireCount = ids => ids.reduce((n, id) => n + DEV[id].pins.length, 0);

        // ---- توزيع تلقائي للمنافذ (لباني الدوائر) ----
        function alloc(ids, seed) {
            const map = {}, used = {}, avoid = new Set();
            if (ids.includes('irrx')) ['3', '11'].forEach(x => avoid.add(x));
            if (ids.includes('servo')) ['9', '10'].forEach(x => avoid.add(x));
            const sigs = [];
            ids.forEach(id => DEV[id].pins.forEach(p => { if (/^sr595#/.test(id) && ['SER', 'SRCLK', 'RCLK'].includes(p[0])) return; if (((id === 'l293d' && ixM.n === 1) || DEV[id].half) && ['ENB', 'IN3', 'IN4'].includes(p[0])) return; if (['d', 'pwm', 'a', 'fix'].includes(p[1])) sigs.push({ k: id + '.' + p[0], t: p[1], fx: p[3] }); }));
            sigs.filter(s => s.t === 'fix').forEach(s => { map[s.k] = s.fx; used[s.fx] = 1; });
            sigs.filter(s => s.t !== 'fix' && seed[s.k] && !used[seed[s.k]] && ARD.includes(seed[s.k])).forEach(s => { map[s.k] = seed[s.k]; used[seed[s.k]] = 1; });
            ['a', 'pwm', 'd'].forEach(t => sigs.filter(s => s.t === t && !map[s.k]).forEach(s => {
                const L = t === 'a' ? CK_ANA : t === 'pwm' ? ['5', '6', '9', '10', '3', '11'].filter(x => !avoid.has(x)) : ['2', '4', '7', '8', '12', '13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', '9', '10', '3', '5', '6', '11'];
                const p = L.find(x => !used[x]); if (p) { map[s.k] = p; used[p] = 1; }
            }));
            ids.filter(id => /^sr595#/.test(id)).forEach(id => ['SRCLK', 'RCLK'].forEach(k => { if (map['sr595.' + k]) map[id + '.' + k] = map['sr595.' + k]; }));   // الشرائح المتسلسلة تشترك بنفس الساعة والقفل
            return map;
        }

        // ---- رسم الدائرة ----
        function svgCircuit(ids, map, o) {
            o = o || {};
            const AX = 170, RH = o.full ? 24 : 20, AY0 = 70, DW = o.full ? 270 : 190, HDR = 34, LS = 9;
            const usedP = new Set(); ids.forEach(id => DEV[id].pins.forEach(q => { const a = map[id + '.' + q[0]]; if (a) usedP.add(a); }));
            const ARDV = o.full ? ARD.filter(q => q === '5V' || q === 'GND' || usedP.has(q)) : ARD;
            const ay = p => AY0 + ARDV.indexOf(p) * RH, SIG = ['d', 'pwm', 'a', 'fix'];
            const hasBat = ids.includes('l293d');
            const conn = (id, p) => (SIG.includes(p[1]) && ARD.includes(map[id + '.' + p[0]])) || ['5v', 'gnd', 'vbat'].includes(p[1]);
            const devs = []; let yy = 40;
            ids.forEach(id => {
                const d = DEV[id]; let nR = 0;
                if (d.chip) d.pins.forEach((p, i) => { if (i >= 8 && conn(id, p)) nR++; });
                const pad = d.chip ? 10 + 8 * nR : 0, h = d.chip ? HDR + 8 * RH + 8 : HDR + Math.max(d.pins.length, 4) * RH + 8, extra = d.chip ? 104 : 0;
                devs.push({ id, d, y: yy + pad, h, extra }); yy += pad + h + extra + 18;
            });
            const rowOf = (dv, i) => dv.d.chip ? (i < 8 ? i : 15 - i) : i, sideOf = (dv, i) => dv.d.chip && i >= 8 ? 'R' : 'L';
            const pyOf = (dv, i) => dv.y + HDR + rowOf(dv, i) * RH + RH / 2;
            const rk = {};
            devs.filter(dv => dv.d.chip).forEach(dv => { let k = 0; dv.d.pins.map((p, i) => ({ p, i })).filter(q => q.i >= 8 && conn(dv.id, q.p)).sort((u, v) => rowOf(dv, u.i) - rowOf(dv, v.i)).forEach(q => rk[dv.id + '|' + q.i] = k++); });
            const wires = [];
            devs.forEach(dv => dv.d.pins.forEach((p, i) => {
                if (!SIG.includes(p[1])) return;
                const a = map[dv.id + '.' + p[0]];
                if (a && ARD.includes(a)) wires.push({ dv, p, i, a, ay: ay(a), py: pyOf(dv, i), side: sideOf(dv, i) });
            }));
            wires.sort((q, r) => q.py - r.py);
            const PAL = ['#2563eb', '#16a34a', '#a855f7', '#0ea5e9', '#eab308', '#db2777', '#14b8a6', '#6366f1', '#84cc16', '#d946ef', '#92400e', '#0f766e', '#7c3aed', '#06b6d4', '#be185d', '#4d7c0f', '#1e3a8a', '#9a3412'];
            wires.forEach((w, k) => w.c = PAL[k % PAL.length]);
            const nRmax = Math.max(0, ...Object.values(rk).map(v => v + 1)), anyChip = devs.some(dv => dv.d.chip);
            const nWw = Math.max(wires.length, 1), padR = anyChip ? 50 + 8 * nRmax : 24, last0 = devs[devs.length - 1];
            const H0 = Math.max(AY0 + (ARDV.length - 1) * RH + RH + 20, last0.y + last0.h + last0.extra + 10) + 14 + (hasBat ? 80 : 20);
            const gap = o.aspect ? Math.max(0, Math.round(o.aspect * H0 - (228 + LS * nWw + 18 + 28 + 46 + DW + padR))) : 0, gA = Math.round(gap * 0.4);
            const lane0 = 228 + gA, vb = lane0 + LS * nWw + 18, b5 = vb + 14, bg = b5 + 14, devX = bg + 46 + (gap - gA), EDGE = devX + DW;
            const ardBottom = AY0 + (ARDV.length - 1) * RH + RH, last = devs[devs.length - 1], devBottom = last.y + last.h + last.extra;
            const batY = Math.max(ardBottom + 20, devBottom + 10) + 14, H = batY + (hasBat ? 80 : 20), W = EDGE + (anyChip ? 50 + 8 * nRmax : 24);
            const T = (x, y, t, a = 'start', ex = '') => `<text x="${x}" y="${y}" text-anchor="${a}" style="fill:currentColor" font-size="10.5" ${ex}>${esc(t)}</text>`;
            const G = (t, d, inner) => `<g class="dg-g ix-w" data-t="${esc(t)}" data-d="${esc(d)}">${inner}</g>`;
            const P = (d, c, w = 2) => `<path class="v" d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="transparent" stroke-width="12" pointer-events="stroke"/>`;
            const tyF = (dv, i) => dv.y - 8 - 6 * rk[dv.id + '|' + i], xrF = (dv, i) => EDGE + 30 + 8 * rk[dv.id + '|' + i];
            const pw = t => devs.flatMap(dv => dv.d.pins.map((p, i) => p[1] === t ? { dv, p, i, y: pyOf(dv, i), side: sideOf(dv, i) } : null).filter(Boolean));
            const y5 = pw('5v'), yg = pw('gnd'), yv = pw('vbat');
            const used = {}; wires.forEach(w => used[w.a] = w.c);
            let s = `<rect x="20" y="40" width="150" height="${ardBottom - 40 + 6}" rx="10" style="fill:var(--bg-card);stroke:var(--border)" stroke-width="2"/>` + T(95, 58, 'Arduino UNO', 'middle', 'font-weight="800" font-size="12"');
            ARDV.forEach(p => {
                const y = ay(p), u = used[p], col = u || (p === '5V' && y5.length ? '#dc2626' : p === 'GND' && yg.length ? '#64748b' : '#94a3b8');
                s += T(162, y + 4, p === '5V' || p === 'GND' ? p : lab(p) + (CK_PWM.includes(p) ? ' ~' : ''), 'end', u ? 'font-weight="800"' : 'opacity=".55"') + `<circle cx="${AX}" cy="${y}" r="${u ? 4.5 : 3}" fill="${col}"/>`;
            });
            const rail = (arr, col, name, from, x, y0, trunkEnd) => {
                if (!arr.length) return;
                s += G('خط ' + name, 'من: ' + from + '|يغذّي: ' + arr.map(q => q.dv.d.s + ' — ' + q.p[0]).join('، '), P(`M${name === 'بطارية المحركات +' ? x + ',' + y0 : AX + ',' + y0 + ' H' + x} V${trunkEnd}`, col, 2.5) + (name === 'بطارية المحركات +' ? '' : `<text x="${AX + 7}" y="${y0 - 3}" font-size="10" font-weight="800" style="fill:${col}">${name}</text>`));
                arr.forEach(q => {
                    const d = q.side === 'R' ? `M${x},${y0} V${tyF(q.dv, q.i)} H${xrF(q.dv, q.i)} V${q.y} H${EDGE}` : `M${x},${q.y} H${devX}`;
                    s += G(name + ' ⟶ ' + q.dv.d.s + ' · ' + q.p[0], 'من: ' + from + '|إلى: ' + q.dv.d.s + ' (' + q.p[2] + ')|الوظيفة: ' + fnOf(q.dv.id, q.p), P(d, col, 2.5) + (q.side === 'R' ? '' : `<circle cx="${x}" cy="${q.y}" r="3" fill="${col}"/>`));
                });
            };
            const Ly = arr => { const l = arr.filter(q => q.side === 'L').map(q => q.y); return l; };
            rail(y5, '#dc2626', '5V', 'رجل 5V في الأردوينو', b5, ay('5V'), Math.max(ay('5V'), ...Ly(y5)));
            rail(yg, '#64748b', 'GND', 'رجل GND في الأردوينو' + (hasBat ? ' (وسالب البطارية)' : ''), bg, ay('GND'), hasBat ? batY : Math.max(ay('GND'), ...Ly(yg)));
            if (yv.length) rail(yv, '#ea580c', 'بطارية المحركات +', 'موجب بطارية المحركات 6–9V', vb, Math.min(...yv.map(q => q.y)), batY);
            if (hasBat) {
                s += G('بطارية المحركات', 'مصدر منفصل 6–9V|موجبها ← VCC2 (رجل 8) في L293D|سالبها ← GND المشترك مع الأردوينو', `<rect x="${vb - 26}" y="${batY}" width="${bg - vb + 52}" height="34" rx="6" style="fill:var(--bg-card)" stroke="#ea580c" stroke-width="2"/>`) + T(vb, batY + 22, '+', 'middle', 'font-weight="900" font-size="15"') + T(bg, batY + 22, '−', 'middle', 'font-weight="900" font-size="15"') + T((vb + bg) / 2, batY + 52, 'Motor battery 6–9V', 'middle', 'font-weight="700"');
            }
            // ترتيب مسارات الأسلاك لتقليل التقاطعات (بحث محلي)
            const polyOf = (w, lx) => w.side === 'R' ? [[AX, w.ay], [lx, w.ay], [lx, tyF(w.dv, w.i)], [xrF(w.dv, w.i), tyF(w.dv, w.i)], [xrF(w.dv, w.i), w.py], [EDGE, w.py]] : [[AX, w.ay], [lx, w.ay], [lx, w.py], [devX, w.py]];
            const crs = (A, B) => {
                let n = 0;
                for (let a = 1; a < A.length; a++) for (let b = 1; b < B.length; b++) {
                    const a1 = A[a - 1], a2 = A[a], b1 = B[b - 1], b2 = B[b], ah = a1[1] === a2[1], bh = b1[1] === b2[1];
                    if (ah === bh) continue;
                    const [h1, h2, v1, v2] = ah ? [a1, a2, b1, b2] : [b1, b2, a1, a2];
                    if (v1[0] > Math.min(h1[0], h2[0]) && v1[0] < Math.max(h1[0], h2[0]) && h1[1] > Math.min(v1[1], v2[1]) && h1[1] < Math.max(v1[1], v2[1])) n++;
                }
                return n;
            };
            const laneX = pos => lane0 + pos * LS + LS / 2, nW = wires.length;
            const cost = ord => { let c = 0; const P2 = ord.map((wi, pos) => polyOf(wires[wi], laneX(pos))); for (let x = 0; x < nW; x++) for (let y = x + 1; y < nW; y++) c += crs(P2[x], P2[y]); return c; };
            const idx = wires.map((_, k) => k);
            const starts = [idx.slice(), idx.slice().sort((x, y) => wires[x].ay - wires[y].ay), idx.slice().reverse(), idx.slice().sort((x, y) => wires[y].ay - wires[x].ay)];
            let best = null, bc = 1e9;
            starts.forEach(o => {
                let cur = o.slice(), cc = cost(cur), imp = true, it = 0;
                while (imp && it++ < 60) { imp = false; for (let x = 0; x < nW; x++) for (let y = x + 1; y < nW; y++) { [cur[x], cur[y]] = [cur[y], cur[x]]; const c2 = cost(cur); if (c2 < cc) { cc = c2; imp = true; } else [cur[x], cur[y]] = [cur[y], cur[x]]; } }
                if (cc < bc) { bc = cc; best = cur; }
            });
            const wc = {};
            (best || []).forEach((wi, pos) => {
                const w = wires[wi], lx = laneX(pos), pts = polyOf(w, lx), d = 'M' + pts.map(q => q.join(',')).join(' L');
                wc[w.dv.id + '|' + w.i] = w.c;
                s += G(lab(w.a) + ' ⟶ ' + w.dv.d.s + ' · ' + w.p[0], 'من: الأردوينو ' + lab(w.a) + (CK_PWM.includes(w.a) ? ' (PWM ~)' : '') + '|إلى: ' + w.dv.d.s + ' — رجل ' + w.p[2] + '|الوظيفة: ' + fnOf(w.dv.id, w.p), P(d, w.c) + `<text x="${AX + 7}" y="${w.ay - 3}" font-size="10" font-weight="800" style="fill:${w.c}">${esc(w.p[0])}</text>`);
            });
            devs.forEach(dv => {
                const d = dv.d, x = devX, y = dv.y;
                s += G(d.n, 'عدد الأطراف: ' + d.pins.length + (d.chip ? '|الترتيب مطابق للشريحة الحقيقية (كما في Tinkercad): 1–8 يسار و 16–9 يمين' : '') + '|مرّر على أي سلك لترى تفاصيله', `<rect x="${x}" y="${y}" width="${DW}" height="${dv.h}" rx="8" style="fill:var(--bg-card)" stroke="${d.c}" stroke-width="2"/><path d="M${x},${y + 26} V${y + 8} Q${x},${y} ${x + 8},${y} H${x + DW - 8} Q${x + DW},${y} ${x + DW},${y + 8} V${y + 26} Z" fill="${d.c}" opacity=".18"/>`) + T(x + DW / 2, y + 17, d.i + ' ' + d.s, 'middle', 'font-weight="800"');
                d.pins.forEach((p, i) => {
                    const py = pyOf(dv, i), R = sideOf(dv, i) === 'R', col = p[1] === '5v' ? '#dc2626' : p[1] === 'gnd' ? '#64748b' : p[1] === 'vbat' ? '#ea580c' : (wc[dv.id + '|' + i] || d.c);
                    s += `<circle cx="${R ? EDGE : x}" cy="${py}" r="4.5" fill="${col}"/>` + (R ? T(EDGE - 10, py + 4, p[2] || p[0], 'end') : T(x + 10, py + 4, p[2] || p[0]));
                });
                if (o.full && typeof ckImg === 'function') {
                    const im = ckImg(String(dv.id).split('#')[0]);
                    if (im) { const sz = Math.min(d.chip ? 100 : 84, dv.h - HDR - 10), ix = d.chip ? x + DW / 2 - sz / 2 : x + DW - sz - 10; s += `<image href="${im}" x="${ix}" y="${y + HDR + 6}" width="${sz}" height="${sz}" preserveAspectRatio="xMidYMid meet"/>`; }
                }
                if (d.chip) {
                    const y0 = y + dv.h, L1 = y0 + 14, L2 = y0 + 22, top = y0 + 40, pin = n => pyOf(dv, n);
                    const outs0 = [[2, 'OUT1 · رجل 3', 'M', x, -20, L2, x + 25, 'محرك 1'], [5, 'OUT2 · رجل 6', 'M', x, -10, L1, x + 65, 'محرك 1'], [13, 'OUT4 · رجل 14', 'M', EDGE, 20, L2, EDGE - 25, 'محرك 2'], [10, 'OUT3 · رجل 11', 'M', EDGE, 10, L1, EDGE - 65, 'محرك 2']];
                    const outs = outs0.filter(o => ixM.n !== 1 || o[7] !== 'محرك 2');
                    outs.forEach(([i, t, , ex, off, L, tx, mn], oi) => { s += G(t + ' ⟶ ' + mn, 'من: L293D ' + d.pins[i][2] + '|إلى: طرف ' + mn + '|بدّل السلكين إن دار المحرك عكس المطلوب', P(`M${ex},${pin(i)} H${ex + off} V${L} H${tx} V${top}`, PAL[(nW + oi) % PAL.length]) + `<circle cx="${ex}" cy="${pin(i)}" r="4.5" fill="${PAL[(nW + oi) % PAL.length]}"/>`); });
                    [[x + 10, 'محرك 1'], [EDGE - 80, 'محرك 2']].filter(q => ixM.n !== 1 || q[1] !== 'محرك 2').forEach(([mx, t]) => {
                        s += G(t, 'محرك تروس DC|يتصل بمخرجين من L293D', `<rect x="${mx}" y="${top}" width="70" height="52" rx="10" style="fill:var(--bg-card)" stroke="${d.c}" stroke-width="2"/><circle cx="${mx + 35}" cy="${top + 26}" r="15" fill="none" stroke="${d.c}" stroke-width="2"/>`) + T(mx + 35, top + 31, 'M', 'middle', 'font-weight="800" font-size="14"') + T(mx + 35, top + 66, t, 'middle', 'font-weight="700"');
                    });
                }
            });
            return `<div class="ix-legend">الأحمر 5V • الرمادي GND • البرتقالي بطارية المحركات • لكل سلك إشارة لونه الخاص واسمه مكتوب عليه، والمسارات مرتّبة لتقليل التقاطع. مرّر الماوس على أي سلك.</div><div style="overflow-x:auto"><svg class="ix-svg" viewBox="0 0 ${W} ${H}" style="width:100%;min-width:${W}px;height:auto;direction:ltr;font-family:'Segoe UI',system-ui,sans-serif">${s}</svg></div>`;
        }

        // ---- التلميحات ----
        const tip = () => document.getElementById('ix-tip');
        const showTip = e => {
            const g = e.target.closest ? e.target.closest('.ix-w') : null, t = tip();
            if (!g) { t.style.display = 'none'; return; }
            t.innerHTML = '<b>' + g.dataset.t + '</b><br>' + g.dataset.d.split('|').join('<br>');
            t.style.display = 'block';
            const w = t.offsetWidth, h = t.offsetHeight; let x = e.clientX + 14, y = e.clientY + 14;
            if (x + w > innerWidth - 8) x = e.clientX - w - 14; if (y + h > innerHeight - 8) y = e.clientY - h - 14;
            t.style.left = Math.max(8, x) + 'px'; t.style.top = Math.max(8, y) + 'px';
        };
        ['ix-view', 'ix-build-view'].forEach(id => { const v = document.getElementById(id); ['mousemove', 'click'].forEach(ev => v.addEventListener(ev, showTip)); v.addEventListener('mouseleave', () => tip().style.display = 'none'); });

        // ---- الزر الأول: رسم الوحدة ----
        let open1 = false, openB = false; const B = { sel: {}, qty: {}, proj: null };
        window.ixToggle = () => { open1 = !open1; draw1(); };
        function draw1() {
            const v = document.getElementById('ix-view'), b = document.getElementById('ix-btn'), pp = projParts(currentProject);
            v.style.display = open1 && pp ? 'block' : 'none';
            b.textContent = open1 ? '🙈 إخفاء الرسم البياني التفاعلي' : '📈 رسم بياني تفاعلي لهذه الوحدة';
            if (open1 && pp) v.innerHTML = svgCircuit(pp.ids, alloc(pp.ids, pp.map));
        }
        // ---- الزر السفلي: بناء الدائرة ----
        window.ixBuildToggle = () => { openB = !openB; drawB(); };
        let full = null, fz = 1;
        function bHtml(o) {
            if (B.proj !== currentProject) { B.proj = currentProject; B.sel = {}; B.qty = {}; (projParts(currentProject) || { ids: [] }).ids.forEach(i => { const [b, k] = i.split('#'); B.sel[b] = true; if (k) B.qty[b] = Math.max(B.qty[b] || 1, +k); }); }
            const base = Object.keys(DEV).filter(i => !i.includes('#') && B.sel[i]), ids = expand(base, id => B.qty[id] || 1), pp = projParts(currentProject);
            const mp = ids.length ? alloc(ids, pp ? pp.map : {}) : {}, miss = ids.reduce((n, id) => n + DEV[id].pins.filter(q => ['d', 'pwm', 'a'].includes(q[1]) && !mp[id + '.' + q[0]] && !(((id === 'l293d' && ixM.n === 1) || DEV[id].half) && ['ENB', 'IN3', 'IN4'].includes(q[0])) && !(/^sr595#/.test(id) && ['SER', 'SRCLK', 'RCLK'].includes(q[0]))).length, 0);
            const warn = miss ? `<div style="color:#b45309;font-size:.85rem;margin:6px 0">⚠️ منافذ الأردوينو أونو ما بتكفي: ${miss} طرف بدون منفذ (الأونو فيه 18 منفذ رقمي/تماثلي صالح). اخفض العدد أو استخدم شيفت ريجستر / لوحة Mega.</div>` : '';
            const qs = Object.entries(DEV).filter(([id]) => !id.includes('#') && B.sel[id]).map(([id, d]) => `<label style="display:flex;align-items:center;gap:4px;font-size:.8rem;border:1px solid var(--border);border-radius:8px;padding:3px 8px">${d.i} ${esc(d.a)} × ${qStep(B.qty[id] || 1, `ixQty('${id}',${(B.qty[id] || 1) - 1})`, `ixQty('${id}',${(B.qty[id] || 1) + 1})`, `ixQty('${id}',this.value)`)}</label>`).join('');
            const chips = Object.entries(DEV).filter(([id]) => !id.includes('#')).map(([id, d]) => `<button class="ix-chip" onclick="ixPick('${id}')" style="${B.sel[id] ? `border-color:${d.c};background:${d.c}22` : ''}">${d.i}<br>${esc(d.a)}</button>`).join('');
            return `<div style="font-size:.85rem;color:var(--text-muted);margin-bottom:8px">اضغط على القطعة (أو عدة قطع) فتُرسم الدائرة كاملة مع الأردوينو والتغذية والتوصيلات:</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(105px,1fr));gap:6px;margin-bottom:10px">${chips}</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px"><span style="font-size:.8rem;color:var(--text-muted)">عدد كل قطعة:</span>${qs}</div>` +
                (ids.length ? warn + svgCircuit(ids, mp, o) : '<div style="color:var(--text-muted)">اختر قطعة واحدة على الأقل.</div>');
        }
        window.ixQty = (id, v) => { B.qty[id] = Math.max(1, parseInt(v) || 1); drawB(); if (full === 'b') drawFull(); };
        window.ixPick = id => { B.sel[id] = !B.sel[id]; drawB(); if (full === 'b') drawFull(); };
        function drawB() {
            const v = document.getElementById('ix-build-view'), b = document.getElementById('ix-build-btn');
            v.style.display = openB ? 'block' : 'none';
            b.textContent = openB ? '🙈 إخفاء بناء الدائرة' : '🔌 بناء دائرة كهربائية كاملة';
            if (openB) v.innerHTML = bHtml();
        }
        // ---- ملء الشاشة ----
        const ov = document.createElement('div'); ov.id = 'ix-full';
        ov.style.cssText = 'display:none;position:fixed;inset:0;z-index:8000;background:var(--bg-main);color:var(--text-main);flex-direction:column;padding:10px 14px;direction:rtl';
        ov.innerHTML = `<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px"><b id="ix-full-title" style="flex:1;min-width:160px"></b><button class="diagram-btn" onclick="ixZoom(-1)">➖ تصغير</button><button class="diagram-btn" onclick="ixZoom(0)">⤢ ملاءمة الشاشة</button><button class="diagram-btn" onclick="ixZoom(1)">➕ تكبير</button><button class="diagram-btn" onclick="ixFull(null)">✖ إغلاق (Esc)</button></div><div id="ix-full-body" style="flex:1;min-height:0;display:flex;flex-direction:column"></div>`;
        document.body.appendChild(ov);
        ['mousemove', 'click'].forEach(ev => ov.addEventListener(ev, showTip)); ov.addEventListener('mouseleave', () => tip().style.display = 'none');
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && full) ixFull(null); });
        window.ixFull = m => { full = m; fz = 1; ov.style.display = m ? 'flex' : 'none'; document.body.style.overflow = m ? 'hidden' : ''; tip().style.display = 'none'; if (m) drawFull(); };
        window.ixZoom = d => { fz = d === 0 ? 1 : Math.min(4, Math.max(1, fz + d * 0.5)); drawFull(); };
        function drawFull() {
            if (!full) return;
            let html = '', title = '';
            const bd = document.getElementById('ix-full-body'), A = Math.max(0.8, (bd.clientWidth || innerWidth - 28) / Math.max(300, (bd.clientHeight || innerHeight - 90) - (full === 'b' ? 190 : 40)));
            if (full === '1') { const pp = projParts(currentProject); html = pp ? svgCircuit(pp.ids, alloc(pp.ids, pp.map), { full: true, aspect: A }) : ''; title = '📈 ' + projectDatabase[currentProject].title; }
            else { html = bHtml({ full: true, aspect: A }); title = '🔌 بناء دائرة كهربائية كاملة'; }
            html = html.replace('<div style="overflow-x:auto">', `<div style="flex:1;min-height:0;position:relative;overflow:${fz === 1 ? 'hidden' : 'auto'}">`)
                .replace(/width:100%;min-width:\d+px;height:auto/, fz === 1 ? 'position:absolute;left:0;top:0;width:100%;height:100%' : `width:${fz * 100}%;height:auto`);
            document.getElementById('ix-full-title').textContent = title + (fz > 1 ? '  (×' + fz + ')' : '');
            document.getElementById('ix-full-body').innerHTML = html;
        }
        // ---- ربط مع الصفحة الأصلية دون تعديلها ----
        function update() {
            const pp = projParts(currentProject), card = document.getElementById('ix-card'), bc = document.getElementById('ix-build-card');
            card.style.display = pp && (wireCount(pp.ids) > 3 || ['irobs', 'ir-remote'].includes(currentProject)) && currentProject !== 'circuit' ? 'block' : 'none';
            bc.style.display = 'none';
            if (open1) draw1(); if (openB) drawB();
        }

        // ===== خيار عدد المحركات + أول منفذ (الباقي بالترتيب) =====
        (function () {
            const MP = ['3', '5', '6', '9', '10', '11'], ORDER = ['ena', 'in1', 'in2', 'enb', 'in3', 'in4'], NAMES = ['ENA', 'IN1', 'IN2', 'ENB', 'IN3', 'IN4'];
            const isRobot = id => id === 'ir-remote' ? stateMemory['ir-remote'].mode === 'robot' : id === 'irobs' ? stateMemory.irobs.drive && stateMemory.irobs.drive !== 'off' : true;
            const others = () => { const m = stateMemory, p = currentProject, o = []; if (p === 'gear-ultra') o.push(m['gear-ultra'].trig, m['gear-ultra'].echo); if (p === 'ir-remote') o.push(m['ir-remote'].pin); if (p === 'irobs') o.push(m.irobs.pin, m.irobs.led); return o.map(String); };
            const timer = () => currentProject === 'ir-remote' ? ['3', '11'] : [];
            const cnt = () => ixM.n === 1 ? 3 : 6;
            function check(st) {
                const iss = [], used = others();
                if (st + cnt() - 1 > 13) iss.push('المنافذ تتجاوز D13');
                [0, 3].filter(o => o < cnt()).forEach(o => { const q = String(st + o); if (!MP.includes(q)) iss.push(NAMES[o] + ' على D' + q + ' وهو ليس منفذ PWM (~)'); else if (timer().includes(q)) iss.push(NAMES[o] + ' على D' + q + ': يتعارض مع مكتبة IRremote (Timer2)'); });
                for (let i = 0; i < cnt(); i++) if (used.includes(String(st + i))) iss.push('D' + (st + i) + ' مستخدم لقطعة أخرى');
                return iss;
            }
            const auto = () => { for (let st = 2; st <= 13; st++) if (!check(st).length) return st; return 3; };
            const start = () => ixM.start == null ? auto() : ixM.start;
            const SL = { ena: '9', in1: '7', in2: '8', enb: '5', in3: '2', in4: '4' };
            const slOK = () => { const u = others(); return ORDER.slice(0, cnt()).every(k => !u.includes(SL[k]) && !timer().includes(SL[k])); };
            const slActive = () => ixM.mode === 'slides' && slOK();
            function apply() { const r = stateMemory.robot; if (slActive()) { ORDER.forEach(k => r[k] = SL[k]); return; } const st = start(); ORDER.forEach((k, i) => r[k] = String(st + i)); }
            const sum = () => {
                const r = stateMemory.robot, iss = [], u = others();
                const cur = NAMES.slice(0, cnt()).map((n, i) => ({ n, p: r[ORDER[i]] }));
                cur.forEach(({ n, p }) => { if (/^EN/.test(n)) { if (!MP.includes(p)) iss.push(n + ' على D' + p + ' وهو ليس منفذ PWM (~)'); else if (timer().includes(p)) iss.push(n + ' على D' + p + ': يتعارض مع IRremote (Timer2)'); } if (u.includes(p)) iss.push('D' + p + ' مستخدم لقطعة أخرى'); if (+p > 13) iss.push('D' + p + ' خارج المنافذ الرقمية'); });
                const note = ixM.mode === 'slides' && !slOK() ? '<div style="font-size:.78rem;color:#b45309;margin-top:4px">ℹ️ ترتيب السلايدات يتعارض مع قطعة أخرى هنا، فاستُخدم التوزيع المتسلسل.</div>' : '';
                return '<div style="font-size:.78rem;direction:ltr;text-align:left;line-height:1.7">' + cur.map(q => q.n + '=D' + q.p + (/^EN/.test(q.n) ? '~' : '')).join(' · ') + '</div>' + note + (iss.length ? '<div style="font-size:.78rem;color:#b45309;margin-top:4px">⚠️ ' + iss.map(lcdEsc).join('<br>⚠️ ') + '</div>' : '<div style="font-size:.78rem;color:#16a34a;margin-top:4px">✅ التوزيع صالح</div>');
            };
            const sel = 'padding:4px 6px;border-radius:6px;border:1px solid var(--border);background:var(--bg-card);color:var(--text-main)';
            const ctrl = () => `<div class="input-group"><label>🔧 عدد المحركات:</label>${qStep(ixM.n, `ixMot(${ixM.n - 1})`, `ixMot(${ixM.n + 1})`, 'ixMot(this.value)')} <span style="font-size:.78rem;color:var(--text-muted)">(المحركان 1 و2 على السائق الأول، وكل محرك بعدهم على سائق L293D إضافي)</span></div>
                <div class="input-group"><label>📐 توزيع المنافذ:</label><select id="ix-layout" style="${sel}" onchange="ixLayout(this.value)"><option value="slides" ${ixM.mode === 'slides' ? 'selected' : ''}>مثل السلايدات (ENA=9, IN1=7, IN2=8 | ENB=5, IN3=2, IN4=4)</option><option value="seq" ${ixM.mode === 'seq' ? 'selected' : ''}>متسلسل من أول منفذ</option></select></div>
                <div class="input-group"><label>أول منفذ (للتوزيع المتسلسل: ENA ← IN1 ← IN2 ← ENB ← IN3 ← IN4):</label><input type="number" min="2" max="13" value="${start()}" oninput="ixStart(this.value)"></div><div id="ix-motsum">${sum()}</div>`;
            const refresh = () => { const e = document.getElementById('ix-motsum'); if (e) e.innerHTML = sum(); };
            window.ixMot = v => { ixM.n = Math.max(1, parseInt(v) || 1); apply(); document.getElementById('dynamic-inputs').innerHTML = projectDatabase[currentProject].buildControls(); renderProjectCode(); };
            window.ixLayout = v => { ixM.mode = v; apply(); document.getElementById('dynamic-inputs').innerHTML = projectDatabase[currentProject].buildControls(); renderProjectCode(); };
            window.ixStart = v => { v = parseInt(v); ixM.start = isNaN(v) ? null : Math.min(13, Math.max(2, v)); ixM.mode = 'seq'; const l = document.getElementById('ix-layout'); if (l) l.value = 'seq'; apply(); refresh(); renderProjectCode(); };
            const strip = g => { const o = {}; for (const k in g) { let v = g[k]; if (typeof v === 'string') v = v.replace(/^.*\bconst int (ENB|IN3|IN4)\b.*\r?\n?/gm, '').replace(/^.*pinMode\((ENB|IN3|IN4), OUTPUT\);[ \t]*\r?\n?/gm, '').replace(/[ \t]*setMotor\(ENB, IN3, IN4, -?\d\);[ \t]*/g, ' '); o[k] = v; } return o; };
            ['gear', 'gear-ultra', 'robot-move', 'ir-remote', 'irobs'].forEach(id => {
                const pr = projectDatabase[id], b0 = pr.buildControls, g0 = pr.generate, w0 = pr.wiring;
                pr.buildControls = function () {
                    const orig = b0.apply(this, arguments), t = document.createElement('div'); t.innerHTML = orig; let n = 0;
                    t.querySelectorAll('.input-group').forEach(g => { if (/^\s*(ENA|ENB|IN[1-4])\b/.test(g.textContent)) { g.remove(); n++; } });
                    if (!n) return orig; apply(); return ctrl() + t.innerHTML;
                };
                pr.generate = function () { if (isRobot(id)) apply(); const g = g0.apply(this, arguments); return ixM.n === 1 && g ? strip(g) : g; };
                pr.wiring = function () {
                    if (isRobot(id)) apply(); const l = w0.apply(this, arguments);
                    return ixM.n === 1 && Array.isArray(l) ? l.filter(x => !/ENB|IN3|IN4/.test(x)).map(x => /المحرك 1 بين/.test(x) ? '• المحرك بين رجلي 3 (OUT1) و 6 (OUT2).' : x) : l;
                };
            });
            apply();
        })();
        const _r = renderProjectCode;
        renderProjectCode = function () { _r.apply(this, arguments); update(); };
        update();
    })();
    


    /* ===== إضافة: عدد القطع الحر في صفحات القطع الأساسية + 3 و4 محركات في صفحات الروبوت ===== */
    (function () {
        stateMemory['multi'] = { qty: {}, inst: {} };
        const IDS = ['servo', 'ldr', 'gas', 'dht', 'ultra', 'pir', 'buzzer', 'led', 'rgb', 'button'];
        const qty = id => Math.max(1, Math.min(MERGE_MAXQ[id] || 8, parseInt(stateMemory.multi.qty[id]) || 1));
        const part = id => MERGE_PARTS.find(p => p.id === id);
        const up = v => String(v).trim().toUpperCase();
        function st(id, k) {   // إعدادات النسخة k (النسخة 1 = الصفحة نفسها)؛ النسخ الجديدة تأخذ منافذ حرة
            if (k === 1) return stateMemory[id];
            const m = stateMemory.multi, key = id + '#' + k;
            if (!m.inst[key]) {
                const s = Object.assign({}, stateMemory[id]), used = new Set();
                for (let j = 1; j < k; j++) part(id).pins(st(id, j)).forEach(([n, v]) => used.add(up(v)));
                const PWM = ['3', '5', '6', '9', '10', '11'], DIG = ['2', '4', '7', '8', '12', '13', 'A1', 'A2', 'A3', 'A4', 'A5', '3', '5', '6', '9', '10', '11'], ANA = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
                (id === 'ldr' ? [['pin', 2]] : MERGE_FIELDS[id] || []).forEach(([f, t]) => { const free = (t === 2 ? ANA : t === 1 ? PWM : DIG).find(x => !used.has(x)); if (free) { s[f] = free; used.add(free); } });
                m.inst[key] = s;
            }
            return m.inst[key];
        }
        function withSt(id, k, fn) { if (k === 1) return fn(); const real = stateMemory[id]; stateMemory[id] = st(id, k); try { return fn(); } finally { stateMemory[id] = real; } }
        const redraw = () => { document.getElementById('dynamic-inputs').innerHTML = projectDatabase[currentProject].buildControls(); renderProjectCode(); };
        window.pgStep = (id, d) => {
            const m = stateMemory.multi, q = Math.max(1, Math.min(MERGE_MAXQ[id] || 8, qty(id) + d)); m.qty[id] = q;
            Object.keys(m.inst).forEach(key => { const [b, k] = key.split('#'); if (b === id && +k > q) delete m.inst[key]; });
            redraw();
        };
        window.pgPin = (id, k, f, v) => { st(id, k)[f] = v; renderProjectCode(); };
        function controls(id) {
            const q = qty(id), mx = MERGE_MAXQ[id] || 8, W = MERGE_WIRES[id].w;
            let h = `<div class="input-group" style="border-top:1px dashed var(--border);padding-top:10px"><label>🔢 عدد القطع المستخدمة (${part(id).name}):</label><div>${qStep(q, `pgStep('${id}',-1)`, `pgStep('${id}',1)`, `pgStep('${id}',(parseInt(this.value)||1)-${q})`)}</div>${mx <= 1 ? '' : '<div class="reg-hint">كل قطعة إضافية تأخذ منافذ حرة تلقائياً وتقدر تغيّرها هنا.</div>'}</div>`;
            for (let k = 2; k <= q; k++) W.forEach(([f, l]) => { h += `<div class="input-group"><label>القطعة ${k} — ${l}:</label><input type="text" value="${st(id, k)[f]}" oninput="pgPin('${id}',${k},'${f}',this.value)"></div>`; });
            return h;
        }
        IDS.forEach(id => {
            const pr = projectDatabase[id], g0 = pr.generate, b0 = pr.buildControls, w0 = pr.wiring, P = part(id);
            pr.buildControls = function () { return controls(id) + b0.apply(this, arguments); };
            pr.generate = function () {
                const q = qty(id); if (q === 1) return g0.apply(this, arguments);
                const out = { global: [], setup: [], loop: [] }, inc = [];
                for (let k = 1; k <= q; k++) {
                    const g = withSt(id, k, () => g0.apply(this, arguments)), sfx = '_' + id + k, ren = {};
                    if (k > 1) P.names.concat(MERGE_LOCALS[id] || []).forEach(n => ren[n] = n + sfx);
                    const fix = l => Object.keys(ren).reduce((x, n) => x.replace(new RegExp('\\b' + n + '\\b', 'g'), ren[n]), l);
                    ['global', 'setup', 'loop'].forEach(sec => {
                        const lines = ['  // ===== القطعة ' + k + ' =====']; if (sec === 'global') lines[0] = '// ===== القطعة ' + k + ' =====';
                        g[sec].split('\n').forEach(l => {
                            if (/^#include/.test(l.trim())) { if (!inc.includes(l.trim())) inc.push(l.trim()); return; }
                            if (k > 1 && l.trim() === 'Serial.begin(9600);') return;
                            if (!l.trim() && lines.length === 1) return;
                            lines.push(fix(l));
                        });
                        out[sec].push(lines.join('\n'));
                    });
                }
                return { global: (inc.length ? inc.join('\n') + '\n\n' : '') + out.global.join('\n\n'), setup: out.setup.join('\n\n'), loop: out.loop.join('\n\n') };
            };
            pr.wiring = function () {
                const l = w0.apply(this, arguments), q = qty(id), W = MERGE_WIRES[id]; if (q === 1 || !Array.isArray(l)) return l;
                const ex = []; for (let k = 2; k <= q; k++) { const s = st(id, k); ex.push('• القطعة ' + k + ': ' + W.w.map(([f, lab]) => lab + ' ← ' + s[f]).concat(W.pw.map(([a, b]) => a + ' ← ' + b)).join(' ، ') + '.'); }
                return l.concat(ex);
            };
        });
        // ---- أي عدد من المحركات: 1 و2 على السائق الأول، وكل محرك بعدهم على سائق L293D إضافي ----
        const ex = stateMemory.robot.ex = {};
        const nx = () => { const o = []; for (let i = 3; i <= ixM.n; i++) o.push(i); return o; };
        const exOf = i => ex[i] || (ex[i] = (() => {
            const used = new Set(); Object.values(stateMemory.robot).forEach(v => { if (typeof v === 'string') used.add(up(v)); }); Object.values(ex).forEach(o => [o.en, o.a, o.b].forEach(v => used.add(up(v))));
            const pick = pool => { const f = pool.find(x => !used.has(x)) || '?'; used.add(f); return f; }, D = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5', '12', '13', '2', '4', '7', '8'];
            return { en: pick(['10', '6', '11', '3', '9', '5']), a: pick(D), b: pick(D) };
        })());
        const patch = t => {
            const M = nx(); if (typeof t !== 'string' || !M.length) return t;
            t = t.replace(/(const int IN4 = [^\r\n]*)/, '$1' + M.map(i => `\nconst int M${i}_EN = ${exOf(i).en};   // تفعيل المحرك ${i} (سائق إضافي)\nconst int M${i}_A = ${exOf(i).a};\nconst int M${i}_B = ${exOf(i).b};`).join(''));
            t = t.replace(/^([ \t]*)pinMode\(IN4, OUTPUT\);/m, (m, sp) => m + M.map(i => `\n${sp}pinMode(M${i}_EN, OUTPUT); pinMode(M${i}_A, OUTPUT); pinMode(M${i}_B, OUTPUT);`).join(''));
            const side = (par, d) => M.filter(i => i % 2 === par).map(i => ` setMotor(M${i}_EN, M${i}_A, M${i}_B, ${d});`).join('');
            t = t.replace(/setMotor\(ENA, IN1, IN2, (-?\d)\);/g, (m, d) => m + side(1, d));
            return t.replace(/setMotor\(ENB, IN3, IN4, (-?\d)\);/g, (m, d) => m + side(0, d));
        };
        window.pgSt = st; window.pgQtyOf = qty; window.pgExOf = exOf;
        window.pgEx = (i, f, v) => { exOf(i)[f] = v; renderProjectCode(); };
        ['gear', 'gear-ultra', 'robot-move', 'ir-remote', 'irobs'].forEach(id => {
            const pr = projectDatabase[id], g0 = pr.generate, b0 = pr.buildControls, w0 = pr.wiring;
            pr.generate = function () { const g = g0.apply(this, arguments); if (!g || !nx().length) return g; const o = {}; for (const k in g) o[k] = patch(g[k]); return o; };
            pr.buildControls = function () {
                const h = b0.apply(this, arguments); if (!nx().length || !h.includes('ixMot(')) return h;
                return h + nx().map(i => `<div class="input-group" style="border-top:1px dashed var(--border);padding-top:10px"><label>المحرك ${i} (سائق L293D إضافي) — منفذ التفعيل PWM ~ :</label><input type="text" value="${exOf(i).en}" oninput="pgEx(${i},'en',this.value)"></div><div class="input-group"><label>المحرك ${i} — IN الأول:</label><input type="text" value="${exOf(i).a}" oninput="pgEx(${i},'a',this.value)"></div><div class="input-group"><label>المحرك ${i} — IN الثاني:</label><input type="text" value="${exOf(i).b}" oninput="pgEx(${i},'b',this.value)"></div>`).join('');
            };
            pr.wiring = function () {
                const l = w0.apply(this, arguments); if (!Array.isArray(l) || !nx().length) return l;
                return l.concat(nx().map(i => `• المحرك ${i}: على دارة L293D إضافية (VCC1 ← 5V ، VCC2 ← بطارية المحركات ، GND مشترك) — EN=${exOf(i).en} ، IN=${exOf(i).a} و ${exOf(i).b}. المحركات ذات الرقم الفردي جهة اليسار والزوجي جهة اليمين.`));
            };
        });
    })();
    