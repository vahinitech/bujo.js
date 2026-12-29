// Japanese ink art drawn by code: mountains in mist, bamboo, a cherry branch,
// waves (seigaiha), hemp leaf (asanoha) and the ink circle (enso). No picture
// is loaded and none is copied; the two patterns are traditional ones.
//
// A seed picks the variation: the same seed always gives the same drawing,
// and nothing here reads the clock or Math.random. Coordinates are written
// in hundredths of a point, so a browser and Node give the same bytes.

const TAU = Math.PI * 2;
const PT = 72 / 25.4;

/** The colours of each scene, on white paper. `mono` uses the ink alone. */
const COLOURS = Object.freeze({
    ink: '#20302B',
    paper: '#FFFFFF',
    red: '#B4402A',
    indigo: '#2F4B66',
    moss: '#5B6B45',
    gold: '#C99A45',
    pink: '#F0C2C4',
    rose: '#C9666B'
});

/**
 * Sets of colours, named after the traditional Japanese colour that leads
 * each one. Every set has one dark colour to draw with and one red.
 */
const PALETTES = Object.freeze({
    sumi: {}, // ink black
    ai: { ink: '#1D2E48', indigo: '#2F5D8A', moss: '#476772', gold: '#D6AE5B', red: '#BF452E' }, // indigo
    matsuba: { ink: '#22372A', indigo: '#4C7057', moss: '#5D7A40', gold: '#D0A44A', red: '#BC4A30' }, // pine needle
    fuji: { ink: '#332F4D', indigo: '#786EA0', moss: '#66698A', gold: '#D8B46A', red: '#B1465A' }, // wisteria
    kaki: { ink: '#43291F', indigo: '#B0704A', moss: '#7B6B3C', gold: '#DFA850', red: '#C2482C' }, // persimmon
    ume: { ink: '#3C2433', indigo: '#96596F', moss: '#706A5C', gold: '#DBAF6B', red: '#B0344A' } // plum
});
const WASHI = '#F7F1E4'; // warm paper, for the covers

/* ---- chance, from a seed ---- */

function hash(text) {
    let h = 0x811c9dc5;
    for (let n = 0; n < text.length; n++) h = Math.imul(h ^ text.charCodeAt(n), 0x01000193) >>> 0;
    return h;
}

/** Numbers from 0 to 1 in a fixed order for each seed (a Weyl sequence, mixed). */
class Chance {
    constructor(seed) {
        this.state = hash(String(seed));
    }

    next() {
        this.state = (this.state + 0x9e3779b9) >>> 0;
        let z = this.state;
        z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
        z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
        return ((z ^ (z >>> 16)) >>> 0) / 4294967296;
    }

    between(a, b) {
        return a + (b - a) * this.next();
    }

    whole(a, b) {
        return a + Math.floor(this.next() * (b - a + 1));
    }

    maybe(odds) {
        return this.next() < odds;
    }

    /** A smooth wandering line: a function of x, about -1 to 1. */
    wander() {
        const at = Array.from({ length: 64 }, () => this.next() * 2 - 1);
        const start = this.next() * 64;
        return (x) => {
            const v = x + start;
            const n = Math.floor(v);
            const f = v - n;
            const k = f * f * (3 - 2 * f);
            const get = (i) => at[((i % 64) + 64) % 64];
            return get(n) * (1 - k) + get(n + 1) * k;
        };
    }

    /** The same over a surface. */
    field() {
        const rows = Array.from({ length: 16 }, () => this.wander());
        return (x, y) => {
            const n = Math.floor(y);
            const f = y - n;
            const k = f * f * (3 - 2 * f);
            const get = (i) => rows[((i % 16) + 16) % 16](x);
            return get(n) * (1 - k) + get(n + 1) * k;
        };
    }
}

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const channels = (hex) => [1, 3, 5].map((n) => parseInt(hex.slice(n, n + 2), 16));

function mix(a, b, t) {
    const [p, q] = [channels(a), channels(b)];
    return `#${p.map((v, n) => Math.round(lerp(v, q[n], clamp(t))).toString(16).padStart(2, '0')).join('')}`;
}

/* ---- the brush ---- */

/** Draws in millimetres from the corner of a box, straight into the page. */
class Ink {
    constructor(doc, x, y) {
        this.doc = doc;
        this.ox = x * PT;
        this.oy = doc.internal.pageSize.getHeight() * PT - y * PT;
    }

    out(text) {
        this.doc.internal.write(text);
    }

    at([x, y]) {
        return `${(this.ox + x * PT).toFixed(2)} ${(this.oy - y * PT).toFixed(2)}`;
    }

    colour(hex, op) {
        this.out(`${channels(hex).map((v) => (v / 255).toFixed(3)).join(' ')} ${op}`);
    }

    /** Straight lines from point to point. */
    lines(points, close = true) {
        return `${points.map((p, n) => `${this.at(p)} ${n ? 'l' : 'm'}`).join('\n')}${close ? '\nh' : ''}`;
    }

    /** A smooth curve through the points. */
    curve(points, close = true) {
        const n = points.length;
        const get = (i) => (close ? points[(i + n) % n] : points[clamp(i, 0, n - 1)]);
        const out = [`${this.at(points[0])} m`];
        for (let i = 0; i < (close ? n : n - 1); i++) {
            const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
            out.push(`${this.at([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6])} ${this.at([c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6])} ${this.at(c)} c`);
        }
        return `${out.join('\n')}${close ? '\nh' : ''}`;
    }

