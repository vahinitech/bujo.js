// The journals with art drawn from a seed (src/pages/drawn.js) and the page
// about the publisher (src/pages/about.js), against the real jsPDF.

import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { BulletJournal, EDITIONS, PAPER_SIZES, buildEdition, editionPages } from '../src/bujo.js';
import { FIRST_SEEDS, monthScenes } from '../src/pages/drawn.js';
import { SETS, designOf } from '../src/pages/scenes.js';
import { EPS, FOOTER, record } from './helpers/drawing.js';

jest.setTimeout(60000);

const DIR = resolve(__dirname, '..', 'ink');
const ink = { fonts: {} };
JSON.parse(readFileSync(join(DIR, 'ink.json'), 'utf8')).fonts.forEach((f) => {
    ink.fonts[f.face] = readFileSync(join(DIR, f.file)).toString('base64');
});
const ABOUT = {
    title: 'About us',
    intro: 'This journal is free. '.repeat(8),
    sections: [
        { heading: 'Read more', text: 'Words about it. '.repeat(10), more: { text: 'example.com', url: 'https://example.com/?ref=a' }, qr: Array.from({ length: 21 }, (_, r) => Array.from({ length: 21 }, (__, c) => ((r * c) % 3 ? 1 : 0)).join('')) },
        { heading: 'Notes', links: [{ text: 'One', url: 'https://example.com/1' }, { text: 'Two', url: 'https://example.com/2' }] }
    ]
};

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
const bytes = (id, options) => Buffer.from(buildEdition(id, 'A5', { ink, footer: FOOTER, ...options }).output('arraybuffer'));
const words = (shapes, page) => shapes.filter((s) => s.kind === 'text' && (!page || s.page === page)).map((s) => s.text);
const isHole = (s) => s.kind === 'circle' && [6, 8].some((d) => Math.abs(s.x2 - s.x1 - d) < 1e-6);

describe('the drawn bullet journal', () => {
    test.each(['A4', 'A5', 'Letter'])('%s: undated, every page numbered, words and rules on the paper', (size) => {
        const { doc, shapes } = built('bullet-journal', size, { owner: 'Seetha Rao' });
        const pages = EDITIONS.find((e) => e.id === 'bullet-journal').pages;
        expect(doc.getNumberOfPages()).toBe(pages);
        const { width, height } = PAPER_SIZES[size];
        shapes.filter((s) => ['text', 'line'].includes(s.kind)).forEach((s) => {
            expect(s.x1).toBeGreaterThan(width * 0.05);
            expect(s.x2).toBeLessThan(width * 0.95);
            expect(s.y2).toBeLessThan(height * 0.98);
        });
        for (let p = 2; p <= pages; p++) expect(words(shapes, p)).toContain(String(p));
        const all = words(shapes);
        expect(all.filter((t) => t === FOOTER)).toHaveLength(pages);
        expect(all.filter((t) => t === 'Seetha Rao')).toHaveLength(1);
        // Undated: no month's name, no year, nothing left over from a missing one.
        expect(all.filter((t) => /January|December|20\d\d|null|undefined|NaN/.test(t))).toEqual([]);
        expect(all.filter((t) => t === 'Week of')).toHaveLength(12 * 5 * 2);
    });

    test('the index names the page each month starts on', () => {
        const { shapes } = built('bullet-journal', 'A4');
        const index = shapes.filter((s) => s.kind === 'text' && s.page === 3);
        for (let m = 1; m <= 12; m++) {
            const row = index.find((s) => s.text === `Month ${m}`);
            const page = Number(index.find((s) => s !== row && Math.abs(s.y1 - row.y1) < EPS && /^\d+$/.test(s.text)).text);
            expect(page % 2).toBe(1);
            expect(words(shapes, page + 1)).toContain(`Month ${m}`);
        }
    });

    test('with a year it has that year\'s dates and weeks', () => {
        const { doc, shapes } = built('bullet-journal', 'A4', { year: 2028 });
        expect(doc.getNumberOfPages() % 2).toBe(0);
        expect(words(shapes)).toEqual(expect.arrayContaining(['January', 'February habits', 'Week 1', '27 December to 2 January']));
        expect(words(shapes).filter((t) => /null|undefined|NaN/.test(t))).toEqual([]);
    });

    test('one month is its fourteen pages, numbered as in the book', () => {
        const { doc, shapes } = built('bullet-journal', 'A4', { month: 3, about: ABOUT });
        expect(doc.getNumberOfPages()).toBe(14);
        expect(words(shapes, 1)).toContain('35');
        expect(words(shapes)).not.toContain(ABOUT.title);
        expect(() => buildEdition('bullet-journal', 'A4', { month: 13 })).toThrow('Month');
        expect(() => buildEdition('habit-tracker', 'A4', { month: 1 })).toThrow('Month');
    });

    test('the hole marks stay clear of the writing and the art', () => {
        const { shapes } = built('bullet-journal', 'A4', { month: 2 });
        const holes = shapes.filter(isHole);
        expect(holes).toHaveLength(14 * 2);
        holes.forEach((h) => shapes.filter((s) => s.page === h.page && !isHole(s) && s.y2 > h.y1 && s.y1 < h.y2).forEach((s) => {
            expect(s.x1 > h.x2 + 1 || s.x2 < h.x1 - 1).toBe(true);
        }));
    });

    test('it also builds in black and white, and without the typefaces', () => {
        [{ colorScheme: 'monochrome' }, { ink: undefined }].forEach((options) => {
            expect(built('bullet-journal', 'A5', { month: 1, ...options }).doc.getNumberOfPages()).toBe(14);
        });
    });
});

