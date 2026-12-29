// The journals for adults with art drawn from a seed (scenes.js). Two parts:
// the undated bullet journal, on the pages of the dated one (ink.js), and a
// quiet look for the planners, on the pages of mosaic.js. Both share one
// cover. The seed picks the scene, the colours and the layout; the writing
// space never changes with it.

import { InkPages, MONTHS, addFaces, monthStarts, weeksOf } from './ink.js';
import { drawAbout } from './about.js';
import { mosaic } from './mosaic.js';
import { SETS, coloursOf, designOf, drawCoverArt, drawScene } from './scenes.js';
import { Chance, mix } from './sumi.js';

const INK = '#20302B';
const MID = '#5F6B66';
const PT = 72 / 25.4;
const FRONT_PAGES = 6;
const MONTH_WEEKS = 5; // an undated month has room for any month
const MONTH_PAGES = 4 + MONTH_WEEKS * 2;
const LAST_PAGES = 6; // looking back, four dot grids, then one more or the page about us
const DRAWN_PAGES = FRONT_PAGES + 12 * MONTH_PAGES + LAST_PAGES;
const NAMES = Object.freeze({
    mountains: 'Hills in the mist', snow: 'Snow on the mountain', moon: 'Moon over the hills', bamboo: 'Bamboo', cherry: 'Cherry blossom',
    plum: 'Blossom and red sun', waves: 'Waves', hemp: 'Hemp leaf pattern', enso: 'Ink circle',
    lotus: 'Lotus pond', peacock: 'Peacock', temple: 'Temple by the river', mango: 'Mangoes', kolam: 'Kolam'
});
/** The scenes that suit each month of a dated journal; the seed picks one. */
const SEASONS = [['kolam', 'mountains', 'snow'], ['plum', 'hemp'], ['cherry', 'temple'], ['cherry', 'mountains', 'mango'], ['mango', 'bamboo'], ['waves', 'hemp'],
    ['peacock', 'waves'], ['lotus', 'bamboo'], ['moon', 'lotus'], ['temple', 'hemp'], ['kolam', 'moon', 'enso'], ['snow', 'moon']];
/** The covers of the published files, where no name or seed is given. */
const FIRST_SEEDS = Object.freeze({
    'bullet-journal': 'bullet-journal-828', // hills in a kolam frame
    'habit-tracker': 'habit-tracker-1510', // a lotus pond
    'teacher-planner': 'teacher-planner-1247', // a peacock
    'advocate-case-diary': 'advocate-case-diary-967' // hills in the mist
});
const MAX_SEED = 80;

/** The seed of a journal: the one given, or the name on the cover, or the edition's own. */
function seedOf(id, { seed, owner } = {}) {
    if (seed !== undefined && seed !== null && seed !== '') {
        if (!['string', 'number'].includes(typeof seed) || String(seed).length > MAX_SEED) throw new Error(`Seed must be text or a number, up to ${MAX_SEED} characters`);
        return String(seed);
    }
    return owner || FIRST_SEEDS[id];
}

/** Twelve scenes: by season when dated, else in any order with none twice running. */
function monthScenes(seed, year, from = 'mix') {
    const c = new Chance(`months|${seed}`);
    const { scenes } = SETS[from];
    const list = [];
    if (year) {
        // A month with no scene of its own in this set takes any; none comes twice running.
        SEASONS.forEach((season) => {
            const fresh = (name) => scenes.includes(name) && name !== list[list.length - 1];
            const own = season.filter(fresh);
            list.push(c.pick(own.length ? own : scenes.filter(fresh)));
        });
        return list;
    }
    while (list.length < 12) {
        const pool = [...scenes];
        while (pool.length) {
            const [next] = pool.splice(c.whole(0, pool.length - 1), 1);
            if (next !== list[list.length - 1]) list.push(next);
        }
    }
    return list.slice(0, 12);
}

