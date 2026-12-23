// Lists every city, town (hamlet) and village of one Daggerfall region, read from your own game files. Changes nothing in the game.
//   node town-list.mjs                    the Daggerfall region
//   node town-list.mjs "Wayrest"          another region        node town-list.mjs all     every region
//   node town-list.mjs "Wayrest" FILE     FILE = your game files zip, or MAPS.BSA itself, if it is not found by itself
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
const REGIONS = ["Alik'r Desert","Dragontail Mountains","Glenpoint Foothills","Daggerfall Bluffs","Yeorth Burrowland","Dwynnen","Ravennian Forest","Devilrock","Malekna Forest","Isle of Balfiera","Bantha","Dak'fron","Islands in the Western Iliac Bay","Tamarilyn Point","Lainlyn Cliffs","Bjoulsae River","Wrothgarian Mountains","Daggerfall","Glenpoint","Betony","Sentinel","Anticlere","Lainlyn","Wayrest","Gen Tem High Rock village","Gen Rai Hammerfell village","Orsinium Area","Skeffington Wood","Hammerfell bay coast","Hammerfell sea coast","High Rock bay coast","High Rock sea coast","Northmoor","Menevia","Alcaire","Koegria","Bhoriane","Kambria","Phrygias","Urvaius","Ykalon","Daenia","Shalgora","Abibon-Gora","Kairou","Pothago","Myrkwasa","Ayasofya","Tigonus","Kozanset","Satakalaam","Totambu","Mournoth","Ephesus","Santaki","Antiphyllos","Bergama","Gavaudon","Tulune","Glenumbra Moors","Ilessan Hills","Cybiades"];
const TYPES = [['CITIES', 0], ['TOWNS (hamlets)', 1], ['VILLAGES', 2]];
const stop = (m) => { console.log(m); process.exit(1); };
const [want = 'Daggerfall', given] = process.argv.slice(2);
const low = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
const asked = low(want) === 'all' ? REGIONS.map((_, i) => i) : [REGIONS.findIndex((r) => low(r) === low(want))];
if (asked[0] < 0) stop(`I know no region called "${want}". The regions are:\n${REGIONS.filter((r) => !/^(High Rock sea|Unused|Region)/i.test(r)).join(', ')}`);

/** MAPS.BSA out of a zip, or null. Only its index and that one file are read. */
function fromZip(file) {
  const fd = fs.openSync(file, 'r');
  try {
    const read = (at, n) => { const b = Buffer.alloc(n); let got = 0; while (got < n) { const k = fs.readSync(fd, b, got, n - got, at + got); if (!k) break; got += k; } return b.subarray(0, got); };
    const size = fs.fstatSync(fd).size, tailAt = Math.max(0, size - 66000), tail = read(tailAt, size - tailAt);
    const end = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
    if (end < 0) return null;
    const dir = read(tail.readUInt32LE(end + 16), tail.readUInt32LE(end + 12));
    for (let p = 0; p + 46 <= dir.length && dir.readUInt32LE(p) === 0x02014b50;) {
      const n = dir.readUInt16LE(p + 28), name = dir.toString('latin1', p + 46, p + 46 + n);
      if (/(^|[\\/])maps\.bsa$/i.test(name)) {
        const at = dir.readUInt32LE(p + 42), h = read(at, 30);
        const data = read(at + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), dir.readUInt32LE(p + 20));
        return dir.readUInt16LE(p + 10) === 0 ? data : zlib.inflateRawSync(data);
      }
      p += 46 + n + dir.readUInt16LE(p + 30) + dir.readUInt16LE(p + 32);
    }
    return null;
  } finally { fs.closeSync(fd); }
}
const open = (f) => { try { return /\.bsa$/i.test(f) ? fs.readFileSync(f) : fromZip(f); } catch (e) { if (given) console.log(`${f}: ${e.message}`); return null; } };
/** The files to try: MAPS.BSA and zips in the usual folders, the ones named after the game first. */
function* places() {
  if (given) { yield given; return; }
  const home = os.homedir(), seen = new Set(), bsa = [], zips = [];
  const look = (dir, deep) => {
    let real, list; try { real = fs.realpathSync(dir); if (seen.has(real)) return; seen.add(real); list = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of list) {
      const f = path.join(dir, e.name);
      if (/^maps\.bsa$/i.test(e.name)) bsa.push(f);
      else if (/\.zip$/i.test(e.name)) zips.push(f);
      else if (deep > 0 && e.isDirectory() && !/^(\.|node_modules|Android$)/.test(e.name)) look(f, deep - 1);
    }
  };
  for (const d of [`${home}/downloads`, `${home}/storage/downloads`, '/sdcard/Download', '/storage/emulated/0/Download', '.', home, '/sdcard', '/sdcard/Documents']) look(d, 3);
  zips.sort((a, b) => /dagger|arena2|dfu|game/i.test(path.basename(b)) - /dagger|arena2|dfu|game/i.test(path.basename(a)));
  yield* bsa; yield* zips;
}
let bytes = null, from = '';
for (const f of places()) { bytes = open(f); if (bytes) { from = f; break; } }
if (!bytes) stop('I could not find your Daggerfall game files (DaggerfallGameFiles.zip or MAPS.BSA).\nPut the zip in Downloads, or tell me where it is:\n  node town-list.mjs "Daggerfall" /sdcard/Download/YOURFILE.zip\nIf Downloads cannot be read, run: termux-setup-storage');

