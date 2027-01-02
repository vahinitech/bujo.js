// The last page of a journal: a few words about whoever publishes it, with
// links that work in the PDF and a QR code that works on paper. The words
// come from the `about` option; without it no journal has this page.

const MID = '#5F6B66';
const INK = '#20302B';
const MAX_TEXT = 400;

const text = (value, what, max = MAX_TEXT) => {
    if (typeof value !== 'string' || !value.trim() || value.length > max) throw new Error(`about: ${what} must be text of up to ${max} characters`);
    return value.trim();
};
const url = (value, what) => {
    if (!/^https:\/\/[^\s"<>()\\]+$/.test(text(value, what))) throw new Error(`about: ${what} must be an https address`);
    return value.trim();
};

/**
 * Checks the `about` option:
 * { title, intro, sections: [{ heading, text, links: [{ text, url }], more: { text, url }, qr, scan }] }.
 * `qr` is the code's rows as text of 0 and 1, without the quiet border, and
 * `scan` the words under it. So that a section can name the journal it is in,
 * `{id}` in an address becomes the edition id, and `qr` may hold a code for
 * each edition: { 'habit-tracker': rows, ... }. `only`, a list of edition
 * ids, keeps a section to those journals; each journal shows one to four.
 */
function cleanAbout(about, id = '') {
    if (about === undefined || about === null) return null;
    if (!Array.isArray(about.sections)) throw new Error('about: sections must be a list of one to four');
    about.sections.forEach((s) => {
        if (s.only !== undefined && !(Array.isArray(s.only) && s.only.length && s.only.every((e) => typeof e === 'string'))) throw new Error('about: only must be a list of edition ids');
    });
    const sections = about.sections.filter((s) => !s.only || s.only.includes(id));
    if (!sections.length || sections.length > 4) throw new Error('about: sections must be a list of one to four');
    const link = (l, what) => ({ text: text(l && l.text, what, 90), url: url(typeof l.url === 'string' ? l.url.replaceAll('{id}', id) : l.url, `${what} url`) });
    return {
        title: text(about.title, 'title', 40),
        intro: text(about.intro, 'intro'),
        sections: sections.map((s) => {
            const each = s.qr && typeof s.qr === 'object' && !Array.isArray(s.qr);
            if (each && !Object.hasOwn(s.qr, id)) throw new Error(`about: no qr for ${id}`);
            const qr = each ? s.qr[id] : s.qr;
            if (qr !== undefined && !(Array.isArray(qr) && qr.length >= 21 && qr.length <= 57 && qr.every((row) => typeof row === 'string' && row.length === qr.length && /^[01]+$/.test(row)))) {
                throw new Error('about: qr must be a square of 0 and 1');
            }
            return {
                heading: text(s.heading, 'heading', 50),
                text: s.text === undefined ? '' : text(s.text, 'section text'),
                links: (s.links || []).slice(0, 6).map((l) => link(l, 'link')),
                more: s.more ? link(s.more, 'more') : null,
                qr,
                scan: s.scan === undefined ? 'Scan to open' : text(s.scan, 'scan', 30)
            };
        })
    };
}

/** Draws the page after the last one. `p` is an InkPages. */
function drawAbout(p, about) {
    const { doc } = p;
    p.page({ bound: !p.unbound && !p.loose });
    p.head(about.title);
    const lines = (words, x, y, room, step = 6.2) => {
        doc.setFont(...p.faces.sans);
        doc.setFontSize(3.8 * (72 / 25.4) * p.scale);
        const list = doc.splitTextToSize(words, room * p.scale);
        list.forEach((line, n) => p.text(x, y + n * step, line, { size: 3.8 }));
        return y + list.length * step;
    };
    const link = ({ text: words, url: to }, x, y, room, options) => {
        p.text(x, y, words, { room, ...options });
        doc.link(p.x(x), p.y(y - 5), room * p.scale, 7.5 * p.scale, { url: to });
    };
    let y = lines(about.intro, 20, 47, 170);
    about.sections.forEach((s, n) => {
        if (n) p.line(20, y, 195, y);
        y += 13;
        const top = y;
        p.heading(20, y, s.heading, 6.4);
        y += 9.5;
        const room = s.qr ? 118 : 170;
        if (s.text) y = lines(s.text, 20, y, room);
        s.links.forEach((l) => {
            y += 2;
            p.circle(22, y - 1.3, 0.8, { fill: INK });
            link(l, 27, y, room - 7, { size: 3.8 });
            y += 6.5;
        });
        if (s.more) {
            y += 3;
            link(s.more, s.links.length ? 27 : 20, y, room - 7, s.links.length ? { size: 3.5, color: p.red } : { face: 'medium', size: 5.4, color: p.red });
            y += 5;
        }
        if (s.qr) {
            const edge = 36;
            const m = edge / s.qr.length;
            doc.setFillColor(INK);
            s.qr.forEach((row, r) => {
                for (const run of row.matchAll(/1+/g)) {
                    doc.rect(p.x(155 + run.index * m), p.y(top - 5 + r * m), run[0].length * m * p.scale, (m + 0.02) * p.scale, 'F');
                }
            });
            p.text(155 + edge / 2, top - 5 + edge + 5, s.scan, { size: 2.9, color: MID, align: 'center' });
            y = Math.max(y, top + edge + 4);
        }
        y += 4;
    });
    if (p.aboutArt) p.aboutArt(y);
    p.foot(!p.loose);
}

export { cleanAbout, drawAbout };
