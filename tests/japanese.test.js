// The Japanese style of the journals for adults (src/pages/japanese.js),
// against the real jsPDF.

import { Buffer } from 'node:buffer';
import { EDITIONS, PAPER_SIZES, BulletJournal, buildEdition } from '../src/bujo.js';
import { JAPANESE_COVERS, JAPANESE_LOOKS } from '../src/pages/japanese.js';
import { EPS, record } from './helpers/drawing.js';

function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const contrast = (a, b) => {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (light + 0.05) / (dark + 0.05);
};

function built(id, size, options) {
    let shapes;
    const original = BulletJournal.prototype.createDocument;
    BulletJournal.prototype.createDocument = function (paperSize) {
        const doc = original.call(this, paperSize);
        shapes = record(doc);
        return doc;
    };
    try {
        return { doc: buildEdition(id, size, { style: 'japanese', ...options }), shapes };
    } finally {
        BulletJournal.prototype.createDocument = original;
    }
}

test('each month has a scene of its own, and words that can be read', () => {
    expect(new Set(JAPANESE_LOOKS.map((l) => l.scene)).size).toBe(12);
    JAPANESE_LOOKS.forEach((look) => {
        expect(contrast(look.main, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
        expect(contrast(look.main, look.tint)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(look.pop, '#1C2233')).toBeGreaterThanOrEqual(4.5);
    });
});

test.each(Object.keys(JAPANESE_COVERS).flatMap((id) => ['A4', 'A5'].map((size) => [id, size])))('%s %s: the same pages, and all words inside the margins', (id, size) => {
    const { doc, shapes } = built(id, size, { owner: 'Seetha Rao' });
    expect(doc.getNumberOfPages()).toBe(id === 'bullet-journal' ? 66 : EDITIONS.find((e) => e.id === id).pages);
    const L = new BulletJournal('x')._layout(PAPER_SIZES[size]);
    shapes.filter((s) => s.kind === 'text').forEach((s) => {
        expect(s.x1).toBeGreaterThanOrEqual(L.margin - EPS);
        expect(s.x2).toBeLessThanOrEqual(L.right + EPS);
    });
    expect(shapes.filter((s) => s.text === 'Seetha Rao')).toHaveLength(1);
});

test('the same journal gives the same bytes, and other bytes than the other styles', () => {
    const bytes = (options) => Buffer.from(buildEdition('habit-tracker', 'A5', options).output('arraybuffer'));
    expect(bytes({ style: 'japanese' }).equals(bytes({ style: 'japanese' }))).toBe(true);
    expect(bytes({ style: 'japanese' }).equals(bytes({}))).toBe(false);
    expect(bytes({ style: 'mosaic' }).equals(bytes({}))).toBe(false);
    expect(bytes({ style: 'drawn' }).equals(bytes({ style: 'mosaic' }))).toBe(false);
});

test('a style that does not exist, or a journal for children, is refused', () => {
    expect(() => buildEdition('bullet-journal', 'A4', { style: 'other' })).toThrow('Unknown style');
    expect(() => buildEdition('kids-handwriting-journal', 'A4', { style: 'japanese' })).toThrow('one style');
});