// the directory: 18 bytes a record at the end of the file
const count = bytes.readInt16LE(0), recs = new Map();
if (bytes.readUInt16LE(2) !== 0x100) stop(`${from} holds a MAPS.BSA I cannot read.`);
for (let i = 0, at = 4, p = bytes.length - 18 * count; i < count; i++, p += 18) {
  const size = bytes.readInt32LE(p + 14);
  recs.set(bytes.toString('latin1', p, p + 14).replace(/\0.*$/s, ''), bytes.subarray(at, at + size)); at += size;
}
let text = '', total = 0;
for (const r of asked) {
  const ext = String(r).padStart(3, '0'), names = recs.get(`MAPNAMES.${ext}`), table = recs.get(`MAPTABLE.${ext}`);
  if (!names?.length || !table?.length) continue;
  const rows = [];
  for (let i = 0, n = names.readUInt32LE(0); i < n; i++) {
    const bits = table.readUInt32LE(i * 17 + 4), type = (bits << 2) >>> 27;
    if (type > 2) continue;
    rows.push({ type, name: names.toString('latin1', 4 + i * 32, 36 + i * 32).replace(/\0.*$/s, ''), x: ((bits & 0x1ffffff) >>> 8) >> 7, y: 499 - (((table.readInt32LE(i * 17 + 8) & 0xffffff) >>> 8) >> 7) });
  }
  if (!rows.length) continue;
  rows.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)); total += rows.length;
  text += `${REGIONS[r].toUpperCase()} REGION: ${rows.length} places\n`;
  for (const [title, t] of TYPES) {
    const l = rows.filter((x) => x.type === t);
    text += `\n${title}: ${l.length}\n${l.map((x) => `  ${x.name.padEnd(34)} map ${x.x}, ${x.y}`).join('\n')}\n`;
  }
  text += '\n';
}
if (!total) stop(`No towns are listed for ${want}.`);
const name = `${low(want) === 'all' ? 'all' : low(want)}-towns.txt`;
let out = name;
for (const d of [path.join(os.homedir(), 'downloads'), path.join(os.homedir(), 'storage/downloads'), '/sdcard/Download', '.']) {
  try { fs.writeFileSync(path.join(d, name), text); out = path.join(d, name); break; } catch { /* the next folder */ }
}
console.log(text.split('\n').filter((l) => /^[A-Z].*: \d+/.test(l)).slice(0, 4).join('\n'));
console.log(`\nRead from ${from}\nThe full list is saved: ${out}`);
