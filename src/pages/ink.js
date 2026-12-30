// The dated bullet journal in black ink: one Japanese print for the cover and
// each month, and quiet pages to write on. Three single pages (a week, a
// habit tracker, a dot grid) come from the same drawings.
//
// Every page is drawn on a 210 by 297 mm sheet and scaled to the paper, so
// nothing here depends on the size. The prints and the two typefaces are in
// ink/ (see ink/NOTICE.md), outside the npm package: without them the same
// pages are drawn in the built-in fonts with dots where a print would be.

import { drawAbout } from './about.js';

const INK = '#20302B';
const MID = '#5F6B66';
const LINE = '#C3CBC6';
const DOT = '#AAB4AE';
const HOLE = '#D3D9D5';
const RED = '#B4402A';
const BONE = '#EFE9DC';
const WHITE = '#FFFFFF';
const PT = 72 / 25.4;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
    'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SHORT = DAYS.map((d) => d.slice(0, 2));
const SCENES = ['Fuji and dark cloud', 'Plum trees by the river', 'Bamboo', 'Cherry blossom', 'The carp', 'Rain',
    'Wave and birds', 'Reeds and river', 'The harvest moon', 'Wild geese', 'Maple leaf', 'Snow'];
const KEY = [['dot', 'Task'], ['cross', 'Done'], ['on', 'Moved to another day'], ['ring', 'Event'], ['dash', 'Note'], ['star', 'Matters most']];

const INK_YEAR = 2027;
const FRONT_PAGES = 6; // cover, year, index, two of future log, plans
const LAST_PAGES = 12; // looking back, then dot grids
/*
 * Where a punch makes its holes: `edge` is the distance of their centres from
 * the bound side, `apart` between them, `r` their radius, all in real
 * millimetres. ISO 838 for A4 and A5, the three-hole standard for US Letter.
 */
const HOLES = {
    iso: { edge: 12, apart: 80, count: 2, r: 3 },
    letter: { edge: 12.7, apart: 108, count: 3, r: 4 }
};
const HOLE_GAP = 1.6; // paper left between a hole and the writing
const monthPicture = (month) => `month-${String(month).padStart(2, '0')}`;
const DAY_MS = 86400000;

const weekday = (date) => (date.getUTCDay() + 6) % 7; // Monday is 0
const monthOf = (year, month) => ({
    first: weekday(new Date(Date.UTC(year, month - 1, 1))),
    count: new Date(Date.UTC(year, month, 0)).getUTCDate()
});

/** ISO week number: the week belongs to the year its Thursday is in. */
function weekNumber(monday) {
    const thursday = new Date(monday.getTime() + 3 * DAY_MS);
    const first = Date.UTC(thursday.getUTCFullYear(), 0, 1);
    return 1 + Math.floor((thursday.getTime() - first) / DAY_MS / 7);
}

/**
 * The weeks of a year, each under one month: the month its Monday is in, and
 * January for a week that starts in the year before.
 */
function weeksOf(year) {
    const months = MONTHS.map(() => []);
    const newYear = new Date(Date.UTC(year, 0, 1));
    for (let t = newYear.getTime() - weekday(newYear) * DAY_MS; t < Date.UTC(year + 1, 0, 1); t += 7 * DAY_MS) {
        const monday = new Date(t);
        months[monday.getUTCFullYear() < year ? 0 : monday.getUTCMonth()].push(monday);
    }
    return months;
}

/** The page each month starts on; always odd, so its weeks lie open flat. */
function monthStarts(year) {
    let at = FRONT_PAGES + 1;
    return weeksOf(year).map((weeks) => {
        const start = at;
        at += 4 + weeks.length * 2;
        return start;
    }).concat(at);
}

const inkPages = (year = INK_YEAR) => monthStarts(year)[12] - 1 + LAST_PAGES;

/** The prints a build draws, by id. */
function inkPictures(id, { month } = {}) {
    if (id !== 'bullet-journal-2027') return [];
    if (month) return [monthPicture(month)];
    return ['cover', 'cover-plain', ...MONTHS.map((_, n) => monthPicture(n + 1))];
}