/** The cover: art, title, year, and the name or a line to write it on. */
function drawnCover(doc, design, { width, height, faces, title, year, owner, footer, mono }) {
    const k = Math.min(width / 210, height / 297);
    const [ox, oy] = [(width - 210 * k) / 2, (height - 297 * k) / 2];
    const at = drawCoverArt(doc, design, { x: ox, y: oy, k, width, height, mono });
    const pal = coloursOf(design.palette, undefined, mono);
    const align = at.align || 'left';
    const write = (words, x, y, face, size, color, room, side = align) => {
        doc.setFont(...faces[face]);
        doc.setTextColor(color);
        doc.setFontSize(size * PT * k);
        const w = doc.getTextWidth(words);
        if (w > room * k) doc.setFontSize((size * PT * k * room * k) / w);
        doc.text(words, ox + x * k, oy + y * k, { align: side });
    };
    const yearText = year ? String(year) : '';
    if (at.stack) {
        [...title.split(' '), yearText].filter(Boolean).forEach((word, n) => write(word, at.x, at.y + n * 15, 'medium', 14, word === yearText ? pal.red : pal.ink, at.room));
    } else if (align === 'center') {
        write([title, yearText].filter(Boolean).join(' '), at.x, at.y, 'medium', 15, pal.ink, at.room);
    } else {
        write(title, at.x, at.y, 'medium', 15, pal.ink, yearText ? 125 : at.room);
        if (yearText) write(yearText, 190, at.y, 'medium', 15, pal.red, 40, 'right');
    }
    const lineRoom = Math.min(at.room, 85);
    if (owner) {
        write(owner, at.x, at.name, 'serif', 5.6, pal.ink, at.room);
    } else {
        const start = align === 'center' ? at.x - lineRoom / 2 : at.x;
        write('Name', start, at.name, 'sans', 2.9, pal.ink, 20, 'left');
        doc.setDrawColor(pal.ink);
        doc.setLineWidth(0.2 * k);
        doc.line(ox + (start + 10) * k, oy + (at.name + 0.4) * k, ox + (start + lineRoom) * k, oy + (at.name + 0.4) * k);
    }
    if (footer) write(footer, at.x, at.foot, 'sans', 2.5, mix(pal.ink, '#FFFFFF', 0.25), at.room);
}

/* ---- the bullet journal ---- */

class DrawnPages extends InkPages {
    /** options as InkPages, with title, seed and design. Without a year it is undated. */
    constructor(doc, options) {
        super(doc, { year: null, ...options });
        this.design = designOf(this.seed, this.design);
        this.art = { palette: this.design.palette, mono: this.mono };
        this.red = coloursOf(this.design.palette, undefined, this.mono).red;
        this.scenes = monthScenes(this.seed, this.year, this.design.from);
    }

    /** Where the line after "Week of" stops, before the drawing. */
    get weekLine() {
        return 124;
    }

    get weeks() {
        return this.year ? weeksOf(this.year) : MONTHS.map(() => Array(MONTH_WEEKS).fill(null));
    }

    get starts() {
        if (this.year) return monthStarts(this.year);
        return Array.from({ length: 13 }, (_, n) => FRONT_PAGES + 1 + n * MONTH_PAGES);
    }

    /** A small drawing standing on the rule at `y`. */
    sprig(x, y, w = 62, h = 17) {
        const name = new Chance(`sprig|${this.seed}|${this.pageNo}`).pick(SETS[this.design.from].sprigs);
        drawScene(this.doc, name, `${this.seed}|${this.pageNo}`, { x: this.x(x), y: this.y(y - h), w: w * this.scale, h: h * this.scale }, { ...this.art, sprig: true });
    }

    aboutArt(y) {
        if (y > 250) return;
        this.sprig(20, 278, 175, 22);
        this.line(20, 278, 195, 278, INK, 0.3);
    }

    cover() {
        this.page({ bound: false });
        drawnCover(this.doc, this.design, this);
    }

    yearPage() {
        if (this.year) {
            super.yearPage();
            return;
        }
        this.page();
        this.text(30.5, 42, 'The year', { face: 'medium', size: 15 });
        for (let m = 0; m < 12; m++) {
            const x = 32 + m * 13.3;
            this.text(x, 72, m + 1, { size: 3, align: 'center' });
            for (let d = 0; d < 31; d++) this.circle(x, 80 + d * 4.9, 1.25, { stroke: d < 28 ? INK : MID, width: d < 28 ? 0.28 : 0.14 });
        }
        this.text(30.5, 246, 'One dot a day. Fill it in when the day is done. The thin dots are for longer months.', { color: MID });
        if (this.holes) this.text(30.5, 252, 'The faint rings at the edge of each page show where to punch holes.', { color: MID });
        this.foot();
    }

