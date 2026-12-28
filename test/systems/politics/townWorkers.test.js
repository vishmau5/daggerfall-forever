// TOWN POLITICS, THE WORKERS: who the villagers are, the work and the errands their lord gives them, and what comes of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../../../src/systems/politics/workerLaw.js';
import * as V from '../../../src/systems/politics/villageLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import * as B from '../../../src/systems/politics/townWorks.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { restoreModSaveRecords, modSaveRecords } from '../../../src/systems/modSaveData.js';
import { mix } from '../../../src/systems/cityEvents/cityEventLaw.js';

const soul = (i, over = {}) => ({ id: `L9.${i}`, seed: mix(9, i), name: `N${i}`, job: 'labourer', temper: 1, social: 0.5, pious: 0.2, drink: 0.2, ...over });
const AT = { name: 'Aford', px: 100, py: 100, type: 2, region: 17 }, K = '100,100';

function game() {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, minute: 720, gold: 1e6, said: [], replans: 0, sheet: null, win: null, folk: Array.from({ length: 80 }, (_, i) => ({ ...soul(i), town: 9, roll: 'h' })) };
  g.pol = createTownPolitics({ solo: true, on: () => true, day: () => g.day, minute: () => g.minute, places: () => [AT], here: () => AT, outdoors: () => true, region: () => 17, regionName: () => 'Daggerfall', rulesRegion: () => false, who: () => 'me1', name: () => 'V', level: () => 10, personality: () => 60, speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; }, person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, stealth: () => 10,
    stand: async () => null, inPool: () => false, remove() {}, dead: () => false, roll: () => 0.5, busy: () => false, pixel: () => ({ px: 100, py: 100 }), worksLand: () => ({ n: [0, 0, 0], yaw: 0 }),
    residents: () => (g.away ? null : { list: g.folk, sig: `${g.day}`, now: () => 'market', day: () => [[4, 'home'], [7, 'work'], [18, 'tavern']] }), replan: () => { g.replans++; } });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); for (let j = 0; j < 6; j++) await Promise.resolve(); } };
  g.rec = () => _politicsForTests().solo.rec[K];
  g.days = async (n) => { for (let i = 0; i < n; i++) { g.day++; await g.run(2); } };
  return g;
}
const ruled = async () => { const g = game(); await g.run(2); g.pol.force('lord'); g.w = g.pol.workers; g.all = () => g.w.soulsOf(K); return g; };

