// The bullet journal in full colour: a bright cover, a wavy colour band on
// every page, and a colour and a picture of its own for each month. The
// pages, their order and their writing space are BulletJournal's; the black
// and white journal is drawn by BulletJournal itself. A function of the base
// class, because bujo.js loads this file before it has defined that class.

const INK = '#1F2440';
const WHITE = '#FFFFFF';
const CREAM = '#FFF8E8';
const YELLOW = '#FFC629';
const CORAL = '#FF6B6B';
const TEAL = '#19B5A5';
const SKY = '#4CB8F5';

/*
 * One look per month. `main` carries white text, so each has a contrast of
 * at least 4.5 to 1 with white (tests/vibrant.test.js); `pop` is the second
 * layer of the band; `tint` and `line` are the page's light fills and rules.
 */
const MONTH_LOOKS = Object.freeze([
    { main: '#1D5FD1', pop: YELLOW, tint: '#E8F0FE', line: '#B5CDF6', picture: 'mascot_welcome' },
    { main: '#C62453', pop: '#FFB3C7', tint: '#FDE8EF', line: '#F3BACC', picture: 'cover_art' },
    { main: '#077471', pop: '#FFD24D', tint: '#E0F5F3', line: '#A5DAD6', picture: 'sprout' },
    { main: '#BB4007', pop: YELLOW, tint: '#FEEEE3', line: '#F6C6A9', picture: 'chinnu_try' },
    { main: '#7138B8', pop: '#5BD1C5', tint: '#F1E9FB', line: '#D3BDEE', picture: 'feature_mindmap' },
    { main: '#1B7A3A', pop: '#FFD24D', tint: '#E5F5E9', line: '#AEDBBB', picture: 'tara_pause' },
    { main: '#3B45C4', pop: CORAL, tint: '#EAEBFC', line: '#BFC3F2', picture: 'mascot_curious' },
    { main: '#C8282D', pop: YELLOW, tint: '#FDE9E9', line: '#F3BBBC', picture: 'feature_write' },
    { main: '#0A72A3', pop: '#FF9F45', tint: '#E3F3FB', line: '#A9D6EA', picture: 'pihu_notice' },
    { main: '#A9278F', pop: YELLOW, tint: '#FBE8F7', line: '#EAB8DF', picture: 'mascot_success' },
    { main: '#9A5700', pop: '#5BD1C5', tint: '#FCF1DF', line: '#EACF9F', picture: 'feature_handwriting' },
    { main: '#0F6B5C', pop: CORAL, tint: '#E1F3EF', line: '#A6D5CB', picture: 'mascot_practice' }
].map((look) => Object.freeze(look)));

const WEEK_COLORS = ['#1D5FD1', '#077471', '#BB4007', '#7138B8', '#C62453', '#1B7A3A', '#C8282D'];
const WEEK_TINTS = ['#E8F0FE', '#E0F5F3', '#FEEEE3', '#F1E9FB', '#FDE8EF', '#E5F5E9', '#FDE9E9'];

