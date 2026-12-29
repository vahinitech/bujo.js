// All the drawn scenes together (Japanese in sumi.js, Indian in bharat.js),
// and what a seed makes of them: a scene, a set of colours and a layout for
// the cover. The two mix freely: a kolam frame can hold a Japanese scene.

import { INDIAN_SCENES, INDIAN_SPRIGS, kolamBorder } from './bharat.js';
import { COLOURS, Chance, INK_SCENES, INK_SPRIGS, Ink, PALETTES, mix } from './sumi.js';

const SCENES = Object.freeze({ ...INK_SCENES, ...INDIAN_SCENES });
const SPRIGS = Object.freeze({ ...INK_SPRIGS, ...INDIAN_SPRIGS });
const WASHI = '#F7F1E4'; // warm paper, for the covers

/** A set of colours in full. In `mono` everything is a shade of the ink. */
function coloursOf(set, paper = COLOURS.paper, mono = false) {
    if (!mono) return { ...COLOURS, ...PALETTES[set], paper };
    const grey = (k) => mix(COLOURS.paper, COLOURS.ink, k);
    return { ink: COLOURS.ink, paper: COLOURS.paper, red: grey(0.8), indigo: grey(0.85), moss: grey(0.75), gold: grey(0.3), pink: grey(0.1), rose: grey(0.6) };
}

/* ---- a design for a whole journal ---- */

const LAYOUTS = Object.freeze(['field', 'window', 'scroll', 'screen', 'frame']);

/**
 * The scenes and small drawings to choose from. `mix` is both sets, but for
 * the temple: a place of worship is drawn only for someone who asked for
 * Indian scenes, never as a surprise.
 */
const SETS = Object.freeze({
    mix: { scenes: Object.keys(SCENES).filter((name) => name !== 'temple'), sprigs: Object.keys(SPRIGS) },
    japanese: { scenes: Object.keys(INK_SCENES), sprigs: Object.keys(INK_SPRIGS) },
    indian: { scenes: Object.keys(INDIAN_SCENES), sprigs: Object.keys(INDIAN_SPRIGS) }
});

/** Checks the `design` option: { from, scene, palette }, each one optional. */
function cleanDesign(design) {
    const { from, scene, palette } = design || {};
    const set = from || 'mix';
    if (!Object.hasOwn(SETS, set)) throw new Error(`Unknown set of scenes: ${set}`);
    if (scene && !SETS[set].scenes.includes(scene)) throw new Error(`Unknown scene: ${scene}`);
    if (palette && !Object.hasOwn(PALETTES, palette)) throw new Error(`Unknown colours: ${palette}`);
    return { from: set, scene: scene || null, palette: palette || null };
}

/** The choices as text for the file id; empty when all is left to the seed. */
function designKey(design) {
    const { from, scene, palette } = cleanDesign(design);
    return from === 'mix' && !scene && !palette ? '' : [from, scene || '', palette || ''].join('/');
}

/**
 * What a seed chooses: the scene, the colours and the layout of the cover.
 * `design` settles any of it beforehand (see cleanDesign).
 */
function designOf(seed, design) {
    const chosen = cleanDesign(design);
    const { from } = chosen;
    const c = new Chance(`design|${seed}`);
    const picked = c.pick(SETS[from].scenes);
    const scene = chosen.scene || picked;
    // A circle stands by itself: no window or panels round it.
    const alone = scene === 'enso' || scene === 'kolam';
    const palette = c.pick(Object.keys(PALETTES));
    // The kolam frame is Indian, and mangoes hang too high for a tall scroll.
    const layouts = LAYOUTS.filter((name) => !(name === 'frame' && from === 'japanese') && !(name === 'scroll' && scene === 'mango'));
    return { seed: String(seed), from, scene, palette: chosen.palette || palette, layout: alone ? 'plain' : c.pick(layouts) };
}