    monthName(month) {
        return this.year ? MONTHS[month - 1] : `Month ${month}`;
    }

    futureLog(from) {
        if (this.year) {
            super.futureLog(from);
            return;
        }
        this.page();
        this.head('Future log', `Months ${from} to ${from + 5}`);
        for (let n = 0; n < 6; n++) {
            const x = 20 + (n % 2) * 90;
            const y = 45 + Math.floor(n / 2) * 80;
            this.text(x, y + 7, from + n, { face: 'medium', size: 5.8 });
            this.line(x, y + 10, x + 85, y + 10, INK, 0.22);
            for (let k = 1; k <= 9; k++) this.line(x, y + 10 + k * 6.7, x + 85, y + 10 + k * 6.7);
        }
        this.foot();
    }

    head(title, side) {
        super.head(title, side);
        // Clear of the title, the dates and the lines to write on.
        if (/^Week \d/.test(title)) this.sprig(82, 35);
        else if (title === 'Week of') this.sprig(133, 35);
        else if (title === 'Habits') this.sprig(52, 35, 50);
        else if (/ habits$/.test(title)) this.sprig(104, 35);
    }

    opener(month) {
        this.page();
        const { doc, scale } = this;
        const scene = this.scenes[month - 1];
        drawScene(doc, scene, `${this.seed}|${month}`, { x: this.x(48), y: this.y(20), w: 147 * scale, h: 210 * scale }, this.art);
        doc.setFillColor(this.red);
        doc.rect(this.x(20), this.y(20), 12 * scale, 12 * scale, 'F');
        this.text(26, 28.4, month, { face: 'medium', size: 7, color: '#FFFFFF', align: 'center' });
        if (this.year) {
            doc.setFont(...this.faces.serif);
            doc.setFontSize(8 * PT * scale);
            doc.setTextColor(MID);
            doc.text(String(this.year), this.x(28.6), this.y(234), { angle: 90 });
            this.text(20, 257, MONTHS[month - 1], { face: 'medium', size: 17 });
            this.miniMonth(month, 158, 246, 5);
        } else {
            this.text(20, 258, 'Month', { size: 2.9, color: MID });
            this.line(31, 258.4, 195, 258.4, INK, 0.22);
        }
        this.text(20.6, 267, NAMES[scene], { size: 3.4, color: MID });
        this.foot();
    }

    monthLog(month) {
        if (this.year) {
            super.monthLog(month);
            return;
        }
        this.page();
        this.head(`Month ${month}`);
        for (let d = 1; d <= 31; d++) {
            const y = 42.5 + d * 7.5;
            this.text(26, y - 2, d, { face: 'medium', size: 3.9, align: 'right' });
            this.line(20, y, 115, y);
        }
        this.heading(125, 48.7, 'This month');
        for (let n = 0; n < 12; n++) this.listLine(125, 195, 60 + n * 7.5);
        this.heading(125, 158, 'Money');
        this.text(195, 158, 'Amount', { size: 2.6, color: MID, align: 'right' });
        for (let n = 0; n < 8; n++) this.line(125, 167.5 + n * 7.5, 195, 167.5 + n * 7.5);
        this.line(175, 161, 175, 220);
        this.text(125, 233, 'Carry forward', { face: 'medium', size: 5.4, room: 70 });
        this.dots(125, 240, 195, 275);
        this.foot();
    }

    /** Undated, the page has a line for the month and no days of the week. */
    habits(month) {
        super.habits(this.year ? month : null);
    }

    dotGrid(numbered) {
        super.dotGrid(numbered);
        this.sprig(137, 30, 58, 15);
    }

    journal(month) {
        const { weeks, starts } = this;
        if (month) {
            this.pageNo = starts[month - 1];
            this.monthPages(month, weeks[month - 1]);
            return;
        }
        this.cover();
        this.yearPage();
        this.indexPage(starts);
        this.futureLog(1);
        this.futureLog(7);
        this.plans();
        weeks.forEach((list, n) => this.monthPages(n + 1, list));
        this.lookingBack();
        for (let n = this.about ? 2 : 1; n < LAST_PAGES; n++) this.dotGrid();
        if (this.about) drawAbout(this, this.about);
    }
}