    oval(cx, cy, r) {
        return this.curve(Array.from({ length: 12 }, (_, n) => [cx + r * Math.cos((n * TAU) / 12), cy + r * Math.sin((n * TAU) / 12)]));
    }

    fill(colour, ...paths) {
        if (!paths.length) return;
        this.colour(colour, 'rg');
        this.out(`${paths.join('\n')}\nf`);
    }

    stroke(colour, width, ...paths) {
        if (!paths.length) return;
        this.colour(colour, 'RG');
        this.out(`${(width * PT).toFixed(2)} w\n${paths.join('\n')}\nS`);
    }

    /** Runs `draw` with everything outside the path cut away. */
    within(path, draw) {
        this.out(`q\n${path}\nW n`);
        draw();
        this.out('Q');
    }

    box(x, y, w, h) {
        return this.lines([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
    }

    /** A wash from one colour to the next down the box, as steps too fine to see. */
    wash(x, y, w, h, stops, steps = 56, below = 0) {
        for (let n = 0; n < steps; n++) {
            const t = n / (steps - 1);
            const i = Math.max(1, stops.findIndex(([at]) => at >= t));
            const [[a, from], [b, to]] = [stops[i - 1], stops[i]];
            // Each step runs to the bottom, so no seam shows between two; `below` carries the last one on.
            this.fill(mix(from, to, (t - a) / (b - a)), this.box(x, y + (h * n) / steps, w, h - (h * n) / steps + below));
        }
    }

    /** One stroke of a brush along the points; `width(t)` in mm, t from 0 to 1. */
    brush(points, width) {
        const left = [];
        const right = [];
        points.forEach(([x, y], n) => {
            const a = points[Math.max(0, n - 1)];
            const b = points[Math.min(points.length - 1, n + 1)];
            const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            const [nx, ny] = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
            const t = n / (points.length - 1);
            const [p, q] = [width(t, 1) / 2, width(t, -1) / 2];
            left.push([x + nx * p, y + ny * p]);
            right.unshift([x - nx * q, y - ny * q]);
        });
        return this.curve([...left, ...right]);
    }
}

const move = (cx, cy, turn, k = 1) => ([x, y]) => [cx + k * (x * Math.cos(turn) - y * Math.sin(turn)), cy + k * (x * Math.sin(turn) + y * Math.cos(turn))];

/* ---- things in the scenes ---- */

function sun(b, cx, cy, r, colour) {
    b.fill(colour, b.oval(cx, cy, r));
}

/** Birds far off, each two strokes of the brush. */
function birds(b, c, x, y, spread, size, colour) {
    const paths = [];
    for (let n = c.whole(4, 7), i = 0; i < n; i++) {
        const k = size * c.between(0.7, 1.2);
        const [bx, by] = [x + spread * (i / n) + c.between(-0.05, 0.05) * spread, y + c.between(-0.14, 0.14) * spread - i * size * 0.25];
        const place = move(bx, by, c.between(-0.25, 0.25), k);
        const lift = c.between(0.25, 0.5);
        [-1, 1].forEach((way) => {
            const wing = [0, 0.25, 0.5, 0.75, 1].map((t) => place([way * t, -Math.sin(t * Math.PI * 0.8) * lift + t * 0.08]));
            paths.push(b.brush(wing, (t) => k * 0.16 * (1 - t) + 0.05));
        });
    }
    b.fill(colour, ...paths);
}

/** Pines along a ridge: a trunk and flat dabs, wider lower down. */
function pines(b, c, ridge, from, to, size, colour) {
    const paths = [];
    for (let x = from; x < to; x += size * c.between(0.16, 0.62)) {
        const tall = size * c.between(0.55, 1.15);
        const y = ridge(x) + size * 0.12;
        const lean = c.between(-0.05, 0.05) * tall;
        paths.push(b.brush([[x, y], [x + lean * 0.5, y - tall * 0.5], [x + lean, y - tall]], (t) => size * 0.05 * (1.2 - t)));
        for (let k = 0.24; k < 1; k += c.between(0.12, 0.18)) {
            const half = tall * 0.23 * (1.12 - k) + size * 0.025;
            const [cx, cy] = [x + lean * k + c.between(-0.2, 0.2) * half, y - tall * k];
            paths.push(b.brush([[cx - half, cy + half * c.between(0.1, 0.45)], [cx, cy - half * 0.15], [cx + half, cy + half * c.between(0.1, 0.45)]], (t) => size * 0.1 * (0.35 + Math.sin(t * Math.PI))));
        }
    }
    b.fill(colour, ...paths);
}

/** The outline of a range: a few summits with hollow sides, and rough edges. */
function range(c, w, height, summits, rough) {
    const tops = Array.from({ length: summits }, (_, n) => ({
        x: ((n + c.between(0.15, 0.85)) / summits) * w * 1.1 - w * 0.05,
        tall: height * c.between(0.5, 1),
        wide: (w / summits) * c.between(0.7, 1.15)
    }));
    const [coarse, fine] = [c.wander(), c.wander()];
    return (x) => {
        const body = Math.max(...tops.map((p) => p.tall * Math.exp(-1.9 * Math.abs(x - p.x) / p.wide)));
        return body + height * rough * (coarse((x / w) * 13) * 0.13 + fine((x / w) * 38) * 0.05);
    };
}

function mountains(b, c, w, h, p, { snow = false, night = false, u = w / 147 } = {}) {
    const sky = mix(p.paper, night ? p.indigo : c.maybe(0.5) ? p.indigo : p.ink, night ? 0.9 : 0.5);
    b.wash(0, 0, w, h * (night ? 0.62 : 0.3), [[0, sky], [night ? 0.6 : 0.35, mix(p.paper, sky, night ? 0.6 : 0.4)], [1, p.paper]]);
    const side = c.maybe(0.5) ? 1 : -1;
    const r = w * c.between(0.085, 0.125);
    sun(b, w / 2 + side * w * c.between(0.14, 0.27), h * c.between(0.17, 0.27), r, night ? mix(p.paper, p.gold, 0.18) : p.red);

    // One tall peak far away, white at the top.
    const top = h * c.between(0.25, 0.33);
    const base = h * 0.62;
    const cx = w / 2 - side * w * c.between(0.08, 0.2);
    const edge = c.wander();
    const slope = (x) => {
        const d = Math.abs(x - cx) / (w * 0.62);
        const flat = w * 0.026;
        return Math.abs(x - cx) < flat ? top + edge(x * 0.8) * u * 0.5 : top + (base - top) * (1 - Math.exp(-3.1 * (d - 0.04))) + edge(x * 0.12) * u * 0.7;
    };
    const across = (f, step = 2.2 * u) => Array.from({ length: Math.ceil((w + 8 * u) / step) + 1 }, (_, n) => [n * step - 4 * u, f(n * step - 4 * u)]);
    const far = across(slope);
    b.within(b.lines([...far, [w + 5, h + 5], [-5, h + 5]]), () => {
        b.wash(-5, top - u, w + 10, base - top + u, [[0, mix(p.paper, p.indigo, 0.62)], [0.45, mix(p.paper, p.indigo, 0.36)], [1, p.paper]], 56, h);
        const cap = c.wander();
        const depth = (base - top) * (snow ? 0.5 : 0.3);
        const lower = across((x) => top + depth * (0.62 + 0.38 * cap(x / (4.2 * u))) - Math.abs(x - cx) * 0.12, 1.5 * u).reverse();
        b.fill(mix(p.paper, p.ink, night ? 0.06 : 0), b.lines([[-5, top - 3], [w + 5, top - 3], ...lower]));
    });
    b.stroke(mix(p.paper, p.ink, 0.55), 0.22 * u, b.curve(far.filter(([, y]) => y < base - h * 0.1), false));

    const layers = 5;
    for (let n = 0; n < layers; n++) {
        const t = n / (layers - 1);
        const foot = h * lerp(0.6, 0.98, t ** 0.9);
        const tall = h * lerp(0.13, 0.22, t) * c.between(0.85, 1.15);
        const outline = range(c, w, tall, c.whole(2, 3), lerp(0.6, 1.1, t));
        const ridge = (x) => foot - outline(x);
        const points = across(ridge, 1.6 * u);
        const high = Math.min(...points.map((q) => q[1]));
        const tone = mix(p.paper, snow ? mix(p.ink, p.indigo, 0.5) : mix(p.indigo, p.ink, 0.35 + t * 0.65), lerp(0.3, 0.97, t ** 1.15));
        const end = n === layers - 1 ? h : foot + h * 0.035;
        // Down to the foot of the picture: the ranges in front cover the rest.
        const shape = b.lines([...points, [w + 5, h + 5], [-5, h + 5]]);
        if (t > 0.45) pines(b, c, ridge, 0, w, u * lerp(4, 11, t), tone);
        b.within(shape, () => {
            b.wash(-5, high, w + 10, end - high, [[0, tone], [0.3, mix(p.paper, tone, 0.86)], [n === layers - 1 ? 1.35 : 0.96, p.paper], [1.4, p.paper]], 56, h);
            // Short strokes down the slopes, as an ink painter shades rock.
            const marks = [];
            for (let k = 0; k < 34 * t; k++) {
                const x = c.between(0, w);
                const run = (ridge(x + 2 * u) - ridge(x - 2 * u)) / (4 * u);
                const y = ridge(x) + c.between(1, 9) * u * (0.4 + t);
                const long = c.between(1.5, 5) * u * (0.4 + t);
                const down = Math.hypot(1, 1 + Math.abs(run));
                const [dx, dy] = [(Math.sign(run) * long * 0.8) / down, (long * (1 + Math.abs(run))) / down];
                marks.push(b.brush([[x, y], [x + dx * 0.4, y + dy * 0.5], [x + dx, y + dy]], (s) => 0.3 * u * Math.sin(Math.PI * clamp(s * 0.9 + 0.08))));
            }
            b.fill(mix(tone, p.ink, 0.3), ...marks);
        });
    }
    birds(b, c, w / 2 + side * w * 0.22 - w * 0.1, h * c.between(0.35, 0.42), w * 0.2, 2.6 * u, mix(p.paper, p.ink, 0.8));
}

/** A leaf as one press and lift of the brush, along x from (0, 0). */
function leaf(c, long, wide) {
    const bend = c.between(-0.1, 0.1) * long;
    const at = (t) => [t * long, bend * Math.sin(t * Math.PI)];
    const width = (t) => wide * (t < 0.28 ? Math.sin((t / 0.28) * (Math.PI / 2)) : (1 - (t - 0.28) / 0.72) ** 0.85);
    return { points: Array.from({ length: 9 }, (_, n) => at(n / 8)), width };
}

function leaves(b, c, x, y, turn, size, count) {
    return Array.from({ length: count }, (_, n) => {
        const { points, width } = leaf(c, size * c.between(0.7, 1.15), size * c.between(0.12, 0.17));
        const place = move(x, y, turn + (n - (count - 1) / 2) * c.between(0.42, 0.62) + c.between(-0.1, 0.1));
        return b.brush(points.map(place), (t) => width(t) + 0.08);
    });
}

function bamboo(b, c, w, h, p, { u = w / 147 } = {}) {
    b.wash(0, h * 0.5, w, h * 0.5, [[0, p.paper], [1, mix(p.paper, p.moss, 0.22)]]);
    const side = c.maybe(0.5) ? 1 : -1;
    sun(b, w / 2 + side * w * c.between(0.12, 0.24), h * c.between(0.2, 0.36), w * c.between(0.15, 0.2), p.red);
    const far = c.whole(3, 4);
    const near = c.whole(2, 3);
    const stalks = Array.from({ length: far + near }, (_, n) => {
        const close = n >= far;
        const i = close ? n - far : n;
        return { close, x: w * ((i + c.between(0.2, 0.8)) / (close ? near : far)), wide: u * (close ? c.between(5.5, 9) : c.between(2.6, 4.5)), tone: close ? c.between(0.78, 0.95) : c.between(0.16, 0.34) };
    });
    stalks.forEach(({ close, x, wide, tone }) => {
        const colour = mix(p.paper, mix(p.moss, p.ink, close ? 0.72 : 0.3), tone);
        const lean = c.between(-0.07, 0.07);
        const bow = c.between(-3, 3) * u;
        const mid = (y) => x + (h - y) * lean + bow * Math.sin((y / h) * Math.PI);
        const step = wide * c.between(3.6, 4.6);
        const twigs = [];
        let y = h + c.between(0, step);
        while (y > -step) {
            const next = y - step * c.between(0.88, 1.12);
            const gap = wide * 0.07;
            // Pale under the strands, so nothing behind shows through a joint.
            b.fill(mix(p.paper, colour, 0.35), b.lines([[mid(y) - wide * 0.5, y], [mid(y) + wide * 0.5, y], [mid(next) + wide * 0.5, next], [mid(next) - wide * 0.5, next]]));
            // The stem as strands of a flat brush: dark at the sides, dry in the middle.
            const strands = 11;
            for (let k = 0; k < strands; k++) {
                const s = (k + 0.5) / strands - 0.5;
                const dark = 0.5 + 0.5 * Math.abs(s * 2) ** 1.3 - (s > -0.25 && s < 0.05 ? 0.16 : 0) + c.between(-0.07, 0.07);
                const [a, z] = [y - gap - c.between(0, wide * 0.05), next + gap + c.between(0, wide * 0.05)];
                const pts = [0, 0.12, 0.5, 0.88, 1].map((t) => {
                    const yy = lerp(a, z, t);
                    return [mid(yy) + s * wide * (1 + 0.13 * Math.abs(t * 2 - 1) ** 5), yy];
                });
                b.fill(mix(p.paper, colour, clamp(dark, 0.25, 1)), b.brush(pts, () => (wide / strands) * 1.25));
            }
            // The ring at the joint.
            b.fill(mix(colour, p.ink, close ? 0.6 : 0.1), b.brush([[mid(next) - wide * 0.6, next - wide * 0.05], [mid(next), next + wide * 0.09], [mid(next) + wide * 0.6, next - wide * 0.05]], (t) => wide * 0.1 * (0.5 + Math.abs(t * 2 - 1))));
            if (next < h * 0.8 && next > 0 && c.maybe(close ? 0.62 : 0.5)) twigs.push(next);
            y = next;
        }
        twigs.forEach((ty) => {
            const way = c.maybe(0.5) ? 1 : -1;
            const long = u * (close ? c.between(16, 30) : c.between(9, 18));
            const from = [mid(ty) + way * wide * 0.45, ty];
            const rise = c.between(0.25, 0.75);
            const at = (t) => [from[0] + way * long * t, from[1] - long * rise * t + long * 0.45 * t * t];
            const paths = [b.brush([0, 0.25, 0.5, 0.75, 1].map(at), (t) => u * (close ? 0.75 : 0.45) * (1.15 - t))];
            const size = u * (close ? c.between(17, 25) : c.between(10, 15));
            [0.45, 0.72, 1].forEach((t) => {
                const [lx, ly] = at(t);
                const down = Math.PI / 2 - way * c.between(0.35, 0.85);
                paths.push(...leaves(b, c, lx, ly, down, size * (0.75 + t * 0.3), c.whole(2, 4)));
            });
            b.fill(mix(p.paper, mix(p.moss, p.ink, close ? 0.85 : 0.35), clamp(tone * c.between(0.9, 1.08))), ...paths);
        });
    });
}

/** A blossom: five notched petals and its stamens, seen a little from the side. */
function blossom(b, c, x, y, r, p, tint) {
    const turn = c.between(0, TAU);
    const tilt = c.between(0.72, 1);
    const lie = c.between(0, TAU);
    const place = (q) => {
        const [px, py] = move(0, 0, turn, r)(q);
        return move(x, y, lie)([px, py * tilt]);
    };
    const petal = [[0.05, 0], [0.3, -0.3], [0.68, -0.43], [0.96, -0.25], [1.0, -0.12], [0.87, 0], [1.0, 0.12], [0.96, 0.25], [0.68, 0.43], [0.3, 0.3]];
    const shapes = Array.from({ length: 5 }, (_, n) => {
        const k = c.between(0.92, 1.06);
        return petal.map((q) => move(0, 0, (n * TAU) / 5, k)(q)).map(place);
    });
    shapes.forEach((s) => {
        b.fill(mix(p.paper, p.pink, tint), b.curve(s));
        b.stroke(mix(p.pink, p.rose, 0.55), r * 0.035, b.curve(s));
    });
    b.fill(mix(p.pink, p.rose, 0.4), b.curve(Array.from({ length: 10 }, (_, n) => place(move(0, 0, (n * TAU) / 10 + TAU / 20)([n % 2 ? 0.12 : 0.34, 0])))));
    const threads = [];
    const tips = [];
    for (let n = 0; n < 9; n++) {
        const a = (n / 9) * TAU + c.between(-0.15, 0.15);
        const k = c.between(0.34, 0.56);
        const end = place([k * Math.cos(a), k * Math.sin(a)]);
        threads.push(b.lines([[x, y], end], false));
        tips.push(b.oval(end[0], end[1], r * 0.045));
    }
    b.stroke(p.rose, r * 0.028, ...threads);
    b.fill(p.red, ...tips);
}

function bud(b, c, x, y, r, turn, p) {
    const drop = [[0, 0], [0.35, -0.32], [0.85, -0.3], [1.15, 0], [0.85, 0.3], [0.35, 0.32]].map(move(x, y, turn, r));
    b.fill(mix(p.pink, p.rose, c.between(0.25, 0.75)), b.curve(drop));
    b.fill(p.red, b.curve([[-0.1, 0], [0.12, -0.24], [0.5, -0.2], [0.3, 0], [0.5, 0.2], [0.12, 0.24]].map(move(x, y, turn, r))));
}

function branch(b, c, w, h, p, { u = w / 147, moon = true, plum = false, small = false } = {}) {
    if (moon) {
        b.wash(0, 0, w, h * 0.34, [[0, mix(p.paper, p.indigo, 0.42)], [0.4, mix(p.paper, p.indigo, 0.16)], [1, p.paper]]);
        sun(b, w * c.between(0.36, 0.64), h * c.between(0.3, 0.42), w * c.between(0.21, 0.27), plum ? p.red : mix(p.paper, p.gold, 0.26));
    }
    const wood = [];
    const dry = [];
    const flowers = [];
    const buds = [];
    const grow = (x, y, dir, wide, long, depth, side) => {
        const step = (small ? 3 : 4) * u;
        const points = [[x, y]];
        const [drift, knob, knobs] = [c.wander(), c.wander(), c.wander()];
        let a = dir;
        const steps = Math.max(3, Math.round(long / step));
        const forks = [];
        let since = 0;
        for (let n = 1; n <= steps; n++) {
            // A branch turns at its joints, not in between.
            if (c.maybe(0.26)) a += c.between(0.18, 0.55) * (c.maybe(0.5) ? 1 : -1);
            a += (dir - a) * 0.22 + drift(n * 0.5) * 0.09;
            const [px, py] = points[points.length - 1];
            points.push([px + Math.cos(a) * step, py + Math.sin(a) * step]);
            since += 1;
            if (depth < 3 && n > 1 && n < steps && since >= 2 && c.maybe(0.5)) {
                forks.push({ n, a });
                since = 0;
            }
        }
        const size = (t) => lerp(wide, wide * 0.24, t ** 0.8);
        wood.push([depth, b.brush(points, (t, s) => size(t) * (1 + 0.42 * (s > 0 ? knob : knobs)(t * steps * 1.7)))]);
        if (wide > 1.6 * u) {
            for (let k = 0; k < 9; k++) {
                const from = c.between(0, 0.75);
                const s = c.between(-0.32, 0.3) * wide;
                const cut = points.slice(Math.floor(from * steps), Math.floor(from * steps) + c.whole(3, 6));
                if (cut.length > 2) dry.push(b.brush(cut.map(([px, py]) => [px - Math.sin(dir) * s * 0.7, py + Math.cos(dir) * s * 0.7]), (t) => 0.045 * wide * Math.sin(Math.PI * clamp(t, 0.05, 0.95))));
            }
        }
        let way = side;
        forks.forEach(({ n, a: at }) => {
            way = -way;
            const [px, py] = points[n];
            grow(px, py, at + way * c.between(0.5, 1.05), size(n / steps) * c.between(0.42, 0.62), long * (small ? c.between(0.12, 0.2) : c.between(0.26, 0.5)), depth + 1, way);
        });
        const tip = points[points.length - 1];
        if (depth > 0) {
            points.forEach(([px, py], n) => {
                if (n > 1 && c.maybe(depth > 1 ? 0.34 : 0.2)) flowers.push([px + c.between(-2, 2) * u, py + c.between(-2, 2) * u]);
                else if (n > 1 && c.maybe(0.24)) buds.push([px, py, a + c.between(-1.2, 1.2)]);
            });
            if (c.maybe(0.6)) flowers.push(tip);
            else buds.push([...tip, a]);
        }
    };
    const right = c.maybe(0.5);
    const [sx, way] = right ? [w + 3 * u, -1] : [-3 * u, 1];
    if (small) grow(sx, h * c.between(0.62, 0.74), right ? Math.PI + 0.06 : -0.06, 1.5 * u, w * 0.8, 1, 1);
    else {
        const low = c.maybe(0.6);
        const tilt = low ? -c.between(0.5, 0.75) : c.between(0.25, 0.5);
        grow(sx, h * (low ? c.between(0.78, 0.9) : c.between(0.08, 0.18)), right ? Math.PI - tilt : tilt, 8.5 * u, Math.hypot(w, h) * 0.72, 0, way);
    }
    wood.sort((a, d) => d[0] - a[0]);
    b.fill(mix(p.paper, p.ink, 0.95), ...wood.map((q) => q[1]));
    b.fill(mix(p.paper, p.ink, 0.45), ...dry);
    buds.forEach(([x, y, a]) => bud(b, c, x, y, c.between(1.7, 2.4) * u, a, p));
    const size = small ? 2.6 : 5;
    // Blossom in clusters with wood between them, not a solid cloud.
    const kept = [];
    const [thin, most] = [c.field(), small ? 16 : 78];
    flowers.forEach(([x, y]) => {
        if (kept.length < most && thin(x / (26 * u), y / (26 * u)) > -0.25 && kept.every(([kx, ky]) => Math.hypot(kx - x, ky - y) > size * 1.15 * u)) kept.push([x, y]);
    });
    kept.forEach(([x, y]) => blossom(b, c, x, y, size * c.between(0.8, 1.2) * u, p, plum ? 1 : c.between(0.35, 0.95)));
    if (small) return;
    for (let n = c.whole(9, 18); n > 0; n--) {
        const place = move(c.between(0.05, 0.95) * w, c.between(0.4, 0.98) * h, c.between(0, TAU), c.between(1.8, 3) * u);
        b.fill(mix(p.paper, p.pink, c.between(0.6, 1)), b.curve([[-0.5, 0], [-0.1, -0.4], [0.45, -0.3], [0.3, 0], [0.5, 0.25], [-0.1, 0.36]].map(place)));
    }
}

/** Waves: overlapping fans, some dark and some light, ending in open water. */
function waves(b, c, w, h, p, { u = w / 147, small = false } = {}) {
    const r = small ? h * 0.3 : u * c.between(9.5, 14);
    if (!small) {
        b.wash(0, 0, w, h * 0.32, [[0, mix(p.paper, p.indigo, 0.55)], [0.4, mix(p.paper, p.indigo, 0.2)], [1, p.paper]]);
        sun(b, w * c.between(0.28, 0.72), h * c.between(0.3, 0.38), w * c.between(0.17, 0.23), p.red);
    }
    const [crest, tide] = [c.wander(), c.wander()];
    const depth = c.field();
    const ends = (x) => (small ? h * 0.75 * (1 - Math.sin(Math.PI * clamp((x + r) / (w + 2 * r))) ** 0.45) : 0);
    const top = (x) => ends(x) + h * ((small ? 0.42 : 0.46) + (small ? 0.3 : 0.11) * crest((x / w) * (small ? 3.4 : 2.1)) + 0.025 * tide((x / w) * 7));
    const rings = c.whole(4, 5);
    for (let row = Math.floor((h * 0.2) / (r * 0.5)); row * r * 0.5 < h + r; row++) {
        const y = row * r * 0.5 + r;
        for (let x = row % 2 ? 0 : -r; x < w + r; x += r * 2) {
            if (y - r * 0.6 < top(x) || (small && (x < r || x > w - r))) continue;
            const d = depth(x / (r * 7), y / (r * 6)) * 0.5 + 0.5;
            const sink = clamp((y - top(x)) / (h * 0.55));
            const ink = mix(mix(p.indigo, p.ink, d), p.paper, clamp(0.34 - sink * 0.4 + d * 0.12, 0, 0.6));
            const odd = c.next();
            const flood = d * 0.7 + sink * 0.45 > 0.62;
            const ground = odd < 0.022 ? p.red : odd < 0.05 ? p.gold : flood ? ink : p.paper;
            const line = ground === p.paper ? ink : p.paper;
            b.fill(p.paper, b.oval(x, y, r));
            b.fill(ground, b.oval(x, y, r * 0.955));
            const each = [];
            for (let k = 1; k < rings; k++) each.push(b.oval(x, y, r * (0.955 - (k * 0.8) / rings)));
            b.stroke(line, r * (ground === p.paper ? 0.05 : 0.036), ...each);
            if (ground === p.paper) b.stroke(ink, r * 0.075, b.oval(x, y, r * 0.93));
        }
    }
    if (!small) birds(b, c, w * c.between(0.12, 0.4), h * c.between(0.12, 0.2), w * 0.34, 3.6 * u, mix(p.paper, p.ink, 0.9));
}

/** Hemp leaf: a star lattice whose lines swell and fade, over a sun. */
function hemp(b, c, w, h, p, { u = w / 147 } = {}) {
    const a = u * c.between(17, 24);
    const t = (a * Math.sqrt(3)) / 2;
    const thick = c.field();
    const wash = c.field();
    const accent = c.maybe(0.5) ? p.indigo : p.moss;
    const each = [];
    for (let row = 0; row * t < h + t; row++) {
        for (let n = -1; n * a < w + a; n++) {
            const x = n * a + (row % 2 ? a / 2 : 0);
            const y = row * t;
            each.push([[x, y], [x + a, y], [x + a / 2, y + t]], [[x + a, y], [x + a * 1.5, y + t], [x + a / 2, y + t]]);
        }
    }
    const middle = (tri) => [0, 1].map((k) => (tri[0][k] + tri[1][k] + tri[2][k]) / 3);
    const cells = each.map((tri) => ({ tri, m: middle(tri) }));
    cells.forEach(({ tri, m }) => {
        const v = wash(m[0] / (a * 2.4), m[1] / (a * 2.4)) * 0.5 + 0.5;
        tri.forEach((q, i) => {
            const k = clamp((v - 0.34) * 1.9 + c.between(-0.13, 0.13));
            const tone = c.maybe(0.045) ? p.gold : mix(p.paper, mix(accent, p.ink, v * 0.6), k * 0.92);
            b.fill(tone, b.lines([q, tri[(i + 1) % 3], m]));
        });
    });
    const net = (colour, k) => cells.forEach(({ tri, m }) => {
        const width = u * k * (0.62 + 0.3 * thick(m[0] / (a * 3), m[1] / (a * 3)));
        b.stroke(colour, width, ...tri.map((q, i) => b.lines([m, q, tri[(i + 1) % 3]], false)));
    });
    net(p.paper, 1.5);
    const [cx, cy, r] = [w * c.between(0.34, 0.66), h * c.between(0.26, 0.42), w * c.between(0.23, 0.3)];
    b.within(b.oval(cx, cy, r), () => {
        b.fill(p.red, b.box(0, 0, w, h));
        net(p.paper, 1.1);
    });
}

/** The ink circle in one stroke: many hairs, wet at first and dry at the end. */
function enso(b, c, w, h, p, { u = w / 147 } = {}) {
    const R = w * c.between(0.31, 0.36);
    const [cx, cy] = [w / 2, h * c.between(0.42, 0.48)];
    const start = c.between(0.3, 0.95) * Math.PI;
    const sweep = TAU * c.between(0.88, 0.985);
    const wide = R * c.between(0.23, 0.34);
    const hairs = 110;
    const [sway, press, load] = [c.wander(), c.wander(), c.wander()];
    const dry = c.field();
    const squash = c.between(0.94, 1);
    const spiral = c.between(-0.07, 0.07);
    const paths = { dark: [], mid: [] };
    for (let k = 0; k < hairs; k++) {
        const s = k / (hairs - 1) - 0.5;
        const stop = clamp(0.8 + 0.2 * load(k * 0.17) + c.between(-0.05, 0.05), 0.3, 1);
        const begin = c.between(0, 0.012) + 0.02 * s * s;
        let run = [];
        const flush = () => {
            if (run.length > 1) (k % 7 === 3 || run.dryness > 0.62 ? paths.mid : paths.dark).push(b.curve(run, false));
            run = [];
        };
        for (let n = 0; n <= 90; n++) {
            const t = n / 90;
            if (t < begin || t > stop) continue;
            const thirst = clamp((t - 0.22) / 0.78) ** 0.9;
            // Dry patches follow the hair, so the gaps are long and thin.
            const wet = dry(t * 6, k * 0.36) * 0.5 + 0.5 + c.between(-0.05, 0.05);
            if (wet < thirst * 0.72 + Math.abs(s) * 0.14 * thirst) {
                flush();
                continue;
            }
            const angle = start + sweep * t;
            const grip = (0.62 + 0.38 * Math.sin(Math.PI * clamp(t * 1.5 + 0.16, 0, 1) ** 0.7)) * (1 + 0.16 * press(t * 5)) * (1 - 0.35 * t ** 3);
            const r = R * (1 + 0.025 * sway(t * 4) + spiral * t) + s * wide * grip;
            run.push([cx + r * Math.cos(angle), cy + r * squash * Math.sin(angle)]);
            run.dryness = thirst;
        }
        flush();
    }
    b.out('1 J 1 j');
    b.stroke(mix(p.paper, p.ink, 0.72), (wide / hairs) * 1.25, ...paths.mid);
    b.stroke(p.ink, (wide / hairs) * 1.7, ...paths.dark);
    const drops = [];
    for (let n = c.whole(8, 16); n > 0; n--) {
        const a = start + sweep * c.between(0.75, 1.15);
        const r = R + wide * c.between(-1.1, 1.3);
        drops.push(b.oval(cx + r * Math.cos(a), cy + r * squash * Math.sin(a), u * c.between(0.12, 0.65)));
    }
    b.fill(p.ink, ...drops);
    // Inside it, a small sun over still water.
    const y = cy + R * c.between(0.18, 0.3);
    const x = cx + R * c.between(-0.2, 0.2);
    const r = R * c.between(0.17, 0.24);
    b.within(b.box(0, 0, w, y), () => sun(b, x, y - r * 0.15, r, p.red));
    const water = [];
    for (let n = 0; n < 5; n++) {
        const half = R * (0.5 - n * 0.075) * c.between(0.75, 1);
        const at = x + R * c.between(-0.1, 0.1);
        water.push(b.brush([-1, -0.4, 0.3, 1].map((k) => [at + half * k, y + n * R * 0.052 + c.between(-0.3, 0.3) * u]), (t) => u * 0.75 * Math.sin(Math.PI * clamp(t, 0.03, 0.97))));
    }
    b.fill(mix(p.paper, p.ink, 0.85), ...water);
}

const SCENES = Object.freeze({
    mountains,
    snow: (b, c, w, h, p) => mountains(b, c, w, h, p, { snow: true }),
    moon: (b, c, w, h, p) => mountains(b, c, w, h, p, { night: true }),
    bamboo,
    cherry: (b, c, w, h, p) => branch(b, c, w, h, p),
    plum: (b, c, w, h, p) => branch(b, c, w, h, p, { plum: true }),
    waves,
    hemp,
    enso
});

/** Small drawings that stand on a line, such as the rule under a heading. */
const SPRIGS = Object.freeze({
    hills: (b, c, w, h, p) => {
        const u = h / 17;
        sun(b, w * c.between(0.3, 0.7), h * 0.45, h * c.between(0.17, 0.24), p.red);
        for (let n = 0; n < 3; n++) {
            const outline = range(c, w, h * (0.75 - n * 0.17), c.whole(1, 2), 0.5);
            // Every hill comes down to the line before the ends.
            const ridge = (x) => h - outline(x) * Math.sin(Math.PI * clamp(x / w)) ** 0.7;
            const points = Array.from({ length: 61 }, (_, k) => [(w * k) / 60, ridge((w * k) / 60)]);
            const tone = mix(p.paper, mix(p.indigo, p.ink, n / 2), 0.3 + n * 0.3);
            if (n === 2) pines(b, c, ridge, w * 0.15, w * 0.85, 3.2 * u, tone);
            b.within(b.lines([...points, [w, h], [0, h]]), () => b.wash(0, 0, w, h, [[0, tone], [0.3, tone], [1.25, p.paper]], 24));
        }
    },
    waves: (b, c, w, h, p) => waves(b, c, w, h, p, { small: true, u: h / 17 }),
    branch: (b, c, w, h, p) => branch(b, c, w, h, p, { small: true, moon: false, u: h / 17 }),
    bamboo: (b, c, w, h, p) => {
        const tone = (k) => mix(p.paper, mix(p.moss, p.ink, 0.6), k);
        [0.4, 0.92].forEach((k) => {
            const paths = [];
            const way = c.maybe(0.5) ? 1 : -1;
            const at = (t) => [w / 2 - way * w * (0.42 - t * 0.8), h * (0.12 + 0.2 * t + (k < 0.5 ? 0.12 : 0) - 0.1 * Math.sin(t * Math.PI))];
            paths.push(b.brush([0, 0.25, 0.5, 0.75, 1].map(at), (t) => h * 0.035 * (1.2 - t)));
            for (let t = 0.16; t <= 1; t += c.between(0.17, 0.26)) paths.push(...leaves(b, c, ...at(t), Math.PI / 2 - way * c.between(0.3, 0.9), h * c.between(0.42, 0.6), c.whole(2, 3)));
            b.fill(tone(k), ...paths);
        });
    }
});

const coloursOf = (set, paper = COLOURS.paper) => ({ ...COLOURS, ...PALETTES[set], paper });

/* ---- a design for a whole journal ---- */

const LAYOUTS = Object.freeze(['field', 'window', 'scroll', 'screen']);

/** What a seed chooses: the scene, the colours and the layout of the cover. */
function designOf(seed) {
    const c = new Chance(`design|${seed}`);
    const pick = (list) => list[c.whole(0, list.length - 1)];
    const scene = pick(Object.keys(SCENES));
    return { seed: String(seed), scene, palette: pick(Object.keys(PALETTES)), layout: scene === 'enso' ? 'plain' : pick(LAYOUTS) };
}

/**
 * The art of a cover on a 210 by 297 sheet. Returns where the words go:
 * { x, y, room } for the title and `name` for the line below it.
 */
function drawCoverArt(doc, design, { x = 0, y = 0, k = 1, width = 210 * k, height = 297 * k } = {}) {
    const { seed, scene, palette, layout } = design;
    const at = (bx, by, w, h) => ({ x: x + bx * k, y: y + by * k, w: w * k, h: h * k });
    const options = { paper: WASHI, palette };
    const ink = coloursOf(palette).ink;
    const b = new Ink(doc, 0, 0);
    b.out('q');
    b.fill(WASHI, b.box(0, 0, width, height));
    b.out('Q');
    if (layout === 'field') {
        const top = y + 66 * k;
        drawScene(doc, scene, seed, { x: 0, y: top, w: width, h: height - top }, options);
        return { x: 20, y: 36, room: 170, name: 48 };
    }
    if (layout === 'window') {
        const box = at(27, 74, 156, 156);
        const round = (pen) => pen.oval(box.w / 2, box.h / 2, box.w / 2);
        drawScene(doc, scene, seed, box, { ...options, clip: round });
        const ring = new Ink(doc, box.x, box.y);
        ring.out('q');
        ring.stroke(ink, 0.5 * k, ring.oval(box.w / 2, box.h / 2, box.w / 2 + 2.6 * k));
        ring.out('Q');
        return { x: 105, y: 42, room: 170, name: 254, align: 'center' };
    }
    if (layout === 'scroll') {
        const box = at(98, 24, 92, 249);
        drawScene(doc, scene, seed, box, options);
        return { x: 20, y: 38, room: 70, name: 268, stack: true };
    }
    if (layout === 'screen') {
        // Four panels of a folding screen, one picture running across them.
        const box = at(20, 70, 170, 200);
        const panels = (pen) => [0, 1, 2, 3].map((n) => pen.box(n * 43.5 * k, (n % 2 ? 7 : 0) * k, 39.5 * k, 193 * k)).join('\n');
        drawScene(doc, scene, seed, box, { ...options, clip: panels });
        return { x: 20, y: 38, room: 170, name: 50 };
    }
    drawScene(doc, scene, seed, at(12, 52, 186, 236), options);
    return { x: 20, y: 38, room: 170, name: 50 };
}

/**
 * Draws one scene in a box, in millimetres. `seed` is any text or number.
 * options: { mono, paper } for ink alone, and the colour of the page.
 */
function drawScene(doc, name, seed, { x, y, w, h }, { mono = false, paper = COLOURS.paper, sprig = false, palette: set = 'sumi', clip } = {}) {
    const list = sprig ? SPRIGS : SCENES;
    if (!Object.hasOwn(list, name)) throw new Error(`Unknown scene: ${name}`);
    const palette = coloursOf(set, paper);
    if (mono) {
        const grey = (k) => mix(COLOURS.paper, COLOURS.ink, k);
        Object.assign(palette, { red: grey(0.8), indigo: grey(0.85), moss: grey(0.75), gold: grey(0.3), pink: grey(0.1), rose: grey(0.6) });
    }
    const b = new Ink(doc, x, y);
    b.within(clip ? clip(b) : b.box(0, 0, w, h), () => list[name](b, new Chance(`${name}|${seed}`), w, h, palette));
}

export { PALETTES, SCENES, SPRIGS, Chance, coloursOf, designOf, drawCoverArt, drawScene };