/** "4 to 10 January", or "28 December to 3 January" across two months. */
function weekDates(monday) {
    const sunday = new Date(monday.getTime() + 6 * DAY_MS);
    const same = monday.getUTCMonth() === sunday.getUTCMonth();
    return `${monday.getUTCDate()}${same ? '' : ` ${MONTHS[monday.getUTCMonth()]}`} to ${sunday.getUTCDate()} ${MONTHS[sunday.getUTCMonth()]}`;
}

/** Adds the typefaces in ink/ to a document. Returns the font to set for each face. */
function addFaces(doc, fonts = {}) {
    const faces = { serif: ['times', 'normal'], medium: ['times', 'normal'], sans: ['helvetica', 'normal'] };
    Object.keys(faces).forEach((face) => {
        if (!fonts[face]) return;
        doc.addFileToVFS(`ink-${face}.ttf`, fonts[face]);
        doc.addFont(`ink-${face}.ttf`, `ink-${face}`, 'normal');
        faces[face] = [`ink-${face}`, 'normal'];
    });
    return faces;
}

class InkPages {
    /**
     * options: { width, height } in mm, year, footer, owner, mono, about,
     * ink: { pictures, fonts }. `loose` is for a single page, not a book.
     */
    constructor(doc, options) {
        Object.assign(this, { doc, year: INK_YEAR, pageNo: 1, started: false }, options);
        this.scale = Math.min(this.width / 210, this.height / 297);
        this.ox = (this.width - 210 * this.scale) / 2;
        this.oy = (this.height - 297 * this.scale) / 2;
        // A sheet too narrow for a punch (A6) has no marks.
        this.holes = this.width > 210 ? HOLES.letter : HOLES.iso;
        if (this.width < 140) this.holes = null;
        this.red = this.mono ? INK : RED;
        const { pictures = {}, fonts = {} } = this.ink || {};
        this.pictures = pictures;
        this.faces = addFaces(doc, fonts);
    }

    /* ---- drawing, in millimetres of the 210 by 297 sheet ---- */

    x(v) {
        return this.ox + v * this.scale;
    }

    y(v) {
        return this.oy + v * this.scale;
    }

    text(x, y, words, { face = 'sans', size = 3.1, color = INK, align = 'left', room = 0 } = {}) {
        const { doc } = this;
        doc.setFont(...this.faces[face]);
        doc.setTextColor(color);
        let pt = size * PT * this.scale;
        doc.setFontSize(pt);
        const width = room ? doc.getTextWidth(String(words)) : 0;
        if (width > room * this.scale) {
            pt *= (room * this.scale) / width;
            doc.setFontSize(pt);
        }
        doc.text(String(words), this.x(x), this.y(y), { align });
    }

    line(x1, y1, x2, y2, color = LINE, width = 0.18) {
        this.doc.setDrawColor(color);
        this.doc.setLineWidth(width * this.scale);
        this.doc.line(this.x(x1), this.y(y1), this.x(x2), this.y(y2));
    }

    circle(x, y, r, { fill, stroke, width = 0.2 }) {
        const { doc } = this;
        if (fill) doc.setFillColor(fill);
        if (stroke) {
            doc.setDrawColor(stroke);
            doc.setLineWidth(width * this.scale);
        }
        doc.circle(this.x(x), this.y(y), r * this.scale, fill ? 'F' : 'S');
    }

    box(x, y, edge, color, radius) {
        this.doc.setDrawColor(color);
        this.doc.setLineWidth(0.2 * this.scale);
        const [e, r] = [edge * this.scale, radius * this.scale];
        this.doc.roundedRect(this.x(x), this.y(y), e, e, r, r, 'S');
    }

    /** A 5 mm dot grid. Each row is one dotted line, which keeps the file small. */
    dots(x1, y1, x2, y2) {
        const { doc, scale } = this;
        doc.setLineCap('round');
        doc.setLineDashPattern([0.01 * scale, 4.99 * scale], 0);
        for (let y = y1; y <= y2 + 0.01; y += 5) this.line(x1, y, x2 + 0.1, y, DOT, 0.48);
        doc.setLineDashPattern([], 0);
        doc.setLineCap('butt');
    }

    picture(id, x, y, w) {
        const p = this.pictures[id];
        if (!p) return false;
        this.doc.addImage(p.data, 'JPEG', x, y, w, (w * p.height) / p.width, id, 'NONE');
        return true;
    }