/**
 * The art of a cover on a 210 by 297 sheet. Returns where the words go:
 * { x, y, room } for the title, `name` for the line below it and `foot`.
 */
function drawCoverArt(doc, design, { x = 0, y = 0, k = 1, width = 210 * k, height = 297 * k, mono = false } = {}) {
    const { seed, scene, palette, layout } = design;
    const at = (bx, by, w, h) => ({ x: x + bx * k, y: y + by * k, w: w * k, h: h * k });
    const paper = mono ? COLOURS.paper : WASHI;
    const options = { paper, palette, mono };
    const { ink } = coloursOf(palette, paper, mono);
    const b = new Ink(doc, 0, 0);
    b.out('q');
    b.fill(paper, b.box(0, 0, width, height));
    b.out('Q');
    if (layout === 'field') {
        const top = y + 66 * k;
        drawScene(doc, scene, seed, { x: 0, y: top, w: width, h: height - top }, options);
        return { x: 20, y: 34, room: 170, name: 46, foot: 57 };
    }
    if (layout === 'window') {
        const box = at(27, 74, 156, 156);
        const round = (pen) => pen.oval(box.w / 2, box.h / 2, box.w / 2);
        drawScene(doc, scene, seed, box, { ...options, clip: round });
        const ring = new Ink(doc, box.x, box.y);
        ring.out('q');
        ring.stroke(ink, 0.5 * k, ring.oval(box.w / 2, box.h / 2, box.w / 2 + 2.6 * k));
        ring.out('Q');
        return { x: 105, y: 42, room: 170, name: 254, foot: 285, align: 'center' };
    }
    if (layout === 'scroll') {
        const box = at(98, 24, 92, 249);
        drawScene(doc, scene, seed, box, options);
        return { x: 20, y: 38, room: 70, name: 268, foot: 285, stack: true };
    }
    if (layout === 'screen') {
        // Four panels of a folding screen, one picture running across them.
        const box = at(20, 70, 170, 200);
        const panels = (pen) => [0, 1, 2, 3].map((n) => pen.box(n * 43.5 * k, (n % 2 ? 7 : 0) * k, 39.5 * k, 193 * k)).join('\n');
        drawScene(doc, scene, seed, box, { ...options, clip: panels });
        return { x: 20, y: 38, room: 170, name: 50, foot: 285 };
    }
    if (layout === 'frame') {
        // A kolam border, with the picture inside it.
        const box = at(20, 62, 170, 212);
        const frame = new Ink(doc, box.x, box.y);
        frame.out('q');
        const deep = kolamBorder(frame, new Chance(`frame|${seed}`), box.w, box.h, 15 * k, coloursOf(palette, paper, mono)) + 2.5 * k;
        frame.out('Q');
        drawScene(doc, scene, seed, { x: box.x + deep, y: box.y + deep, w: box.w - deep * 2, h: box.h - deep * 2 }, options);
        return { x: 20, y: 36, room: 170, name: 48, foot: 285 };
    }
    drawScene(doc, scene, seed, at(12, 52, 186, 225), options);
    return { x: 20, y: 38, room: 170, name: 50, foot: 285 };
}

/**
 * Draws one scene in a box, in millimetres. `seed` is any text or number.
 * options: { mono, paper } for ink alone, and the colour of the page.
 */
function drawScene(doc, name, seed, { x, y, w, h }, { mono = false, paper = COLOURS.paper, sprig = false, palette: set = 'sumi', clip } = {}) {
    const list = sprig ? SPRIGS : SCENES;
    if (!Object.hasOwn(list, name)) throw new Error(`Unknown scene: ${name}`);
    const palette = coloursOf(set, paper, mono);
    const b = new Ink(doc, x, y);
    b.within(clip ? clip(b) : b.box(0, 0, w, h), () => list[name](b, new Chance(`${name}|${seed}`), w, h, palette));
}

export { SCENES, SETS, SPRIGS, coloursOf, designKey, designOf, drawCoverArt, drawScene };
