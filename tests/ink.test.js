// The dated ink journal and its single pages (src/pages/ink.js), against
// the real jsPDF and the real files in ink/.

import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BulletJournal, EDITIONS, INK_EDITIONS, PAPER_SIZES, buildEdition, inkPictures, usedPictures } from '../src/bujo.js';
import { monthStarts, weekNumber, weeksOf } from '../src/pages/ink.js';
import { EPS, FOOTER, record } from './helpers/drawing.js';

jest.setTimeout(30000); // each case draws the whole book

const DIR = resolve(__dirname, '..', 'ink');
const spec = JSON.parse(readFileSync(join(DIR, 'ink.json'), 'utf8'));
const ink = { pictures: {}, fonts: {} };
spec.pictures.forEach((p) => {
    ink.pictures[p.id] = { data: new Uint8Array(readFileSync(join(DIR, p.file))), width: p.width, height: p.height };
});
spec.fonts.forEach((f) => {
    ink.fonts[f.face] = readFileSync(join(DIR, f.file)).toString('base64');
});
const JOURNAL = 'bullet-journal-2027';
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function built(id, size, options = {}) {
    let shapes;
    const original = BulletJournal.prototype.createDocument;
    BulletJournal.prototype.createDocument = function (paperSize) {
        const doc = original.call(this, paperSize);
        shapes = record(doc);
        return doc;
    };
    try {
        return { doc: buildEdition(id, size, { footer: FOOTER, ink, ...options }), shapes };
    } finally {
        BulletJournal.prototype.createDocument = original;
    }
}
// The marks for the punch, by their radius: 3 mm on A4 and A5, 4 mm on Letter.
const isHole = (s) => s.kind === 'circle' && [6, 8].some((d) => Math.abs(s.x2 - s.x1 - d) < 1e-6);
const words = (shapes) => shapes.filter((s) => s.kind === 'text');

