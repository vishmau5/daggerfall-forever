// LATIN-CHUNKS (Daggerfall Ultimate): the browser keeps every script's text for as long as the page lives, one byte a character while all
// of it is Latin-1 and two bytes for EVERY character once a single one is not - one long dash doubles a two-megabyte chunk. After the build
// such characters are written as the escapes they are (\u2014), which a string, a template and a pattern all read the same. A chunk that is
// mostly such text (a language) is left as it is. Run by `npm run build` after vite.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const esc = (/** @type {string} */ c) => [...Array(c.length).keys()].map((i) => `\\u${c.charCodeAt(i).toString(16).padStart(4, '0')}`).join('');
/** The same script with nothing in it past Latin-1, or as it was where that would not make it smaller to hold. */
export function latin(/** @type {string} */ code) {
  if (!/[^\x00-\xff]/.test(code)) return code;
  // a backslash that already stands before one (an escape of nothing) is dropped with it: "\—" is "—", and "\\u2014" would not be
  const out = code.replace(/(\\*)([^\x00-\xff]+)/g, (_m, /** @type {string} */ back, /** @type {string} */ run) => (back.length % 2 ? back.slice(1) : back) + esc(run));
  return out.length < code.length * 2 ? out : code;
}
export function latinFolder(/** @type {string} */ dir) {
  let n = 0, saved = 0;
  for (const e of fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : []) if (e.isFile() && /\.m?js$/.test(e.name)) {
    const f = path.join(dir, e.name), was = fs.readFileSync(f, 'utf8'), now = /String\.raw/.test(was) ? was : latin(was);
    if (now !== was) { fs.writeFileSync(f, now); n++; saved += was.length * 2 - now.length; }
  }
  return { n, saved };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { n, saved } = latinFolder(fileURLToPath(new URL('../dist/assets', import.meta.url)));
  console.log(`latin chunks: ${n} rewritten, ${(saved / 1048576).toFixed(1)} MB less to hold in the running game`);
}
