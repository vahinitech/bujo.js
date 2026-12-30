// The journals for adults in colour: a mosaic of geometric tiles on the
// cover, a colour and a tile of its own for each month, and book-style
// titles. No characters: those belong to the children's journals. The tiles
// are drawn as shapes, so they print sharp at any size and add little to the
// file. The black and white journals are drawn by BulletJournal itself. A
// function of the base class, because bujo.js loads this file before it has
// defined that class.

const INK = '#1C2233';
const WHITE = '#FFFFFF';
const PAPER = '#FBF5E9';
const GREY = '#565D70';
const GOLD = '#F2B134';
const K = 0.5523; // Bezier handle of a quarter circle

/*
 * One look per month. `main` carries white text, so each has a contrast of
 * at least 4.5 to 1 with white (tests/mosaic.test.js); `pop` and `third` go
 * with it in the tiles; `tint` and `line` are the page's light fills and
 * rules.
 */
const MONTH_LOOKS = Object.freeze([
    { main: '#27398F', pop: GOLD, third: '#E8623D', tint: '#ECEEF9', line: '#BAC1E3', tile: 'quarter' },
    { main: '#A8234E', pop: '#F6B8A6', third: GOLD, tint: '#FBEBEF', line: '#E8BBC8', tile: 'petal' },
    { main: '#0B6B6B', pop: '#F4C95D', third: '#E8623D', tint: '#E5F3F1', line: '#ABD3CF', tile: 'arch' },
    { main: '#B3420F', pop: '#F7C873', third: '#1F5A7A', tint: '#FCEEE5', line: '#EDC4AB', tile: 'triangle' },
    { main: '#66307F', pop: '#F29E7D', third: '#F4C95D', tint: '#F3ECF7', line: '#D2BBDD', tile: 'flower' },
    { main: '#2C6A3F', pop: '#F4C95D', third: '#A9CF8E', tint: '#EAF4EB', line: '#B6D5BB', tile: 'leaves' },
    { main: '#11609A', pop: '#8FD3E0', third: '#F7C873', tint: '#E6F1F9', line: '#B0D0E7', tile: 'wave' },
    { main: '#B12A25', pop: GOLD, third: '#F6B8A6', tint: '#FCEBE9', line: '#EDBCB8', tile: 'sun' },
    { main: '#0A6680', pop: '#F29E7D', third: '#F4E3B5', tint: '#E4F1F5', line: '#ABD0DB', tile: 'halves' },
    { main: '#93296F', pop: '#F7C873', third: '#EFA0B8', tint: '#F9EAF4', line: '#E1B8D2', tile: 'diamond' },
    { main: '#855400', pop: '#F4C95D', third: '#0B6B6B', tint: '#FAF1DF', line: '#E2CB9C', tile: 'bars' },
    { main: '#14594A', pop: '#E8623D', third: GOLD, tint: '#E6F2EE', line: '#AED0C6', tile: 'star' }
].map((look) => Object.freeze(look)));

/** Each journal's cover: its look and the months whose tiles it mixes. */
const COVERS = Object.freeze({
    'bullet-journal': { look: 1, tiles: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] },
    'habit-tracker': { look: 6, tiles: [6, 3, 12, 11] },
    'teacher-planner': { look: 5, tiles: [5, 10, 2, 9] },
    'advocate-case-diary': { look: 1, tiles: [1, 8, 9, 11] }
});

/**
 * The twelve tiles, in a square from 0 to 1. `p` draws there: p.path takes
 * a start and segments, [x, y] for a line and six numbers for a curve.
 */
