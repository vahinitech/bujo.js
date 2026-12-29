// Indian scenes for the drawn art (sumi.js), in the same ink and colours: a
// lotus pond, a peacock, temple towers at sunrise, a mango bough and a kolam,
// and a kolam border that goes round any scene. All of it is drawn here from
// a seed. The kolam is worked out the way it is drawn by hand: one line that
// winds round a square of dots, crossing or turning back between each two.

import { birds, clamp, lerp, mix, move, range, sun } from './sumi.js';

const TAU = Math.PI * 2;
const curveOf = (n, f) => Array.from({ length: n }, (_, k) => f(k / (n - 1)));
/** The width of a petal or leaf along its length, pointed at the end. */
const pointed = (wide, at = 0.4) => (t) => wide * (t < at ? Math.sin((t / at) * (Math.PI / 2)) ** 0.8 : Math.cos(((t - at) / (1 - at)) * (Math.PI / 2)) ** 0.8) + 0.04;

/** Hills far away, lost in mist at the foot. */
function mistyHills(b, c, w, h, p, { top, foot, layers = 3, tone = 0.4 }) {
    const u = w / 147;
    for (let n = 0; n < layers; n++) {
        const t = layers === 1 ? 1 : n / (layers - 1);
        const base = lerp(lerp(top, foot, 0.55), foot, t);
        const outline = range(c, w, (foot - top) * lerp(0.62, 0.34, t), c.whole(2, 3), 0.7);
        const points = Array.from({ length: 100 }, (_, k) => [(k / 99) * (w + 8 * u) - 4 * u, base - outline((k / 99) * (w + 8 * u) - 4 * u)]);
        const high = Math.min(...points.map((q) => q[1]));
        const colour = mix(p.paper, mix(p.indigo, p.ink, t * 0.5), tone * lerp(0.5, 1, t));
        b.within(b.lines([...points, [w + 5, h + 5], [-5, h + 5]]), () => b.wash(-5, high, w + 10, base - high + 4 * u, [[0, colour], [0.3, colour], [1, p.paper]], 40, h));
    }
}

/* ---- the lotus pond ---- */

function lotusFlower(b, c, x, y, r, p) {
    const petal = (turn, long, wide, depth) => {
        const bow = Math.sin(turn) * 0.16;
        const place = move(x, y, turn - Math.PI / 2, r);
        const line = curveOf(9, (t) => place([t * long, bow * Math.sin(t * Math.PI) * -1]));
        const fill = mix(mix(p.paper, p.pink, 0.5), p.rose, depth);
        b.fill(fill, b.brush(line, (t) => pointed(wide * r, 0.52)(t)));
        // Deeper colour at the tip, as on a real one.
        b.fill(mix(fill, p.rose, 0.55), b.brush(line.slice(5), (t) => wide * r * 0.62 * Math.cos((t * Math.PI) / 2) ** 0.8 * Math.sin(clamp(t + 0.25) * Math.PI * 0.5)));
        b.stroke(mix(p.rose, p.ink, 0.12), r * 0.014, b.brush(line, pointed(wide * r, 0.52)), ...[-0.22, 0, 0.22].map((s) => b.curve(curveOf(5, (t) => place([0.12 + t * long * 0.62, s * wide * Math.sin((0.2 + t * 0.6) * Math.PI)])), false)));
    };
    const jit = () => c.between(-0.05, 0.05);
    [-0.62, 0.62, -0.32, 0.32, 0].forEach((a) => petal(a + jit(), 1.08, 0.4, 0.2));
    b.fill(p.gold, b.brush(curveOf(5, (t) => [x + (t - 0.5) * r * 0.62, y - r * 0.36 - Math.sin(t * Math.PI) * r * 0.05]), () => r * 0.2));
    [-1.12, 1.12, -0.86, 0.86].forEach((a) => petal(a + jit(), 1, 0.38, 0.1));
    [-0.52, 0.52, 0].forEach((a) => petal(a + jit(), 0.78, 0.44, 0));
    [-1.42, 1.42].forEach((a) => petal(a + jit(), 0.86, 0.3, 0.16));
}

function lotusPad(b, c, x, y, rx, tone, p) {
    const flat = c.between(0.26, 0.34);
    const gap = c.between(0, TAU);
    const wave = c.wander();
    const rim = curveOf(26, (t) => {
        const a = gap + 0.2 + t * (TAU - 0.4);
        const k = 1 + 0.03 * wave(t * 9);
        return [x + rx * k * Math.cos(a), y + rx * k * flat * Math.sin(a)];
    });
    b.fill(mix(p.paper, mix(tone, p.ink, 0.45), 0.9), b.lines([[x, y + rx * 0.03], ...rim.map(([px, py]) => [px, py + rx * 0.035])]));
    b.fill(tone, b.lines([[x, y], ...rim]));
    const veins = [];
    for (let n = 1; n < 25; n += 2) veins.push(b.lines([[x, y], [lerp(x, rim[n][0], 0.9), lerp(y, rim[n][1], 0.9)]], false));
    b.stroke(mix(tone, p.paper, 0.35), rx * 0.012, ...veins);
}

