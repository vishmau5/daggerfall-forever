// THE WORLD'S HISTORY, STATES AND SAGAS IN CO-OP: whole games beside each other, each its own copy of the code, joined by the real co-op bus over a make-believe relay.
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
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'annalscoop-')), root = path.resolve(import.meta.dirname, '../../..').replaceAll('\\', '/');
  file = path.join(dir, 'game.mjs');
  await build({ stdin: { contents: `export * from '${root}/src/systems/politics/townPolitics.js'; export * from '${root}/src/systems/online/coopBus.js'; export * from '${root}/src/systems/modSaveData.js'; export { createDownfall } from '${root}/src/scenes/downfallHost.js'; export { record as fallRecord } from '${root}/src/systems/downfall/downfallLaw.js';`, resolveDir: root, loader: 'js' }, bundle: true, format: 'esm', platform: 'node', outfile: file, logLevel: 'error' });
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
  g.pol = mod.createTownPolitics({ solo: false, story: () => true, sagas: () => true, date: () => ({ year: 405 }), food: { count: () => g.food ?? 0, take: (x) => { const k = Math.min(x, g.food ?? 0); g.food -= k; return k; } }, on: () => true, clock: () => clock, day: () => w.day ?? 1000, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: 105, py: 101 }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => g.win != null, region: () => g.at?.region ?? 17,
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


const at = (w, p) => { for (const g of w.games) g.at = p; };
const ev = (g) => g.S().an.ev.map((e) => `${e.id}|${e.c ?? ''}`).sort();
const calm = (w) => { for (const g of w.games) { const land = g.pol.annals; g.quietDay = land; } };

test('CO-OP HISTORY: one past for all, and what happens is written in every book, once, with its cause', async () => {
  const w = await WORLD(['a', 'b', 'c']), [a, b, c] = w.games; at(w, PLACES[0]); await w.run(2);
  assert.deepEqual(a.pol.annals.past(17).events, c.pol.annals.past(17).events);
  b.pol.annals.hunger(K[1], w.day); await w.run(3); same(w, K[1]); assert.ok(b.rec(K[1]).ws.n > 0); for (const g of w.games) assert.deepEqual(ev(g), ev(b)); assert.ok(a.S().news.some((x) => /Bham/.test(x.t ?? x.text ?? JSON.stringify(x))), 'a friend hears of it');
  const n = c.gold; c.at = PLACES[1]; await w.run(2); c.pol.annals.help(K[1]).find((x) => /grain/.test(x[0]))[1](); await w.run(4); assert.ok(c.gold < n); for (const g of w.games) { assert.equal(g.rec(K[1])?.ws, undefined, g.id); assert.deepEqual(ev(g), ev(b)); }
  const fed = a.S().an.ev.find((e) => e.t === 'fed'); assert.ok(fed.c.includes('hunger')); assert.equal(c.S().sg.c.length, 1, 'thanks are owed to the one who fed them'); assert.equal(a.S().sg.c.length + b.S().sg.c.length, 0);
  const d = await join(w, 'd', {}); w.games.push(d); await w.run(12); assert.deepEqual(ev(d), ev(a), 'who comes late is told');
});
test('CO-OP STATES: a famine, outlaws, an empty town and its settlers turn alike in every game, day by day', async () => {
  for (let s = 0; s < 6; s++) {
    const w = await WORLD(['a', 'b'].concat(s % 2 ? ['c'] : [])); w.day = 1000 + s * 53; at(w, PLACES[0]); await w.run(6);
    const g = w.games[s % w.games.length]; g.pol.annals.hunger(K[1], w.day); g.pol.annals.leave(K[2], w.day); w.games.at(-1).pol.annals.seize(K[4], w.day); await w.run(4); const all = PLACES[1];
    for (let i = 0; i < 70; i++) { await w.days(1); if (i % 5 === 4) { await w.run(8); for (const k of [K[1], K[2], K[4]]) for (const x of w.games) { const one = w.games[0]; assert.equal(x.rec(k)?.ws?.s, one.rec(k)?.ws?.s, `${s} day ${i} ${k} ${x.id}`); assert.equal(x.rec(k)?.l?.ch, one.rec(k)?.l?.ch, `${s} day ${i} ${k}`); const p = PLACES[K.indexOf(k)]; assert.ok(Math.abs(L.folkNow(p, x.rec(k)) - L.folkNow(p, one.rec(k))) <= 3, `${s} day ${i} ${k}: ${L.folkNow(p, x.rec(k))} and ${L.folkNow(p, one.rec(k))}`); } } }
    assert.ok(all); const ids = w.games.map((x) => new Set(x.S().an.ev.map((e) => e.id))); for (const x of ids) for (const id of ids[0]) assert.ok(x.has(id), id);
    for (const x of w.games) assert.equal(new Set(x.S().an.ev.map((e) => e.id)).size, x.S().an.ev.length);
  }
});
test('CO-OP CROWNS: a king dies once, the throne is empty for all, and one heir is crowned', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; at(w, PLACES[0]); await w.run(3); const seat = a.pol.crown.seat(17); if (!seat) return;
  b.pol.annals.heir(seat); b.pol.annals.kingDies(17, 'King Old', 'a fever', w.day); await w.run(4); assert.ok(a.pol.annals.throne(17)); assert.equal(a.pol.crown.cause(seat), 'claim');
  await w.days(33); await w.run(8); for (const g of w.games) assert.equal(g.pol.annals.throne(17), null, g.id); assert.equal(a.pol.crown.king(17), b.pol.crown.king(17)); assert.equal(a.S().an.ev.filter((e) => ['crowned', 'usurped'].includes(e.t)).length, 1);
});
test('CO-OP SAGAS: a grudge is its own player\'s; heroes and outlaws belong to one game and are seen by all', async () => {
  const w = await WORLD(['a', 'b']), [a, b] = w.games; at(w, PLACES[0]); await w.run(3); a.pol.folkSlain(true, { name: 'Tam Bell', home: 'h1', kin: { name: 'Mira Bell', female: true } }); const has = a.S().sg.c.some((f) => f.a === 'avenger');
  for (const p of [PLACES[1], PLACES[2], PLACES[0]]) b.pol.annals.write('sack', { town: p.name, who: 'Orcs', by: 'x', n: 3 }, { k: L.keyOf(p) }); await w.run(4); await w.days(30); await w.run(8);
  assert.equal(b.S().sg.c.filter((f) => f.a === 'avenger').length, 0); if (has) assert.ok(b.S().an.ev.some((e) => e.t === 'sgoath'), 'a friend may read of it');
  const own = a.S().an.ev.filter((e) => ['sgroad', 'sgband', 'chief', 'sgfree', 'sgfell', 'sghanged'].includes(e.t)).map((e) => e.id); assert.equal(new Set(own).size, own.length); assert.deepEqual(own.sort(), b.S().an.ev.filter((e) => ['sgroad', 'sgband', 'chief', 'sgfree', 'sgfell', 'sghanged'].includes(e.t)).map((e) => e.id).sort());
});

