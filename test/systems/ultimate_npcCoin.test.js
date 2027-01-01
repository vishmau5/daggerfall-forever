// NPC OVERHAUL 1.0: the town's coin (npcAutonomy/npcPurse.js), its jobs, and the bell that warns of a raid.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mix } from '../../src/systems/cityEvents/cityEventLaw.js';
import * as W from '../../src/systems/politics/workerLaw.js';
import * as C from '../../src/systems/npcAutonomy/npcPurse.js';
import { dayPlan } from '../../src/systems/livingWorld/dayPlan.js';
import { selectNpcGoal } from '../../src/systems/npcAutonomy/npcNeeds.js';
import { cleanAutonomyState, getAutonomyState, getPurse, getTownCoin, resetAutonomyState } from '../../src/systems/npcAutonomy/npcAutonomyStore.js';
import { createTownPolitics, POLITICS_VENDOR, _politicsForTests } from '../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../src/systems/modSaveData.js';

const J = ['labourer', 'homemaker', 'labourer', 'keeper', 'smith', 'farmer', 'crafter', 'helper', 'beggar', 'clerk', 'priest', 'fisher', 'homemaker', 'innkeeper', 'server'];
const folk = (n, town = 3) => Array.from({ length: n }, (_, i) => ({ id: `L${town}.${i}`, seed: mix(town * 991 + 7, i), name: `N${i}`, job: J[mix(town, i) % J.length] }));
const live = (souls, env, days = 60) => { const ts = {}; let hungry = 0, meals = 0, tax = 0; for (let d = 100; d < 100 + days; d++) { const o = C.coinDay(ts, { day: d, souls, taxRate: 20, foodRatio: 0.5, guards: 10, ...env }); if (d >= 70 + days) { hungry += o.hungry; meals += o.meals; tax += o.tax; } } return { ts, hungry, meals, tax }; };

