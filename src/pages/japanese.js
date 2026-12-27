// The journals for adults in a Japanese style: a scene of the season for
// each month, and old textile patterns in the bands. Everything is drawn here
// as shapes, from no existing artwork; the patterns (waves, hemp leaf,
// linked circles, tortoiseshell, scales, checks, arrow feathers) are
// traditional ones in common use. It changes only the art and the colours of
// mosaic.js: the pages and their writing space are the same.

import { mosaic } from './mosaic.js';

const SUMI = '#1E2430'; // ink black
const WASHI = '#FAF4E6'; // paper
const SHU = '#C63D2B'; // vermilion
const GOLD = '#D9AE55';
const SAKURA = '#F4C7CC';
const TAU = Math.PI * 2;

const LOOKS = Object.freeze([
    { main: '#22406A', pop: '#E5BE6E', third: SHU, tint: '#EAEFF6', line: '#B5C4D9', scene: 'mountain', pattern: 'waves' },
    { main: '#8C2F45', pop: '#F0B9BF', third: GOLD, tint: '#F9ECEE', line: '#E0BAC2', scene: 'plum', pattern: 'linked' },
    { main: '#A53A5C', pop: '#F9D3D8', third: '#F4C7CC', tint: '#FBEDF0', line: '#E9BFCB', scene: 'cherry', pattern: 'hemp' },
    { main: '#4A6430', pop: '#D5DE9C', third: GOLD, tint: '#EFF4E6', line: '#C4D2AD', scene: 'tea', pattern: 'arrows' },
    { main: '#2B6152', pop: '#B9DBB4', third: GOLD, tint: '#E8F2EE', line: '#B2D0C6', scene: 'bamboo', pattern: 'hemp' },
    { main: '#584579', pop: '#CDBDE6', third: SHU, tint: '#F0EDF6', line: '#C9BEDC', scene: 'rain', pattern: 'tortoise' },
    { main: '#1C5D80', pop: '#A9D5DE', third: SHU, tint: '#E6F0F5', line: '#AECDDB', scene: 'sea', pattern: 'waves' },
    { main: '#B23425', pop: '#F2CB80', third: '#22406A', tint: '#FBECEA', line: '#EBBDB6', scene: 'fans', pattern: 'checks' },
    { main: '#3B4A5E', pop: '#EBCB83', third: '#EBCB83', tint: '#EDF0F4', line: '#BFC8D4', scene: 'moon', pattern: 'linked' },
    { main: '#A3461A', pop: '#F4C783', third: SHU, tint: '#FAEEE7', line: '#E6C2AE', scene: 'maple', pattern: 'scales' },
    { main: '#7C5B14', pop: '#F0D283', third: '#8C2F45', tint: '#F8F2E2', line: '#DDCB9E', scene: 'chrysanthemum', pattern: 'tortoise' },
    { main: '#2A3A5C', pop: '#D5E0EC', third: SHU, tint: '#EBEEF4', line: '#B9C3D5', scene: 'snow', pattern: 'hemp' }
].map((look) => Object.freeze(look)));

/** Each journal's cover: the month whose colours and scene it takes. */
const JAPANESE_COVERS = Object.freeze({
    'bullet-journal': { look: 1, tiles: [1] },
    'habit-tracker': { look: 5, tiles: [5] },
    'teacher-planner': { look: 3, tiles: [3, 10, 5, 7] },
    'advocate-case-diary': { look: 9, tiles: [9, 1, 8, 11] }
});

/** Draws in millimetres from the corner of a box. */
class Brush {
    constructor(doc, x, y) {
        Object.assign(this, { doc, x, y });
    }

    circle(cx, cy, r, color) {
        this.doc.setFillColor(color);
        this.doc.circle(this.x + cx, this.y + cy, r, 'F');
    }

    ring(cx, cy, r, color, width) {
        this._pen(color, width);
        this.doc.circle(this.x + cx, this.y + cy, r, 'S');
    }

    rect(x, y, w, h, color) {
        this.doc.setFillColor(color);
        this.doc.rect(this.x + x, this.y + y, w, h, 'F');
    }

    bar(x, y, w, h, color) {
        this.doc.setFillColor(color);
        this.doc.roundedRect(this.x + x, this.y + y, w, h, h / 2, h / 2, 'F');
    }

    _pen(color, width) {
        this.doc.setDrawColor(color);
        this.doc.setLineWidth(width);
    }

