// The version rules of scripts/release.mjs. Jest cannot import that file (it
// uses import.meta, which babel leaves alone), so node runs the functions.
// The path goes second: as argv[1] the script would think it was started.

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const SCRIPT = path.resolve(__dirname, '..', 'scripts', 'release.mjs');

function nextTag(...args) {
    const code = `import(process.argv[2]).then((m) => console.log(JSON.stringify(m.nextTag(...JSON.parse(process.argv[1])))))`;
    return JSON.parse(execFileSync(process.execPath, ['-e', code, JSON.stringify(args), SCRIPT], { encoding: 'utf8' }));
}

describe('the next release', () => {
    test.each([
        ['the first release takes the package version', null, ['feat: a'], 'v1.0.0'],
        ['fix is a patch', 'v1.2.3', ['fix(ci): a', 'docs: b'], 'v1.2.4'],
        ['feat outranks fix', 'v1.2.3', ['fix: a', 'feat: b'], 'v1.3.0'],
        ['an exclamation mark is a major version', 'v1.2.3', ['feat: a', 'chore(x)!: b'], 'v2.0.0'],
        ['a breaking footer is a major version', 'v1.2.3', ['fix: a\n\nBREAKING CHANGE: b'], 'v2.0.0'],
        ['two digits count as numbers', 'v1.9.10', ['feat: a'], 'v1.10.0'],
        ['docs and chores release nothing', 'v1.2.3', ['docs: a', 'chore: b'], null],
        ['a message with no type releases nothing', 'v1.2.3', ['first cut'], null],
        ['no commits release nothing', 'v1.2.3', [], null],
    ])('%s', (_name, last, messages, expected) => {
        expect(nextTag(last, messages, '1.0.0')).toBe(expected);
    });
});