test('a purse is kept: wages in, tax and bread out, the same for the same days', () => {
  const s = folk(50), a = live(s, {}), b = live(s, {});
  assert.deepEqual(a.ts, b.ts); assert.ok(a.meals > 0 && a.tax > 0);
  for (const [coin, food, hunger] of Object.values(a.ts.purses)) assert.ok(coin >= 0 && coin <= W.PURSE_MOST && food >= 0 && food <= C.COIN.larder && hunger >= 0);
  assert.ok(a.hungry / 30 < 5, 'an ordinary town mostly eats'); assert.equal(C.taxOn(10, 20), 2); assert.equal(C.taxOn(10, 20, true), 1);
});
test('high tax and famine make people hungry, no tax does not', () => {
  const s = folk(50), none = live(s, { taxRate: 0 }), high = live(s, { taxRate: 60 }), famine = live(s, { crisisType: 'FAMINE', foodRatio: 0.05, priceFactor: 1.35 });
  assert.equal(none.tax, 0); assert.ok(high.tax > 0 && high.hungry > none.hungry, `${high.hungry} ${none.hungry}`); assert.ok(famine.hungry > none.hungry * 3);
});
test('thieves take from others; the watch catches more of them; the caught stay in', () => {
  let few = 0, many = 0, taken = 0;
  for (let k = 0; k < 12; k++) { const s = folk(50, k); for (const [g, add] of [[0, (n) => { few += n; }], [90, (n) => { many += n; }]]) { const ts = {}; for (let d = 1; d < 60; d++) { const o = C.coinDay(ts, { day: d, souls: s, guards: g }); add(o.caught); taken += o.stolen; } } }
  assert.ok(taken > 0 && many > few * 1.5, `${few} ${many}`);
  const s = folk(1)[0], ts = { purses: { [s.id]: [5, 2, 0] }, thieves: { [s.id]: [9, 103, 1] } };
  assert.ok(C.lockedUp(ts, s.id, 102) && !C.lockedUp(ts, s.id, 104)); assert.equal(selectNpcGoal(s, null, 102, { lockedUp: true }).planOverride, 'jailed');
  assert.equal(C.saidWork({}, { ...s, job: 'beggar', seed: [...Array(500).keys()].find((n) => C.roleOf({ job: 'beggar', seed: n }) === 'thief') }, null), null, 'no thief says so');
});
test('hunger is what the needs read', () => {
  const w = folk(1)[0], fed = selectNpcGoal(w, null, 5, { larder: { coin: 30, food: 3, hunger: 0 } }), thin = selectNpcGoal(w, null, 5, { larder: { coin: 0, food: 0, hunger: 3 } });
  assert.ok(fed.needs.sustenance > 60); assert.equal(thin.goal, 'forage_food');
});
test('every job of the overhaul has a day of its own in the street', () => {
  const door = (key, x, z) => ({ key, kind: 'door', cell: [x, z], building: Number(key.slice(1)) }), spot = (kind, x, z) => ({ key: `${kind}${x}`, kind, cell: [x, z] });
  const places = { doors: new Map([[1, door('d1', 5, 5)], [2, door('d2', 9, 5)], [3, door('d3', 12, 5)]]), types: new Map([[1, 17], [2, 15], [3, 14]]), social: [spot('social', 20, 20), spot('social', 30, 9)], market: [spot('market', 25, 25)], corners: [spot('corner', 3, 30)], square: spot('square', 22, 22), squares: [spot('square', 22, 22)], exits: [spot('exit', 0, 20), spot('exit', 40, 20)], dock: [spot('dock', 1, 1)] };
  const res = { id: 'L9.1', town: 9, slot: 1, roll: 'h', home: 1, work: null, temper: 1, social: 0.5, pious: 0.2, drink: 0.4, name: 'N' };
  const kinds = (job) => new Set([1, 2, 3, 4, 5].flatMap((d) => dayPlan({ ...res, job }, places, d, { mpm: 90 }).map((e) => e.kind)));
  for (const j of W.WORKER_JOBS) assert.ok([...kinds(W.WORK[j].plan)].some((k) => !['home', 'walk'].includes(k)), j);
  assert.ok(kinds('fisher').has('dock')); assert.ok(kinds('trader').has('dock') && kinds('trader').has('stall')); assert.ok(kinds('horse-trainer').has('fields')); assert.ok(kinds('town-soldier').has('post') || kinds('town-soldier').has('watch'));
  const jail = dayPlan({ ...res, job: 'thief' }, places, 3, { mpm: 90, autonomy: { planOverride: 'jailed' } }); assert.ok(jail.every((e) => e.kind === 'home' || e.kind === 'sleep'), JSON.stringify(jail.map((e) => e.kind)));
});
test('what is kept is read back clean', () => {
  const x = cleanAutonomyState({ towns: { '1,2': { purses: { a: [5, 1, 0], b: ['x', 1, 1], c: [1e9, 99, 99] }, thieves: { a: [3, 9, 1], zz: [1, 1, 1] }, coin: { d: 7, last: { people: 3, bad: 'x' } } } } }).towns['1,2'];
  assert.deepEqual(x.purses, { a: [5, 1, 0], c: [W.PURSE_MOST, C.COIN.larder, C.COIN.starved] }); assert.deepEqual(Object.keys(x.thieves), ['a']); assert.deepEqual(x.coin, { d: 7, last: { people: 3 } });
});

const AT = { name: 'Aldleigh', region: 17, px: 100, py: 100, type: 2 }, K = '100,100';
function game(type = 2) {
  resetAutonomyState(); restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } }); const at = { ...AT, type };
  const g = { day: 1000, minute: 700, gold: 1e4, said: [], bells: [], raid: null, win: null, folk: folk(60, 9).map((w) => ({ ...w, town: 9, roll: 'h' })) };
  g.pol = createTownPolitics({ solo: true, on: () => true, day: () => g.day, minute: () => g.minute, places: () => [at], here: () => at, outdoors: () => true, region: () => 17, regionName: () => 'X', rulesRegion: () => false, who: () => 'me1', name: () => 'Me', level: () => 5, personality: () => 50, speech: () => 30,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; }, person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0,
    stand: async () => null, inPool: () => false, remove() {}, dead: () => false, roll: () => 0.5, busy: () => false, pixel: () => ({ px: 100, py: 100 }), bell: (n, fast) => g.bells.push([n, !!fast]), raid: () => g.raid,
    residents: () => ({ list: g.folk, sig: `${g.day}`, now: () => 'market', day: () => [[4, 'home'], [7, 'work']] }), replan() {} });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); for (let j = 0; j < 6; j++) await Promise.resolve(); } };
  g.days = async (n) => { for (let i = 0; i < n; i++) { g.day++; await g.run(2); } };
  return g;
}
const whole = (v) => { const s = JSON.stringify(v); assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(s), s.match(/.{50}(undefined|NaN|\{\w+\}|\[object).{20}/)?.[0]); return s; };