function ripples(b, c, w, from, to, colour, u, count) {
    const paths = [];
    for (let n = 0; n < count; n++) {
        const t = c.next();
        const [x, y, half] = [c.between(0, w), lerp(from, to, t ** 1.3), u * lerp(5, 20, t) * c.between(0.5, 1.2)];
        paths.push(b.brush(curveOf(5, (k) => [x + (k * 2 - 1) * half, y + Math.sin(k * 7 + n) * u * 0.25]), (k) => u * lerp(0.2, 0.55, t) * Math.sin(Math.PI * clamp(k, 0.04, 0.96))));
    }
    b.fill(colour, ...paths);
}

function lotus(b, c, w, h, p) {
    const u = w / 147;
    b.wash(0, 0, w, h * 0.36, [[0, mix(p.paper, p.indigo, 0.5)], [0.45, mix(p.paper, p.indigo, 0.2)], [1, p.paper]]);
    sun(b, w * c.between(0.3, 0.7), h * c.between(0.2, 0.26), w * c.between(0.13, 0.18), p.red);
    mistyHills(b, c, w, h, p, { top: h * 0.24, foot: h * 0.45, tone: 0.5 });
    const shore = h * 0.43;
    b.wash(0, shore, w, h - shore, [[0, p.paper], [0.35, mix(p.paper, p.indigo, 0.16)], [1, mix(p.paper, p.indigo, 0.46)]]);
    ripples(b, c, w, shore + 5 * u, h, mix(p.paper, p.indigo, 0.55), u, 42);
    const green = mix(p.moss, p.indigo, 0.22);
    const things = [];
    for (let n = 0; n < 24; n++) {
        const t = (n + c.next()) / 24;
        things.push({ y: lerp(shore + 7 * u, h * 1.01, t ** 1.15), x: c.between(-0.02, 1.02) * w, k: lerp(0.24, 1.15, t), pad: true });
    }
    // Two or three flowers in front and a few small ones far off, kept apart.
    const near = c.whole(2, 3);
    const first = c.next();
    for (let n = 0; n < near; n++) things.push({ y: h * lerp(0.82, 0.97, c.next()), x: w * ((n + 0.5 + (first - 0.5) * 0.5) / near), k: c.between(0.82, 1.1), rise: c.between(0.12, 0.27) * h });
    for (let n = c.whole(3, 5), i = 0; i < n; i++) things.push({ y: h * c.between(0.53, 0.62), x: w * ((i + c.between(0.15, 0.85)) / n), k: c.between(0.3, 0.42), rise: h * c.between(0.015, 0.045) });
    things.sort((a, d) => a.y - d.y).forEach(({ x, y, k, pad, rise }) => {
        if (pad) {
            lotusPad(b, c, x, y, 23 * u * k * c.between(0.75, 1.15), mix(mix(p.paper, p.indigo, 0.35), mix(green, p.ink, c.between(0, 0.4)), clamp(0.25 + k * 0.72)), p);
            return;
        }
        const top = y - rise;
        const lean = c.between(-4, 4) * u;
        const stem = mix(p.paper, mix(green, p.ink, 0.35), clamp(0.4 + k * 0.6));
        b.fill(stem, b.brush([[x + lean, y], [x + lean * 0.2, lerp(y, top, 0.5)], [x, top]], () => 1.5 * u * k));
        if (k > 0.7) {
            const [bx, by] = [x + (c.maybe(0.5) ? 1 : -1) * 15 * u, top + rise * c.between(0.2, 0.5)];
            b.fill(stem, b.brush([[x + lean, y], [lerp(x, bx, 0.75), lerp(y, by, 0.55)], [bx, by]], () => 1.1 * u));
            [-0.2, 0.2, 0].forEach((a) => {
                const line = curveOf(7, (t) => move(bx, by, a - Math.PI / 2)([t * 11 * u, 0]));
                b.fill(mix(p.pink, p.rose, a ? 0.3 : 0.62), b.brush(line, pointed(5 * u, 0.4)));
            });
        }
        lotusFlower(b, c, x, top, 17 * u * k, p);
    });
}

/* ---- the peacock ---- */

