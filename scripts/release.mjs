// Creates the next GitHub release from the commits since the last tag.
//
// The CI release job runs this after the tests pass on main. The version comes
// from the conventional commits: a breaking change is a major version, feat a
// minor one, fix or perf a patch. Anything else releases nothing. The first
// release takes the version in package.json. GitHub writes the notes.
//
//   node scripts/release.mjs            print what would be released
//   node scripts/release.mjs --publish  create the tag and the release
//
// It makes a tag and never pushes a commit: main only takes pull requests.

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import process from 'node:process';
import { URL, pathToFileURL } from 'node:url';

const TAG = /^v(\d+)\.(\d+)\.(\d+)$/;

/** 'major', 'minor', 'patch' or null for a list of full commit messages. */
export function bumpFor(messages) {
    const bumps = messages.map((message) => {
        const [, type, bang] = /^(\w+)(?:\([^)]*\))?(!)?: /.exec(message) ?? [];
        if (!type) return null;
        if (bang || /^BREAKING[ -]CHANGE: /m.test(message)) return 'major';
        if (type.toLowerCase() === 'feat') return 'minor';
        return ['fix', 'perf'].includes(type.toLowerCase()) ? 'patch' : null;
    });
    return ['major', 'minor', 'patch'].find((bump) => bumps.includes(bump)) ?? null;
}

/** The next tag, or null when these commits release nothing. */
export function nextTag(lastTag, messages, firstVersion) {
    const bump = bumpFor(messages);
    if (!bump) return null;
    if (!lastTag) return `v${firstVersion}`;
    const [major, minor, patch] = TAG.exec(lastTag).slice(1).map(Number);
    if (bump === 'major') return `v${major + 1}.0.0`;
    return bump === 'minor' ? `v${major}.${minor + 1}.0` : `v${major}.${minor}.${patch + 1}`;
}

function main() {
    const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
    const lastTag = git('tag', '--merged', 'HEAD', '--sort=-v:refname')
        .split('\n').find((tag) => TAG.test(tag));
    const range = lastTag ? [`${lastTag}..HEAD`] : [];
    const messages = git('log', '-z', '--format=%B', ...range).split('\0').filter(Boolean);
    const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
    const tag = nextTag(lastTag, messages, version);
    if (!tag) {
        console.log(`Nothing to release since ${lastTag ?? 'the first commit'}.`);
        return;
    }
    console.log(`Next release: ${tag} (last: ${lastTag ?? 'none'}, ${messages.length} commits).`);
    if (!process.argv.includes('--publish')) return;
    const head = git('rev-parse', 'HEAD').trim();
    execFileSync('gh', ['release', 'create', tag, '--target', head, '--title', tag, '--generate-notes'], { stdio: 'inherit' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