/* ---- the planners ---- */

/** Twelve looks in the design's own colours, dark enough for words. */
function looksOf(palette) {
    const p = coloursOf(palette);
    return Array.from({ length: 12 }, (_, n) => {
        const main = mix(p.indigo, p.ink, 0.45 + (n % 3) * 0.2);
        return { main, pop: p.gold, third: p.red, tint: mix('#FFFFFF', p.indigo, 0.08), line: mix('#FFFFFF', p.indigo, 0.42) };
    });
}

const drawn = (Journal) => class extends mosaic(Journal) {
    /** Sets the design. Called before anything is drawn. */
    design(seed, fonts, choice) {
        this.seed = seed;
        this.plan = designOf(seed, choice);
        this.fonts = fonts;
        this._looks = looksOf(this.plan.palette);
        return this;
    }

    get looks() {
        return this._looks;
    }

    applyColors(doc) {
        this.faces = addFaces(doc, this.fonts);
        super.applyColors(doc);
    }

    _look(number) {
        const look = super._look(number);
        this.colors.ink = INK;
        this.colors.subtle = MID;
        return look;
    }

    _serif(doc, text, x, y, size, color, room, align) {
        doc.setFont(...this.faces.medium);
        const width = this._textWidth(doc, text, size);
        const fitted = width > room ? (size * room) / width : size;
        doc.setFontSize(fitted);
        doc.setTextColor(color);
        doc.text(text, x, y, align ? { align } : {});
        return fitted;
    }

    _sprig(doc, x, y, w, h) {
        const name = new Chance(`sprig|${this.seed}|${this._pageNo}`).pick(SETS[this.plan.from].sprigs);
        drawScene(doc, name, `${this.seed}|${this._pageNo}`, { x, y: y - h, w, h }, { palette: this.plan.palette, sprig: true });
    }

    /** The title in ink over a rule, with a small drawing standing on it. */
    _header(doc, L, kicker, title) {
        const F = this._fonts(L);
        const h = L.margin + 14 * L.s;
        const artW = 46 * L.s;
        this._sprig(doc, L.right - artW, h - 1 * L.s, artW, Math.min(14 * L.s, h - 5 * L.s));
        this.bandRight = L.right - artW - 4 * L.s;
        if (kicker) this._caps(doc, L, kicker, L.margin, L.margin - 1 * L.s, this.look.third);
        this._serif(doc, title, L.margin, L.margin + 9 * L.s, F.title * 1.7, INK, this.bandRight - L.margin);
        this._setStroke(doc, INK, 0.3 * L.s);
        doc.line(L.margin, h - 1 * L.s, L.right, h - 1 * L.s);
        return h + 6 * L.s;
    }

    /** "Week of ____" on the rule's own ground, left of the drawing. */
    _bandFillIn(doc, L, label, width = 42 * L.s) {
        const x = this.bandRight - width;
        const y = L.margin + 9 * L.s;
        this._label(doc, L, label, x, y, MID);
        const start = x + this._textWidth(doc, label, this._fonts(L).small) + 1.5 * L.s;
        this._setStroke(doc, this.look.line, 0.25 * L.s);
        doc.line(start, y + 0.6 * L.s, this.bandRight, y + 0.6 * L.s);
    }

    _openingArt(doc, L, h) {
        const c = new Chance(`opening|${this.seed}|${this._pageNo}`);
        const list = SETS[this.plan.from].scenes.filter((name) => name !== 'enso' && name !== this.plan.scene);
        drawScene(doc, c.pick(list), `${this.seed}|${this._pageNo}`, { x: 0, y: 0, w: L.w, h }, { palette: this.plan.palette });
    }

    _cover(doc, L, { title }) {
        this._look(this.cover.look);
        drawnCover(doc, this.plan, {
            width: L.w, height: L.h, faces: this.faces, title, owner: this.owner, footer: this.footerText
        });
    }
};

export { DRAWN_PAGES, DrawnPages, FIRST_SEEDS, drawn, monthScenes, seedOf };
