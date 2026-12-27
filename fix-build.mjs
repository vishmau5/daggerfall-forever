// Daggerfall Ultimate: repairs "build: the world host lends its collider and models", then checks the kit again.
//   node fix-build.mjs      (inside the game folder; safe to run again)
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
const W = 'src/scenes/world.js', K = 'bunnyfall-kit/patch-bunnyfall.mjs';
const stop = (why) => { console.log('NOTHING was changed: ' + why + '\nSend me a screenshot of this.'); process.exit(1); };
if (!fs.existsSync(W) || !fs.existsSync(K)) stop('run this inside the game folder:  cd ~/daggerfall-forever');
const OLD = 'meshes: { getGpuMesh, cpuModels } },   // KIT74', MARK = '// KIT74: the world host lends its collider and models';
const FIELDS = [['pool', 'pool: () => droppedLoot'], ['toNatives', 'toNatives: (p) => campToNatives(p)'], ['fromNatives', 'fromNatives: (n) => campFromNatives(n)'],
  ['collider', 'collider: () => collider'], ['meshes', 'meshes: { getGpuMesh, cpuModels }']];
const w0 = fs.readFileSync(W, 'utf8'), k0 = fs.readFileSync(K, 'utf8');
let w = w0, k = k0;

// the kit: either mark says the line is there
const strict = `edit('src/scenes/world.js', "${OLD}",`, loose = `edit('src/scenes/world.js', ["${OLD}", "${MARK}"],`;
if (!k.includes(loose)) { if (k.split(strict).length !== 2) stop('the kit file is not the version I expected.'); k = k.replace(strict, () => loose); }

if (!w.includes(OLD) && !w.includes(MARK)) {
  const at = w.indexOf('const camps = createCamps({');
  if (at < 0) stop('the camps are missing from world.js.');
  const end = w.indexOf('hearths: hearthsNear', at);
  if (end < 0 || end - at > 4000) stop('the camps in world.js look different:\n' + w.slice(at, at + 700));
  const part = w.slice(at, end), m = /^([ \t]*)gearHost\s*:\s*\{/m.exec(part);
  let next;
  if (!m) {
    console.log('The line was missing: put back.');
    next = part.replace(/[ \t]*$/, '') + '    ' + MARK + '\n    gearHost: { ' + FIELDS.map((f) => f[1]).join(', ') + ' },\n    ';
  } else {
    const open = m.index + m[0].length - 1;
    let i = open, d = 0;
    for (; i < part.length; i++) { if (part[i] === '{') d++; else if (part[i] === '}' && --d === 0) break; }
    if (d !== 0) stop('the line has a missing bracket:\n' + part.slice(m.index, m.index + 500));
    const body = part.slice(open + 1, i);
    console.log('It was changed to:\n  gearHost: {' + body.trim() + '}');
    const miss = FIELDS.filter(([n]) => !new RegExp('(^|[{,\\s])' + n + '\\s*[:,(}]|(^|[{,\\s])' + n + '\\s*$').test(body)).map((f) => f[1]);
    console.log(miss.length ? 'Added what was missing: ' + miss.join(', ') : 'It has everything it needs: kept as it is.');
    const inner = body.trimEnd().replace(/,$/, '');
    next = part.slice(0, m.index) + m[1] + MARK + '\n' + part.slice(m.index, open + 1) + inner + (miss.length ? (inner.trim() ? ', ' : ' ') + miss.join(', ') : '') + ' }' + part.slice(i + 1);
  }
  w = w.slice(0, at) + next + w.slice(end);
}
if (k !== k0) fs.writeFileSync(K, k);
if (w !== w0) {
  fs.writeFileSync(W, w);
  const c = spawnSync(process.execPath, ['--check', W], { encoding: 'utf8' });
  if (c.status !== 0) { fs.writeFileSync(W, w0); fs.writeFileSync(K, k0); stop('world.js has another problem:\n' + c.stderr.slice(0, 600)); }
}
const r = spawnSync(process.execPath, [K], { encoding: 'utf8', maxBuffer: 1e8 });
const lines = (r.stdout + r.stderr).split('\n').filter((l) => /!!|^Done/.test(l));
console.log('Kit check: ' + lines.join('\n'));
console.log(r.status === 0 ? 'Fixed. Now run:  bash rebuild.sh' : 'Something else is still different. Send me a screenshot of this.');