    line(x1, y1, x2, y2, color, width) {
        this._pen(color, width);
        this.doc.line(this.x + x1, this.y + y1, this.x + x2, this.y + y2);
    }

    /** points: the start, then [x, y] for a line or six numbers for a curve. */
    path([start, ...rest], style = 'F', closed = true) {
        let [px, py] = start;
        const steps = rest.map((to) => {
            const step = to.map((v, n) => v - (n % 2 ? py : px));
            [px, py] = to.slice(-2);
            return step;
        });
        this.doc.lines(steps, this.x + start[0], this.y + start[1], [1, 1], style, closed);
    }

    shape(points, color) {
        this.doc.setFillColor(color);
        this.path(points);
    }

    stroke(points, color, width) {
        this._pen(color, width);
        this.path(points, 'S', false);
    }

    /** A shape given around (0, 0), turned and moved to (cx, cy). */
    turned(points, cx, cy, turn, color) {
        const [c, s] = [Math.cos(turn), Math.sin(turn)];
        this.shape(points.map((p) => p.flatMap((v, n) => (n % 2 ? [] : [cx + v * c - p[n + 1] * s, cy + v * s + p[n + 1] * c]))), color);
    }
}

/** Runs `draw` with everything outside the box cut away. */
function within(doc, x, y, w, h, draw) {
    doc.saveGraphicsState();
    doc.rect(x, y, w, h, null);
    doc.clip();
    doc.discardPath();
    draw(new Brush(doc, x, y));
    doc.restoreGraphicsState();
}

/* ---- Patterns, filling w by h: main ground, drawn in pop ---- */

function waves(b, w, h, r, ground, ink) {
    for (let row = 0; row * r * 0.5 < h + r; row++) {
        const y = row * r * 0.5 + r * 0.5;
        for (let x = row % 2 ? 0 : -r; x < w + r; x += r * 2) {
            [[1, ink], [0.86, ground], [0.66, ink], [0.52, ground], [0.32, ink]].forEach(([k, color]) => b.circle(x, y, r * k, color));
        }
    }
}

const PATTERNS = {
    waves: (b, w, h, u, look) => waves(b, w, h, u, look.main, look.pop),
    linked: (b, w, h, u, look) => {
        for (let x = 0; x < w + u; x += u) {
            for (let y = 0; y < h + u; y += u) b.ring(x, y, u, look.pop, u * 0.1);
        }
    },
    hemp: (b, w, h, u, look) => {
        // Triangles of side a; from each one's middle a line to its corners.
        const a = u * 1.7;
        const t = (a * Math.sqrt(3)) / 2;
        const pen = [look.pop, u * 0.08];
        for (let row = 0; row * t < h + t; row++) {
            for (let n = -1; n * a < w + a; n++) {
                const x = n * a + (row % 2 ? a / 2 : 0);
                const y = row * t;
                [[[x, y], [x + a, y], [x + a / 2, y + t]], [[x + a, y], [x + a * 1.5, y + t], [x + a / 2, y + t]]].forEach((tri) => {
                    const cx = (tri[0][0] + tri[1][0] + tri[2][0]) / 3;
                    const cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
                    tri.forEach(([px, py], i) => {
                        b.line(px, py, ...tri[(i + 1) % 3], ...pen);
                        b.line(px, py, cx, cy, ...pen);
                    });
                });
            }
        }
    },
    tortoise: (b, w, h, u, look) => {
        const r = u * 1.05;
        const hex = (cx, cy, k) => [0, 1, 2, 3, 4, 5].map((n) => [cx + r * k * Math.sin((n * TAU) / 6), cy - r * k * Math.cos((n * TAU) / 6)]);
        for (let row = 0; row * r * 1.5 < h + r * 2; row++) {
            for (let x = row % 2 ? (r * Math.sqrt(3)) / 2 : 0; x < w + r * 2; x += r * Math.sqrt(3)) {
                b.shape(hex(x, row * r * 1.5, 1), look.pop);
                b.shape(hex(x, row * r * 1.5, 0.88), look.main);
                b.shape(hex(x, row * r * 1.5, 0.6), look.pop);
                b.shape(hex(x, row * r * 1.5, 0.46), look.main);
            }
        }
    },
    scales: (b, w, h, u, look) => {
        const a = u * 1.6;
        for (let row = 0; row * a * 0.86 < h; row++) {
            for (let x = row % 2 ? -a / 2 : 0; x < w; x += a) b.shape([[x, (row + 1) * a * 0.86], [x + a / 2, row * a * 0.86], [x + a, (row + 1) * a * 0.86]], look.pop);
        }
    },
    checks: (b, w, h, u, look) => {
        const a = u * 1.12;
        for (let row = 0; row * a < h; row++) {
            for (let x = row % 2 ? a : 0; x < w; x += a * 2) b.rect(x, row * a, a, a, look.pop);
        }
    },
    arrows: (b, w, h, u, look) => {
        const a = u * 0.95;
        for (let col = 0; col * a < w; col++) {
            const [x, lean] = [col * a, col % 2 ? -1 : 1];
            for (let y = -a * 2 + (Math.floor(col / 2) % 2 ? a * 1.4 : 0); y < h + a; y += a * 2.8) {
                const [l, r] = lean > 0 ? [0, a * 0.8] : [a * 0.8, 0];
                b.shape([[x, y + l], [x + a * 0.92, y + r], [x + a * 0.92, y + r + a * 1.4], [x, y + l + a * 1.4]], look.pop);
            }
        }
    }
};

