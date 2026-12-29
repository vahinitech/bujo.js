// The dated bullet journal (constructor option and buildEdition option
// `year`), against the real jsPDF.

import { Buffer } from 'node:buffer';
import { BulletJournal, PAPER_SIZES, buildEdition } from '../src/bujo.js';
import { EPS, FOOTER, newDoc, record } from './helpers/drawing.js';

const bytes = (doc) => Buffer.from(doc.output('arraybuffer'));
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** The day numbers on one month page, as { day, column, row }. */
function datesOf(year, month, size = 'A4') {
    const journal = new BulletJournal('Test', 'color', { year });
    const doc = newDoc(journal, size);
    const L = journal._layout(PAPER_SIZES[size]);
    const shapes = record(doc);
    journal._newPage(doc);
    journal._monthCalendarPage(doc, L, month);
    const grid = shapes.filter((s) => s.kind === 'line' && s.x1 === s.x2);
    const top = Math.min(...grid.map((s) => s.y1));
    const cellH = (Math.max(...grid.map((s) => s.y2)) - top) / 6;
    const cellW = L.contentW / 7;
    const dates = shapes.filter((s) => s.kind === 'text' && /^\d+$/.test(s.text) && s.y1 > top && s.y1 < top + 6 * cellH);
    dates.forEach((s) => {
        s.day = Number(s.text);
        s.column = Math.floor((s.x1 - L.margin) / cellW);
        s.row = Math.floor((s.y1 - top) / cellH);
        // Inside its own cell.
        expect(s.x2).toBeLessThan(L.margin + (s.column + 1) * cellW);
    });
    return { dates, shapes };
}

describe('dated month pages', () => {
    // Weekdays worked out by hand from a printed 2027 calendar.
    test.each([
        [2027, 1, 'Friday', 31],
        [2027, 2, 'Monday', 28],
        [2027, 5, 'Saturday', 31],
        [2027, 8, 'Sunday', 31],
        [2027, 12, 'Wednesday', 31],
        [2028, 2, 'Tuesday', 29]
    ])('%i-%i starts on a %s and has %i days', (year, month, weekday, count) => {
        const { dates } = datesOf(year, month);
        expect(dates.map((d) => d.day)).toEqual(Array.from({ length: count }, (_, i) => i + 1));
        expect(WEEK[dates[0].column]).toBe(weekday);
        dates.forEach((d, i) => {
            expect(d.row * 7 + d.column).toBe(dates[0].column + i);
        });
    });

    test('a dated month prints its name and leaves out the "month of" line', () => {
        const { shapes } = datesOf(2027, 3);
        const texts = shapes.filter((s) => s.kind === 'text').map((s) => s.text);
        expect(texts).toContain('March 2027');
        expect(texts).not.toContain('month of');
    });

    test.each(['A3', 'A4', 'A5', 'A6'])('%s: the year at a glance keeps every small calendar inside its panel', (size) => {
        const journal = new BulletJournal('Test', 'color', { year: 2027 });
        const doc = newDoc(journal, size);
        const shapes = record(doc);
        journal.addHelicopterOverviewPage(doc, PAPER_SIZES[size]);
        const panels = shapes.filter((s) => s.kind === 'roundedRect');
        expect(panels).toHaveLength(12);
        const days = shapes.filter((s) => s.kind === 'text' && /^\d+$/.test(s.text) && panels.some((p) => s.x1 > p.x1 && s.x2 < p.x2 && s.y1 > p.y1 && s.y1 < p.y2 - EPS));
        expect(days).toHaveLength(365);
        // The writing rules start below the last week.
        panels.forEach((p) => {
            const inside = (s) => s.x1 >= p.x1 && s.x2 <= p.x2 && s.y1 > p.y1 && s.y2 < p.y2;
            const last = Math.max(...days.filter(inside).map((s) => s.y1));
            shapes.filter((s) => s.kind === 'line' && inside(s)).forEach((s) => expect(s.y1).toBeGreaterThan(last));
        });
    });
});

describe('the year option', () => {
    test('no year gives exactly the bytes of the undated journal', () => {
        const plain = bytes(buildEdition('bullet-journal', 'A5', { footer: FOOTER, style: 'mosaic' }));
        [undefined, null, ''].forEach((year) => {
            expect(bytes(buildEdition('bullet-journal', 'A5', { footer: FOOTER, year, style: 'mosaic' })).equals(plain)).toBe(true);
        });
    });

    test('a dated journal has the same pages, and the same input gives the same bytes', () => {
        const make = () => buildEdition('bullet-journal', 'A4', { footer: FOOTER, year: 2027, owner: 'Seetha Rao', style: 'mosaic' });
        const doc = make();
        expect(doc.getNumberOfPages()).toBe(66);
        expect(bytes(make()).equals(bytes(doc))).toBe(true);
    });

    test('the index names the months', () => {
        const journal = new BulletJournal('Test', 'color', { year: 2027 });
        expect(journal._indexEntries().slice(4).map((e) => e.label)[11]).toBe('December 2027');
    });

    test('a year that is not a whole number from 1900 to 2199 is refused', () => {
        [27, 2027.5, 'next', 2200].forEach((year) => {
            expect(() => new BulletJournal('Test', 'color', { year })).toThrow('Year must be');
        });
    });

    test('editions without calendars refuse a year', () => {
        expect(() => buildEdition('habit-tracker', 'A4', { year: 2027 })).toThrow('no dated calendars');
    });
});