const vibrant = (Journal) => class extends Journal {
    /** Colours the pages that follow like month `number` (1 to 12). */
    _look(number) {
        const look = MONTH_LOOKS[(number - 1) % MONTH_LOOKS.length];
        this.look = look;
        this.colors = {
            ...this.colors, ink: INK, accent: look.main, subtle: '#5B6178', line: look.line, faint: look.line, wash: look.tint
        };
        return look;
    }

    applyColors(doc) {
        super.applyColors(doc);
        this._look(1);
    }

    _fill(doc, color) {
        doc.setFillColor(color);
    }

    _pill(doc, x, y, w, h, color, radius = h / 2) {
        this._fill(doc, color);
        doc.roundedRect(x, y, w, h, radius, radius, 'F');
    }

    /** Text in the small label style. */
    _label(doc, L, text, x, y, color, opts = {}) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(opts.size || this._fonts(L).small);
        doc.setTextColor(color);
        doc.text(String(text), x, y, opts.align ? { align: opts.align } : {});
    }

    /** A colour area from the page's top to a wavy edge around y. */
    _wave(doc, L, y, height, color, flip = 1) {
        const step = L.w / 2;
        const c = step * 0.42;
        const a = height * flip;
        this._fill(doc, color);
        doc.lines([
            [L.w, 0],
            [0, y],
            [-c, a, -(step - c), a, -step, 0],
            [-c, -a, -(step - c), -a, -step, 0]
        ], 0, 0, [1, 1], 'F', true);
    }

    /** Two layers of cut paper across the top of the page. */
    _band(doc, L, y) {
        this._wave(doc, L, y + 2.4 * L.s, 4.2 * L.s, this.look.pop, -1);
        this._wave(doc, L, y, 4.2 * L.s, this.look.main, 1);
    }

    /** A picture in a cream circle with a bright rim. */
    _badge(doc, L, id, cx, cy, r) {
        if (!this._hasPicture(id)) return false;
        this._fill(doc, this.look.pop);
        doc.circle(cx, cy, r, 'F');
        this._fill(doc, CREAM);
        doc.circle(cx, cy, r * 0.91, 'F');
        const side = r * 1.42;
        this._picture(doc, id, cx - side / 2, cy - side / 2, side, side, 'middle');
        return true;
    }

    _header(doc, L, kicker, title) {
        const F = this._fonts(L);
        this._band(doc, L, L.margin + 12.5 * L.s);
        this._label(doc, L, String(kicker).toUpperCase(), L.margin, L.margin - 1.5 * L.s, WHITE, { size: F.tiny });
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(F.title * 1.35);
        doc.setTextColor(WHITE);
        doc.text(title, L.margin, L.margin + 6.5 * L.s);
        return L.margin + 21 * L.s;
    }

    /** "date ____" on a white pill in the band. */
    _bandFillIn(doc, L, label, width) {
        const h = 7.5 * L.s;
        const x = L.right - width;
        const y = L.margin - 0.5 * L.s;
        this._pill(doc, x, y, width, h, WHITE);
        this._label(doc, L, label, x + 3.5 * L.s, y + h * 0.64, this.look.main);
    }

    /** A section label on a colour pill. Returns the pill's bottom. */
    _section(doc, L, text, x, y, color) {
        const F = this._fonts(L);
        doc.setFont('helvetica', 'bold');
        const w = this._textWidth(doc, text, F.small) + 6 * L.s;
        this._pill(doc, x, y, w, 5.6 * L.s, color);
        this._label(doc, L, text, x + 3 * L.s, y + 3.85 * L.s, WHITE);
        return y + 5.6 * L.s;
    }

    addCoverPage(doc, paperDimensions, opts = {}) {
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        this._look(1);

        // Layers of cut paper: a deep blue sheet, hills of colour at the foot.
        this._fill(doc, '#173B9C');
        doc.rect(0, 0, L.w, L.h, 'F');
        this._fill(doc, '#1D5FD1');
        doc.circle(L.w * 0.5, L.h * 0.53, L.w * 0.6, 'F');
        this._fill(doc, '#2F7BEA');
        doc.circle(L.w * 0.5, L.h * 0.53, L.w * 0.475, 'F');
        const hills = [['#7138B8', 0.76, 0.05], [CORAL, 0.815, -0.045], [YELLOW, 0.87, 0.04], [TEAL, 0.925, -0.03]];
        hills.forEach(([color, at, lift]) => {
            const half = L.w / 2;
            this._fill(doc, color);
            doc.lines([
                [half * 0.4, -L.h * lift, half * 0.6, -L.h * lift, half, 0],
                [half * 0.4, L.h * lift, half * 0.6, L.h * lift, half, 0],
                [0, L.h * (1 - at)],
                [-L.w, 0]
            ], 0, L.h * at, [1, 1], 'F', true);
        });

        // Confetti: dots of the months' colours, in fixed places.
        [[0.08, 0.05, 1.7, YELLOW], [0.2, 0.09, 1, CORAL], [0.9, 0.06, 1.9, CORAL], [0.8, 0.1, 1.1, TEAL],
            [0.06, 0.3, 1.3, TEAL], [0.94, 0.27, 1.4, YELLOW], [0.1, 0.44, 1.1, SKY], [0.92, 0.45, 1.1, WHITE],
            [0.07, 0.62, 1.6, CORAL], [0.93, 0.64, 1.7, TEAL], [0.33, 0.045, 0.9, WHITE], [0.67, 0.045, 0.9, SKY]
        ].forEach(([x, y, r, color]) => {
            this._fill(doc, color);
            doc.circle(L.w * x, L.h * y, r * L.s, 'F');
        });

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(F.display * 1.35);
        doc.setTextColor(WHITE);
        doc.text(this.title, L.centerX, L.h * 0.15, { align: 'center', maxWidth: L.contentW });
        if (this.year) {
            doc.setFontSize(F.display * 1.5);
            doc.setTextColor(YELLOW);
            doc.text(String(this.year), L.centerX, L.h * 0.225, { align: 'center' });
        } else {
            this._label(doc, L, 'YEAR', L.centerX - 15 * L.s, L.h * 0.21, YELLOW, { size: F.heading, align: 'right' });
            this._pill(doc, L.centerX - 11 * L.s, L.h * 0.21 - 6.5 * L.s, 38 * L.s, 9.5 * L.s, WHITE);
        }

        const pictures = (opts.pictures || []).filter((id) => this._hasPicture(id));
        const r = L.w * 0.335;
        this._fill(doc, YELLOW);
        doc.circle(L.centerX, L.h * 0.5, r, 'F');
        this._fill(doc, CREAM);
        doc.circle(L.centerX, L.h * 0.5, r * 0.94, 'F');
        if (pictures.length) {
            const side = r * 1.28;
            this._picture(doc, pictures[0], L.centerX - side / 2, L.h * 0.5 - side / 2, side, side, 'middle');
        }

        // The name on a white ribbon; a blank one to write on without it.
        const ribbonW = L.w * 0.66;
        const ribbonH = 15 * L.s;
        const ribbonY = L.h * 0.755;
        this._pill(doc, L.centerX - ribbonW / 2, ribbonY, ribbonW, ribbonH, WHITE);
        if (this.owner) this._ownerName(doc, L, ribbonY + ribbonH * 0.65, ribbonW - 14 * L.s);
        else this._label(doc, L, 'This journal belongs to', L.centerX - ribbonW / 2 + 7 * L.s, ribbonY + ribbonH * 0.6, '#5B6178');

        if (this.footerText) {
            const w = this._textWidth(doc, this.footerText, F.small) + 10 * L.s;
            this._pill(doc, L.centerX - w / 2, L.h * 0.955 - 4.6 * L.s, w, 7 * L.s, WHITE);
            this._label(doc, L, this.footerText, L.centerX, L.h * 0.955, '#077471', { align: 'center' });
        }
    }

    addIndexPage(doc, paperDimensions) {
        this._look(1);
        this._newPage(doc);
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        const top = this._header(doc, L, 'Contents', 'Index');
        const entries = this._indexEntries();
        const gutter = 6 * L.s;
        const colW = (L.contentW - gutter) / 2;
        const rowH = Math.max(4, 8.2 * L.s);
        const perCol = Math.max(1, Math.floor((L.bottom - top - rowH) / rowH));
        const front = ['#7138B8', '#BB4007', '#C62453', '#077471'];
        for (let r = 0; r < perCol * 2; r++) {
            const x = L.margin + Math.floor(r / perCol) * (colW + gutter);
            const y = top + rowH * (r % perCol);
            const entry = entries[r];
            if (!entry) {
                this._rule(doc, L, x, x + colW, y + rowH * 0.85);
                continue;
            }
            const month = r - front.length;
            const color = month < 0 ? front[r] : MONTH_LOOKS[month].main;
            this._pill(doc, x, y, colW, rowH * 0.85, month < 0 ? '#F3F4FA' : MONTH_LOOKS[month].tint, 2 * L.s);
            this._pill(doc, x, y, 11 * L.s, rowH * 0.85, color, 2 * L.s);
            this._label(doc, L, entry.page, x + 5.5 * L.s, y + rowH * 0.56, WHITE, { align: 'center' });
            this._label(doc, L, entry.label, x + 14 * L.s, y + rowH * 0.57, INK, { size: F.body });
        }
        this._footer(doc, L, 'Index');
    }

    addUndatedCalendarPages(doc, paperDimensions) {
        const L = this._layout(paperDimensions || this._paper);
        this._look(5);
        this._newPage(doc);
        const top = this._header(doc, L, 'Plan Ahead', 'Future Log');
        const text = this.year
            ? `Big things to remember in ${this.year}. Copy each one to its month on the pages that follow.`
            : 'Big things to remember this year. Copy each one to its month on the pages that follow.';
        this._label(doc, L, text, L.margin, top + 3 * L.s, INK, { size: this._fonts(L).body });
        const names = ['Birthdays', 'Holidays & Festivals', 'Exams & Deadlines', 'Trips', 'Savings & Bills', 'Dreams'];
        const boxTop = top + 8 * L.s;
        const gap = 4 * L.s;
        const boxH = (L.bottom - boxTop - gap * 2) / 3;
        names.forEach((name, n) => this._dayBox(doc, L, name, n, boxTop, (L.contentW - gap) / 2, boxH, gap));
        this._look(5);
        this._footer(doc, L, 'Future Log');
        for (let month = 1; month <= 12; month++) {
            this._newPage(doc);
            this._monthCalendarPage(doc, L, month);
        }
    }

    /** One of a page's two columns of colour boxes with a name and writing rules. */
    _dayBox(doc, L, name, n, top, boxW, boxH, gap, goals = false) {
        const x = L.margin + (n % 2) * (boxW + gap);
        const y = top + Math.floor(n / 2) * (boxH + gap);
        this._pill(doc, x, y, boxW, boxH, goals ? '#FFF6DC' : WEEK_TINTS[n], 2.5 * L.s);
        this._pill(doc, x, y, boxW, 7.5 * L.s, goals ? YELLOW : WEEK_COLORS[n], 2.5 * L.s);
        this._label(doc, L, name, x + 3.5 * L.s, y + 5.2 * L.s, goals ? INK : WHITE, { size: this._fonts(L).body });
        const step = 5.6 * L.s;
        const rows = Math.max(0, Math.floor((boxH - 9.5 * L.s) / step));
        for (let r = 1; r <= rows; r++) {
            const ry = y + 7.5 * L.s + r * step;
            if (goals) this._checkboxRow(doc, L, x + 3.5 * L.s, x + boxW - 3.5 * L.s, ry);
            else this._rule(doc, L, x + 3.5 * L.s, x + boxW - 3.5 * L.s, ry);
        }
    }

    _monthCalendarPage(doc, L, month) {
        const look = this._look(month);
        const F = this._fonts(L);
        const top = this._header(doc, L, `Future Log · ${month} of 12`, this._monthTitle(month));
        const r = 14.5 * L.s;
        const badge = this._badge(doc, L, look.picture, L.right - r, L.margin + 10.6 * L.s, r);
        if (!this.year) {
            // Room for the month's name, clear of the picture.
            const w = 44 * L.s;
            this._pill(doc, L.right - (badge ? 2 * r + 4 * L.s : 0) - w, L.margin - 0.5 * L.s, w, 7.5 * L.s, WHITE);
        }

        const gridTop = top + 14 * L.s;
        const cellW = L.contentW / 7;
        const days = this.year ? this._monthDays(month) : null;
        const weeks = days ? Math.ceil((days.first + days.count) / 7) : 6;
        const cellH = Math.min((L.contentH * 0.56) / weeks, cellW * 1.15);
        const gridH = cellH * weeks;
        const gap = 0.7 * L.s;
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((day, d) => {
            const x = L.margin + d * cellW;
            this._pill(doc, x + gap, gridTop - 8 * L.s, cellW - gap * 2, 6.6 * L.s, d > 4 ? look.pop : look.main);
            this._label(doc, L, day, x + cellW / 2, gridTop - 3.6 * L.s, d > 4 ? INK : WHITE, { align: 'center' });
        });
        for (let cell = 0; cell < weeks * 7; cell++) {
            const day = days ? cell - days.first + 1 : 0;
            const used = !days || (day >= 1 && day <= days.count);
            const x = L.margin + (cell % 7) * cellW + gap;
            const y = gridTop + Math.floor(cell / 7) * cellH + gap;
            const w = cellW - gap * 2;
            const h = cellH - gap * 2;
            // Days to write in are white with a colour edge, weekends tinted;
            // the cells outside the month are left as plain tint.
            this._fill(doc, used && cell % 7 < 5 ? WHITE : look.tint);
            this._setStroke(doc, used ? look.line : look.tint, 0.35 * L.s);
            doc.roundedRect(x, y, w, h, 1.6 * L.s, 1.6 * L.s, 'FD');
            if (days && used) {
                this._label(doc, L, day, x + 1.8 * L.s, y + 4.3 * L.s, look.main, { size: F.body });
            } else if (!days) {
                this._setStroke(doc, look.main, 0.3 * L.s);
                doc.circle(x + 3.3 * L.s, y + 3.3 * L.s, 2 * L.s, 'S');
            }
        }

        const notesTop = gridTop + gridH + 4 * L.s;
        const from = this._section(doc, L, 'Notes', L.margin, notesTop, look.main);
        const rows = Math.max(0, Math.floor((L.bottom - from - 1 * L.s) / L.rowH));
        this._rules(doc, L, L.margin, L.right, from, rows);
        this._footer(doc, L, this._monthTitle(month));
    }

    addTopMilestonesPage(doc, paperDimensions) {
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        const rows = (title, count, cols, picture) => {
            this._look(4);
            this._newPage(doc);
            const top = this._header(doc, L, 'Milestones', title) + (picture ? 8 * L.s : 0);
            const r = 14.5 * L.s;
            if (picture) this._badge(doc, L, picture, L.right - r, L.margin + 10.6 * L.s, r);
            const gutter = 6 * L.s;
            const colW = (L.contentW - gutter * (cols - 1)) / cols;
            const perCol = count / cols;
            const rowH = (L.bottom - top) / perCol;
            for (let n = 0; n < count; n++) {
                const look = MONTH_LOOKS[n % 10];
                const x = L.margin + Math.floor(n / perCol) * (colW + gutter);
                const y = top + (n % perCol) * rowH;
                const h = rowH - 2.6 * L.s;
                this._pill(doc, x, y, colW, h, look.tint, 2.5 * L.s);
                const dot = Math.min(h * 0.36, 5.5 * L.s);
                this._fill(doc, look.main);
                doc.circle(x + dot + 2.5 * L.s, y + h / 2, dot, 'F');
                const size = cols > 1 ? F.body : F.title;
                this._label(doc, L, n + 1, x + dot + 2.5 * L.s, y + h / 2 + size * 0.125, WHITE, { size, align: 'center' });
                this.colors = { ...this.colors, line: look.line, subtle: look.main };
                this._checkboxRow(doc, L, x + dot * 2 + 6 * L.s, x + colW - 3 * L.s, y + h * 0.5 + L.box / 2);
            }
            this._look(4);
            this._footer(doc, L, 'Milestones');
        };
        rows('Top 30 Milestones', 30, 2);
        rows('Top 10 Yearly Milestones', 10, 1, 'mascot_success');
    }

    addHelicopterOverviewPage(doc, paperDimensions) {
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        this._look(3);
        this._newPage(doc);
        const top = this._header(doc, L, 'Helicopter View', this.year ? `${this.year} at a Glance` : 'Year at a Glance');
        const gap = 4 * L.s;
        const boxW = (L.contentW - gap * 2) / 3;
        const boxH = (L.bottom - top - gap * 3) / 4;
        for (let m = 0; m < 12; m++) {
            const look = this._look(m + 1);
            const x = L.margin + (m % 3) * (boxW + gap);
            const y = top + Math.floor(m / 3) * (boxH + gap);
            this._fill(doc, look.tint);
            doc.roundedRect(x, y, boxW, boxH, 2 * L.s, 2 * L.s, 'F');
            this._pill(doc, x, y, boxW, 7 * L.s, look.main, 2 * L.s);
            this._label(doc, L, this.year ? this._monthTitle(m + 1).replace(/ \d+$/, '') : m + 1, x + 3 * L.s, y + 4.9 * L.s, WHITE, { size: F.body });
            let from = y + 7 * L.s;
            if (this.year) {
                this._miniDays(doc, L, m + 1, x + 1.5 * L.s, from, boxW - 3 * L.s);
                from += 24.5 * L.s;
            } else {
                this._pill(doc, x + 11 * L.s, y + 1.1 * L.s, boxW - 13 * L.s, 4.8 * L.s, WHITE);
            }
            const rows = Math.max(0, Math.floor((y + boxH - from - 1.5 * L.s) / (5 * L.s)));
            this._rules(doc, L, x + 2.5 * L.s, x + boxW - 2.5 * L.s, from, rows, 5 * L.s);
        }
        this._look(3);
        this._footer(doc, L, 'Year at a Glance');
    }

    _miniDays(doc, L, month, x, y, width) {
        const F = this._fonts(L);
        const { first, count } = this._monthDays(month);
        const step = 3.35 * L.s;
        const at = (cell) => x + (width * ((cell % 7) + 0.5)) / 7;
        ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((d, i) => this._label(doc, L, d, at(i), y + step, this.look.main, { size: F.tiny * 0.9, align: 'center' }));
        for (let day = 1; day <= count; day++) {
            const cell = first + day - 1;
            doc.setFont('helvetica', cell % 7 > 4 ? 'bold' : 'normal');
            doc.setFontSize(F.tiny * 0.92);
            doc.setTextColor(cell % 7 > 4 ? this.look.main : INK);
            doc.text(String(day), at(cell), y + step * (2 + Math.floor(cell / 7)), { align: 'center' });
        }
    }

    /** The month's opening page: its name, its picture and a dot grid. */
    addDottedGridPage(doc, dotSpacing = 5, paperDimensions) {
        if (!(dotSpacing > 0)) throw new Error('Invalid dot spacing');
        const L = this._layout(paperDimensions || this._paper);
        const month = this.currentMonth || 1;
        const look = this._look(month);
        const F = this._fonts(L);
        this._newPage(doc);
        const band = L.margin + 33 * L.s;
        this._band(doc, L, band);
        const r = 21 * L.s;
        const badge = this._badge(doc, L, look.picture, L.right - r, L.margin + 19 * L.s, r);
        this._label(doc, L, 'HELLO', L.margin, L.margin + 5 * L.s, WHITE, { size: F.heading });
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(WHITE);
        const room = L.contentW - (badge ? 2 * r + 5 * L.s : 0);
        const title = this._monthTitle(month);
        const size = F.display * 1.15;
        doc.setFontSize(Math.min(size, (size * room) / this._textWidth(doc, title, size)));
        doc.text(title, L.margin, L.margin + 19 * L.s);

        const top = band + 12 * L.s;
        const nx = Math.max(1, Math.floor(L.contentW / dotSpacing) + 1);
        const ny = Math.max(1, Math.floor((L.bottom - 2 * L.s - top) / dotSpacing) + 1);
        const x0 = L.margin + (L.contentW - (nx - 1) * dotSpacing) / 2;
        this._fill(doc, look.main);
        for (let ix = 0; ix < nx; ix++) {
            for (let iy = 0; iy < ny; iy++) doc.circle(x0 + ix * dotSpacing, top + iy * dotSpacing, 0.24 * L.s, 'F');
        }
        this._footer(doc, L, title);
    }

    addDailyPlanningPage(doc, paperDimensions) {
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        const look = this.look;
        this._newPage(doc);
        const top = this._header(doc, L, 'One Day at a Time', 'Daily Plan');
        this._bandFillIn(doc, L, 'Date', 48 * L.s);

        const notesH = L.contentH * 0.2;
        const bodyBottom = L.bottom - notesH - 6 * L.s;
        const leftW = L.contentW * 0.56;
        const rightX = L.margin + leftW + 5 * L.s;
        const blockH = (bodyBottom - top) / 3;
        [['Morning', '#E99B00', '#FFF6DC'], ['Afternoon', '#BB4007', '#FEEEE3'], ['Evening', '#3B45C4', '#EAEBFC']].forEach(([name, color, tint], b) => {
            const y = top + b * blockH;
            this._pill(doc, L.margin, y, leftW, blockH - 4 * L.s, tint, 2.5 * L.s);
            this._pill(doc, L.margin, y, leftW, 7 * L.s, color, 2.5 * L.s);
            this._label(doc, L, name, L.margin + 3.5 * L.s, y + 4.9 * L.s, b ? WHITE : INK, { size: F.body });
            const rows = Math.max(1, Math.floor((blockH - 13 * L.s) / L.rowH));
            this._rules(doc, L, L.margin + 3.5 * L.s, L.margin + leftW - 3.5 * L.s, y + 7 * L.s, rows);
        });

        let y = this._section(doc, L, 'Top Priorities', rightX, top, '#C62453');
        for (let n = 1; n <= 3; n++) {
            y += L.rowH;
            this._fill(doc, MONTH_LOOKS[n].main);
            doc.circle(rightX + 2.4 * L.s, y - 1.6 * L.s, 2.4 * L.s, 'F');
            this._label(doc, L, n, rightX + 2.4 * L.s, y - 0.7 * L.s, WHITE, { align: 'center' });
            this._rule(doc, L, rightX + 7 * L.s, L.right, y);
        }
        y = this._section(doc, L, 'To-Do', rightX, y + 5 * L.s, '#077471');
        const todo = Math.max(1, Math.floor((bodyBottom - 4 * L.s - y) / L.rowH));
        for (let n = 1; n <= todo; n++) this._checkboxRow(doc, L, rightX, L.right, y + n * L.rowH);

        const notesTop = bodyBottom + 1 * L.s;
        const from = this._section(doc, L, 'Notes', L.margin, notesTop, look.main);
        this._fill(doc, look.main);
        for (let x = L.margin + 2.5 * L.s; x <= L.right; x += 5 * L.s) {
            for (let dy = from + 4 * L.s; dy <= L.bottom - 1 * L.s; dy += 5 * L.s) doc.circle(x, dy, 0.22 * L.s, 'F');
        }
        this._footer(doc, L, 'Daily Plan');
    }

    addWeeklyOverviewPage(doc, paperDimensions) {
        if (!paperDimensions) throw new Error('Invalid paper dimensions');
        const L = this._layout(paperDimensions);
        this._newPage(doc);
        const top = this._header(doc, L, 'Seven Days', 'Weekly Overview');
        this._bandFillIn(doc, L, 'Week of', 48 * L.s);
        const gap = 4 * L.s;
        const boxW = (L.contentW - gap) / 2;
        const boxH = (L.bottom - top - gap * 3) / 4;
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Goals & Habits']
            .forEach((name, d) => this._dayBox(doc, L, name, d, top, boxW, boxH, gap, d === 7));
        this._footer(doc, L, 'Weekly Overview');
    }

    addFlexibleTrackingPage(doc, paperDimensions, opts = {}) {
        if (!paperDimensions) throw new Error('Invalid paper dimensions');
        const L = this._layout(paperDimensions);
        const F = this._fonts(L);
        this._newPage(doc);
        const month = this.currentMonth;
        const top = this._header(doc, L, opts.kicker || 'Small Steps, Every Day', 'Habit Tracker');
        const days = this.year && month ? this._monthDays(month).count : 31;
        const nameW = L.contentW * 0.26;
        const gridX = L.margin + nameW;
        const cellW = (L.right - gridX) / 31;
        const rows = 8;
        const cellH = Math.min(Math.max(3, 8 * L.s), (L.contentH * 0.5) / rows);
        const gridTop = top + 5 * L.s;
        const every = cellW >= 2.4 ? 1 : 5;
        for (let d = 1; d <= days; d++) {
            if (d === 1 || d % every === 0) {
                this._label(doc, L, d, gridX + (d - 0.5) * cellW, gridTop - 1.4 * L.s, this.look.main, { size: Math.max(3.5, F.tiny * 0.85), align: 'center' });
            }
        }
        this._label(doc, L, 'Habit', L.margin, gridTop - 1.4 * L.s, this.look.main);
        // One colour a row, and a circle to fill in for every day.
        for (let r = 0; r < rows; r++) {
            const y = gridTop + r * cellH;
            const color = MONTH_LOOKS[r].main;
            this._pill(doc, L.margin, y + 0.4 * L.s, L.contentW, cellH - 0.8 * L.s, MONTH_LOOKS[r].tint, 1.6 * L.s);
            this._pill(doc, L.margin, y + 0.4 * L.s, 2.2 * L.s, cellH - 0.8 * L.s, color, 1.1 * L.s);
            this._setStroke(doc, color, 0.28 * L.s);
            this._fill(doc, WHITE);
            for (let d = 0; d < days; d++) doc.circle(gridX + (d + 0.5) * cellW, y + cellH / 2, Math.min(cellW, cellH) * 0.4, 'FD');
        }
        let y = this._section(doc, L, 'Goal-Setting', L.margin, gridTop + rows * cellH + 5 * L.s, '#BB4007');
        for (let n = 0; n < 4; n++) {
            y += L.rowH;
            this._checkboxRow(doc, L, L.margin, L.right, y);
        }
        y = this._section(doc, L, 'Flexible Tracking', L.margin, y + 5 * L.s, '#7138B8');
        this._rules(doc, L, L.margin, L.right, y, Math.max(0, Math.floor((L.bottom - y - 1 * L.s) / L.rowH)));
        this._footer(doc, L, 'Habit Tracker');
    }
};

export { vibrant, MONTH_LOOKS };