function peacock(b, c, w, h, p) {
    const u = Math.min(w / 147, h / 185); // the whole bird fits a square box too
    const way = c.maybe(0.5) ? 1 : -1; // the side its tail falls to
    const X = (v) => w / 2 + way * v * u;
    const oy = h * 0.34;
    const Y = (v) => oy + v * u;
    b.wash(0, 0, w, h * 0.42, [[0, mix(p.paper, p.indigo, 0.42)], [0.45, mix(p.paper, p.indigo, 0.15)], [1, p.paper]]);
    sun(b, X(c.between(-20, -8)), Y(c.between(-20, -8)), w * c.between(0.25, 0.3), c.maybe(0.5) ? p.red : mix(p.paper, p.gold, 0.32));
    const teal = mix(p.indigo, p.moss, 0.3);
    const wood = mix(p.paper, p.ink, 0.95);
    // The bough it sits on, with leaves.
    const knob = c.wander();
    const bough = curveOf(16, (t) => [w / 2 + way * lerp(-0.56, 0.56, t) * w, Y(30 + 10 * Math.sin(t * 3.4 + 0.4) + knob(t * 5) * 3)]);
    b.fill(wood, b.brush(bough, (t) => u * lerp(3.4, 8, t) * (1 + 0.2 * knob(t * 14))));
    for (let n = 0; n < 9; n++) {
        const t = (n + c.next()) / 9;
        const [lx, ly] = bough[Math.round(t * 15)];
        if (t > 0.36 && t < 0.72) continue;
        mangoLeaves(b, c, lx, ly + 1.5 * u, u * 0.62, p, c.whole(3, 5));
    }
    // The train: long feathers first, each a shaft with barbs and an eye.
    const rump = [X(9), Y(17)];
    const count = 58;
    for (let n = 0; n < count; n++) {
        const t = n / (count - 1);
        const long = u * lerp(158, 34, t ** 0.85) * c.between(0.93, 1.05);
        const s = ((n * 0.618) % 1) * 2 - 1;
        const a = 1.17 + s * lerp(0.17, 0.3, t);
        const bow = s * long * 0.09 + long * 0.05;
        const at = (k) => [rump[0] + way * (Math.cos(a) * long * k - Math.sin(a) * bow * Math.sin(k * Math.PI)), rump[1] + Math.sin(a) * long * k + Math.cos(a) * bow * Math.sin(k * Math.PI)];
        const tone = mix(teal, n % 3 ? p.moss : p.ink, c.between(0.05, 0.45));
        const barbs = [];
        for (let k = 0.3; k < 0.97; k += 0.055) {
            const [fx, fy] = at(k);
            const [gx, gy] = at(Math.min(1, k + 0.045));
            const d = Math.hypot(gx - fx, gy - fy) || 1;
            const [dx, dy] = [(gx - fx) / d, (gy - fy) / d];
            const reach = u * 5.2 * Math.sin(clamp(k * 0.8 + 0.18) * Math.PI) ** 0.6;
            [-1, 1].forEach((m) => barbs.push(b.lines([[fx, fy], [fx + dx * reach * 1.1 - dy * reach * 0.55 * m, fy + dy * reach * 1.1 + dx * reach * 0.55 * m]], false)));
        }
        b.stroke(mix(p.paper, tone, 0.72), 0.26 * u, ...barbs);
        b.fill(tone, b.brush(curveOf(9, at), (k) => u * lerp(0.75, 0.3, k)));
        const [ex, ey] = at(1);
        const turn = Math.atan2(ey - at(0.94)[1], ex - at(0.94)[0]);
        const eye = (r, dx, colour, long2 = 1.28) => b.fill(colour, b.curve(curveOf(11, (k) => move(ex, ey, turn, r * u)([Math.cos(k * TAU * 0.909) * long2 + dx, Math.sin(k * TAU * 0.909)]))));
        eye(4.1, 0, mix(p.moss, p.gold, 0.45));
        eye(3.1, 0.06, p.gold);
        eye(2.25, 0.16, mix(teal, p.paper, 0.22), 1.15);
        eye(1.25, 0.42, mix(p.indigo, p.ink, 0.6), 1.05);
    }
    // Body and neck in one press of the brush, then the wing.
    const body = [[-19, -39], [-20, -31], [-16, -22], [-11, -12], [-6, -1], [2, 9], [11, 17], [17, 23]].map(([x, y]) => [X(x), Y(y)]);
    const girth = [3.2, 4.6, 6.4, 9.6, 15, 18, 13, 6];
    const wide = (t) => {
        const v = t * (girth.length - 1);
        const n = Math.min(girth.length - 2, Math.floor(v));
        return u * lerp(girth[n], girth[n + 1], v - n);
    };
    const blue = mix(p.indigo, '#1F5F8B', 0.35);
    b.stroke(p.ink, 0.9 * u, b.lines([[X(1), Y(15)], [X(-1), Y(29)]], false), b.lines([[X(6), Y(16)], [X(5), Y(30)]], false));
    b.fill(mix(blue, p.ink, 0.25), b.brush(body, wide));
    b.fill(blue, b.brush(body.slice(0, 6).map(([x, y]) => [x - way * 0.6 * u, y]), (t) => wide(t * 0.71) * 0.72));
    const scales = [];
    for (let row = 0; row < 7; row++) {
        for (let n = 0; n < 4; n++) {
            const t = 0.42 + row * 0.055;
            const v = t * 7;
            const i = Math.min(6, Math.floor(v));
            const [sx, sy] = [lerp(body[i][0], body[i + 1][0], v - i), lerp(body[i][1], body[i + 1][1], v - i)];
            const off = ((n + (row % 2) * 0.5) / 3.5 - 0.5) * wide(t) * 0.78;
            scales.push(b.curve(curveOf(5, (k) => [sx + way * off * 0.8 + Math.cos(k * Math.PI) * 1.9 * u, sy - off * 0.6 + Math.sin(k * Math.PI) * 1.7 * u]), false));
        }
    }
    b.stroke(mix(blue, p.paper, 0.45), 0.3 * u, ...scales);
    for (let n = 0; n < 8; n++) {
        const line = curveOf(7, (t) => [X(-4 + n * 0.9 + t * (17 + n * 1.5)), Y(-1 + n * 1.5 + t * (13 + n * 0.8) + Math.sin(t * Math.PI) * 2)]);
        b.fill(mix(mix(p.gold, p.paper, 0.25), p.ink, n % 2 ? 0.72 : 0.12), b.brush(line, pointed(3 * u, 0.35)));
    }
    const [hx, hy] = [X(-19.6), Y(-41)];
    b.fill(blue, b.oval(hx, hy, 3.7 * u));
    b.fill(p.ink, b.lines([[hx - way * 3 * u, hy - 1.1 * u], [hx - way * 8.2 * u, hy + 1.3 * u], [hx - way * 3 * u, hy + 1.4 * u]]));
    b.stroke(p.paper, 0.55 * u, b.curve(curveOf(5, (t) => [hx - way * (2.7 - t * 3.6) * u, hy - 1.1 * u - Math.sin(t * Math.PI) * 0.8 * u]), false), b.curve(curveOf(5, (t) => [hx - way * (2.4 - t * 3) * u, hy + 0.7 * u + Math.sin(t * Math.PI) * 0.6 * u]), false));
    b.fill(p.ink, b.oval(hx - way * 1 * u, hy - 0.3 * u, 0.7 * u));
    for (let n = 0; n < 7; n++) {
        const a = -Math.PI / 2 + way * (n - 2.4) * 0.17;
        const tip = [hx + Math.cos(a) * 11.5 * u, hy + Math.sin(a) * 11.5 * u];
        b.stroke(p.ink, 0.28 * u, b.lines([[hx + way * 0.6 * u, hy - 2.8 * u], tip], false));
        b.fill(teal, b.oval(...tip, 1.25 * u));
        b.fill(p.gold, b.oval(...tip, 0.5 * u));
    }
}