    /**
     * Starts a page. An odd page is bound on its left and an even one on its
     * right, so the wide margin and the hole marks change sides with it.
     */
    page({ bound = true } = {}) {
        if (this.started) {
            this.doc.addPage([this.width, this.height], 'portrait');
            this.pageNo += 1;
        }
        this.started = true;
        const middle = (this.width - 210 * this.scale) / 2;
        const { holes } = this;
        const inner = Math.max(middle + 20 * this.scale, holes ? holes.edge + holes.r + HOLE_GAP : 0);
        const onLeft = this.pageNo % 2 === 1;
        const start = onLeft ? inner : this.width - inner - 175 * this.scale;
        this.ox = bound ? start - 20 * this.scale : middle;
        if (bound && holes) this.holeMarks(onLeft);
    }

    /** Faint rings to punch through. Drawn first, under everything else. */
    holeMarks(onLeft) {
        const { doc, width, height, holes } = this;
        const x = onLeft ? holes.edge : width - holes.edge;
        doc.setDrawColor(HOLE);
        doc.setLineWidth(0.15);
        for (let n = 0; n < holes.count; n++) {
            doc.circle(x, height / 2 + (n - (holes.count - 1) / 2) * holes.apart, holes.r, 'S');
        }
    }

    foot(numbered = true) {
        if (this.footer) this.text(20, 287, this.footer, { size: 2.5, color: MID, room: 150 });
        if (numbered) this.text(195, 287, this.pageNo, { face: 'serif', size: 3.2, color: MID, align: 'right' });
    }

    head(title, side) {
        this.text(20, 28, title, { face: 'medium', size: 9.4 });
        if (side) this.text(195, 28, side, { color: MID, align: 'right' });
        this.line(20, 35, 195, 35, INK, 0.3);
    }

    heading(x, y, words, size = 5.4) {
        this.text(x, y, words, { face: 'medium', size });
    }

    /** A small month, Monday first. `step` is the height of a row. */
    miniMonth(month, x, y, step) {
        const { first, count } = monthOf(this.year, month);
        const size = Math.min(2.6, step * 0.62);
        SHORT.forEach((d, n) => this.text(x + n * step * 1.18, y, d[0], { size: 2.1, color: MID, align: 'center' }));
        for (let d = 1; d <= count; d++) {
            const at = first + d - 1;
            this.text(x + (at % 7) * step * 1.18, y + (1 + Math.floor(at / 7)) * step, d, { size, color: at % 7 > 4 ? MID : INK, align: 'center' });
        }
    }

    /* ---- the pages ---- */

    cover() {
        this.page({ bound: false });
        const { doc, width, height } = this;
        if (!this.mono) {
            doc.setFillColor(BONE);
            doc.rect(0, 0, width, height, 'F');
        }
        const id = this.mono ? 'cover-plain' : 'cover';
        if (!this.picture(id, 0, height * 0.168, width)) this.circle(62, 110, 18, { fill: this.red });
        this.text(20, 34, 'Bullet journal', { face: 'medium', size: 15 });
        this.text(190, 34, this.year, { face: 'medium', size: 15, align: 'right' });
        if (this.owner) {
            this.text(20.5, 44.5, this.owner, { face: 'serif', size: 5.6, room: 165 });
        } else {
            this.text(20.5, 45, 'Name', { size: 2.9 });
            this.line(30, 45.4, 105, 45.4, INK, 0.2);
        }
    }