const quarter = (p, r, color) => p.path([0, 0], [[r, 0], [r, r * K, r * K, r, 0, r]], color);
const petal = (p, x, y, s, color, flip = false) => {
    const at = (u, v) => [x + s * (flip ? 1 - u : u), y + s * v];
    p.path(at(0, 0), [
        [...at(K, 0), ...at(1, 1 - K), ...at(1, 1)],
        [...at(1 - K, 1), ...at(0, K), ...at(0, 0)]
    ], color);
};
/** Half a disc standing on y, or hanging from it. */
const half = (p, cx, y, r, color, up = true) => {
    const d = up ? -1 : 1;
    p.path([cx - r, y], [
        [cx - r, y + d * r * K, cx - r * K, y + d * r, cx, y + d * r],
        [cx + r * K, y + d * r, cx + r, y + d * r * K, cx + r, y]
    ], color);
};
const TILES = {
    quarter: (p, b, c) => {
        quarter(p, 1, b);
        quarter(p, 0.5, c);
    },
    petal: (p, b, c) => {
        petal(p, 0, 0, 1, b);
        p.circle(0.82, 0.18, 0.1, c);
        p.circle(0.18, 0.82, 0.1, c);
    },
    arch: (p, b, c, bg) => [[0.5, b], [0.34, bg], [0.2, c]].forEach(([r, color]) => {
        half(p, 0.5, 0.5, r, color);
        p.path([0.5 - r, 0.49], [[0.5 + r, 0.49], [0.5 + r, 1], [0.5 - r, 1]], color);
    }),
    triangle: (p, b, c) => {
        p.path([0, 0], [[1, 1], [0, 1]], b);
        p.path([0.5, 0], [[1, 0], [1, 0.5]], c);
    },
    flower: (p, b, c) => {
        petal(p, 0, 0, 0.5, b);
        petal(p, 0.5, 0.5, 0.5, b);
        petal(p, 0.5, 0, 0.5, b, true);
        petal(p, 0, 0.5, 0.5, b, true);
        p.circle(0.5, 0.5, 0.11, c);
    },
    leaves: (p, b, c) => {
        petal(p, 0, 0, 0.5, b);
        petal(p, 0.5, 0, 0.5, c, true);
        petal(p, 0, 0.5, 0.5, c);
        petal(p, 0.5, 0.5, 0.5, b, true);
    },
    wave: (p, b, c, bg) => [0.5, 1].forEach((y) => [[0.5, b], [0.34, bg], [0.18, c]].forEach(([r, color]) => half(p, 0.5, y, r, color))),
    sun: (p, b, c) => {
        for (let n = 0; n < 8; n++) {
            const at = (turn, r) => [0.5 + r * Math.cos(turn), 0.5 + r * Math.sin(turn)];
            const a = (n * Math.PI) / 4;
            p.path(at(a - 0.2, 0.28), [at(a, 0.48), at(a + 0.2, 0.28)], b);
        }
        p.circle(0.5, 0.5, 0.23, c);
    },
    halves: (p, b, c) => {
        half(p, 0.5, 0.5, 0.5, b);
        half(p, 0.5, 0.5, 0.5, c, false);
        p.circle(0.5, 0.5, 0.14, PAPER);
    },
    diamond: (p, b, c, bg) => [[0.5, b], [0.32, bg], [0.17, c]].forEach(([r, color]) => {
        p.path([0.5, 0.5 - r], [[0.5 + r, 0.5], [0.5, 0.5 + r], [0.5 - r, 0.5]], color);
    }),
    bars: (p, b, c) => [[0, 0.75, b], [0.25, 0.5, c], [0.5, 0.25, b]].forEach(([x, y, color]) => {
        p.path([x, y], [[x + 0.25, y], [x + 0.25, 1], [x, 1]], color);
    }),
    star: (p, b, c) => {
        p.path([0.5, 0], [
            [0.5, 0.5 * K, 1 - 0.5 * K, 0.5, 1, 0.5],
            [1 - 0.5 * K, 0.5, 0.5, 1 - 0.5 * K, 0.5, 1],
            [0.5, 1 - 0.5 * K, 0.5 * K, 0.5, 0, 0.5],
            [0.5 * K, 0.5, 0.5, 0.5 * K, 0.5, 0]
        ], b);
        p.circle(0.5, 0.5, 0.12, c);
    }
};

