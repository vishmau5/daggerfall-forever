// Daggerfall Ultimate: puts back a line of your own that the last update dropped, so the game builds. Run in the game folder:   node repair.mjs
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const git = (...a) => { const r = spawnSync('git', a, { encoding: 'utf8', maxBuffer: 1e9 }); return r.status === 0 ? r.stdout : null; };
if (!fs.existsSync('src/combat/mysticPowers.js') || git('rev-parse', 'HEAD') === null) { console.log('STOPPED: run this in the game folder (cd ~/daggerfall-forever).'); process.exit(1); }
const files = [], walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.posix.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.m?js$/.test(e.name)) files.push(p); } };
walk('src');
const text = new Map(), read = (f) => { if (!text.has(f)) text.set(f, fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null); return text.get(f); };
const names = (list, side) => list.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.split(/\s+as\s+/)[side === 'out' ? 1 : 0] ?? x.split(/\s+as\s+/)[0]).map((x) => x.trim());
const made = new Map();
/** What a file exports; null when it cannot be told. */
function exportsOf(f, seen = new Set()) {
  if (made.has(f)) return made.get(f);
  if (seen.has(f)) return new Set();
  seen.add(f);
  const s = read(f), out = new Set();
  if (s === null) return null;
  for (const m of s.matchAll(/^[ \t]*export\s+(?:async\s+)?(?:const|let|var|class|function\s*\*?)\s*([\w$]+)/gm)) out.add(m[1]);
  for (const m of s.matchAll(/(?:^|;)[ \t]*export\s+(?:async\s+)?(?:const|let|var|class|function\s*\*?)\s*([\w$]+)/gm)) out.add(m[1]);
  for (const m of s.matchAll(/^[ \t]*export\s+(?:const|let|var)\s+([^;]*);/gm)) for (const n of m[1].matchAll(/(?:^|[,{\s])([\w$]+)\s*(?=[=,}:])/g)) out.add(n[1]);
  for (const m of s.matchAll(/(?:^|;)[ \t]*export\s*\{([^}]*)\}/gm)) for (const n of names(m[1], 'out')) out.add(n);
  for (const m of s.matchAll(/(?:^|;)[ \t]*export\s*\*\s*as\s+([\w$]+)/gm)) out.add(m[1]);
  for (const m of s.matchAll(/(?:^|;)[ \t]*export\s*\*\s*from\s*['"](\.[^'"]+)['"]/gm)) { const more = exportsOf(path.posix.join(path.posix.dirname(f), m[1]), seen); if (!more) return null; for (const n of more) out.add(n); }
  if (/^[ \t]*export\s+default/m.test(s)) out.add('default');
  made.set(f, out);
  return out;
}
function missing() {
  made.clear();
  const out = new Map();
  for (const f of files) for (const m of read(f).matchAll(/(?:^|;)[ \t]*(?:import\s+(?:[\w$]+\s*,\s*)?|export\s*)\{([^}]*)\}\s*from\s*['"](\.[^'"?]+\.m?js)['"]/gm)) {
    const to = path.posix.join(path.posix.dirname(f), m[2]), has = exportsOf(to);
    if (!has) { if (read(to) === null && git('check-ignore', '-q', to) === null) out.set(`${to}#`, { to, name: '', by: [f] }); continue; }
    for (const n of names(m[1], 'in')) if (!has.has(n)) { const k = `${to}#${n}`; if (!out.has(k)) out.set(k, { to, name: n, by: [] }); out.get(k).by.push(f); }
  }
  return [...out.values()];
}
const olds = (git('for-each-ref', '--sort=-creatordate', '--format=%(refname:short)', 'refs/heads/backup*') ?? '').split('\n').filter(Boolean);
/** The words that make `name`, whole, out of an older copy. */
function madeOf(s, name) {
  const lines = s.split('\n'), i = lines.findIndex((x) => new RegExp(`^export\\s+(?:async\\s+)?(?:const|let|class|function\\s*\\*?)\\s*${name.replace(/\$/g, '\\$')}\\b`).test(x));
  if (i < 0) return null;
  let deep = 0; const got = [];
  for (let k = i; k < lines.length && k < i + 200; k++) { got.push(lines[k]); for (const c of lines[k].replace(/\/\/.*$/, '').replace(/'[^']*'|"[^"]*"|`[^`]*`/g, '')) deep += '([{'.includes(c) ? 1 : ')]}'.includes(c) ? -1 : 0; if (deep <= 0 && /[;}]\s*(?:\/\/.*)?$/.test(lines[k])) return got.join('\n'); }
  return null;
}
const GUESS = { 'src/combat/mysticPowers.js#wingsLive': 'export const wingsLive = () => S.wings > 0;' };
const before = missing(), put = [], left = [];
for (const x of before) {
  let word = null, from = '';
  if (x.name) for (const b of olds) { const s = git('show', `${b}:${x.to}`); word = s && madeOf(s, x.name); if (word) { from = b; break; } }
  word ??= GUESS[`${x.to}#${x.name}`] ?? null;
  if (!word) { left.push(x); continue; }
  const was = read(x.to), now = `${was.replace(/\n*$/, '\n')}\n// put back by repair.mjs: used by ${[...new Set(x.by)].join(', ')}\n${word}\n`;
  fs.writeFileSync(x.to, now);
  if (spawnSync(process.execPath, ['--check', x.to]).status !== 0) { fs.writeFileSync(x.to, was); left.push(x); continue; }
  text.set(x.to, now); put.push(`${x.name} in ${x.to}${from ? ` (yours, from ${from})` : ''}`);
}
if (!before.length) console.log('Nothing is missing: every file finds what it asks for.');
if (put.length) console.log('Put back:\n  ' + put.join('\n  '));
if (left.length || missing().length) { console.log('\nSTILL MISSING (send me a picture of this):\n  ' + left.map((x) => `${x.name || 'the whole file'} in ${x.to}, asked for by ${x.by[0]}`).join('\n  ')); process.exit(1); }
const log = path.join((git('rev-parse', '--git-dir') ?? '.git').trim(), 'your-changes.txt');
if (fs.existsSync(log)) { const s = fs.readFileSync(log, 'utf8').trim(); console.log(`\nLines of yours the update replaced (send me a picture if you want them back too):\n${s.split('\n').slice(0, 24).map((x) => '  ' + x.slice(0, 160)).join('\n')}`); }
console.log('\nDone. Now run:  bash rebuild.sh');
