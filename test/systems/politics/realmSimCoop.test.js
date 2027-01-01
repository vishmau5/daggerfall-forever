// THE REALM SIMULATION IN CO-OP: whole games beside each other, each its own copy of the code, joined by the real co-op bus over a make-believe relay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as L from '../../../src/systems/politics/townLaw.js';

const P = (name, px, py, type = 2, region = 17) => ({ name, px, py, type, region });
const PLACES = [P('Aford', 100, 100), P('Bham', 104, 100), P('Cwick', 103, 106, 1), P('Dtown', 110, 104, 0), P('Efar', 300, 300, 2, 5), P('Fwick', 303, 300, 2, 5), P('Wone', 107, 112, 2, 18), P('Wtwo', 111, 113, 1, 18), P('Wayrest', 118, 116, 0, 18)];
const K = PLACES.map(L.keyOf);
let clock = 1000, file = '';
const real = performance.now;
test.before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'towncoop-')), root = path.resolve(import.meta.dirname, '../../..').replaceAll('\\', '/');
  file = path.join(dir, 'game.mjs');
  await build({ stdin: { contents: `export * from '${root}/src/systems/politics/townPolitics.js'; export * from '${root}/src/systems/online/coopBus.js'; export * from '${root}/src/systems/modSaveData.js';`, resolveDir: root, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'error' });
  performance.now = () => clock;
});
test.after(() => { performance.now = real; fs.rmSync(path.dirname(file), { recursive: true, force: true }); });
let n = 0;
/** `ids` in the relay's order; every word goes to the others, a while later. */
async function WORLD(ids, over = {}) {
  const w = { games: [], wire: [] };
  for (const id of ids) w.games.push(await join(w, id, over));
  w.day = 1000;
  w.run = async (s) => { for (let i = 0; i < s * 4; i++) { clock += 250; const post = w.wire.splice(0); for (const [from, d] of post) for (const g of w.games) if (g.id !== from && !g.away) g.mod.coopHear(from, JSON.parse(JSON.stringify(d))); for (const g of w.games) if (!g.away) { for (let j = 0; j < 3; j++) { g.mod.coopPump(clock); clock += 120; } g.pol.frame(0.25); for (let j = 0; j < 6; j++) await Promise.resolve(); } } };
  w.days = async (d) => { for (let i = 0; i < d; i++) { w.day++; await w.run(4); } };
  await w.run(6);
  return w;
}
async function join(w, id, over) {
  const mod = await import(`${pathToFileURL(file).href}?g=${++n}`), g = { id, mod, gold: 100000, said: [], foes: [], win: null, at: null, dead: false, sheet: null, away: false, over: {} };
  mod.coopAttach({ coopOk: true, status: 'open', sendCoop: (d) => { w.wire.push([id, d]); return true; } }, { id, name: id.toUpperCase() });
  mod.restoreModSaveRecords({ [mod.POLITICS_VENDOR]: { v: 1 } });
  let seq = 0;
  g.pol = mod.createTownPolitics({ solo: false, on: () => true, clock: () => clock, day: () => w.day ?? 1000, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: 105, py: 101 }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => g.win != null, region: () => g.at?.region ?? 17,
    regionName: (r) => (r === 18 ? 'Wayrest' : 'Daggerfall'), rulesRegion: () => false, who: () => `me-${id}`, name: () => id.toUpperCase(), level: () => 10, personality: () => 60, speech: () => 40, people: () => 0, sea: () => false, worksLand: () => ({ n: [1, 2, 3], yaw: 0 }), goods: { count: () => 0, take: () => 0 },
    pay: (x) => (g.gold < x ? false : ((g.gold -= x), true)), give: (x) => { g.gold += x; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; },
    window: (ctrl) => { g.ctrl = ctrl; return { say: (x) => g.said.push(x), ask: (lines, rows) => { g.sheet = { lines, rows }; }, unask: () => { g.sheet = null; }, close: () => ctrl.closed() }; },
    person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0, offence: () => {}, disgrace: () => {},
    stand: async (hit) => { const f = { seq: ++seq, ai: { get speed() { return 3; } }, entity: { maxHealth: 40, health: 40 }, hit, ally: !!hit.spawn.allied }; g.foes.push(f); return f; }, inPool: (f) => g.foes.includes(f), remove: (f) => { g.foes = g.foes.filter((x) => x !== f); }, dead: () => g.dead, roll: () => 0.5, ...over });
  g.S = () => mod._politicsForTests().coop; g.rec = (k) => g.S().rec[k]; g.men = (k) => L.menNow(PLACES[K.indexOf(k)], g.rec(k), w.day ?? 1000);
  g.press = (re) => { const x = g.win.options.find((y) => re.test(y.label)); assert.ok(x, String(re)); g.win = null; x.action(); };
  return g;
}
const bare = (r) => { const x = { ...r }; delete x.r; delete x.d; return x; };
const same = (w, k) => { for (const g of w.games) assert.deepEqual(bare(g.rec(k)), bare(w.games[0].rec(k)), `${g.id} and ${w.games[0].id} on ${k}`); };

const war = (g) => g.S().cr.kw[0], ride = (g) => g.press(/Ride to war$/);
const strip = (w) => { const x = { ...w }; for (const f of ['side', 'ct', 'no', 'lv']) delete x[f]; return x; };
test('ONE HISTORY: the lowest id lives it and the rest take it whole, late comers too; what each did stays between them and the lords', async () => {
  const w = await WORLD(['a', 'b'], { realm: () => true }); await w.days(35); const [a, b] = w.games, sa = () => a.pol.realm.state, sb = () => b.pol.realm.state;
  const seats = (s) => JSON.stringify(Object.values(s.titles).map((t) => [t.id, t.holder, t.liege])); assert.equal(seats(sa()), seats(sb())); assert.equal(sb().chars.c1.seed, sa().chars.c1.seed);
  b.pol.repute({ region: 18, type: 7 }, 10); const king = b.pol.crown.kingP(18), n = b.pol.realm.recall(king); assert.ok(n > 0); assert.equal(a.pol.realm.recall(king), 0);
  await w.days(35); if (b.pol.crown.kingP(18) === king) assert.ok(b.pol.realm.recall(king) > 0, 'kept through the next telling'); assert.equal(seats(sa()), seats(sb()));
  const c = await join(w, 'c', { realm: () => true }); w.games.push(c); await w.days(3); assert.equal(seats(c.pol.realm.state), seats(sa()));
  a.away = true; w.games = [b, c]; 
});