/* ---- the mango bough ---- */

function mangoLeaves(b, c, x, y, u, p, count) {
    for (let n = 0; n < count; n++) {
        const a = Math.PI / 2 + (n - (count - 1) / 2) * c.between(0.34, 0.5) + c.between(-0.1, 0.1);
        const long = u * c.between(26, 40);
        const bow = c.between(-0.12, 0.12) * long;
        const line = curveOf(9, (t) => move(x, y, a)([t * long, bow * Math.sin(t * Math.PI)]));
        const young = c.maybe(0.16);
        const tone = young ? mix(p.red, p.gold, c.between(0.25, 0.5)) : mix(mix(p.moss, p.indigo, 0.12), p.ink, c.between(0.05, 0.62));
        b.fill(tone, b.brush(line, pointed(u * 8.4, 0.42)));
        const veins = [b.curve(line, false)];
        for (let t = 0.2; t < 0.85; t += 0.13) {
            const reach = u * 3 * Math.sin(t * Math.PI);
            const [vx, vy] = move(x, y, a)([t * long, bow * Math.sin(t * Math.PI)]);
            [-1, 1].forEach((m) => veins.push(b.lines([[vx, vy], move(vx, vy, a)([reach * 1.1, reach * m])], false)));
        }
        b.stroke(mix(tone, p.paper, 0.38), 0.24 * u, ...veins);
    }
}

function mangoFruit(b, c, x, y, r, p) {
    const side = c.maybe(0.5) ? 1 : -1;
    const shape = (k, dx, dy) => b.curve([[0, 0], [0.5, 0.08], [0.82, 0.55], [0.74, 1.15], [0.3, 1.72], [-0.12, 1.86], [-0.42, 1.5], [-0.66, 1.0], [-0.62, 0.42], [-0.34, 0.06]]
        .map(([px, py]) => [x + side * r * (px * k + dx), y + r * ((py - 0.9) * k + 0.9 + dy)]));
    const skin = mix(p.gold, p.moss, 0.38);
    b.fill(mix(skin, p.ink, 0.22), shape(1, 0, 0));
    for (let n = 1; n <= 9; n++) b.fill(mix(mix(skin, p.ink, 0.2 - n * 0.02), mix(p.gold, p.red, 0.32), n / 9), shape(1 - n * 0.075, n * 0.017, -n * 0.028));
    b.fill(mix(p.gold, p.paper, 0.6), b.brush(curveOf(5, (t) => [x + side * r * (0.36 + Math.sin(t * Math.PI) * 0.12), y + r * (0.36 + t * 0.55)]), (t) => r * 0.11 * Math.sin(Math.PI * clamp(t, 0.05, 0.95))));
}

