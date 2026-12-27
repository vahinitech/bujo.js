// The bullet journal in colour (src/pages/vibrant.js), against the real
// jsPDF and the real pictures.

import { BulletJournal, PAPER_SIZES, buildEdition, usedPictures } from '../src/bujo.js';
import { MONTH_LOOKS, vibrant } from '../src/pages/vibrant.js';
import { EPS, FOOTER, loadTestArt, record } from './helpers/drawing.js';

const { art } = loadTestArt();

function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function built(size, options) {
    let shapes;
    const original = BulletJournal.prototype.createDocument;
    BulletJournal.prototype.createDocument = function (paperSize) {
        const doc = original.call(this, paperSize);
        shapes = record(doc);
        return doc;
    };
    try {
        return { doc: buildEdition('bullet-journal', size, { footer: FOOTER, art, ...options }), shapes };
    } finally {
        BulletJournal.prototype.createDocument = original;
    }
}

describe('the months\' looks', () => {
    test('twelve months, each with its own colour and picture', () => {
        expect(MONTH_LOOKS).toHaveLength(12);
        expect(new Set(MONTH_LOOKS.map((l) => l.main)).size).toBe(12);
        expect(new Set(MONTH_LOOKS.map((l) => l.picture)).size).toBe(12);
        const used = usedPictures('bullet-journal');
        MONTH_LOOKS.forEach((l) => expect(used).toContain(l.picture));
    });

    test.each(MONTH_LOOKS.map((l) => [l.main, l.tint]))('%s can be read with white text on it, and on its tint %s', (main, tint) => {
        expect(1.05 / (luminance(main) + 0.05)).toBeGreaterThanOrEqual(4.5);
        expect((luminance(tint) + 0.05) / (luminance(main) + 0.05)).toBeGreaterThanOrEqual(4.5);
    });
});

describe.each(['A4', 'A5'])('%s', (size) => {
    test.each([[undefined], [2027]])('year %s: 66 pages, and all writing space inside the margins', (year) => {
        const { doc, shapes } = built(size, { year });
        expect(doc.getNumberOfPages()).toBe(66);
        const L = new BulletJournal('x')._layout(PAPER_SIZES[size]);
        shapes.filter((s) => s.page > 1 && ['line', 'text', 'addImage'].includes(s.kind)).forEach((s) => {
            expect(s.x1).toBeGreaterThanOrEqual(L.margin - EPS);
            expect(s.x2).toBeLessThanOrEqual(L.right + EPS);
        });
    });
});

test('a long name is shrunk to fit its ribbon on the cover', () => {
    const owner = 'Venkata Satyanarayana Lakshmi Narasimha';
    const { shapes } = built('A5', { owner });
    const name = shapes.find((s) => s.page === 1 && s.text === owner);
    const ribbon = shapes.filter((s) => s.page === 1 && s.kind === 'roundedRect' && s.y1 < name.y1 && s.y2 > name.y1)[0];
    expect(name.x1).toBeGreaterThan(ribbon.x1);
    expect(name.x2).toBeLessThan(ribbon.x2);
});

test('the tracker has as many days as the month', () => {
    const { shapes } = built('A4', { year: 2027 });
    // February's tracker: page 19, four pages a month, the fourth of them.
    const circles = shapes.filter((s) => s.page === 19 + 4 + 3 && s.kind === 'circle');
    expect(circles).toHaveLength(8 * 28);
});

test('black and white keeps the plain pages', () => {
    const plain = new BulletJournal('Bullet Journal', 'monochrome');
    expect(plain.look).toBeUndefined();
    const { shapes } = built('A4', { colorScheme: 'monochrome' });
    expect(shapes.filter((s) => s.page === 4 && s.kind === 'roundedRect')).toHaveLength(0);
    expect(typeof vibrant(BulletJournal)).toBe('function');
});
