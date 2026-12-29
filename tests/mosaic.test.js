// The look of the journals for adults (src/pages/mosaic.js), against the
// real jsPDF.

import { BulletJournal, EDITIONS, PAPER_SIZES, buildEdition } from '../src/bujo.js';
import { COVERS, MONTH_LOOKS, mosaic } from '../src/pages/mosaic.js';
import { EPS, FOOTER, record } from './helpers/drawing.js';

function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function built(id, size, options) {
    let shapes;
    const original = BulletJournal.prototype.createDocument;
    BulletJournal.prototype.createDocument = function (paperSize) {
        const doc = original.call(this, paperSize);
        shapes = record(doc);
        return doc;
    };
    try {
        return { doc: buildEdition(id, size, { footer: FOOTER, style: 'mosaic', ...options }), shapes };
    } finally {
        BulletJournal.prototype.createDocument = original;
    }
}

const contrast = (a, b) => {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light + 0.05) / (dark + 0.05);
};

describe('the months\' looks', () => {
    test('twelve months, each with its own colour and tile', () => {
        expect(MONTH_LOOKS).toHaveLength(12);
        expect(new Set(MONTH_LOOKS.map((l) => l.main)).size).toBe(12);
        expect(new Set(MONTH_LOOKS.map((l) => l.tile)).size).toBe(12);
    });

    test.each(MONTH_LOOKS.map((l) => [l.tile, l]))('%s: its words can be read', (tile, look) => {
        expect(contrast(look.main, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
        expect(contrast(look.main, look.tint)).toBeGreaterThanOrEqual(4.5);
        // The second colour carries dark labels.
        expect(contrast(look.pop, '#1C2233')).toBeGreaterThanOrEqual(4.5);
    });
});

describe.each(Object.keys(COVERS))('%s', (id) => {
    // The older bullet journal keeps its 66 pages; the drawn one has its own.
    const pages = id === 'bullet-journal' ? 66 : EDITIONS.find((e) => e.id === id).pages;
    const years = id === 'bullet-journal' ? [undefined, 2027] : [undefined];
    test.each(['A4', 'A5'].flatMap((size) => years.map((year) => [size, year])))('%s, year %s: its pages, all writing space inside the margins and tiles on the sheet', (size, year) => {
        const { doc, shapes } = built(id, size, { year });
        expect(doc.getNumberOfPages()).toBe(pages);
        const paper = PAPER_SIZES[size];
        const L = new BulletJournal('x')._layout(paper);
        shapes.filter((s) => ['line', 'text'].includes(s.kind)).forEach((s) => {
            expect(s.x1).toBeGreaterThanOrEqual(L.margin - EPS);
            expect(s.x2).toBeLessThanOrEqual(L.right + EPS);
            expect(s.y2).toBeLessThanOrEqual(paper.height);
        });
        shapes.filter((s) => s.kind === 'rect').forEach((s) => {
            expect(s.x1).toBeGreaterThanOrEqual(-EPS);
            expect(s.x2).toBeLessThanOrEqual(paper.width + 0.11);
        });
    });
});

test('a title never runs under the slip for the date', () => {
    const { shapes } = built('teacher-planner', 'A5');
    const slips = shapes.filter((s) => s.kind === 'text' && ['Week of', 'Month of', 'Subject'].includes(s.text));
    expect(slips.length).toBeGreaterThan(0);
    slips.forEach((slip) => {
        const title = shapes.find((s) => s.page === slip.page && ['Lesson Plan', 'Attendance', 'Marks Register'].includes(s.text));
        expect(title.x2).toBeLessThan(slip.x1);
    });
});

test('a long name is shrunk to fit its line on the cover', () => {
    const owner = 'Venkata Satyanarayana Lakshmi Narasimha';
    const { shapes } = built('bullet-journal', 'A5', { owner });
    const name = shapes.find((s) => s.page === 1 && s.text === owner);
    const rule = shapes.find((s) => s.page === 1 && s.kind === 'line');
    expect(name.x1).toBeGreaterThanOrEqual(rule.x1 - EPS);
    expect(name.x2).toBeLessThanOrEqual(rule.x2 + EPS);
});

test('the tracker has as many days as the month', () => {
    const { shapes } = built('bullet-journal', 'A4', { year: 2027 });
    // February's tracker: page 19, four pages a month, the fourth of them.
    const circles = shapes.filter((s) => s.page === 19 + 4 + 3 && s.kind === 'circle' && s.y1 > 30);
    expect(circles).toHaveLength(8 * 28);
});

test('black and white keeps the plain pages', () => {
    const plain = new BulletJournal('Bullet Journal', 'monochrome');
    expect(plain.look).toBeUndefined();
    const { shapes } = built('bullet-journal', 'A4', { colorScheme: 'monochrome' });
    expect(shapes.filter((s) => s.page === 4 && s.kind === 'roundedRect')).toHaveLength(0);
    expect(typeof mosaic(BulletJournal)).toBe('function');
});