function mango(b, c, w, h, p) {
    const u = w / 147;
    const way = c.maybe(0.5) ? 1 : -1;
    b.wash(0, 0, w, h * 0.34, [[0, mix(p.paper, p.gold, 0.55)], [0.45, mix(p.paper, p.gold, 0.22)], [1, p.paper]]);
    sun(b, w * c.between(0.36, 0.64), h * c.between(0.34, 0.44), w * c.between(0.2, 0.26), p.red);
    const X = (t) => (way > 0 ? t : 1 - t) * w;
    const knob = c.wander();
    const twigs = [];
    const line = (y0, y1, from, to) => (t) => [X(lerp(from, to, t)), h * (lerp(y0, y1, t) - 0.035 * Math.sin(t * Math.PI) + knob(t * 4) * 0.012 * Math.min(1, t * 5))];
    const bough = (at, wide) => {
        b.fill(mix(p.paper, p.ink, 0.93), b.brush(curveOf(18, at), (t) => u * lerp(wide, wide * 0.25, t) * (1 + 0.18 * knob(t * 17))));
        for (let t = 0.16; t <= 1.001; t += c.between(0.13, 0.2)) twigs.push(at(Math.min(1, t)));
    };
    const main = line(0.06, 0.24, -0.04, 0.94);
    bough(main, 7.5);
    // The second bough leaves the first one from its middle.
    const [fx, fy] = main(0.2);
    bough(line(fy / h, 0.44, way > 0 ? fx / w : 1 - fx / w, 0.66), 4.2);
    const fruit = [];
    twigs.sort((a, d) => a[1] - d[1]).forEach(([x, y], n) => {
        const drop = u * c.between(5, 13);
        const end = [x + c.between(-5, 5) * u, y + drop];
        b.fill(mix(p.paper, p.ink, 0.9), b.brush([[x, y], [lerp(x, end[0], 0.3), y + drop * 0.5], end], (t) => u * (1.5 - t * 0.7)));
        mangoLeaves(b, c, ...end, u, p, c.whole(4, 6));
        if (n % 2 === 0) fruit.push(end);
    });
    fruit.forEach(([x, y]) => {
        for (let n = c.whole(1, 2); n > 0; n--) {
            const [fx, fy] = [x + c.between(-11, 11) * u, y + u * c.between(20, 44)];
            b.stroke(mix(p.moss, p.ink, 0.4), 0.7 * u, b.curve([[x, y], [lerp(x, fx, 0.6), lerp(y, fy, 0.5)], [fx, fy + u]], false));
            mangoFruit(b, c, fx, fy, u * c.between(8, 10.5), p);
        }
    });
}

/* ---- temple towers ---- */

function tower(b, c, cx, base, tall, wide, tone, p, detail) {
    const tiers = c.whole(6, 8);
    const solid = [];
    const niches = [];
    const gate = tall * 0.17;
    const rect = (x, y, w, h) => b.box(x, y, w, h);
    solid.push(rect(cx - wide / 2, base - gate, wide, gate + tall * 0.6));
    solid.push(rect(cx - wide * 0.53, base - gate - tall * 0.012, wide * 1.06, tall * 0.02));
    let y = base - gate;
    const body = tall * 0.66;
    const total = Array.from({ length: tiers }, (_, n) => 0.9 ** n).reduce((a, v) => a + v, 0);
    let half = 0;
    for (let n = 0; n < tiers; n++) {
        const step = (body * 0.9 ** n) / total;
        half = (wide / 2) * lerp(0.93, 0.42, n / (tiers - 1));
        solid.push(rect(cx - half, y - step, half * 2, step + 0.2));
        // The cornice, turned up at its ends, with little domes along it.
        const lip = half * 1.09;
        solid.push(b.lines([[cx - lip, y - step * 1.02], [cx - lip * 0.97, y - step * 0.84], [cx + lip * 0.97, y - step * 0.84], [cx + lip, y - step * 1.02]]));
        const cells = 5 + 2 * Math.round((1 - n / tiers) * 2);
        for (let k = 0; k < cells; k++) {
            const x = cx + ((k + 0.5) / cells - 0.5) * half * 1.94;
            const r = (half / cells) * 0.68;
            const large = k === (cells - 1) / 2 ? 1.35 : 1;
            solid.push(b.curve([[x - r, y - step * 0.98], [x - r * 0.85, y - step - r * 0.9 * large], [x, y - step - r * 1.6 * large], [x + r * 0.85, y - step - r * 0.9 * large], [x + r, y - step * 0.98]]));
            niches.push(b.lines([[x - r * 0.42, y - step * 0.16], [x - r * 0.42, y - step * 0.56], [x, y - step * 0.74], [x + r * 0.42, y - step * 0.56], [x + r * 0.42, y - step * 0.16]]));
        }
        y -= step;
    }
    // The barrel roof and its row of pots.
    const roof = tall * 0.095;
    const r = half * 1.02;
    solid.push(b.curve([[cx - r, y], [cx - r * 1.12, y - roof * 0.45], [cx - r * 0.86, y - roof], [cx, y - roof * 1.08], [cx + r * 0.86, y - roof], [cx + r * 1.12, y - roof * 0.45], [cx + r, y]]));
    for (let n = -2; n <= 2; n++) {
        const [x, k] = [cx + n * r * 0.36, tall * 0.011];
        solid.push(b.oval(x, y - roof - k * 0.9, k), b.oval(x, y - roof - k * 2.4, k * 0.62), b.lines([[x - k * 0.3, y - roof - k * 2.6], [x, y - roof - k * 5], [x + k * 0.3, y - roof - k * 2.6]]));
    }
    b.fill(tone, ...solid);
    if (detail) {
        b.fill(mix(tone, p.paper, 0.34), ...niches);
        const g = wide * 0.13;
        b.fill(mix(p.gold, p.paper, 0.35), b.lines([[cx - g, base], [cx - g, base - gate * 0.62], [cx, base - gate * 0.82], [cx + g, base - gate * 0.62], [cx + g, base]]));
    }
}