test('ink/ holds exactly the listed files, with their digests, licences and sources', () => {
    [...spec.pictures, ...spec.fonts].forEach((item) => {
        expect(createHash('sha256').update(readFileSync(join(DIR, item.file))).digest('hex')).toBe(item.sha256);
    });
    expect(readdirSync(DIR).sort()).toEqual([
        ...spec.pictures.map((p) => p.file), ...spec.fonts.map((f) => f.file),
        'HankenGrotesk-OFL.txt', 'NOTICE.md', 'Spectral-OFL.txt', 'ink.json', 'sources.json'
    ].sort());
    expect(spec.pictures.map((p) => p.id).sort()).toEqual(inkPictures(JOURNAL).sort());
    const sources = JSON.parse(readFileSync(join(DIR, 'sources.json'), 'utf8'));
    expect(sources.rights).toMatch(/^Public domain/);
    sources.pictures.forEach((p) => expect(p.image).toMatch(/^https:\/\/images\.metmuseum\.org\//));
});

test('every day of 2027 is in one week, and every month opens on a right-hand page', () => {
    const mondays = weeksOf(2027).flat();
    expect(mondays).toHaveLength(53);
    expect(mondays[0].toISOString().slice(0, 10)).toBe('2026-12-28');
    expect(mondays[52].toISOString().slice(0, 10)).toBe('2027-12-27');
    mondays.slice(1).forEach((m, n) => expect(m - mondays[n]).toBe(7 * 86400000));
    // ISO 8601: 4 January 2027 is the Monday of week 1.
    expect(mondays.slice(0, 3).map(weekNumber)).toEqual([53, 1, 2]);
    expect(weekNumber(mondays[52])).toBe(52);
    monthStarts(2027).forEach((page) => expect(page % 2).toBe(1));
});

test.each(['A4', 'A5', 'Letter'])('%s: the index names the page each part is on, and every page has its number', (size) => {
    const { doc, shapes } = built(JOURNAL, size);
    expect(doc.getNumberOfPages()).toBe(EDITIONS.find((e) => e.id === JOURNAL).pages);
    const starts = monthStarts(2027);
    const index = words(shapes).filter((s) => s.page === 3);
    MONTHS.forEach((name, n) => {
        const row = index.find((s) => s.text === name);
        expect(index.some((s) => s.text === String(starts[n]) && Math.abs(s.y1 - row.y1) < EPS)).toBe(true);
        expect(words(shapes).some((s) => s.page === starts[n] && s.text === name)).toBe(true);
    });
    expect(words(shapes).some((s) => s.page === starts[12] && s.text === 'Looking back')).toBe(true);
    const { width } = PAPER_SIZES[size];
    for (let p = 2; p <= doc.getNumberOfPages(); p++) {
        const numbers = words(shapes).filter((s) => s.page === p && s.text === String(p));
        expect(Math.max(...numbers.map((s) => s.x2))).toBeGreaterThan(width * 0.85);
    }
});

test.each(INK_EDITIONS.flatMap((id) => ['A4', 'A5', 'Letter', 'A6'].map((size) => [id, size])))('%s %s: words and rules stay on the paper, with the footer clear of them', (id, size) => {
    const { doc, shapes } = built(id, size, id === JOURNAL ? { owner: 'Seetha Rao' } : {});
    const { width, height } = PAPER_SIZES[size];
    const edge = width * 0.05;
    const outside = (s) => s.x1 <= edge || s.x2 >= width - edge || s.y1 <= height * 0.05 || s.y2 >= height * 0.98;
    expect(shapes.filter((s) => !isHole(s) && s.kind !== 'addImage' && !(s.kind === 'rect' && s.page === 1) && outside(s))).toEqual([]);
    const first = id === JOURNAL ? 2 : 1; // the cover has none
    const footers = words(shapes).filter((s) => s.text === FOOTER);
    expect(footers.map((s) => s.page)).toEqual(Array.from({ length: doc.getNumberOfPages() - first + 1 }, (_, n) => n + first));
    footers.forEach((f) => shapes.filter((s) => s.page === f.page && s !== f && !isHole(s) && !(s.kind === 'text' && s.y1 === f.y1) && s.y2 >= f.y1 - f.size * 0.3).forEach((s) => {
        expect(s).toBe('above the footer');
    }));
    expect(words(shapes).filter((s) => s.text === 'Seetha Rao')).toHaveLength(id === JOURNAL ? 1 : 0);
});

test.each([['A4', 2, 80, 12], ['A5', 2, 80, 12], ['Letter', 3, 108, 12.7], ['A6', 0, 0, 0]])('%s: the hole marks fit a punch, on the bound side, clear of the writing', (size, count, apart, edge) => {
    const { doc, shapes } = built(JOURNAL, size);
    const { width, height } = PAPER_SIZES[size];
    for (let p = 1; p <= doc.getNumberOfPages(); p++) {
        const page = shapes.filter((s) => s.page === p);
        const holes = page.filter(isHole);
        expect(holes).toHaveLength(p === 1 ? 0 : count);
        const middle = (a, b) => (a + b) / 2;
        holes.forEach((h, n) => {
            const x = middle(h.x1, h.x2);
            expect(p % 2 ? x : width - x).toBeCloseTo(edge, 5);
            if (n) expect(middle(h.y1, h.y2) - middle(holes[n - 1].y1, holes[n - 1].y2)).toBeCloseTo(apart, 5);
            page.filter((s) => !isHole(s) && s.y2 > h.y1 && s.y1 < h.y2 && (p % 2 ? s.x1 - h.x2 : h.x1 - s.x2) <= 1).forEach((s) => expect(s).toBe('clear of the hole'));
        });
        if (count && holes.length) expect(middle(holes[0].y1, holes[count - 1].y2)).toBeCloseTo(height / 2, 5);
    }
});

test('a week names its dates once, or both months when it crosses them', () => {
    const { shapes } = built(JOURNAL, 'A4', { month: 1 });
    const text = words(shapes).map((s) => s.text);
    expect(text).toContain('28 December to 3 January');
    expect(text).toContain('4 to 10 January');
});

test('one month is that month, with the page numbers of the whole book', () => {
    const { doc, shapes } = built(JOURNAL, 'A4', { month: 3 });
    const starts = monthStarts(2027);
    expect(doc.getNumberOfPages()).toBe(starts[3] - starts[2]);
    expect(words(shapes).some((s) => s.page === 1 && s.text === 'March')).toBe(true);
    expect(words(shapes).some((s) => s.page === 1 && s.text === String(starts[2]))).toBe(true);
    expect(shapes.filter((s) => s.kind === 'addImage').map((s) => s.alias)).toEqual(inkPictures(JOURNAL, { month: 3 }));
    expect(() => buildEdition(JOURNAL, 'A4', { month: 13 })).toThrow('Month');
    expect(() => buildEdition('dot-grid-page', 'A4', { month: 3 })).toThrow('Month');
});

test('without the prints and typefaces every page is still there', () => {
    const { doc, shapes } = built(JOURNAL, 'A5', { ink: undefined });
    expect(doc.getNumberOfPages()).toBe(EDITIONS.find((e) => e.id === JOURNAL).pages);
    expect(shapes.some((s) => s.kind === 'addImage')).toBe(false);
    expect(words(shapes).some((s) => s.text.includes('Hokusai'))).toBe(false);
    expect(usedPictures(JOURNAL)).toEqual([]);
});

test('black and white uses the plain cover; the same options give the same bytes', () => {
    const { shapes } = built(JOURNAL, 'A4', { colorScheme: 'monochrome' });
    expect(shapes.find((s) => s.kind === 'addImage').alias).toBe('cover-plain');
    const bytes = (options) => Buffer.from(buildEdition(JOURNAL, 'A5', { ink, month: 2, ...options }).output('arraybuffer'));
    expect(bytes().equals(bytes())).toBe(true);
    expect(bytes().equals(bytes({ month: 4 }))).toBe(false);
});

test('a year, style or name it cannot draw is refused', () => {
    expect(() => buildEdition(JOURNAL, 'A4', { year: 2028 })).toThrow('made for 2027');
    expect(() => buildEdition(JOURNAL, 'A4', { style: 'mosaic' })).toThrow('one style');
    expect(() => buildEdition(JOURNAL, 'A4', { owner: 'వాహిని' })).toThrow('Owner name');
});
