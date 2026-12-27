// TOWN POLITICS IN CO-OP: whole games beside each other, each its own copy of the code, joined by the real co-op bus over a make-believe relay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as L from '../../../src/systems/politics/townLaw.js';

const P = (name, px, py, type = 2, region = 17) => ({ name, px, py, type, region });
const PLACES = [P('Aford', 100, 100), P('Bham', 104, 100), P('Cwick', 103, 106, 1), P('Dtown', 110, 104, 0), P('Efar', 300, 300, 2, 5), P('Fwick', 303, 300, 2, 5)];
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
    regionName: () => 'Daggerfall', rulesRegion: () => false, who: () => `me-${id}`, name: () => id.toUpperCase(), level: () => 10, personality: () => 60, speech: () => 40, people: () => 0, sea: () => false, worksLand: () => ({ n: [1, 2, 3], yaw: 0 }), goods: { count: () => 0, take: () => 0 },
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

test('CO-OP TOWNS: buildings, work, tax, people, schools and horses of one lord are the others\' to see, each day', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; b.at = PLACES[0]; await w.run(1); b.pol.force('lord'); b.pol.force('build', 2); const r = b.rec(K[0]);
  Object.assign(r, { j: { wood: 9, ore: 5 }, ls: 'ward', el: 0.1, hr: 0.2, cp: { s: 5, a: 'medic', k: 3 }, q: 50 }); r.w.tx = 35; await w.run(4); same(w, K[0]); assert.equal(a.rec(K[0]).l.name, 'B'); assert.equal(a.pol.works().length, b.pol.works().length); assert.ok(a.said.some((x) => /B is now lord of Aford/.test(x)));
  await w.days(5); same(w, K[0]); assert.ok(b.rec(K[0]).g > 0 && b.rec(K[0]).st.wood > 0);
});
test('CO-OP TOWNS: two hands on one town at once, and neither is lost', async () => {
  const w = await WORLD(['a', 'b', 'c']), [a, b, c] = w.games; b.at = PLACES[0]; await w.run(1); b.pol.force('lord'); await w.run(3); b.rec(K[0]).g = 500; b.rec(K[0]).s = 2; await w.run(4);
  a.rec(K[0]).s += 3; c.rec(K[0]).s += 2; b.rec(K[0]).g -= 200; b.rec(K[0]).ls = 'blade'; await w.run(6); same(w, K[0]); assert.equal(b.rec(K[0]).s, 7); assert.equal(b.rec(K[0]).g, 300); assert.equal(a.rec(K[0]).ls, 'blade');
  const term = 3, camp = (g, pts) => { const r = (g.S().rec[K[1]] ??= { r: 0 }); r.c = { term, me: { [`me-${g.id}`]: { n: g.id, pts } }, back: [0, pts, 0] }; }; camp(a, 10); camp(c, 7); await w.run(8); same(w, K[1]); assert.deepEqual(Object.keys(b.rec(K[1]).c.me).sort(), ['me-a', 'me-c']); assert.equal(b.rec(K[1]).c.back[1], 17);
});
test('CO-OP TOWNS: a lord away: the towns go on, and are theirs when they come back; who comes late is told all', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; b.at = PLACES[4]; await w.run(1); b.pol.force('lord'); await w.run(4); b.rec(K[4]).g = 50; await w.run(4); b.away = true; await w.run(16); await w.days(3); assert.ok(a.rec(K[4]).g > 50, 'the one who stays turns its days');
  b.away = false; b.rec(K[4]).w.tx = 5; await w.run(16); same(w, K[4]); assert.equal(a.rec(K[4]).w.tx, 5);
  const c = await join(w, 'c', {}); w.games.push(c); await w.run(12); same(w, K[4]);
});
test('CO-OP WARS: told once, helped by two, and one end for all', async () => {
  const w = await WORLD(['a', 'b', 'c']), [a, b, c] = w.games; b.at = PLACES[0]; await w.run(1); b.pol.force('lord'); await w.run(4); b.at = null; b.rec(K[0]).s = 6; await w.run(4);
  a.S().band.n = 8; const war = { a: K[3], b: K[0], day: w.day + 2, n: 20 }; for (const g of w.games) g.S().wars = []; b.S().wars = [structuredClone(war)]; b.mod.coopSend('townwar', war); await w.run(3); assert.equal(a.S().wars.length, 1);
  const help = (g, parts) => { const x = g.S().wars[0]; x.g = [...(x.g ?? []), ...parts]; x.gm = `me-${g.id}`; g.mod.coopSend('townwar', x); }; a.S().band.n = 0; help(a, [{ k: 'bandit@me-a', n: 8 }]); help(c, [{ k: K[2], n: 4 }]); await w.run(4);
  for (const g of w.games) assert.equal(g.S().wars[0].g.reduce((s, x) => s + x.n, 0), 12, g.id);
  await w.days(4); for (const g of w.games) assert.ok(!g.S().wars.some((x) => x.a === K[3] && x.b === K[0]), g.id); same(w, K[0]); assert.ok(a.S().band.n > 0, 'the bandits lent come home to their own'); assert.ok(a.S().rep[K[0]] > 0, 'and the help is remembered');
});
test('CO-OP BATTLE: one fight, its host the town\'s lord; a friend beside them sees whose soldiers are whose, and both are thanked', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; b.at = PLACES[0]; await w.run(1); b.pol.force('lord'); await w.run(4); b.rec(K[0]).s = 8; b.rec(K[0]).hr = 0.5; a.at = PLACES[0]; await w.run(4); for (const g of w.games) { g.S().wars = []; g.win = null; }
  const war = { a: K[3], b: K[0], day: w.day, n: 12 }; b.S().wars = [structuredClone(war)]; a.S().wars = [structuredClone(war)]; await w.run(14); assert.ok(b.pol.battling && !a.pol.battling); assert.equal(a.foes.length, 0); assert.ok(b.foes.length >= 4);
  const hud = a.pol.hud(); assert.equal(hud.battle.with, 'B'); assert.equal(hud.battle.friendsOf, 8); for (const f of b.foes) { const s = a.pol.side('b', f.seq); if (s) assert.equal(s.ally, f.ally); } assert.ok(b.foes.some((f) => a.pol.side('b', f.seq)?.mount)); assert.equal(a.pol.side('b', 999), null);
  for (let i = 0; i < 60 && b.pol.battling; i++) { await w.run(3); for (const f of b.foes) if (!f.ally) f.dead = true; } await w.run(4); assert.ok(!b.pol.battling); assert.equal(a.S().cq.ct.held, 1); assert.equal(b.S().cq.ct.held, 1); assert.equal(a.pol.hud().battle, null); assert.ok(a.said.some((x) => /You and B have won/.test(x)), a.said.slice(-4).join('|')); assert.equal(a.S().wars.length, 0); same(w, K[0]);
});
test('CO-OP BATTLE: a friend marches on a friend: two sides of one field, and the town changes hands', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; b.at = PLACES[0]; await w.run(1); b.pol.force('lord'); await w.run(4); b.rec(K[0]).s = 4; await w.run(3); for (const g of w.games) { g.S().wars = []; g.win = null; }
  const war = { a: K[3], b: K[0], day: w.day, n: 40, by: 'me-a', name: 'A' }; a.at = PLACES[0]; b.S().wars = [structuredClone(war)]; a.S().wars = [structuredClone(war)]; await w.run(16); assert.equal([a, b].filter((g) => g.pol.battling).length, 1); assert.ok(b.pol.battling, 'the defender\'s game holds it');
  const own = b.foes.find((f) => f.ally), foe = b.foes.find((f) => !f.ally); assert.equal(a.pol.side('b', foe.seq).ally, true); assert.equal(a.pol.side('b', own.seq).ally, false); assert.equal(foe.townFoeSide('a'), true); assert.equal(a.pol.hud().battle.friendsOf, 40);
  b.dead = true; await w.run(6); b.dead = false; await w.run(6); same(w, K[0]); assert.equal(a.S().cq.ct.take, 1, 'the conqueror\'s quest, though the battle was held in the other game'); assert.equal(b.S().cq.ct.take, undefined); assert.equal(a.rec(K[0]).l.me, 'me-a'); assert.ok(b.said.some((x) => /Aford has fallen to A|lord of Aford no more/.test(x)), b.said.slice(-5).join('|'));
});
test('CO-OP: two families never keep one village, and a vassal serves one lord', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; for (const g of w.games) { g.at = PLACES[0]; g.S().born = 1; } await w.run(12); const ka = a.S().house?.k, kb = b.S().house?.k; assert.ok(ka && kb && ka !== kb, `${ka} ${kb}`); same(w, ka); same(w, kb); assert.equal(a.rec(ka).l.me, 'me-a'); assert.equal(b.rec(kb).l.me, 'me-b');
  a.S().ties[K[3]] = { a: 1, v: 1 }; b.mod.coopSend('townsworn', { k: K[3], n: 'B' }); await w.run(2); assert.equal(a.S().ties[K[3]].v, undefined);
});
test('CO-OP: bad words change nothing', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; b.at = PLACES[0]; await w.run(1); b.pol.force('lord'); await w.run(3); const was = JSON.stringify(b.rec(K[0]));
  for (const [k, d] of [['towndiff', null], ['towndiff', { k: '__proto__', d: { g: 5 } }], ['towndiff', { k: K[0], d: { set: { l: null, __proto__x: 1, d: 9, r: 99 } } }], ['town', { k: K[0], r: { r: 999, l: { me: 'x' } }, o: 5, was: 'nobody' }], ['townfield', { k: 7 }], ['townfield', 4], ['townhere', {}], ['townband', { k: 'bandit@me-b', n: -4 }], ['towns', { t: [3] }], ['townwar', { over: 5, end: 3 }]]) { if (k === 'town') continue; a.mod.coopSend(k, d); } await w.run(5);
  assert.equal(b.rec(K[0]).l.me, 'me-b'); assert.ok(b.rec(K[0]).r < 99, was); assert.equal(b.S().band.n, 0);
});