test('in a town the days fill the purses, the hall tells of them, and the save keeps them', async () => {
  const g = game(); await g.run(2); await g.days(3); const x = getTownCoin(K); assert.ok(x?.people >= 50 && x.wages > 0, JSON.stringify(x));
  assert.match(whole(g.pol.townHall.ledger.view ? (g.pol.townHall.open(K, 'work'), g.pol.townHall.ledger.view('work', null)) : {}), /people hold/);
  const w = g.pol.workers.soulsOf(K)[4], own = getPurse(K, w.id); assert.match(whole(g.pol.workers.facts(K, w)), new RegExp(`Purse: ${Math.floor(own.coin)} gold`));
  const was = JSON.stringify(getAutonomyState().towns[K].purses); restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(JSON.stringify(getAutonomyState().towns[K].purses), was);
});
test('the hungry ask, and may be fed, in any town', async () => {
  const g = game(); await g.run(2); await g.days(1); const w = g.folk[4]; getAutonomyState().towns[K].purses[w.id] = [0, 0, 3];
  assert.ok(g.pol.pleaOf(K, w)); assert.equal(g.pol.meet({ living: { res: w } }, () => {}), true); const gold = g.gold; g.win.options.find((x) => /Give 5/.test(x.label)).action();
  assert.equal(g.gold, gold - 5); assert.equal(getPurse(K, w.id).hunger, 0); assert.equal(g.pol.pleaOf(K, w), null); assert.match(g.said.at(-1), /We will eat/);
});
test('the bell rings the hours, and warns of raiders before they come', async () => {
  const g = game(1); await g.run(1); g.minute = 721; await g.run(1); assert.deepEqual(g.bells, [[4, false]]);
  const calm = g.pol.autonomyOf(K, g.folk[0], g.day).goal; g.raid = { on: false }; await g.run(2); assert.deepEqual(g.bells[1], [8, true]); assert.equal(g.bells.length, 2, 'once'); assert.match(g.said.at(-1), /Raiders are coming/);
  assert.equal(g.pol.autonomyOf(K, g.folk[0], g.day).planOverride, 'shelter'); g.raid = { on: true }; await g.run(2); assert.equal(g.bells.length, 3); g.raid = null; await g.run(1); assert.equal(g.pol.autonomyOf(K, g.folk[0], g.day).goal, calm);
});
test('a village rings no bell until somebody is its ringer; the works of the overhaul do what they say', async () => {
  const g = game(2); g.folk = g.folk.filter((w) => C.roleOf(w) !== 'ringer'); await g.run(2); g.pol.force('lord'); g.raid = { on: false }; await g.run(2); assert.equal(g.bells.length, 0); g.raid = null; await g.run(1);
  const w = g.pol.workers, s = w.soulsOf(K), r = () => _politicsForTests().solo.rec[K]; r().st = { wood: 0, fruit: 40, ore: 0 }; r().s = 20;
  ['ringer', 'trainer', 'thief', 'messenger', 'guard', 'fisher'].forEach((j, i) => w.assign(K, s[i], j)); g.raid = { on: false }; await g.run(2); assert.equal(g.bells.length, 1); g.raid = null;
  assert.ok(w.helps(K, false, 0) >= 3 && w.helps(K, true, 0) === 0 && w.horseSaves(K) > 0); await g.days(3); assert.ok(r().hr > 0 && r().hr <= 0.1, String(r().hr)); assert.ok(r().g > 0);
  for (const id of [0, 1, 2, 3, 4, 5]) whole(w.view(K, s[id].id));
});
