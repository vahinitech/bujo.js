import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { BulletJournal, PAPER_SIZES, buildEdition } from '../src/bujo.js';
import { mosaic } from '../src/pages/mosaic.js';

const PAPERS = Object.keys(PAPER_SIZES);

describe('paper sizes (#10)', () => {
    test.each(['constructor', 'toString', '__proto__', 'hasOwnProperty'])('refuses the inherited name %s', (paper) => {
        const journal = new BulletJournal();
        expect(() => journal.createDocument(paper)).toThrow('Unsupported paper size');
        expect(() => journal.generate(paper)).toThrow('Unsupported paper size');
        ['kids-handwriting-journal', 'bullet-journal', 'bullet-journal-2027', 'dot-grid-page'].forEach((id) => {
            expect(() => buildEdition(id, paper)).toThrow('Unsupported paper size');
        });
    });

    test('still takes every paper the library lists', () => {
        PAPERS.forEach((paper) => expect(() => new BulletJournal().createDocument(paper)).not.toThrow());
    });
});

describe('dot grids (#8)', () => {
    const journals = [['plain', BulletJournal], ['mosaic', mosaic(BulletJournal)]];
    // Stops at the first dot, so a missing check fails here and does not draw for ever.
    const blank = (Journal) => {
        const journal = new Journal();
        journal._paper = PAPER_SIZES.A4;
        const doc = journal.createDocument('A4');
        jest.spyOn(doc, 'circle').mockImplementation(() => { throw new Error('Drawing started'); });
        return [journal, doc];
    };

    describe.each(journals)('%s', (_, Journal) => {
        test.each([Infinity, NaN, '5', null, 0, -1, 0.000001])('refuses a spacing of %p and adds no page', (spacing) => {
            const [journal, doc] = blank(Journal);
            expect(() => journal.addDottedGridPage(doc, spacing, PAPER_SIZES.A4)).toThrow('Invalid dot spacing');
            expect(doc.getNumberOfPages()).toBe(1);
        });

        test.each([[Infinity, 297], [210, NaN], [-210, 297], [0, 297], ['210', 297]])('refuses a paper of %p by %p and adds no page', (width, height) => {
            const [journal, doc] = blank(Journal);
            expect(() => journal.addDottedGridPage(doc, 5, { width, height })).toThrow('Invalid paper dimensions');
            expect(doc.getNumberOfPages()).toBe(1);
        });
    });

    test.each([5, 0.2])('draws the 5 mm grid and the older one in inches: %p', (spacing) => {
        PAPERS.forEach((paper) => {
            const journal = new BulletJournal();
            const doc = journal.createDocument(paper);
            journal.addDottedGridPage(doc, spacing, PAPER_SIZES[paper]);
            expect(doc.getNumberOfPages()).toBe(2);
        });
    });
});

describe('the saved file name (#9)', () => {
    const savedAs = (title) => {
        const journal = new BulletJournal(title);
        const doc = journal.createDocument('A4');
        jest.spyOn(journal, 'generate').mockReturnValue(doc);
        const save = jest.spyOn(doc, 'save').mockImplementation(() => {});
        journal.createBulletJournalBook('A4');
        expect(journal.title).toBe(title);
        return save.mock.calls[0][0];
    };

    test.each(['../outside', '..\\outside', 'C:\\outside', '/tmp/outside', 'a\u0000b', 'what? "now" <1>|2*'])('%p stays in one folder', (title) => {
        expect(savedAs(title)).toMatch(/^[^<>:"/\\|?*\p{Cc}]+_journal_book\.pdf$/u);
    });

    test('an ordinary title keeps the name it had', () => {
        expect(savedAs('My Bullet  Journal')).toBe('my_bullet_journal_journal_book.pdf');
    });
});

describe('build-printables arguments (#11)', () => {
    const script = resolve('scripts/build-printables.mjs');

    test.each([['--footer', '--help'], ['--footer', '--out'], ['--out', '--help'], ['--about', '--out'], ['--out', '-h'], ['--out']])('refuses %s %s and writes nothing', (...args) => {
        const cwd = mkdtempSync(join(tmpdir(), 'bujo-args-'));
        try {
            let error;
            try { execFileSync(process.execPath, [script, ...args], { cwd, stdio: 'pipe' }); } catch (e) { error = e; }
            expect(error && error.status).toBe(2);
            expect(String(error.stderr)).toContain(`${args[0]} needs a value`);
            expect(readdirSync(cwd)).toEqual([]);
            expect(existsSync(join(cwd, args[1] || '-'))).toBe(false);
        } finally {
            rmSync(cwd, { recursive: true });
        }
    });
});