function palm(b, c, x, base, tall, colour, u) {
    const lean = c.between(-0.22, 0.22) * tall;
    const top = [x + lean, base - tall];
    const paths = [b.brush([[x, base], [x + lean * 0.25, base - tall * 0.5], top], (t) => u * lerp(2.1, 1, t))];
    for (let n = 0; n < 11; n++) {
        const a = -Math.PI / 2 + (n - 5) * 0.4 + c.between(-0.1, 0.1);
        const long = tall * c.between(0.3, 0.4);
        const at = (t) => [top[0] + Math.cos(a) * long * t, top[1] + Math.sin(a) * long * t + long * 0.62 * t * t];
        paths.push(b.brush(curveOf(6, at), (t) => u * 0.6 * (1.1 - t)));
        for (let t = 0.14; t < 1; t += 0.075) {
            const [fx, fy] = at(t);
            const reach = long * 0.2 * Math.sin(clamp(t * 0.85 + 0.15) * Math.PI) + 0.4 * u;
            [-0.5, 0.5].forEach((m) => paths.push(b.brush([[fx, fy], [fx + Math.cos(a + m) * reach * 0.6, fy + reach * 0.42], [fx + Math.cos(a + m) * reach, fy + reach * 1.05]], (k) => u * 0.5 * (1.1 - k))));
        }
    }
    b.fill(colour, ...paths);
}

function temple(b, c, w, h, p) {
    const u = w / 147;
    const side = c.maybe(0.5) ? 1 : -1;
    b.wash(0, 0, w, h * 0.42, [[0, mix(p.paper, c.maybe(0.5) ? p.indigo : p.rose, 0.55)], [0.45, mix(p.paper, p.gold, 0.26)], [1, p.paper]]);
    sun(b, w / 2 - side * w * c.between(0.06, 0.2), h * c.between(0.27, 0.36), w * c.between(0.17, 0.22), p.red);
    mistyHills(b, c, w, h, p, { top: h * 0.4, foot: h * 0.66, tone: 0.42 });
    const bank = h * 0.8;
    const stone = mix(p.indigo, p.ink, 0.5);
    const far = Math.min(w, h * 0.75); // towers keep their shape in a wide box
    tower(b, c, w / 2 - side * w * c.between(0.27, 0.33), bank, h * c.between(0.3, 0.36), far * 0.25, mix(p.paper, stone, 0.34), p, false);
    tower(b, c, w / 2 - side * w * c.between(0.02, 0.08), bank, h * c.between(0.22, 0.27), far * 0.2, mix(p.paper, stone, 0.5), p, false);
    tower(b, c, w / 2 + side * w * c.between(0.18, 0.24), bank, h * c.between(0.5, 0.56), far * 0.42, mix(p.paper, stone, 0.94), p, true);
    const near = mix(p.paper, p.ink, 0.96);
    const shore = c.wander();
    const water = bank - 0.4 * u;
    b.fill(near, b.lines([[-3, water + 7 * u], ...Array.from({ length: 50 }, (_, k) => [(w * k) / 49, water + shore(k * 0.23) * 1.6 * u]), [w + 3, water + 7 * u]]));
    [0, 1, 2].forEach((n) => palm(b, c, w / 2 - side * w * (0.24 + n * 0.1 + c.between(-0.03, 0.03)), bank + u, h * c.between(0.2, 0.33), near, u));
    // The river: the light of the sun and the dark of the tower, broken by ripples.
    b.wash(0, bank + 4 * u, w, h - bank, [[0, mix(p.paper, stone, 0.62)], [0.5, mix(p.paper, stone, 0.3)], [1, mix(p.paper, stone, 0.12)]]);
    ripples(b, c, w, bank + 6 * u, h, p.paper, u, 44);
    ripples(b, c, w, bank + 6 * u, h, mix(p.paper, p.red, 0.62), u, 12);
    birds(b, c, w / 2 - side * w * 0.36, h * c.between(0.16, 0.22), w * 0.2, 2.8 * u, near);
}

/* ---- the kolam ---- */

/**
 * The line of a kolam round `size` by `size` dots a distance `d` apart, as
 * paths from the corner (x, y). Between each two dots the line either
 * crosses or turns back; the choice is the same in all eight directions, so
 * the whole is symmetrical.
 */