test('CO-OP PRISON: my friends are told where I am held, see the cage, and killing the guards frees me with all that was mine', async () => {
  const w = await WORLD(['a', 'b']), hosts = w.games.map((g) => {
    const x = { g, items: [{ templateIndex: 2, value: 9 }], foes: [], cages: [], gold: 100, p: { health: 50, maxHealth: 50, stats: {}, activeEffects: [] }, said: [] };
    x.h = g.mod.createDownfall({ solo: false, roll: () => 0.1, on: () => true, ready: () => true, outside: () => true, busy: () => false, killer: () => ({ type: 140 }), day: () => 5, night: () => false, name: () => g.id, level: () => 3, entity: () => x.p, person: () => 'Berich Ash', stealth: () => 30, speech: () => 30, sneaking: () => false, feet: () => [0, 0, 0], pack: () => x.items, worth: (i) => i.value, label: () => 'ring', remove: () => { x.items = []; }, give: (l, n) => { x.items.push(...l); x.gold += n; }, takeGold: () => { const n = x.gold; x.gold = 0; return n; }, bank: () => 0, wilds: () => ({ x: 9, y: 9 }), fit: () => {}, toNatives: (p) => p, fromNatives: (p) => p, site: () => ({ n: [1, 2, 3], yaw: 90, orc: false }), cell: () => {}, where: () => ({ near: 'Aford' }), others: (l) => { x.cages = l; }, party: () => true,
      stand: async () => { const f = { ai: { feet: [3, 0, 3], isHostile: true }, entity: { health: 30, maxHealth: 30 } }; x.foes.push(f); return f; }, inPool: (f) => x.foes.includes(f), remove_: (f) => { x.foes = x.foes.filter((y) => y !== f); }, danger: () => false, say: (t) => x.said.push(t), choose: () => {} });
    return x; });
  const [a, b] = hosts, run = async (n) => { for (let i = 0; i < n; i++) { for (const x of hosts) x.h.frame(0.5); await w.run(1); } };
  await run(1); a.h.fell(); const f = a.h.begin(); a.h.wake(f, a.h.land(f, { x: 1, y: 1 })); await run(4); assert.equal(a.h.captive, true); assert.equal(b.cages.length, 1); assert.deepEqual(b.cages[0].n, [1, 2, 3]); assert.equal(b.cages[0].yaw, 90); assert.match(b.said.join(), /A is held prisoner by Berich Ash, in the wild near Aford/); assert.equal(b.said.length, 1, 'said once');
  a.foes[0].entity.health = 10; await run(1); assert.match(a.said.join(), /come for you/); for (const x of a.foes) x.dead = true; await run(3); assert.equal(a.h.captive, false); assert.equal(a.items.length, 1); assert.equal(a.gold, 100); assert.equal(b.cages.length, 0); assert.match(b.said.join(), /A is free again/);
});
