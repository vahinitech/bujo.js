// Loads the prints and typefaces in ink/ for the `ink` option of
// buildEdition. ink/ is not part of the npm package; see ink/NOTICE.md.

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const INK_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'ink');

/**
 * Reads ink/ink.json and every file it lists, checking each against its
 * recorded digest. Returns { pictures, fonts }: pictures by id as
 * { data, width, height }, fonts by face as base64 text.
 */
function loadInk(dir = INK_DIR) {
    const spec = JSON.parse(readFileSync(join(dir, 'ink.json'), 'utf8'));
    const read = (item) => {
        const bytes = readFileSync(join(dir, item.file));
        if (createHash('sha256').update(bytes).digest('hex') !== item.sha256) {
            throw new Error(`ink/${item.file} does not match ink.json; run scripts/export_ink.py`);
        }
        return bytes;
    };
    const pictures = {};
    spec.pictures.forEach((item) => {
        pictures[item.id] = { data: new Uint8Array(read(item)), width: item.width, height: item.height };
    });
    const fonts = {};
    spec.fonts.forEach((item) => {
        fonts[item.face] = read(item).toString('base64');
    });
    return { pictures, fonts };
}

export { INK_DIR, loadInk };