function kolamPaths(b, c, size, x, y, d, inside = () => true, odds = 0.68) {
    const choice = new Map();
    const open = (i, j, down) => {
        const [ni, nj] = down ? [i, j + 1] : [i + 1, j];
        if (!inside(i, j) || !inside(ni, nj)) return false;
        // The middle of the gap, in half steps from the centre, folded to one eighth.
        const [a, e] = [Math.abs(i + ni - size + 1), Math.abs(j + nj - size + 1)].sort((m, n) => m - n);
        const key = `${a},${e}`;
        if (!choice.has(key)) choice.set(key, c.maybe(odds));
        return choice.get(key);
    };
    const strands = [];
    const dots = [];
    for (let j = 0; j < size; j++) {
        for (let i = 0; i < size; i++) {
            if (!inside(i, j)) continue;
            const [cx, cy] = [x + (i + 0.5) * d, y + (j + 0.5) * d];
            dots.push([cx, cy]);
            const gates = [open(i, j - 1, true), open(i, j, false), open(i, j, true), open(i - 1, j, false)];
            for (let q = 0; q < 4; q++) {
                // From the side at turn q to the next one, round the dot.
                const at = (v, w2) => {
                    const t = (q * Math.PI) / 2;
                    return b.at([cx + d * (v * Math.cos(t) - w2 * Math.sin(t)), cy + d * (v * Math.sin(t) + w2 * Math.cos(t))]);
                };
                const [g, n] = [gates[q], gates[(q + 1) % 4]];
                const from = g ? [[0, -0.5], [0.17, -0.33]] : [[0, -0.37], [0.21, -0.37]];
                const to = n ? [[0.33, -0.17], [0.5, 0]] : [[0.37, -0.21], [0.37, 0]];
                strands.push(`${at(...from[0])} m\n${at(...from[1])} ${at(...to[0])} ${at(...to[1])} c`);
            }
        }
    }
    return { strands, dots };
}

/** Petals in rings, as in a rangoli. */
function petalRing(b, x, y, r, count, long, wide, colour, turn = 0) {
    b.fill(colour, ...Array.from({ length: count }, (_, n) => {
        const a = turn + (n * TAU) / count;
        return b.brush(curveOf(7, (t) => move(x, y, a)([r + t * long, 0])), pointed(wide, 0.45));
    }));
}

function kolam(b, c, w, h, p) {
    const u = w / 147;
    const cx = w / 2;
    const tall = h > w * 1.05; // room for the lamps below
    const R = Math.min(w * 0.445, h * (tall ? 0.385 : 0.42));
    const cy = h * (tall ? 0.45 : 0.5);
    const count = c.pick([24, 28, 32]);
    b.wash(0, h * 0.62, w, h * 0.38, [[0, p.paper], [1, mix(p.paper, p.gold, 0.22)]]);
    petalRing(b, cx, cy, R * 0.82, count, R * 0.24, (R * 5.2) / count, p.red, Math.PI / count);
    petalRing(b, cx, cy, R * 0.8, count, R * 0.18, (R * 4.4) / count, p.gold);
    b.fill(mix(p.indigo, p.ink, 0.35), b.oval(cx, cy, R * 0.86));
    b.stroke(p.paper, 0.55 * u, b.oval(cx, cy, R * 0.83));
    const pearls = [];
    for (let n = 0; n < count * 3; n++) pearls.push(b.oval(cx + R * 0.795 * Math.cos((n * TAU) / (count * 3)), cy + R * 0.795 * Math.sin((n * TAU) / (count * 3)), 0.75 * u));
    b.fill(p.paper, ...pearls);
    const size = c.pick([7, 9, 11]);
    const d = (R * 1.5) / size;
    const mid = (size - 1) / 2;
    const reach = c.maybe(0.5) ? (i, j) => Math.abs(i - mid) + Math.abs(j - mid) <= mid + 1 : (i, j) => Math.hypot(i - mid, j - mid) <= mid + 0.3;
    const { strands, dots } = kolamPaths(b, c, size, cx - (size * d) / 2, cy - (size * d) / 2, d, reach);
    b.out('1 J 1 j');
    b.stroke(p.paper, d * 0.1, ...strands);
    b.fill(p.gold, ...dots.map(([x, y]) => b.oval(x, y, d * 0.085)));
    if (!tall) return;
    // Lamps below, and hills in the mist behind them.
    mistyHills(b, c, w, h, p, { top: h * 0.8, foot: h * 0.99, layers: 2, tone: 0.32 });
    const lamps = 5;
    for (let n = 0; n < lamps; n++) {
        lamp(b, w * ((n + 0.5) / lamps), h * (0.945 - 0.012 * Math.abs(n - 2)), u * 8.2, p);
    }
}

/** A clay lamp, `s` mm from its middle to its lip, standing on y. */
function lamp(b, x, y, s, p) {
    b.fill(mix(p.paper, p.gold, 0.4), b.oval(x, y - s * 0.85, s * 0.8));
    b.fill(p.gold, b.curve([[x, y - s * 1.75], [x + s * 0.27, y - s * 0.85], [x + s * 0.12, y - s * 0.42], [x - s * 0.12, y - s * 0.42], [x - s * 0.27, y - s * 0.85]]));
    b.fill(p.red, b.curve([[x, y - s * 1.2], [x + s * 0.12, y - s * 0.75], [x, y - s * 0.45], [x - s * 0.12, y - s * 0.75]]));
    b.fill(mix(p.red, p.ink, 0.45), b.curve([[x - s, y - s * 0.52], [x - s * 0.62, y + s * 0.02], [x, y + s * 0.2], [x + s * 0.62, y + s * 0.02], [x + s, y - s * 0.52], [x, y - s * 0.36]]));
}