    yearPage() {
        this.page();
        this.text(30.5, 42, 'The year', { face: 'medium', size: 15 });
        this.text(180, 42, this.year, { face: 'medium', size: 15, align: 'right' });
        MONTHS.forEach((name, m) => {
            const { first, count } = monthOf(this.year, m + 1);
            const x = 32 + m * 13.3;
            this.text(x, 72, name[0], { size: 3, align: 'center' });
            for (let d = 0; d < count; d++) {
                const y = 78 + (first + d) * 4.05;
                if (m === 0 && d === 0) this.circle(x, y, 1.45, { fill: this.red });
                else this.circle(x, y, 1.25, { stroke: (first + d) % 7 > 4 ? DOT : INK, width: 0.28 });
            }
        });
        this.text(30.5, 241, 'One dot a day. Fill it in when the day is done. Pale dots are weekends.', { color: MID });
        if (this.holes) this.text(30.5, 247, 'The faint rings at the edge of each page show where to punch holes.', { color: MID });
        if (Object.keys(this.pictures).length) {
            this.text(30.5, 266, 'Pictures: Katsushika Hokusai, One Hundred Views of Mount Fuji. Public domain,', { size: 2.5, color: MID });
            this.text(30.5, 270, 'from The Metropolitan Museum of Art. The red sun and the red of the moon are added.', { size: 2.5, color: MID });
        }
        this.foot();
    }

    sign(kind, x, y) {
        const stroke = (...at) => this.line(...at, INK, 0.4);
        if (kind === 'dot') this.circle(x, y, 0.8, { fill: INK });
        if (kind === 'ring') this.circle(x, y, 1, { stroke: INK, width: 0.35 });
        if (kind === 'dash') stroke(x - 1.2, y, x + 1.2, y);
        if (kind === 'cross') {
            stroke(x - 1.1, y - 1.1, x + 1.1, y + 1.1);
            stroke(x - 1.1, y + 1.1, x + 1.1, y - 1.1);
        }
        if (kind === 'on') {
            stroke(x - 0.8, y - 1.2, x + 0.8, y);
            stroke(x + 0.8, y, x - 0.8, y + 1.2);
        }
        if (kind === 'star') {
            [0, 60, 120].forEach((turn) => {
                const [c, s] = [1.2 * Math.cos((turn * Math.PI) / 180), 1.2 * Math.sin((turn * Math.PI) / 180)];
                this.line(x - c, y - s, x + c, y + s, this.red, 0.4);
            });
        }
    }

    monthName(month) {
        return MONTHS[month - 1];
    }

    indexPage(starts) {
        this.page();
        this.head('Index');
        const rows = [['The year', 2], ['Future log', 4], ['Plans for the year', 6], ...MONTHS.map((_, n) => [this.monthName(n + 1), starts[n]]), ['Looking back', starts[12]], ['Notes', starts[12] + 1]];
        rows.forEach(([name, page], n) => {
            const y = 50 + n * 10;
            this.text(20, y - 1.3, name, { size: 3.9 });
            this.text(120, y - 1.3, page, { face: 'serif', size: 3.9, align: 'right' });
            this.line(20, y, 120, y);
        });
        for (let y = 50 + rows.length * 10; y <= 270; y += 10) this.line(20, y, 120, y);
        this.heading(140, 48.7, 'Key');
        KEY.forEach(([kind, name], n) => {
            this.sign(kind, 142, 58.8 + n * 10);
            this.text(148, 60 + n * 10, name, { size: 3.6 });
        });
        this.heading(140, 130, 'My own signs');
        for (let y = 145; y <= 195; y += 10) {
            this.circle(142, y - 2, 1.4, { stroke: LINE });
            this.line(148, y, 195, y);
        }
        this.foot();
    }

    futureLog(from) {
        this.page();
        this.head('Future log', `${MONTHS[from - 1]} to ${MONTHS[from + 4]} ${this.year}`);
        for (let n = 0; n < 6; n++) {
            const x = 20 + (n % 2) * 90;
            const y = 45 + Math.floor(n / 2) * 80;
            this.heading(x, y + 2, MONTHS[from - 1 + n], 5.8);
            this.miniMonth(from + n, x + 56, y - 1.5, 3.7);
            this.line(x, y + 25, x + 85, y + 25, INK, 0.22);
            for (let k = 1; k <= 7; k++) this.line(x, y + 25 + k * 6.5, x + 85, y + 25 + k * 6.5);
        }
        this.foot();
    }

    plans() {
        this.page();
        this.head('Plans for the year', this.year ? String(this.year) : null);
        ['What I want to finish', 'What I want to start', 'What I want to learn', 'Dates to keep free'].forEach((name, n) => {
            const y = 48.7 + n * 59;
            this.heading(20, y, name);
            for (let k = 1; k <= 6; k++) this.line(20, y + 2 + k * 7.5, 195, y + 2 + k * 7.5);
        });
        this.foot();
    }