test.each(Object.keys(FIRST_SEEDS))('%s: the name or the seed picks the art, and the same choice gives the same bytes', (id) => {
    const month = id === 'bullet-journal' ? { month: 1 } : {};
    const plain = bytes(id, month);
    expect(bytes(id, month).equals(plain)).toBe(true);
    expect(bytes(id, { ...month, owner: '' }).equals(plain)).toBe(true);
    expect(bytes(id, { ...month, seed: FIRST_SEEDS[id] }).equals(plain)).toBe(true);
    expect(bytes(id, { ...month, seed: 'another' }).equals(plain)).toBe(false);
    expect(bytes(id, { ...month, owner: 'Seetha Rao' }).equals(plain)).toBe(false);
});

test('a chosen style changes the art and never the writing', () => {
    const plain = bytes('habit-tracker');
    expect(bytes('habit-tracker', { design: { from: 'mix' } }).equals(plain)).toBe(true);
    [{ from: 'japanese' }, { from: 'indian' }, { scene: 'waves' }, { palette: 'ume' }].forEach((design) => {
        ['habit-tracker', 'bullet-journal'].forEach((id) => {
            const month = id === 'bullet-journal' ? { month: 1 } : {};
            const one = built(id, 'A5', { design, ...month });
            const without = built(id, 'A5', month);
            expect(one.doc.getNumberOfPages()).toBe(without.doc.getNumberOfPages());
            if (id === 'habit-tracker') expect(words(one.shapes)).toEqual(words(without.shapes));
            expect(one.doc.getFileId()).not.toBe(without.doc.getFileId());
        });
    });
    expect(() => buildEdition('habit-tracker', 'A5', { style: 'mosaic', design: {} })).toThrow('Design');
    expect(() => buildEdition('dot-grid-page', 'A5', { design: {} })).toThrow();
});

test('every layout leaves room for the longest title and a long name', () => {
    const seeds = {};
    for (let n = 0; Object.keys(seeds).length < 6; n++) seeds[designOf(n).layout] ??= n;
    Object.values(seeds).forEach((seed) => {
        const owner = 'Venkata Satyanarayana Lakshmi Narasimha';
        const { shapes } = built('advocate-case-diary', 'A5', { seed, owner });
        const { width } = PAPER_SIZES.A5;
        shapes.filter((s) => s.page === 1 && s.kind === 'text').forEach((s) => {
            expect(s.x1).toBeGreaterThan(width * 0.05);
            expect(s.x2).toBeLessThan(width * 0.95);
        });
        expect(words(shapes, 1)).toContain(owner);
    });
});