/** A kolam round the edge of a box, `deep` mm wide. */
function kolamBorder(b, c, w, h, deep, p) {
    const across = Math.max(6, Math.round(w / (deep / 2)));
    const d = w / across;
    const down = Math.round(h / d);
    const e = h / down;
    const paths = [];
    const dots = [];
    const edge = (i, j) => i < 2 || j < 2 || i >= across - 2 || j >= down - 2;
    const pattern = Array.from({ length: 4 }, () => c.maybe(0.75));
    const open = (i, j, ni, nj) => {
        if ([i, ni].some((v) => v < 0 || v >= across) || [j, nj].some((v) => v < 0 || v >= down) || !edge(i, j) || !edge(ni, nj)) return false;
        const fold = (v, size) => Math.min(v, size * 2 - 2 - v);
        const [a, o] = [fold(i + ni, across), fold(j + nj, down)];
        return pattern[(a + o) % 4] || a < 4 === o < 4;
    };
    for (let j = 0; j < down; j++) {
        for (let i = 0; i < across; i++) {
            if (!edge(i, j)) continue;
            const [cx, cy] = [(i + 0.5) * d, (j + 0.5) * e];
            dots.push(b.oval(cx, cy, d * 0.085));
            const gates = [open(i, j - 1, i, j), open(i, j, i + 1, j), open(i, j, i, j + 1), open(i - 1, j, i, j)];
            for (let q = 0; q < 4; q++) {
                const t = (q * Math.PI) / 2;
                const at = (v, w2) => b.at([cx + d * (v * Math.cos(t) - w2 * Math.sin(t)), cy + e * (v * Math.sin(t) + w2 * Math.cos(t))]);
                const from = gates[q] ? [[0, -0.5], [0.17, -0.33]] : [[0, -0.37], [0.21, -0.37]];
                const to = gates[(q + 1) % 4] ? [[0.33, -0.17], [0.5, 0]] : [[0.37, -0.21], [0.37, 0]];
                paths.push(`${at(...from[0])} m\n${at(...from[1])} ${at(...to[0])} ${at(...to[1])} c`);
            }
        }
    }
    b.out('1 J 1 j');
    b.stroke(p.red, d * 0.1, ...paths);
    b.fill(mix(p.indigo, p.ink, 0.4), ...dots);
    return d * 2;
}

const INDIAN_SCENES = Object.freeze({ lotus, peacock, temple, mango, kolam });

/** Small drawings that stand on a line, as SPRIGS in sumi.js. */
const INDIAN_SPRIGS = Object.freeze({
    lotus: (b, c, w, h, p) => {
        const u = h / 17;
        const x = w * c.between(0.35, 0.65);
        const green = mix(p.moss, p.indigo, 0.22);
        [[-19, 9], [20, 11], [-4, 13]].forEach(([dx, rx]) => lotusPad(b, c, x + dx * u, h - 2.6 * u, rx * u, mix(p.paper, green, c.between(0.6, 0.95)), p));
        lotusFlower(b, c, x, h - 3 * u, 10.5 * u, p);
        const way = c.maybe(0.5) ? 1 : -1;
        const tip = [x + way * 18 * u, h - 8 * u];
        b.fill(mix(green, p.ink, 0.35), b.brush([[x + way * 15 * u, h - 3 * u], [x + way * 17.5 * u, h - 5.5 * u], tip], () => 0.7 * u));
        b.fill(mix(p.pink, p.rose, 0.5), b.brush(curveOf(7, (t) => [tip[0], tip[1] - t * 6.5 * u]), pointed(3 * u, 0.4)));
    },
    kolam: (b, c, w, h, p) => {
        // A chain of loops, with a lamp in the middle.
        const d = h * c.between(0.26, 0.32);
        const count = c.whole(4, Math.max(4, Math.floor((w * 0.36) / d)));
        const s = h * 0.27;
        [-1, 1].forEach((way) => {
            const paths = [];
            const dots = [];
            for (let n = 0; n < count; n++) {
                const x = w / 2 + way * (s * 1.5 + (n + 0.5) * d);
                const y = h - d * 0.62;
                dots.push(b.oval(x, y, d * 0.1));
                const last = n === count - 1;
                [-1, 1].forEach((m) => {
                    const P = (v, k) => b.at([x + way * v * d, y + m * k * d]);
                    paths.push(`${n ? P(-0.5, 0) : P(-0.37, 0)} m\n${n ? P(-0.33, 0.17) : P(-0.37, 0.21)} ${P(-0.21, 0.37)} ${P(0, 0.37)} c\n${P(0.21, 0.37)} ${last ? P(0.37, 0.21) : P(0.33, 0.17)} ${last ? P(0.37, 0) : P(0.5, 0)} c`);
                });
            }
            b.out('1 J 1 j');
            b.stroke(mix(p.indigo, p.ink, 0.4), d * 0.09, ...paths);
            b.fill(p.red, ...dots);
        });
        lamp(b, w / 2, h - s * 0.24, s, p);
    }
});

export { INDIAN_SCENES, INDIAN_SPRIGS, kolamBorder };