/* ---- Things in the scenes. Sizes in millimetres. ---- */

/** Bands of mist: rounded bars, one shifted from the next. */
function mist(b, x, y, w, color) {
    const t = w * 0.075;
    [[0.18, 0, 0.5], [0, 0.9, 0.8], [0.3, 1.8, 0.7], [0.1, 2.7, 0.42]].forEach(([dx, dy, k]) => b.bar(x + w * dx, y + t * dy, w * k, t, color));
}

function peak(b, cx, top, base, half, color, snow) {
    const at = (k) => half * (0.09 + 0.91 * k ** 1.7); // half the width, k down
    const side = (way, from, to) => Array.from({ length: 13 }, (_, n) => {
        const k = from + ((to - from) * n) / 12;
        return [cx + way * at(k), top + (base - top) * k];
    });
    b.shape([...side(-1, 1, 0), ...side(1, 0, 1)], color);
    if (!snow) return;
    const k = 0.34;
    const y = top + (base - top) * k;
    const drop = (base - top) * 0.12;
    const wide = at(k) * 2;
    const teeth = [0.1, 0.22, 0.36, 0.48, 0.62, 0.76, 0.9].map((t, n) => [cx + wide / 2 - wide * t, y + (n % 2 ? -drop * 0.5 : drop)]);
    b.shape([...side(-1, k, 0), ...side(1, 0, k), ...teeth], snow);
}

const PETAL = (r) => [[0, 0], [-r * 0.62, -r * 0.3, -r * 0.5, -r * 0.95, -r * 0.16, -r], [0, -r * 0.84], [r * 0.16, -r], [r * 0.5, -r * 0.95, r * 0.62, -r * 0.3, 0, 0]];

function blossom(b, cx, cy, r, turn, color, heart, round = false) {
    for (let n = 0; n < 5; n++) {
        const a = turn + (n * TAU) / 5;
        if (round) b.circle(cx + Math.sin(a) * r * 0.55, cy - Math.cos(a) * r * 0.55, r * 0.42, color);
        else b.turned(PETAL(r), cx, cy, a, color);
    }
    for (let n = 0; n < 5; n++) {
        const a = turn + ((n + 0.5) * TAU) / 5;
        b.line(cx, cy, cx + Math.sin(a) * r * 0.42, cy - Math.cos(a) * r * 0.42, heart, r * 0.06);
        b.circle(cx + Math.sin(a) * r * 0.42, cy - Math.cos(a) * r * 0.42, r * 0.07, heart);
    }
    b.circle(cx, cy, r * 0.13, heart);
}

/** A branch through the points, thinner towards its end. */
function branch(b, points, width, color) {
    for (let n = 0; n < points.length - 1; n++) {
        const at = width * (1 - (0.75 * n) / (points.length - 1));
        b.line(...points[n], ...points[n + 1], color, at);
        b.circle(...points[n + 1], at / 2, color);
    }
}

const LEAF = (l) => [[0, 0], [l * 0.25, -l * 0.17, l * 0.65, -l * 0.12, l, 0], [l * 0.65, l * 0.08, l * 0.25, l * 0.1, 0, 0]];

