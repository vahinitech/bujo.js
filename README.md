# bujo.js

[![CI](https://github.com/vahinitech/bujo.js/actions/workflows/ci.yml/badge.svg)](https://github.com/vahinitech/bujo.js/actions/workflows/ci.yml)

Printable journals and planners as PDFs, made in the browser or in Node. The only dependency is [jsPDF](https://github.com/parallax/jsPDF).

![Covers drawn by bujo.js: hills in a kolam frame, a lotus pond, a peacock, misty hills, and a Hokusai print of Mount Fuji](docs/covers.webp)

- **Eleven ready-made editions**, from a kids' handwriting journal to a dated 2027 bullet journal.
- **Art from a name.** The library draws Japanese and Indian scenes; the same name always gives the same design.
- **Same input, same bytes.** Builds are reproducible.

Get the finished PDFs free at [vahinitech.com](https://vahinitech.com/printable-journals.html).

## Quick start

```bash
npm install github:vahinitech/bujo.js
```

ES modules only, Node 20.8.1 or later.

```javascript
import { writeFileSync } from 'node:fs';
import { buildEdition } from 'bujo.js';

const doc = buildEdition('habit-tracker', 'A4', { owner: 'Asha' });
writeFileSync('habits.pdf', Buffer.from(doc.output('arraybuffer')));
```

In the browser, call `doc.save('habits.pdf')` instead.

## Editions

| id | Pages | Papers |
|----|------:|--------|
| `kids-handwriting-journal` | 39 | A4, A5 |
| `handwriting-practice-pages` | 11 | A4, A5 |
| `student-study-planner` | 17 | A4, A5 |
| `habit-tracker` * | 13 | A4, A5 |
| `teacher-planner` * | 41 | A4, A5 |
| `advocate-case-diary` * | 64 | A4, A5 |
| `bullet-journal` * | 180 | A4, A5, Letter |
| `bullet-journal-2027` | 172 | A4, A5, Letter |
| `weekly-planner-page` | 2 | A4, A5, Letter |
| `habit-tracker-page` | 1 | A4, A5, Letter |
| `dot-grid-page` | 1 | A4, A5, Letter |

\* Drawn art: takes `seed` and `design`. `EDITIONS` has the same list with titles and descriptions.

## Options

`buildEdition(id, paper, options)`

| Option | What it does |
|--------|--------------|
| `owner` | Name on the cover, up to 40 characters, Latin letters only (`fitsStandardFonts(name)` checks) |
| `colorScheme` | `'color'` (default) or `'monochrome'` |
| `footer` | A line at the bottom of every page |
| `year` | Dates the `bullet-journal`, 1900 to 2199 |
| `month` | 1 to 12: one month of either bullet journal |
| `seed` | Another design. Without it, the name on the cover picks one |
| `design` | `{ from, scene, palette }`, each optional; see below |
| `style` | `'drawn'` (default), or the older `'mosaic'` and `'japanese'` designs |
| `about` | A last page about the publisher; format in [`src/pages/about.js`](src/pages/about.js) |
| `art`, `ink` | Pictures, prints and typefaces; see [Pictures](#pictures) |

`design` values:

- `from`: `mix` (default), `japanese`, `indian`
- `scene`, Japanese: `mountains`, `snow`, `moon`, `bamboo`, `cherry`, `plum`, `waves`, `hemp`, `enso`
- `scene`, Indian: `lotus`, `peacock`, `mango`, `kolam`, `temple` (with `from: 'indian'` only)
- `palette`: `sumi`, `ai`, `matsuba`, `fuji`, `kaki`, `ume`

```javascript
buildEdition('bullet-journal', 'Letter', { year: 2027, design: { from: 'japanese', scene: 'waves', palette: 'ai' } });
```

## Your own journal

Draw the pages you want, on A3, A4, A5, A6 or Letter:

```javascript
import { BulletJournal, PAPER_SIZES } from 'bujo.js';

const journal = new BulletJournal('Science notes', 'color', { footer: 'Class 7B' });
const paper = PAPER_SIZES.A5;
const doc = journal.createDocument('A5');

journal.addCoverPage(doc, paper);
journal.addWeeklyOverviewPage(doc, paper);
journal.addDottedGridPage(doc, 5, paper); // dots 5 mm apart
doc.save('science-notes.pdf');
```

The other page methods start with `add` in [`src/bujo.js`](src/bujo.js) and [`src/pages/`](src/pages).

## Build every PDF

```bash
git clone https://github.com/vahinitech/bujo.js.git && cd bujo.js && npm install
npm run build:printables -- --footer "Printed at home"
```

This writes each edition on each paper to `dist/printables/`, with a `manifest.json` of page counts, sizes and SHA-256 digests. `--about file.json` adds the publisher's page and `--out dir` changes the folder.

## Pictures

Every page works without pictures. In a clone, `loadArt()` ([`scripts/art.mjs`](scripts/art.mjs)) and `loadInk()` ([`scripts/ink.mjs`](scripts/ink.mjs)) load them for the `art` and `ink` options.

- [`art/`](art/NOTICE.md): Vahini characters. **Not under the MIT licence;** ask before using them elsewhere.
- [`ink/`](ink/NOTICE.md): public domain Hokusai prints and open-licence typefaces.

## Contributing

Run `npm test` and `npm run lint`, and use [conventional commits](https://www.conventionalcommits.org/) (`fix:`, `feat:`): merges to main are versioned from them.

## Licence

Code: [MIT](LICENSE). Pictures: see above.
