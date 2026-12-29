// The ink art drawn from a seed (src/pages/sumi.js), against the real jsPDF.

import { Buffer } from 'node:buffer';
import { jsPDF } from 'jspdf';
import { PALETTES, SCENES, SPRIGS, designOf, drawCoverArt, drawScene } from '../src/pages/sumi.js';

const BOX = { x: 20, y: 20, w: 147, h: 210 };

function bytes(draw) {
    const doc = new jsPDF({ unit: 'mm', format: [210, 297], compress: true });
    doc.setCreationDate("D:20240101000000+00'00'");
    doc.setFileId('0'.repeat(32));
    draw(doc);
    return Buffer.from(doc.output('arraybuffer'));
}
const scene = (name, seed, options) => bytes((doc) => drawScene(doc, name, seed, BOX, options));

describe.each([
    ...Object.keys(SCENES).map((name) => [name, {}]),
    ...Object.keys(SPRIGS).map((name) => [name, { sprig: true }])
])('%s %j', (name, options) => {
    test('the same seed gives the same bytes and another seed does not', () => {
        const one = scene(name, 'Asha', options);
        expect(scene(name, 'Asha', options).equals(one)).toBe(true);
        expect(scene(name, 'Ravi', options).equals(one)).toBe(false);
    });

    test('neither the clock nor Math.random is used, and every number is finite', () => {
        const random = jest.spyOn(Math, 'random').mockImplementation(() => { throw new Error('Math.random'); });
        const now = jest.spyOn(Date, 'now').mockImplementation(() => { throw new Error('Date.now'); });
        const out = [];
        try {
            const internal = { pageSize: { getHeight: () => 297 }, write: (text) => out.push(text) };
            for (let n = 0; n < 12; n++) drawScene({ internal }, name, n, BOX, { ...options, mono: n % 2 === 1 });
        } finally {
            random.mockRestore();
            now.mockRestore();
        }
        expect(out.length).toBeGreaterThan(12);
        expect(out.some((text) => /NaN|Infinity|undefined/.test(text))).toBe(false);
        // Every saved state is restored, so nothing leaks into the page.
        const ops = out.join('\n').split('\n');
        expect(ops.filter((op) => op === 'q')).toHaveLength(ops.filter((op) => op === 'Q').length);
    });
});

test('a seed picks the scene, colours and layout, and names spread over all of them', () => {
    const designs = Array.from({ length: 300 }, (_, n) => designOf(`name ${n}`));
    expect(designOf('Asha')).toEqual(designOf('Asha'));
    expect(new Set(designs.map((d) => d.scene))).toEqual(new Set(Object.keys(SCENES)));
    expect(new Set(designs.map((d) => d.palette))).toEqual(new Set(Object.keys(PALETTES)));
    expect(new Set(designs.map((d) => d.layout))).toEqual(new Set(['field', 'window', 'scroll', 'screen', 'plain']));
    expect(designs.filter((d) => d.scene === 'enso').every((d) => d.layout === 'plain')).toBe(true);
});

test.each(['field', 'window', 'scroll', 'screen', 'plain'])('the %s cover is drawn and says where its words go', (layout) => {
    let words;
    const out = bytes((doc) => {
        words = drawCoverArt(doc, { seed: 'Asha', scene: 'mountains', palette: 'ai', layout });
    });
    expect(out.length).toBeGreaterThan(5000);
    expect(words.x).toBeGreaterThanOrEqual(20);
    expect(words.name).toBeGreaterThan(words.y);
});

test('an unknown scene is refused', () => {
    expect(() => scene('toString', 'Asha')).toThrow('Unknown scene');
});