const mosaic = (Journal) => class extends Journal {
    /** The twelve months' looks; another style brings its own. */
    get looks() {
        return MONTH_LOOKS;
    }

    /** Where the cover's panel starts, in sevenths of the sheet. */
    get panelRow() {
        return 2;
    }

    /** The looks of the seven days, no two alike next to each other. */
    get dayLooks() {
        return [0, 2, 3, 4, 1, 5, 7].map((n) => this.looks[n]);
    }

    /** Colours the pages that follow like month `number` (1 to 12). */
    _look(number) {
        const look = this.looks[(number - 1) % this.looks.length];
        this.look = look;
        this.lookNumber = number;
        this.colors = {
            ...this.colors, ink: INK, accent: look.main, subtle: GREY, line: look.line, faint: look.main, wash: look.tint
        };
        return look;
    }

    applyColors(doc) {
        super.applyColors(doc);
        this.cover = COVERS[this.edition] || COVERS['bullet-journal'];
        this._look(this.cover.look);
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

    /** A title in the book face, shrunk to `room`. Returns its size in points. */
    _serif(doc, text, x, y, size, color, room, align) {
        doc.setFont('times', 'bold');
        const width = this._textWidth(doc, text, size);
        const fitted = width > room ? (size * room) / width : size;
        doc.setFontSize(fitted);
        doc.setTextColor(color);
        doc.text(text, x, y, align ? { align } : {});
        return fitted;
    }

    /** Small spaced capitals in any colour. */
    _caps(doc, L, text, x, y, color, align) {
        const before = this.colors;
        this.colors = { ...before, subtle: color };
        this._kicker(doc, L, text, x, y, align);
        this.colors = before;
    }

    /** One tile, w by h, turned `turn` quarters, on `bg` with shapes in `b` and `c`. */
    _tile(doc, name, x, y, w, h, turn, bg, b, c) {
        const to = (u, v) => {
            let [a, z] = [u, v];
            for (let n = 0; n < turn % 4; n++) [a, z] = [1 - z, a];
            return [x + a * w, y + z * h];
        };
        // A hair over the edge, so no white line shows between two tiles.
        this._fill(doc, bg);
        doc.rect(x, y, w + 0.1, h + 0.1, 'F');
        TILES[name]({
            path: (start, segments, color) => {
                this._fill(doc, color);
                const from = to(...start);
                let [px, py] = from;
                const steps = segments.map((segment) => {
                    const step = [];
                    let end;
                    for (let n = 0; n < segment.length; n += 2) {
                        end = to(segment[n], segment[n + 1]);
                        step.push(end[0] - px, end[1] - py);
                    }
                    [px, py] = end;
                    return step;
                });
                doc.lines(steps, from[0], from[1], [1, 1], 'F', true);
            },
            circle: (u, v, r, color) => {
                this._fill(doc, color);
                const [cx, cy] = to(u, v);
                doc.circle(cx, cy, r * Math.min(w, h), 'F');
            }
        }, b, c, bg);
    }

    /** Tiles filling a block. `months` lists the looks they are taken from. */
    _mosaic(doc, x, y, cols, rows, w, h, months, skip = () => false) {
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                if (skip(c, r)) continue;
                const look = this.looks[months[(c + r * (cols + 2)) % months.length] - 1];
                const [bg, b, d] = [
                    [look.main, look.pop, look.third],
                    [look.pop, look.main, PAPER],
                    [PAPER, look.main, look.pop],
                    [look.main, look.third, PAPER]
                ][(c * 3 + r * 2 + Math.floor(r / 2)) % 4];
                // Upright tiles stay upright; the others turn to join up.
                const upright = ['arch', 'wave', 'bars'].includes(look.tile);
                this._tile(doc, look.tile, x + c * w, y + r * h, w, h, upright ? 0 : c + r * 3, bg, b, d);
            }
        }
    }

    /** The art at the right end of the band, `w` by `h` from the top. */
    _headerArt(doc, x, w, h) {
        this._mosaic(doc, x, 0, 3, 2, w / 3, h / 2, [this.lookNumber]);
    }

    /** The art across the top of a month's opening page or a divider. */
    _openingArt(doc, L, h) {
        this._mosaic(doc, 0, 0, 6, Math.round(h / (L.w / 6)), L.w / 6, L.w / 6, [this.lookNumber]);
    }

    _header(doc, L, kicker, title) {
        const F = this._fonts(L);
        const h = L.margin + 14 * L.s;
        this._fill(doc, this.look.main);
        doc.rect(0, 0, L.w, h, 'F');
        const artW = h * 1.5;
        this._headerArt(doc, L.w - artW, artW, h);
        this.bandRight = L.w - artW - 5 * L.s;
        this._caps(doc, L, kicker, L.margin, L.margin - 1 * L.s, this.look.pop);
        this._serif(doc, title, L.margin, L.margin + 8 * L.s, F.title * 1.6, WHITE, this.bandRight - L.margin);
        return h + 7 * L.s;
    }

    /** "date ____" on a white slip in the band, left of the tiles. */
    _bandFillIn(doc, L, label, width = 44 * L.s) {
        const h = 7.5 * L.s;
        const x = this.bandRight - width;
        const y = L.margin + 1.6 * L.s;
        this._pill(doc, x, y, width, h, WHITE, 1 * L.s);
        this._label(doc, L, label, x + 2.5 * L.s, y + h * 0.64, this.look.main);
    }

    _headerFillIn(doc, L, label) {
        this._bandFillIn(doc, L, label.charAt(0).toUpperCase() + label.slice(1));
    }

    /** A section's name over a short colour rule. Returns the y where it ends. */
    _section(doc, L, text, x, y, color, right) {
        this._fill(doc, color);
        doc.rect(x, y, 2 * L.s, 5 * L.s, 'F');
        this._serif(doc, text, x + 4 * L.s, y + 4.1 * L.s, this._fonts(L).heading * 1.15, INK, (right || L.right) - x);
        return y + 5.6 * L.s;
    }

    /** The art around the cover's panel. */
    _coverArt(doc, L, cols, rows, w, h) {
        const inPanel = (c, r) => c > 0 && c < 4 && r > 1 && r < 5;
        this._mosaic(doc, 0, 0, cols, rows, w, h, this.cover.tiles, inPanel);
    }

    /** The cover: its art, with the title on a paper panel in the middle. */
    _cover(doc, L, { kicker, title, subtitle }) {
        const F = this._fonts(L);
        this._look(this.cover.look);
        const [cols, rows] = [5, 7];
        const w = L.w / cols;
        const h = L.h / rows;
        this._coverArt(doc, L, cols, rows, w, h);
        const top = h * this.panelRow;
        this._fill(doc, PAPER);
        doc.rect(w, top, w * 3, h * 3, 'F');
        const o = 3 * L.s;
        this._setStroke(doc, this.look.main, 0.5 * L.s);
        doc.rect(w + o, top + o, w * 3 - o * 2, h * 3 - o * 2);

        const room = w * 3 - 22 * L.s;
        this._caps(doc, L, kicker, L.centerX, top + 14 * L.s, this.look.main, 'center');
        // A title of several words stands on two lines, broken where they are most even.
        const words = title.split(' ');
        const size = F.display * 1.4;
        doc.setFont('times', 'bold');
        const span = (split) => Math.max(...split.map((line) => this._textWidth(doc, line, size)));
        const lines = words.slice(1)
            .map((_, n) => [words.slice(0, n + 1).join(' '), words.slice(n + 1).join(' ')])
            .reduce((best, split) => (best && span(best) <= span(split) ? best : split), null) || [title];
        const widest = span(lines);
        const fitted = Math.min(size, (size * room) / widest);
        lines.forEach((line, n) => this._serif(doc, line, L.centerX, top + (32 + n * 15.5) * L.s, fitted, INK, room, 'center'));
        let y = top + (32 + lines.length * 15.5) * L.s;
        if (this.year) {
            this._serif(doc, String(this.year), L.centerX, y + 2.5 * L.s, F.display * 1.1, this.look.main, room, 'center');
        } else if (subtitle) {
            doc.setFont('times', 'italic');
            doc.setFontSize(F.heading * 1.15);
            doc.setTextColor(GREY);
            this._wrap(doc, subtitle, room).forEach((line, n) => doc.text(line, L.centerX, y - 3 * L.s + n * 5 * L.s, { align: 'center' }));
        }

        y = top + h * 3 - 34 * L.s;
        const ruleHalf = w;
        this._caps(doc, L, 'This journal belongs to', L.centerX, y, GREY, 'center');
        if (this.owner) this._ownerName(doc, L, y + 10.5 * L.s, ruleHalf * 2);
        this._setStroke(doc, INK, 0.3 * L.s);
        doc.line(L.centerX - ruleHalf, y + 13 * L.s, L.centerX + ruleHalf, y + 13 * L.s);
        this._siteFooter(doc, L, top + h * 3 - 9 * L.s, room);
    }

    addCoverPage(doc, paperDimensions) {
        this._cover(doc, this._layout(paperDimensions || this._paper), {
            kicker: 'Plan, Track, Reflect', title: this.title, subtitle: 'Undated: start in any month'
        });
    }

    addNameCoverPage(doc, paperDimensions, opts = {}) {
        this._cover(doc, this._layout(paperDimensions || this._paper), { title: this.title, kicker: '', ...opts });
    }

    /** A divider: tiles across the top half, then the section's name. Each has the next look. */
    addSectionPage(doc, paperDimensions, opts = {}) {
        const { tiles } = this.cover;
        const look = this._look(tiles[(tiles.indexOf(this.lookNumber) + 1) % tiles.length]);
        this._newPage(doc);
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        const tile = L.w / 6;
        this._openingArt(doc, L, tile * 4);
        const y = tile * 4 + 24 * L.s;
        if (opts.kicker) this._caps(doc, L, opts.kicker, L.margin, y, look.main);
        this._serif(doc, opts.title, L.margin, y + 17 * L.s, F.display * 1.5, INK, L.contentW);
        if (opts.text) {
            doc.setFont('times', 'normal');
            doc.setFontSize(F.title);
            doc.setTextColor(GREY);
            this._wrap(doc, opts.text, L.contentW * 0.8).forEach((line, n) => doc.text(line, L.margin, y + (30 + n * 7) * L.s));
        }
        this._footer(doc, L, opts.title);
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
        const front = [4, 3, 1, 2].map((n) => this.looks[n].main);
        for (let r = 0; r < perCol * 2; r++) {
            const x = L.margin + Math.floor(r / perCol) * (colW + gutter);
            const y = top + rowH * (r % perCol);
            const entry = entries[r];
            if (!entry) {
                this._rule(doc, L, x, x + colW, y + rowH * 0.85);
                continue;
            }
            const month = r - front.length;
            const color = month < 0 ? front[r] : this.looks[month].main;
            this._pill(doc, x, y, colW, rowH * 0.85, month < 0 ? PAPER : this.looks[month].tint, 1 * L.s);
            this._pill(doc, x, y, 11 * L.s, rowH * 0.85, color, 1 * L.s);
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
        const names = ['Birthdays & Anniversaries', 'Holidays & Festivals', 'Work & Deadlines', 'Travel', 'Savings, Bills & Renewals', 'Health & Home'];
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
        this._pill(doc, x, y, boxW, boxH, goals ? PAPER : this.dayLooks[n].tint, 1 * L.s);
        this._pill(doc, x, y, boxW, 7.5 * L.s, goals ? GOLD : this.dayLooks[n].main, 1 * L.s);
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
        if (!this.year) this._bandFillIn(doc, L, 'Month');

        const gridTop = top + 8 * L.s;
        const cellW = L.contentW / 7;
        const days = this.year ? this._monthDays(month) : null;
        const weeks = days ? Math.ceil((days.first + days.count) / 7) : 6;
        const cellH = Math.min((L.contentH * 0.56) / weeks, cellW * 1.15);
        const gridH = cellH * weeks;
        const gap = 0.7 * L.s;
        ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((day, d) => {
            const x = L.margin + d * cellW;
            this._pill(doc, x + gap, gridTop - 8 * L.s, cellW - gap * 2, 6.6 * L.s, d > 4 ? look.pop : look.main, 1 * L.s);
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
            doc.roundedRect(x, y, w, h, 0.8 * L.s, 0.8 * L.s, 'FD');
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
        const rows = (title, count, cols) => {
            this._look(4);
            this._newPage(doc);
            const top = this._header(doc, L, 'Milestones', title);
            const gutter = 6 * L.s;
            const colW = (L.contentW - gutter * (cols - 1)) / cols;
            const perCol = count / cols;
            const rowH = (L.bottom - top) / perCol;
            for (let n = 0; n < count; n++) {
                const look = this.looks[n % 12];
                const x = L.margin + Math.floor(n / perCol) * (colW + gutter);
                const y = top + (n % perCol) * rowH;
                const h = rowH - 2.6 * L.s;
                this._pill(doc, x, y, colW, h, look.tint, 1 * L.s);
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
        rows('Top 10 Yearly Milestones', 10, 1);
    }

    addHelicopterOverviewPage(doc, paperDimensions) {
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        const before = this.lookNumber;
        this._newPage(doc);
        const top = this._header(doc, L, 'The Big Picture', this.year ? `${this.year} at a Glance` : 'Year at a Glance');
        const gap = 4 * L.s;
        const boxW = (L.contentW - gap * 2) / 3;
        const boxH = (L.bottom - top - gap * 3) / 4;
        for (let m = 0; m < 12; m++) {
            const look = this._look(m + 1);
            const x = L.margin + (m % 3) * (boxW + gap);
            const y = top + Math.floor(m / 3) * (boxH + gap);
            this._fill(doc, look.tint);
            doc.roundedRect(x, y, boxW, boxH, 1 * L.s, 1 * L.s, 'F');
            this._pill(doc, x, y, boxW, 7 * L.s, look.main, 1 * L.s);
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
        this._look(before);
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

    /** The month's opening page: its tiles, its name, three aims and a dot grid. */
    addDottedGridPage(doc, dotSpacing = 5, paperDimensions) {
        this._checkDotGrid(dotSpacing, paperDimensions || this._paper);
        const L = this._layout(paperDimensions || this._paper);
        const month = this.currentMonth;
        this._newPage(doc);
        let top;
        if (month) {
            const look = this._look(month);
            const F = this._fonts(L);
            const tile = L.w / 6;
            this._openingArt(doc, L, tile * 2);
            this._fill(doc, look.main);
            doc.rect(0, tile * 2, L.w, 27 * L.s, 'F');
            const number = String(month).padStart(2, '0');
            this._serif(doc, number, L.right, tile * 2 + 19 * L.s, F.display * 1.5, look.pop, L.contentW, 'right');
            this._serif(doc, this._monthTitle(month), L.margin, tile * 2 + 18 * L.s, F.display * 1.25, WHITE, L.contentW * 0.75);
            let y = this._section(doc, L, 'Three things that matter this month', L.margin, tile * 2 + 34 * L.s, look.pop);
            for (let n = 1; n <= 3; n++) {
                y += L.rowH * 1.05;
                this._serif(doc, String(n), L.margin, y - 1 * L.s, F.title, look.main, L.contentW);
                this._rule(doc, L, L.margin + 6 * L.s, L.right, y);
            }
            top = y + 9 * L.s;
        } else {
            top = this._header(doc, L, 'Notes', 'Notes') + 2 * L.s;
        }
        const nx = Math.max(1, Math.floor(L.contentW / dotSpacing) + 1);
        const ny = Math.max(1, Math.floor((L.bottom - 2 * L.s - top) / dotSpacing) + 1);
        const x0 = L.margin + (L.contentW - (nx - 1) * dotSpacing) / 2;
        this._fill(doc, this.look.main);
        for (let ix = 0; ix < nx; ix++) {
            for (let iy = 0; iy < ny; iy++) doc.circle(x0 + ix * dotSpacing, top + iy * dotSpacing, 0.24 * L.s, 'F');
        }
        this._footer(doc, L, month ? this._monthTitle(month) : 'Notes');
    }

    addDailyPlanningPage(doc, paperDimensions) {
        const L = this._layout(paperDimensions || this._paper);
        const F = this._fonts(L);
        const look = this.look;
        this._newPage(doc);
        const top = this._header(doc, L, 'One Day at a Time', 'Daily Plan');
        this._bandFillIn(doc, L, 'Date');

        const notesH = L.contentH * 0.2;
        const bodyBottom = L.bottom - notesH - 6 * L.s;
        const leftW = L.contentW * 0.56;
        const rightX = L.margin + leftW + 5 * L.s;
        const blockH = (bodyBottom - top) / 3;
        ['Morning', 'Afternoon', 'Evening'].forEach((name, b) => {
            const color = [look.pop, look.main, INK][b];
            const y = top + b * blockH;
            this._pill(doc, L.margin, y, leftW, blockH - 4 * L.s, look.tint, 1 * L.s);
            this._pill(doc, L.margin, y, leftW, 7 * L.s, color, 1 * L.s);
            this._label(doc, L, name, L.margin + 3.5 * L.s, y + 4.9 * L.s, b ? WHITE : INK, { size: F.body });
            const rows = Math.max(1, Math.floor((blockH - 13 * L.s) / L.rowH));
            this._rules(doc, L, L.margin + 3.5 * L.s, L.margin + leftW - 3.5 * L.s, y + 7 * L.s, rows);
        });

        let y = this._section(doc, L, 'Top Priorities', rightX, top, look.pop);
        for (let n = 1; n <= 3; n++) {
            y += L.rowH;
            this._fill(doc, look.main);
            doc.circle(rightX + 2.4 * L.s, y - 1.6 * L.s, 2.4 * L.s, 'F');
            this._label(doc, L, n, rightX + 2.4 * L.s, y - 0.7 * L.s, WHITE, { align: 'center' });
            this._rule(doc, L, rightX + 7 * L.s, L.right, y);
        }
        y = this._section(doc, L, 'To-Do', rightX, y + 5 * L.s, look.main);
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
        this._bandFillIn(doc, L, 'Week of');
        const gap = 4 * L.s;
        const boxW = (L.contentW - gap) / 2;
        const boxH = (L.bottom - top - gap * 3) / 4;
        ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Next Week']
            .forEach((name, d) => this._dayBox(doc, L, name, d, top, boxW, boxH, gap, d === 7));
        this._footer(doc, L, 'Weekly Overview');
    }

    addFlexibleTrackingPage(doc, paperDimensions, opts = {}) {
        if (!paperDimensions) throw new Error('Invalid paper dimensions');
        const L = this._layout(paperDimensions);
        const F = this._fonts(L);
        const month = opts.month || this.currentMonth;
        if (month) this._look(month);
        this._newPage(doc);
        const top = this._header(doc, L, opts.kicker || 'Small Steps, Every Day', 'Habit Tracker');
        if (opts.monthLine) this._bandFillIn(doc, L, 'Month');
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
            const color = r % 2 ? this.look.main : INK;
            this._pill(doc, L.margin, y + 0.4 * L.s, L.contentW, cellH - 0.8 * L.s, r % 2 ? this.look.tint : PAPER, 0.8 * L.s);
            this._pill(doc, L.margin, y + 0.4 * L.s, 2.2 * L.s, cellH - 0.8 * L.s, color, 0.4 * L.s);
            this._setStroke(doc, color, 0.28 * L.s);
            this._fill(doc, WHITE);
            for (let d = 0; d < days; d++) doc.circle(gridX + (d + 0.5) * cellW, y + cellH / 2, Math.min(cellW, cellH) * 0.4, 'FD');
        }
        // Below: goals and notes on the left, the month's spending on the right.
        const sectionTop = gridTop + rows * cellH + 7 * L.s;
        const leftR = L.margin + L.contentW * 0.45;
        const rightX = leftR + 6 * L.s;
        let y = this._section(doc, L, 'Goals', L.margin, sectionTop, this.look.pop);
        for (let n = 0; n < 5; n++) {
            y += L.rowH;
            this._checkboxRow(doc, L, L.margin, leftR, y);
        }
        y = this._section(doc, L, 'What went well', L.margin, y + 6 * L.s, this.look.main);
        this._rules(doc, L, L.margin, leftR, y, Math.max(0, Math.floor((L.bottom - y - 1 * L.s) / L.rowH)));

        const money = this._section(doc, L, 'Spending', rightX, sectionTop, this.look.pop) + 1.4 * L.s;
        const headH = 6 * L.s;
        const lines = Math.max(1, Math.floor((L.bottom - money - headH) / (7 * L.s)));
        const edges = [rightX, rightX + 14 * L.s, L.right - 24 * L.s, L.right];
        this._pill(doc, rightX, money, L.right - rightX, headH, this.look.main, 0.6 * L.s);
        ['Date', 'What for', 'Amount'].forEach((name, n) => this._label(doc, L, name, edges[n] + 1.5 * L.s, money + 4.1 * L.s, WHITE));
        const last = money + headH + (lines - 1) * 7 * L.s;
        this._fill(doc, this.look.tint);
        doc.rect(rightX, last, L.right - rightX, 7 * L.s, 'F');
        this._label(doc, L, 'Total', edges[2] - 2 * L.s, last + 4.7 * L.s, this.look.main, { align: 'right' });
        for (let n = 1; n <= lines; n++) this._rule(doc, L, rightX, L.right, money + headH + n * 7 * L.s);
        [1, 2].forEach((n) => doc.line(edges[n], money + headH, edges[n], n === 1 ? last : last + 7 * L.s));
        this._footer(doc, L, 'Habit Tracker');
    }
};

export { mosaic, MONTH_LOOKS, COVERS };