    opener(month) {
        this.page();
        const id = monthPicture(month);
        if (!this.picture(id, this.x(48), this.y(20), 147 * this.scale)) this.dots(50, 25, 195, 230);
        const { doc, scale } = this;
        doc.setFillColor(this.red);
        doc.rect(this.x(20), this.y(20), 12 * scale, 12 * scale, 'F');
        this.text(26, 28.4, month, { face: 'medium', size: 7, color: WHITE, align: 'center' });
        doc.setFont(...this.faces.serif);
        doc.setFontSize(8 * PT * scale);
        doc.setTextColor(MID);
        doc.text(String(this.year), this.x(28.6), this.y(234), { angle: 90 });
        this.text(20, 257, MONTHS[month - 1], { face: 'medium', size: 17 });
        this.text(20.6, 266, SCENES[month - 1], { size: 3.4, color: MID });
        this.miniMonth(month, 158, 246, 5);
        this.foot();
    }

    monthLog(month) {
        this.page();
        this.head(MONTHS[month - 1], String(this.year));
        const { first, count } = monthOf(this.year, month);
        for (let d = 1; d <= count; d++) {
            const y = 42.5 + d * 7.5;
            const day = (first + d - 1) % 7;
            this.text(26, y - 2, d, { face: 'medium', size: 3.9, align: 'right', color: day > 4 ? MID : INK });
            this.text(29, y - 2, SHORT[day], { size: 2.6, color: MID });
            this.line(20, y, 115, y, day === 6 ? INK : LINE, day === 6 ? 0.28 : 0.18);
        }
        this.heading(125, 48.7, 'This month');
        for (let n = 0; n < 12; n++) this.listLine(125, 195, 60 + n * 7.5);
        this.heading(125, 158, 'Money');
        this.text(195, 158, 'Amount', { size: 2.6, color: MID, align: 'right' });
        for (let n = 0; n < 8; n++) this.line(125, 167.5 + n * 7.5, 195, 167.5 + n * 7.5);
        this.line(175, 161, 175, 220);
        this.text(125, 233, `Carry forward to ${month < 12 ? MONTHS[month] : this.year + 1}`, { face: 'medium', size: 5.4, room: 70 });
        this.dots(125, 240, 195, 275);
        this.foot();
    }

    listLine(x1, x2, y) {
        this.circle(x1 + 2, y - 3, 0.55, { fill: INK });
        this.line(x1 + 6, y, x2, y);
    }

    /** One day of the week page: its name, its date and dots to `foot`. */
    day(x1, x2, y, foot, name, date) {
        this.heading(x1, y, name);
        if (date) this.text(x2, y, date, { face: 'serif', size: 5.4, color: MID, align: 'right' });
        this.line(x1, y + 2.5, x2, y + 2.5, INK, 0.22);
        this.dots(x1, y + 7.5, x2, foot);
    }

    /** Two facing pages. Without a Monday the week is left to date by hand. */
    week(monday) {
        const date = (n) => (monday ? new Date(monday.getTime() + n * DAY_MS).getUTCDate() : null);
        const head = () => {
            if (monday) {
                this.head(`Week ${weekNumber(monday)}`, weekDates(monday));
            } else {
                this.head('Week of');
                this.line(58, 29, this.weekLine || 195, 29);
            }
        };
        if (this.loose) this.pageNo = 2; // Monday to Thursday is a left-hand page
        this.page();
        head();
        DAYS.slice(0, 4).forEach((name, n) => this.day(20, 195, 47.5 + n * 60, 95 + n * 60, name, date(n)));
        this.foot(!this.loose);

        this.page();
        head();
        this.day(20, 195, 47.5, 95, 'Friday', date(4));
        this.day(20, 105, 107.5, 160, 'Saturday', date(5));
        this.day(110, 195, 107.5, 160, 'Sunday', date(6));
        this.heading(20, 177.5, 'Habits');
        SHORT.forEach((d, n) => this.text(78 + n * 5, 177.5, d, { size: 2.3, color: MID, align: 'center' }));
        for (let r = 0; r < 8; r++) {
            const y = 187.5 + r * 7.5;
            this.line(20, y, 72, y);
            for (let n = 0; n < 7; n++) this.box(76.1 + n * 5, y - 4, 3.8, MID, 0.5);
        }
        this.heading(125, 177.5, 'Next week');
        for (let r = 0; r < 8; r++) this.listLine(125, 195, 187.5 + r * 7.5);
        this.heading(20, 257.5, 'One thing that went well');
        this.line(20, 267.5, 195, 267.5);
        this.line(20, 275, 195, 275);
        this.foot(!this.loose);
    }