test('twelve months, none like the one before, and a seed that is not text or a number is refused', () => {
    for (let n = 0; n < 50; n++) {
        const list = monthScenes(n);
        expect(list).toHaveLength(12);
        expect(new Set(list).size).toBe(12);
        list.slice(1).forEach((scene, i) => expect(scene).not.toBe(list[i]));
    }
    expect(monthScenes('a', 2027)).toEqual(monthScenes('a', 2027));
    ['japanese', 'indian'].forEach((from) => [undefined, 2027].forEach((year) => {
        const list = monthScenes('a', year, from);
        expect(list).toHaveLength(12);
        list.forEach((scene, i) => {
            expect(SETS[from].scenes).toContain(scene);
            expect(scene).not.toBe(list[i - 1]);
        });
    }));
    [{}, 'x'.repeat(81)].forEach((seed) => expect(() => buildEdition('habit-tracker', 'A4', { seed })).toThrow('Seed'));
});

describe('the page about the publisher', () => {
    test.each(EDITIONS.map((e) => e.id))('%s: last, once, and counted', (id) => {
        const { doc, shapes } = built(id, 'A5', { about: ABOUT });
        const pages = editionPages(id, { about: ABOUT });
        expect(doc.getNumberOfPages()).toBe(pages);
        const titles = shapes.filter((s) => s.text === ABOUT.title).map((s) => s.page);
        expect(titles).toEqual([pages]);
        const { width, height } = PAPER_SIZES.A5;
        shapes.filter((s) => s.page === pages && !isHole(s)).forEach((s) => {
            expect(s.x1).toBeGreaterThan(width * 0.05);
            expect(s.x2).toBeLessThan(width * 0.95);
            expect(s.y2).toBeLessThan(height * 0.98);
        });
        expect(Buffer.from(doc.output('arraybuffer')).toString('latin1')).toContain('https://example.com/?ref=a');
    });

    test('a section can name the journal it is in, with a code for each', () => {
        const code = (n) => Array.from({ length: 21 }, (_, r) => Array.from({ length: 21 }, (__, c) => ((r + c) % n ? 1 : 0)).join(''));
        const about = { ...ABOUT, sections: [{ heading: 'Did this help?', scan: 'Scan to answer', more: { text: 'Tell us', url: 'https://example.com/?s={id}' }, qr: { 'habit-tracker': code(2), 'bullet-journal': code(3), 'bullet-journal-2027': code(4) } }] };
        ['habit-tracker', 'bullet-journal', 'bullet-journal-2027'].forEach((id) => {
            const { doc, shapes } = built(id, 'A5', { about });
            expect(Buffer.from(doc.output('arraybuffer')).toString('latin1')).toContain(`https://example.com/?s=${id})`);
            expect(shapes.filter((s) => s.text === 'Scan to answer')).toHaveLength(1);
            expect(shapes.filter((s) => s.text === 'Scan to open')).toHaveLength(0);
        });
        expect(() => buildEdition('teacher-planner', 'A4', { about })).toThrow('no qr for teacher-planner');
    });

    test('a section can be kept to some journals', () => {
        const about = { ...ABOUT, sections: [{ heading: 'For children', text: 'Yes.', only: ['kids-handwriting-journal'] }, { heading: 'For all', text: 'Yes.' }] };
        const headings = (id) => built(id, 'A5', { about }).shapes.filter((s) => /^For /.test(s.text || '')).map((s) => s.text);
        expect(headings('kids-handwriting-journal')).toEqual(['For children', 'For all']);
        expect(headings('habit-tracker')).toEqual(['For all']);
        expect(() => buildEdition('habit-tracker', 'A5', { about: { ...about, sections: about.sections.slice(0, 1) } })).toThrow('sections');
        expect(() => buildEdition('habit-tracker', 'A5', { about: { ...about, sections: [{ heading: 'A', only: 'x' }] } })).toThrow('only');
    });

    test('words, links or a code it cannot use are refused', () => {
        const bad = (change) => () => buildEdition('habit-tracker', 'A5', { about: { ...ABOUT, ...change } });
        expect(bad({ title: '' })).toThrow('title');
        expect(bad({ intro: 'x'.repeat(500) })).toThrow('intro');
        expect(bad({ sections: [] })).toThrow('sections');
        expect(bad({ sections: [{ heading: 'A', more: { text: 'x', url: 'http://example.com' } }] })).toThrow('https');
        expect(bad({ sections: [{ heading: 'A', qr: ['101'] }] })).toThrow('qr');
    });
});