test('WORKERS LAW: everybody has one strength, another weakness and two traits that do not quarrel, always the same', () => {
  const seen = new Set();
  for (let i = 0; i < 600; i++) {
    const w = soul(i, i % 2 ? {} : { temper: undefined, social: undefined, pious: undefined, drink: undefined }), n = W.natureOf(w);
    assert.deepEqual(n, W.natureOf({ ...w })); assert.notEqual(n.strength, n.weakness); assert.equal(n.traits.length, 2);
    for (const [a, b] of [['early', 'owl'], ['worker', 'lazy'], ['loyal', 'restless'], ['thrifty', 'greedy']]) assert.ok(!(n.traits.includes(a) && n.traits.includes(b)));
    for (const x of [n.strength, `-${n.weakness}`, ...n.traits, n.gift]) seen.add(x);
    for (const j of W.WORKER_JOBS) { const a = W.ableAt(w, j); assert.ok(a >= 0.3 && a < 2.6, String(a)); }
  }
  assert.ok(seen.size > 30, [...seen].join());
  assert.ok(W.natureOf(soul(1, { drink: 0.9 })).traits.includes('drinker') && W.natureOf(soul(1, { temper: 0 })).traits.includes('early'), 'the street shows the same');
});
test('WORKERS LAW: a strength helps the work it suits, a weakness hinders it, and practice makes better', () => {
  let up = 0, down = 0, n = 0, m = 0;
  for (let i = 0; i < 900; i++) { const w = soul(i), x = W.natureOf(w), a = W.ableAt(w, 'miner'); if (W.GIFTS[x.strength].includes('miner') && !W.GIFTS[x.weakness].includes('miner')) { up += a; n++; } if (W.GIFTS[x.weakness].includes('miner') && !W.GIFTS[x.strength].includes('miner')) { down += a; m++; } assert.ok(W.ableAt(w, 'miner', 60) >= a); }
  assert.ok(up / n > down / m + 0.4, `${up / n} ${down / m}`);
});
test('WORKERS LAW: only work pays - the workless are poor, the working save', () => {
  const idle = Array.from({ length: 400 }, (_, i) => soul(i)).filter((w) => W.workless(w, null));
  assert.ok(idle.length > 25 && idle.length < 80, String(idle.length));
  for (const w of idle) { assert.equal(W.payOf(w, null, 5).pay, 0); assert.ok(W.purseOf(w, null, 5) < 4); const x = { j: 'miner', d: 10, g: 0 }; if (W.payOf(w, x, 30).keeps > 0) assert.ok(W.purseOf(w, x, 30) > W.purseOf(w, x, 12)); assert.ok(W.moodOf(w, null, 5) < 60); }
});
test('WORKERS LAW: a save gives back only what is right', () => {
  const ok = { j: 'miner', d: 5, g: 7, n: 'Ann', s: 12, o: 'beggar', v: [1, 0.5, 0.2, 0.1] };
  assert.deepEqual(W.cleanWorkers({ 'L9.1': ok, bad: { j: 'king', d: 1, s: 1 }, x: null, 'L9.2': { ...ok, t: 'constructor', td: 9 } })['L9.1'], ok);
  assert.equal(W.cleanWorkers({ bad: { j: 'king', d: 1, s: 1 } }), null); assert.equal(W.cleanWorkers([]), null); assert.equal(W.cleanWorkers({ a: { j: null, t: 'toString', td: 4, d: 1, s: 1 } }), null);
});
test('WORKERS: a villager made a woodcutter, a miner or a farmer fills the store, and more with a lodge', async () => {
  const g = await ruled(), all = g.all();
  g.w.assign(K, all[0], 'woodcutter'); g.w.assign(K, all[1], 'miner'); g.w.assign(K, all[2], 'farmer');
  assert.equal(Object.keys(g.rec().wk).length, 3); assert.equal(g.replans, 3, 'their day is planned again at once');
  await g.days(4); const st = g.rec().st; assert.ok(st.wood > 0.5 && st.ore > 0.2 && st.fruit > 0, JSON.stringify(st));
  const a = st.wood; await g.days(4); const slow = g.rec().st.wood - a; g.rec().b = { lumber: 3 }; const b = g.rec().st.wood; await g.days(4); assert.ok(g.rec().st.wood - b > slow * 1.8, 'the lodge helps');
  assert.deepEqual(g.pol.workOf(K, all[0].id), { job: 'farmer', as: 'woodcutter' }); assert.equal(g.pol.workOf(K, all[9].id), null);
  g.w.assign(K, all[0], null); assert.equal(g.rec().wk[all[0].id], undefined);
});
test('WORKERS: a soldier needs barracks, leaves the villagers, and may come back to them', async () => {
  const g = await ruled(), w = g.all()[3], r = g.rec();
  g.w.assign(K, w, 'soldier'); assert.ok(!g.rec().wk); assert.match(g.said.at(-1), /barracks/i);
  r.b = { barracks: 1 }; r.s = 5; const folk = L.folkNow(AT, r), gold = g.gold;
  g.w.assign(K, w, 'soldier'); assert.equal(r.s, 6); assert.equal(L.folkNow(AT, r), folk - 1); assert.equal(g.gold, gold - B.DRAFT_GOLD); assert.ok(g.w.edge(K) > 0);
  g.w.assign(K, w, 'farmer'); assert.equal(r.s, 5); assert.equal(L.folkNow(AT, r), folk); assert.equal(r.wk[w.id].j, 'farmer');
  g.w.assign(K, w, 'soldier'); r.s = 0; await g.days(1); assert.ok(!r.wk, 'nobody is left of a garrison that fell');
});
test('WORKERS: an errand takes them away, brings what it says, and leaves them their own work', async () => {
  const g = await ruled(), [a, b, c] = g.all();
  g.w.assign(K, a, 'miner'); g.w.send(K, a, 'wood'); g.w.send(K, a, 'market'); assert.equal(g.rec().wk[a.id].t, 'wood', 'one at a time');
  assert.equal(g.pol.workOf(K, a.id).as, 'woodcutter');
  g.w.send(K, b, 'build'); assert.match(g.said.at(-1), /Nothing is being built/); g.w.send(K, b, 'food'); g.w.send(K, c, 'praise');
  await g.days(1); assert.equal(g.rec().wk[a.id].j, 'miner'); assert.equal(g.rec().wk[a.id].t, undefined); assert.equal(g.rec().wk[b.id], undefined);
  assert.ok(g.rec().st.wood >= 2 && g.rec().st.fruit >= 2, JSON.stringify(g.rec().st));
  const all = g.all(); for (let i = 0; i < 12; i++) g.w.send(K, all[i], 'food'); assert.equal(Object.values(g.rec().wk).filter((x) => x.t).length, W.ERRANDS_MOST);
});
test('WORKERS: the unhappy walk away, the loyal never', () => {
  let left = 0; for (let i = 0; i < 400; i++) { const w = soul(i), x = { j: 'miner', d: 0, g: 0 }; let gone = false; for (let d = 1; d < 80 && !gone; d++) gone = W.leaves(w, x, d); if (gone) { left++; assert.ok(!W.natureOf(w).traits.includes('loyal')); } }
  assert.ok(left > 5 && left < 160, String(left));
});
test('WORKERS: the page shows each of them, whole, near and far; the save keeps them', async () => {
  const g = await ruled(), w = g.all()[4]; g.w.assign(K, w, 'hunter'); g.w.send(K, w, 'market');
  const text = () => JSON.stringify(g.w.view(K, w.id)); let s = text();
  for (const x of [w.name, 'Strength', 'Weakness', 'Traits', 'Purse', 'Hunter', 'Their day', '18:00']) assert.ok(s.includes(x), x); assert.ok(!/undefined|NaN|\{\w+\}/.test(s), s.match(/.{40}(undefined|NaN|\{\w+\}).{20}/)?.[0]);
  g.away = true; g.day++; s = text(); assert.ok(s.includes(w.name) && !/undefined|NaN|\{\w+\}/.test(s), s.match(/.{40}(undefined|NaN|\{\w+\}).{20}/)?.[0]); g.away = false;
  assert.deepEqual(W.natureOf(W.readSoul(w.id, g.rec().wk[w.id])), W.natureOf(w), 'the same person when the town is far away');
  const was = g.rec().wk; restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.deepEqual(g.rec().wk, was);
});
test('WORKERS: in the street of your own town a resident may be given work, elsewhere they only talk', async () => {
  const g = game(); await g.run(2); let talked = 0; const who = { living: { res: g.folk[0] } };
  assert.equal(g.pol.meet(who, () => talked++), false); g.pol.force('lord');
  assert.equal(g.pol.meet(who, () => talked++), true); g.win.options.find((x) => /Talk/.test(x.label)).action(); assert.equal(talked, 1); assert.equal(g.pol.meet({}, () => {}), false);
});
test('WORKERS: the buildings stand empty by night', async () => {
  const g = await ruled(), r = g.rec(); r.b = { lumber: 1, training: 1, barracks: 1 }; r.bs = { lumber: { n: [0, 0, 0], yaw: 0 }, training: { n: [1, 0, 0], yaw: 0 }, barracks: { n: [2, 0, 0], yaw: 0 } };
  g.w.assign(K, g.all()[0], 'woodcutter'); const at = (id) => g.pol.works().find((x) => x.id === id).hands;
  assert.equal(at('lumber'), 2); assert.equal(at('training'), undefined); g.minute = 1380; assert.equal(at('lumber'), 0); assert.equal(at('training'), 0); assert.equal(at('barracks'), undefined);
});