    habits(month) {
        this.page();
        const { first, count } = month ? monthOf(this.year, month) : { first: 0, count: 31 };
        this.head(month ? `${MONTHS[month - 1]} habits` : 'Habits', month ? String(this.year) : null);
        if (!month) {
            this.text(110, 28, 'Month', { color: MID });
            this.line(122, 29, 195, 29);
        }
        for (let d = 1; d <= count; d++) {
            const y = 55 + d * 6.6;
            const day = month ? (first + d - 1) % 7 : -1;
            this.text(26, y, d, { face: 'serif', align: 'right', color: day > 4 ? MID : INK });
            if (month) this.text(28.5, y, SHORT[day], { size: 2.3, color: MID });
            for (let n = 0; n < 10; n++) this.box(39 + n * 10.2, y - 3.7, 4.6, day > 4 ? DOT : MID, 0.6);
            if (day === 6 || (!month && d % 7 === 0)) this.line(20, y + 1.9, 140, y + 1.9);
        }
        for (let n = 0; n < 10; n++) this.line(41.3 + n * 10.2, 56, 47.6 + n * 10.2, 39, MID);
        this.heading(150, 48.7, 'What helped');
        for (let y = 60; y <= 120; y += 7.5) this.line(150, y, 195, y);
        this.text(150, 143, 'What got in my way', { face: 'medium', size: 5.4, room: 45 });
        for (let y = 155; y <= 192; y += 7.5) this.line(150, y, 195, y);
        this.text(150, 215, 'Keep, drop, start', { face: 'medium', size: 5.4, room: 45 });
        this.dots(150, 225, 195, 260);
        this.foot(!this.loose);
    }

    dotGrid(numbered = true) {
        this.page();
        this.line(20, 30, 130, 30);
        this.dots(20, 40, 195, 275);
        this.foot(numbered);
    }

    lookingBack() {
        this.page();
        this.head('Looking back', this.year ? String(this.year) : null);
        ['What went well', 'What I finished', 'What I learned', 'What I will do differently'].forEach((name, n) => {
            const y = 48.7 + n * 59;
            this.heading(20, y, name);
            for (let k = 1; k <= 6; k++) this.line(20, y + 2 + k * 7.5, 195, y + 2 + k * 7.5);
        });
        this.foot();
    }

    /** A month: its print, log and habits, its weeks on facing pages, a dot grid. */
    monthPages(month, weeks) {
        this.opener(month);
        this.monthLog(month);
        this.habits(month);
        weeks.forEach((monday) => this.week(monday));
        this.dotGrid();
    }

    journal(month) {
        const weeks = weeksOf(this.year);
        const starts = monthStarts(this.year);
        if (month) {
            // One month keeps its page numbers, so it fits the whole book.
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
        // About the makers in place of the last dot grid, so the pages stay even.
        for (let n = this.about ? 2 : 1; n < LAST_PAGES; n++) this.dotGrid();
        if (this.about) drawAbout(this, this.about);
    }
}

/** Draws one of the ink editions on `doc`. */
function drawInk(id, doc, options) {
    const pages = new InkPages(doc, { ...options, loose: id !== 'bullet-journal-2027' });
    if (id === 'bullet-journal-2027') pages.journal(options.month);
    if (id === 'weekly-planner-page') pages.week(null);
    if (id === 'habit-tracker-page') pages.habits(null);
    if (id === 'dot-grid-page') pages.dotGrid(false);
    // A single sheet has the page about the makers after it; the book has its own.
    if (pages.loose && pages.about) drawAbout(pages, pages.about);
    return doc;
}

export { INK_YEAR, InkPages, MONTHS, addFaces, drawInk, inkPages, inkPictures, monthStarts, weekNumber, weeksOf };
