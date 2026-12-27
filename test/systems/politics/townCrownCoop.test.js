// THE CROWNS IN CO-OP: whole games beside each other, each its own copy of the code, joined by the real co-op bus over a make-believe relay.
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
test('CO-OP CROWNS: one war of the kings in every game: both are called, both may ride, one score, one end, each paid', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; a.at = PLACES[0]; b.at = PLACES[1]; await w.run(2); a.pol.force('kingwar'); await w.run(4);
  assert.ok(war(b)); assert.deepEqual(strip(war(b)), strip(war(a))); ride(a); ride(b); await w.run(1); assert.equal(war(b).side, 'a');
  await w.days(1); const y = a.S().wars.find((x) => x.kw), z = b.S().wars.find((x) => x.kw); assert.ok(y && z); assert.equal(y.b, z.b); assert.equal(y.n, z.n);
  a.at = b.at = PLACES.find((p) => L.keyOf(p) === y.b); await w.run(1); w.day = y.day; for (let i = 0; i < 40 && !(a.pol.battling || b.pol.battling); i++) await w.run(1);
  assert.equal(Number(a.pol.battling) + Number(b.pol.battling), 1, 'one battle, in one game'); const host = a.pol.battling ? a : b, other = host === a ? b : a; for (let i = 0; i < 60 && host.pol.battling; i++) { for (const f of host.foes) if (!f.ally) f.dead = true; await w.run(2); }
  await w.run(6); assert.equal(war(host).ct, 1); assert.ok(war(a).n > 0); assert.deepEqual(strip(war(b)), strip(war(a))); assert.equal(a.rec(y.b).own, b.rec(y.b).own); assert.ok(other.pol.crown.favors(other.pol.crown.kingP(17)) >= 12, 'who stood in it is owed for it too');
  for (const g of w.games) war(g).n = 100; const gold = [a.gold, b.gold]; await w.days(2); assert.ok(!war(a) && !war(b)); assert.ok(a.gold > gold[0] && b.gold > gold[1]);
});
test('CO-OP CROWNS: who comes late hears of the war; what lords think, truces and wars are each player\'s own', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; a.at = PLACES[0]; await w.run(2); a.pol.force('kingwar'); await w.run(2); const c = await join(w, 'c', {}); w.games.push(c); await w.run(12); assert.equal(war(c)?.id, war(a).id);
  a.pol.crown.declare(K[1]); a.S().cr.ae[17] = 40; await w.run(6); assert.deepEqual(b.S().cr.dw, {}); assert.deepEqual(b.S().cr.ae, {});
});
test('CO-OP TOWNS: what a town learns, its factions and the spies in it are the same in every game', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; a.at = PLACES[0]; await w.run(1); a.pol.force('lord'); a.pol.growth.study(K[0], ['drillbook', 'fields', 'couriers', 'steel', 'roads', 'healers'].find((x) => { try { return !a.pol.growth.have(K[0])[x] && !a.rec(K[0]).tq; } catch { return false; } })); a.pol.growth.favour(K[0], 'temple'); await w.run(4); same(w, K[0]); assert.ok(b.rec(K[0]).fa.temple > 0);
  const r = (b.S().rec[K[0]]); r.nr = 1015; await w.run(6); same(w, K[0]); assert.equal(a.rec(K[0]).nr, 1015); await w.days(3); same(w, K[0]);
});