function maple(b, cx, cy, r, turn, color, vein) {
    const lobes = [[-2.35, 0.5], [-1.55, 0.82], [-0.75, 0.95], [0, 1.08], [0.75, 0.95], [1.55, 0.82], [2.35, 0.5]];
    const points = lobes.flatMap(([a, k], n) => {
        const to = (turned, reach) => [Math.sin(turned) * r * reach, -Math.cos(turned) * r * reach];
        const next = lobes[n + 1];
        const lobe = [to(a - 0.24, k * 0.6), to(a, k), to(a + 0.24, k * 0.6)];
        return next ? [...lobe, to((a + next[0]) / 2, 0.3)] : lobe;
    });
    points.push([0, r * 0.12]);
    b.turned(points, cx, cy, turn, color);
    const at = (x, y) => [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
    lobes.forEach(([a, k]) => b.line(cx, cy, ...at(Math.sin(a) * r * k * 0.75, -Math.cos(a) * r * k * 0.75), vein, r * 0.025));
    b.line(cx, cy, ...at(r * 0.06, r * 0.7), color, r * 0.07);
}

const wedge = (cx, cy, r1, r2, from, to) => {
    const arc = (r, a, z) => Array.from({ length: 9 }, (_, n) => {
        const t = a + ((z - a) * n) / 8;
        return [cx + r * Math.sin(t), cy - r * Math.cos(t)];
    });
    return [...arc(r2, from, to), ...arc(r1, to, from)];
};

function fan(b, cx, cy, r, turn, colors, rib) {
    const [paper, stripe, sun] = colors;
    const open = 1.12;
    const folds = 14;
    for (let n = 0; n < folds; n++) {
        const a = turn - open + (2 * open * n) / folds;
        const z = a + (2 * open) / folds;
        b.line(cx, cy, cx + r * 0.5 * Math.sin((a + z) / 2), cy - r * 0.5 * Math.cos((a + z) / 2), rib, r * 0.022);
        b.shape(wedge(cx, cy, r * 0.42, r, a, z), paper);
        b.shape(wedge(cx, cy, r * 0.82, r * 0.93, a, z), stripe);
    }
    const [sx, sy] = [cx + r * 0.63 * Math.sin(turn), cy - r * 0.63 * Math.cos(turn)];
    b.circle(sx, sy, r * 0.15, sun);
    for (let n = 1; n < folds; n++) {
        const a = turn - open + (2 * open * n) / folds;
        b.line(cx + r * 0.42 * Math.sin(a), cy - r * 0.42 * Math.cos(a), cx + r * Math.sin(a), cy - r * Math.cos(a), rib, r * 0.006);
    }
    b.circle(cx, cy, r * 0.045, rib);
}

function umbrella(b, cx, cy, r, turn, main, light, rib) {
    const folds = 16;
    for (let n = 0; n < folds; n++) {
        const a = turn + (n * TAU) / folds;
        const z = a + TAU / folds;
        b.shape(wedge(cx, cy, 0, r, a, z), main);
        b.shape(wedge(cx, cy, r * 0.62, r * 0.82, a, z), light);
    }
    for (let n = 0; n < folds; n++) {
        const a = turn + (n * TAU) / folds;
        b.line(cx, cy, cx + r * Math.sin(a), cy - r * Math.cos(a), rib, r * 0.012);
    }
    b.circle(cx, cy, r * 0.13, SUMI);
    b.circle(cx, cy, r * 0.05, light);
}

function mum(b, cx, cy, r, colors) {
    [[1, 18, 0], [0.74, 14, 0.2], [0.48, 10, 0.1]].forEach(([k, count, from], ring) => {
        const l = r * k;
        const petal = [[0, 0], [-l * 0.2, -l * 0.4, -l * 0.22, -l, 0, -l], [l * 0.22, -l, l * 0.2, -l * 0.4, 0, 0]];
        for (let n = 0; n < count; n++) b.turned(petal, cx, cy, from + (n * TAU) / count, colors[ring % 2]);
    });
    b.circle(cx, cy, r * 0.13, colors[2]);
}

function pine(b, cx, base, height, color, snow) {
    b.rect(cx - height * 0.03, base - height * 0.15, height * 0.06, height * 0.17, SUMI);
    for (let n = 0; n < 4; n++) {
        const y = base - height * (0.12 + n * 0.2);
        const half = height * (0.3 - n * 0.06);
        const top = y - height * 0.3;
        b.shape([[cx - half, y], [cx - half * 0.5, y - height * 0.06, cx - half * 0.15, top + height * 0.05, cx, top], [cx + half * 0.15, top + height * 0.05, cx + half * 0.5, y - height * 0.06, cx + half, y]], color);
        b.shape([[cx - half * 0.36, top + height * 0.13], [cx - half * 0.12, top + height * 0.05, cx, top, cx, top], [cx, top, cx + half * 0.12, top + height * 0.05, cx + half * 0.36, top + height * 0.13], [cx, top + height * 0.1]], snow);
    }
}

/** The same scatter every time: n points from 0 to 1. */
const scatter = (n, seed = 1) => Array.from({ length: n }, (_, k) => [
    (0.5 + (k + seed) * 0.6180339887) % 1, (0.5 + (k + seed) * 0.7548776662) % 1, (0.3 + (k + seed) * 0.5698402910) % 1
]);

/** Low hills from edge to edge: a curve through heights, filled to the foot. */
function hills(b, w, h, y, rise, color) {
    b.shape([[0, y], [w * 0.18, y - rise, w * 0.32, y - rise, w * 0.5, y], [w * 0.68, y + rise, w * 0.82, y + rise * 0.6, w, y - rise * 0.3], [w, h], [0, h]], color);
}

/**
 * The months' scenes: (brush, w, h, look). They fill any box, wide on a
 * month's opening page and tall on a cover, where the title covers the upper
 * half and what matters stands below it.
 */
const SCENES = {
    mountain: (b, w, h, look) => {
        b.rect(0, 0, w, h, '#F3E3C3');
        b.circle(w * 0.76, h * (h > w ? 0.62 : 0.3), w * 0.115, SHU);
        const top = Math.max(h * 0.16, h - w * 0.62);
        peak(b, w * 0.42, top, h, w * 0.5, look.main, WASHI);
        mist(b, -w * 0.06, h * (h > w ? 0.6 : 0.16), w * 0.3, WASHI);
        mist(b, w * 0.72, h * (h > w ? 0.68 : 0.46), w * 0.36, WASHI);
        const r = w * 0.055;
        const y = h * (h > w ? 0.86 : 0.8);
        within(b.doc, b.x, b.y + y, w, h - y, (c) => waves(c, w, h - y, r, look.main, WASHI));
    },
    plum: (b, w, h, look) => {
        b.rect(0, 0, w, h, look.main);
        b.circle(w * 0.76, h * 0.42, Math.min(w, h) * 0.32, '#F6E2B8');
        const p = (x, y) => [w * x, h * y];
        branch(b, [p(-0.02, 1.02), p(0.12, 0.72), p(0.27, 0.62), p(0.4, 0.4), p(0.6, 0.34), p(0.74, 0.16)], w * 0.03, SUMI);
        branch(b, [p(0.27, 0.62), p(0.45, 0.72), p(0.66, 0.66), p(0.84, 0.74)], w * 0.014, SUMI);
        branch(b, [p(0.4, 0.4), p(0.34, 0.18), p(0.4, 0.04)], w * 0.012, SUMI);
        [[0.12, 0.7, 1], [0.24, 0.52, 0.8], [0.35, 0.2, 0.9], [0.42, 0.42, 1.15], [0.5, 0.74, 0.95], [0.58, 0.3, 0.9], [0.67, 0.62, 1.1], [0.74, 0.16, 0.8], [0.84, 0.74, 0.75]].forEach(([x, y, k], n) => {
            blossom(b, w * x, h * y, w * 0.045 * k, n, n % 3 ? '#F7D9DB' : '#E2647A', n % 3 ? SHU : GOLD, true);
        });
        [[0.3, 0.7], [0.4, 0.06], [0.53, 0.42], [0.78, 0.66], [0.66, 0.22]].forEach(([x, y]) => b.circle(w * x, h * y, w * 0.011, '#E2647A'));
    },
    cherry: (b, w, h, look) => {
        b.rect(0, 0, w, h, SAKURA);
        const tall = h > w;
        hills(b, w, h, h * (tall ? 0.88 : 0.72), h * (tall ? 0.04 : 0.12), '#E594A6');
        hills(b, w, h, h * (tall ? 0.94 : 0.86), -h * (tall ? 0.03 : 0.08), look.main);
        const down = (y) => h * (tall ? 0.53 + y * 0.42 : y);
        const p = (x, y) => [w * x, down(y)];
        branch(b, [p(1.03, 0.04), p(0.84, 0.2), p(0.66, 0.18), p(0.5, 0.34), p(0.32, 0.3), p(0.2, 0.42)], w * 0.024, '#5A3440');
        branch(b, [p(0.84, 0.2), p(0.76, 0.44), p(0.62, 0.52)], w * 0.012, '#5A3440');
        [[0.94, 0.13, 1.1], [0.84, 0.26, 1.3], [0.73, 0.14, 1], [0.76, 0.46, 1.1], [0.62, 0.54, 0.9], [0.63, 0.24, 1.2], [0.5, 0.36, 1.25], [0.4, 0.26, 0.9], [0.3, 0.34, 1.1], [0.2, 0.44, 0.9]].forEach(([x, y, k], n) => {
            blossom(b, w * x, down(y), w * 0.052 * k, n * 0.7, n % 2 ? WASHI : '#FBE3E6', look.main);
        });
        scatter(16).forEach(([x, y, t]) => b.turned(PETAL(w * 0.016), w * x, h * (tall ? 0.72 + 0.26 * y : 0.45 + 0.5 * y), t * TAU, WASHI));
    },
    tea: (b, w, h, look) => {
        b.rect(0, 0, w, h, '#F5EBCB');
        b.circle(w * 0.24, h * 0.28, w * 0.075, '#EDA45B');
        peak(b, w * 0.72, h * 0.18, h, w * 0.5, '#A9BE86');
        mist(b, w * 0.5, h * 0.3, w * 0.32, WASHI);
        // Rows of tea bushes over three hills.
        [[0.62, 0.13, '#7F9A52', '#96AF66'], [0.78, -0.1, '#5E7B3B', '#7F9A52'], [0.92, 0.08, look.main, '#6C8A45']].forEach(([y, rise, dark, light]) => {
            hills(b, w, h, h * y, h * rise, dark);
            for (let n = 1; n < 5; n++) {
                const d = h * (y + n * 0.045);
                b.stroke([[0, d], [w * 0.18, d - h * rise, w * 0.32, d - h * rise, w * 0.5, d], [w * 0.68, d + h * rise, w * 0.82, d + h * rise * 0.6, w, d - h * rise * 0.3]], light, w * 0.006);
            }
        });
    },
    bamboo: (b, w, h, look) => {
        b.rect(0, 0, w, h, '#E3EDD3');
        b.circle(w * 0.68, h * 0.36, Math.min(w, h) * 0.27, WASHI);
        const stalk = (x, t, color, joint, from) => {
            const step = w * 0.17;
            for (let y = -step * from; y < h; y += step) {
                b.rect(x - t / 2, y, t, step * 0.965, color);
                b.bar(x - t * 0.6, y - step * 0.035, t * 1.2, step * 0.045, joint);
            }
        };
        [[0.08, 0.02, 0.2], [0.33, 0.018, 0.6], [0.58, 0.02, 0.4], [0.9, 0.018, 0.1]].forEach(([x, t, f]) => stalk(w * x, w * t, '#A9C99A', '#C5DDB6', f));
        [[0.17, 0.042, 0.5], [0.44, 0.034, 0.2], [0.8, 0.046, 0.75]].forEach(([x, t, f]) => stalk(w * x, w * t, look.main, '#7FB08F', f));
        const spray = (x, y, way, k) => [-0.5, -0.12, 0.25, 0.62].forEach((a, n) => b.turned(LEAF(w * (0.13 - n * 0.012) * k), w * x, h * y, way > 0 ? a : Math.PI - a, n % 2 ? '#3F7D63' : '#23503F'));
        spray(0.18, 0.24, 1, 1.1);
        spray(0.16, 0.68, -1, 1);
        spray(0.46, 0.5, 1, 1);
        spray(0.43, 0.14, 1, 0.9);
        spray(0.78, 0.2, -1, 1.1);
        spray(0.82, 0.66, 1, 1);
        spray(0.78, 0.84, -1, 0.9);
    },
    rain: (b, w, h, look) => {
        b.rect(0, 0, w, h, look.main);
        scatter(90, 3).forEach(([x, y, t]) => {
            const l = w * (0.05 + t * 0.06);
            b.line(w * x * 1.1, h * y * 1.1 - l, w * x * 1.1 - l * 0.22, h * y * 1.1, '#A494C6', w * 0.0022);
        });
        const r = Math.min(w * 0.2, h * 0.42);
        umbrella(b, w * 0.3, h * 0.55, r, 0.1, SHU, WASHI, '#7F2419');
        umbrella(b, w * 0.7, h * 0.4, r * 0.78, 0.3, '#E5BE6E', '#8C5A2B', '#8C5A2B');
        umbrella(b, w * 0.92, h * 0.84, r * 0.62, 0.2, '#9EC3CF', WASHI, '#2F5F6E');
    },
    sea: (b, w, h, look) => {
        b.rect(0, 0, w, h, '#F4E6CB');
        b.circle(w * 0.5, h * 0.4, Math.min(w * 0.2, h * 0.34), SHU);
        mist(b, w * 0.02, h * 0.12, w * 0.3, WASHI);
        mist(b, w * 0.7, h * 0.2, w * 0.3, WASHI);
        const top = h * 0.5;
        within(b.doc, b.x, b.y + top, w, h - top, (c) => {
            waves(c, w, h - top, w * 0.085, look.main, WASHI);
        });
        [[0.2, 0.36], [0.27, 0.3], [0.8, 0.44]].forEach(([x, y]) => {
            const s = w * 0.022;
            b.stroke([[w * x - s, h * y - s * 0.3], [w * x - s * 0.5, h * y - s * 0.7, w * x - s * 0.1, h * y - s * 0.3, w * x, h * y], [w * x + s * 0.1, h * y - s * 0.3, w * x + s * 0.5, h * y - s * 0.7, w * x + s, h * y - s * 0.3]], SUMI, w * 0.003);
        });
    },
    fans: (b, w, h, look) => {
        b.rect(0, 0, w, h, look.main);
        scatter(46, 5).forEach(([x, y, t]) => b.rect(w * x, h * y, w * 0.006 * (1 + t), w * 0.006 * (1 + t), GOLD));
        const r = Math.min(w * 0.3, h * 0.62);
        fan(b, w * 0.27, h * 0.82, r, -0.25, [WASHI, '#22406A', SHU], '#6B4A22');
        fan(b, w * 0.72, h * 0.7, r * 0.95, 0.3, ['#22406A', GOLD, WASHI], '#D9AE55');
        if (h > w) fan(b, w * 0.55, h * 0.24, r * 0.85, 0.05, ['#F2CB80', SHU, WASHI], '#6B4A22');
    },
    moon: (b, w, h, look) => {
        b.rect(0, 0, w, h, look.main);
        const tall = h > w;
        b.circle(w * 0.62, h * (tall ? 0.7 : 0.4), Math.min(w * 0.22, h * 0.33), '#F6E2B0');
        mist(b, w * 0.1, h * (tall ? 0.62 : 0.18), w * 0.34, '#54657C');
        mist(b, w * 0.72, h * (tall ? 0.76 : 0.5), w * 0.34, '#54657C');
        hills(b, w, h, h * (tall ? 0.95 : 0.9), h * (tall ? 0.02 : 0.06), '#202B3A');
        // Pampas grass, bending with the wind.
        [[0.06, 0.62, 0.2], [0.13, 0.42, 0.22], [0.2, 0.7, 0.16], [0.3, 0.5, 0.2], [0.4, 0.74, 0.14], [0.78, 0.66, 0.14], [0.86, 0.52, 0.1]].forEach(([x, y, lean]) => {
            const [x1, y1, x2, y2] = [w * x, h * 1.02, w * (x + lean), h * (tall ? 0.5 + y * 0.45 : y)];
            const mid = [x1 + (x2 - x1) * 0.15, y1 + (y2 - y1) * 0.75];
            b.stroke([[x1, y1], [...mid, ...mid, x2, y2]], '#C9B27A', w * 0.004);
            const l = w * 0.1;
            for (let n = 0; n < 9; n++) {
                const k = n / 9;
                const [px, py] = [x2 - (x2 - mid[0]) * k * 0.5, y2 - (y2 - mid[1]) * k * 0.45];
                b.turned(LEAF(l * (0.5 + k * 0.4)), px, py, 0.15 + k * 0.5, n % 2 ? '#EBD9A8' : '#D9C184');
            }
        });
    },
    maple: (b, w, h, look) => {
        b.rect(0, 0, w, h, '#F6E3C0');
        // A stream winds between the fallen leaves.
        for (let n = 0; n < 7; n++) {
            const y = h * (0.34 + n * 0.055);
            b.stroke([[0, y], [w * 0.2, y - h * 0.22, w * 0.35, y + h * 0.26, w * 0.55, y + h * 0.06], [w * 0.72, y - h * 0.1, w * 0.85, y + h * 0.18, w, y]], '#5B8FA3', w * 0.005);
        }
        const leaves = [[0.12, 0.26, 1.1, -0.4], [0.32, 0.7, 1.25, 0.5], [0.5, 0.24, 0.95, 0.2], [0.68, 0.66, 1.15, -0.6], [0.86, 0.28, 1.2, 0.35], [0.06, 0.82, 0.85, 0.8], [0.93, 0.82, 0.95, -0.3], [0.5, 0.88, 0.7, -0.2], [0.29, 0.14, 0.6, 1]];
        leaves.forEach(([x, y, k, turn], n) => maple(b, w * x, h * y, w * 0.085 * k, turn, [SHU, look.main, '#DE8A2C'][n % 3], '#F6E3C0'));
    },
    chrysanthemum: (b, w, h, look) => {
        b.rect(0, 0, w, h, look.main);
        const r = w * 0.13;
        const flowers = [[0.14, 0.3, 1], [0.4, 0.66, 1.2], [0.68, 0.26, 1.05], [0.9, 0.74, 1.15], [0.1, 0.92, 0.8], [0.66, 0.98, 0.75], [0.42, 0.1, 0.7]];
        flowers.forEach(([x, y, k], n) => [0.8, 2.3, 4.2].forEach((a) => b.turned(LEAF(r * k * 1.7), w * x, h * y, a + n, '#4C5A22')));
        flowers.forEach(([x, y, k], n) => mum(b, w * x, h * y, r * k, [['#F0D283', '#DDAE45', '#8C2F45'], [WASHI, '#EBD9BF', '#D9AE55'], ['#C8566A', '#A53A50', '#F0D283']][n % 3]));
    },
    snow: (b, w, h, look) => {
        b.rect(0, 0, w, h, look.main);
        b.circle(w * 0.76, h * 0.26, Math.min(w, h) * 0.13, '#F3E9CF');
        const top = Math.max(h * 0.2, h - w * 0.75);
        peak(b, w * 0.36, top, h * 1.05, w * 0.52, '#4C628A', WASHI);
        hills(b, w, h, h * 0.84, h * 0.07, '#E4EBF3');
        const t = Math.min(w * 0.2, h * 0.5);
        [[0.12, 0.92, 1], [0.24, 0.98, 0.75], [0.7, 0.98, 1.05], [0.84, 0.94, 0.8], [0.94, 1, 1.1]].forEach(([x, y, k]) => pine(b, w * x, h * y, t * k, '#23465A', WASHI));
        scatter(70, 7).forEach(([x, y, s]) => b.circle(w * x, h * y * 0.95, w * (0.0018 + s * 0.0035), WASHI));
    }
};

const japanese = (Journal) => class extends mosaic(Journal) {
    get looks() {
        return LOOKS;
    }

    get panelRow() {
        return 0.65;
    }

    applyColors(doc) {
        super.applyColors(doc);
        this.cover = JAPANESE_COVERS[this.edition] || JAPANESE_COVERS['bullet-journal'];
        this._look(this.cover.look);
    }

    /** The month's pattern, fading into the band behind a plain edge. */
    _headerArt(doc, x, w, h) {
        const { look } = this;
        within(doc, x, 0, w, h, (b) => PATTERNS[look.pattern](b, w, h, h * 0.17, look));
        doc.setFillColor(look.pop);
        doc.rect(x - h * 0.03, 0, h * 0.03, h, 'F');
    }

    _openingArt(doc, L, h) {
        within(doc, 0, 0, L.w, h, (b) => SCENES[this.look.scene](b, L.w, h, this.look));
    }

    /** The scene over the whole sheet, and a thread binding down the left. */
    _coverArt(doc, L) {
        within(doc, 0, 0, L.w, L.h, (b) => {
            SCENES[this.look.scene](b, L.w, L.h, this.look);
            const x = L.w * 0.045;
            const step = L.h / 8;
            const thread = [WASHI, 0.7 * L.s];
            b.rect(0, 0, x * 1.5, L.h, this.look.main === '#22406A' ? SHU : '#22406A');
            b.line(x, 0, x, L.h, ...thread);
            for (let n = 0; n <= 8; n++) b.line(0, step * (n + 0.5), x, step * (n + 0.5), ...thread);
        });
    }
};

export { japanese, LOOKS as JAPANESE_LOOKS, JAPANESE_COVERS };
