// ULTIMATE-KIT (Daggerfall Ultimate): A REBUILD PUTS NOTHING BACK. rebuild.sh, build-apk.sh and update-game.sh run
// bunnyfall-kit/patch-bunnyfall.mjs every time: it lays the kit's own files over the game's and makes its edits where they
// are missing. A fix made to a file the kit carries, or to a line it writes, was undone by the next build - or stopped it
// - with nothing said. So the kit's copy of a file is the game's file, and its edits find every one of themselves done.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const KIT = join(ROOT, 'bunnyfall-kit');

test('ULTIMATE-KIT: every file the kit lays over the game is the game\'s own, byte for byte', () => {
  const files = readdirSync(join(KIT, 'files'), { recursive: true, withFileTypes: true }).filter((e) => e.isFile())
    .map((e) => join(e.parentPath ?? e.path, e.name).slice(join(KIT, 'files').length + 1));
  assert.ok(files.length > 1000, `the kit's files are read (${files.length})`);
  const undone = files.filter((f) => !existsSync(join(ROOT, f)) || !readFileSync(join(ROOT, f)).equals(readFileSync(join(KIT, 'files', f))));
  assert.deepEqual(undone, [], 'the next build would put these back as the kit has them: copy each into bunnyfall-kit/files too');
});

test('ULTIMATE-KIT: its edits are all in - it writes nothing and misses nothing', () => {
  // the kit itself, its writes told and not made
  const run = `
    const fs = require('node:fs'), { pathToFileURL } = require('node:url');
    const told = [];
    fs.writeFileSync = (f) => { told.push(String(f)); };
    fs.cpSync = () => {};
    process.on('exit', () => { process.stderr.write('\\nTOLD ' + JSON.stringify(told)); });
    import(pathToFileURL(process.argv[1]).href);`;
  const r = spawnSync(process.execPath, ['-e', run, join(KIT, 'patch-bunnyfall.mjs')], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 });
  assert.deepEqual(r.stdout.split('\n').filter((l) => l.includes('!!')), [], 'an edit that no longer finds its place stops the build');
  assert.equal(r.status, 0, r.stderr.slice(-400));
  assert.deepEqual(JSON.parse(r.stderr.slice(r.stderr.lastIndexOf('TOLD ') + 5)).map((f) => f.replace(ROOT, '')), [], 'a line the kit would write again: change it in bunnyfall-kit/patch-bunnyfall.mjs too');
});
