// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENEMY_BASICS } from '../../src/characters/enemy/enemyBasics.js';
import { getTargets } from '../../src/characters/enemy/enemyTargets.js';
import { bagFull, book, prowler, worthOf, CARNIVORES } from '../../src/systems/wildAnimals/huntLaw.js';
import { createWildHunt, HUNT } from '../../src/scenes/wildHuntHost.js';
import { setPref } from '../../src/systems/uiPrefs.js';

const mk = (id, at, more = {}) => { const f = { mobileType: id, dead: false, corpse: false, entity: { health: 20, maxHealth: 20, team: 'Bears', items: [] }, ai: { feet: at, yaw: 0, fleeLeft: 0, isHostile: true, target: null, walkGoal: null, wouldBeSpawned: true, height: 1.8, sightRadius: 60, collider: null, walkTo(p, o) { this.walkGoal = [...p]; this.pace = o?.pace; } }, ...more }; return f; };
function world(o = {}) {
  const foes = [], said = [], shown = [], sold = [], bolted = [], me = { feet: [0, 0, 0], yaw: 0 }; let gold = 100, min = 600;
  const pool = { foes, spawnFoe: async (id, at, so) => { const f = mk(id, [...at]); if (so.allied) f.entity.team = 'PlayerAlly'; foes.push(f); return f; }, removeFoe: (f) => { f.dead = true; const i = foes.indexOf(f); if (i >= 0) foes.splice(i, 1); }, removeCorpse: (f) => { f.corpse = false; f._gone = true; } };
  const d = { pool, rows: ENEMY_BASICS, on: () => true, may: () => true, me: () => me, animals: () => foes.filter((f) => f.mobileType >= 330 && !f.dead), bolt: (f, at) => bolted.push([f, at]), climate: () => 231, level: () => 5, minute: () => min, wet: () => false, ground: () => 0, wild: () => true, town: () => null, inTown: () => null, shop: () => null, clear: () => true,
    sold: (...a) => sold.push(a), player: () => ({}), pay: (n) => (gold >= n ? ((gold -= n), true) : false), give: (i) => said.push(i), meat: () => ({ templateIndex: 538 }), say: (s) => said.push(s), show: (s) => shown.push(s), rnd: () => 0.5, ...o };
  const h = createWildHunt(d); return { h, foes, said, shown, sold, bolted, me, pool, d, run: (s) => { for (let i = 0; i < s * 4; i++) h.frame(HUNT.tick); }, setMin: (n) => { min = n; } };
}
const kill = (f, meat = 4) => { f.dead = true; f.corpse = true; f.entity.items = Array.from({ length: meat }, () => ({ templateIndex: 538 })); };

test('THE HUNT: only its own hunter may take a wild animal for a foe', () => {
  const bear = mk(4, [0, 0, 0]), deer = mk(330, [6, 0, 0]), col = { raycast: () => null, raycastHit: () => ({ dist: Infinity }) }; bear.ai.collider = col; deer.ai.collider = col; deer.ai.isHostile = false; deer.entity.team = 'Vermin';
  assert.equal(getTargets(bear, [bear, deer], [500, 0, 500], { infighting: true, noTargetMode: true }).target, null);
  bear.quarry = deer; assert.equal(getTargets(bear, [bear, deer], [3, 0, 0], { infighting: false }).target, deer, 'before the player beside it');
});
test('THE HUNT: a meat-eater runs its prey down, eats, and leaves the player be only while he keeps off', () => {
  const w = world(), wolf = mk(4, [40, 0, 0]), deer = mk(330, [60, 0, 0]); w.foes.push(wolf, deer);
  w.run(17); assert.equal(wolf.quarry, deer); w.run(0.5); assert.equal(wolf.ai.huntPace, HUNT.chase); assert.equal(wolf.ai.target, deer);
  deer.ai.feet = [46, 0, 0]; w.run(0.5); assert.ok(w.bolted.length > 0);
  deer.ai.feet = [42, 0, 0]; kill(deer, 5); w.run(0.5); assert.equal(wolf.quarry, null); assert.ok(wolf.ai.grazing); assert.equal(deer.entity.items.length, 2);
  w.me.feet = [36, 0, 0]; w.run(0.5); assert.equal(wolf.ai.grazing, false, 'a man too near its dinner');
  assert.ok(CARNIVORES.has(5) && !CARNIVORES.has(0)); assert.equal(prowler(231, 1, ENEMY_BASICS, () => 0), 4); assert.equal(prowler(231, 1, { 4: { level: 9 } }), null);
});
test('THE HUNT: a huntsman shoots, takes the meat and the hide, turns on a foe, and goes home full', async () => {
  const w = world({ town: () => ({ key: '5,5', name: 'Testham', edge: [300, 0, 0], far: 800 }) }); const man = await w.h.ride(true);
  assert.ok(man.huntsman && man.entity.team === 'PlayerAlly' && man.entity.name === 'Huntsman'); man.ai.feet = [50, 0, 0];
  const deer = mk(330, [70, 0, 0]); deer.ai.isHostile = false; w.foes.push(deer); w.run(0.5); assert.equal(man.quarry, deer);
  const orc = mk(7, [60, 0, 5]); w.foes.push(orc); w.run(0.5); assert.equal(man.quarry, orc); assert.match(String(w.said.at(-1) ?? ''), /^$|bow/);
  orc.dead = true; w.run(1); assert.equal(man.quarry, deer); kill(deer, 4); w.run(0.5); assert.equal(man.huntsman.mode, 'gather');
  man.ai.feet = [69, 0, 0]; w.run(4); assert.equal(man.huntsman.bag.meat, 4); assert.equal(man.huntsman.bag.hides.deer, 1); assert.ok(deer._gone);
  man.huntsman.bag.meat = 8; assert.ok(bagFull(man.huntsman.bag)); book.reset(); w.run(0.5); assert.equal(man.huntsman.mode, 'home'); w.run(0.5); assert.ok(man.ai.walkGoal[0] > man.ai.feet[0]);
  man.ai.feet = [120, 0, 0]; w.run(0.5); assert.equal(book.state.road.length, 1); assert.ok(!w.foes.includes(man));
  w.setMin(600 + 400); w.run(0.5); assert.equal(book.state.road.length, 0); assert.deepEqual(w.sold.map((x) => x.slice(0, 2)), [['5,5', 8]]);
});
test('THE HUNT: in a town he walks to the shop, sells for coin, and the shelf has his meat; he sells to the player too', async () => {
  setPref('survival', 'casual'); book.reset(); book.stand('5,5');
  const w = world({ shop: () => ({ at: [20, 0, 0], out: [1, 0, 0], name: 'the general store' }), wild: () => false }), man = await w.h.market({ key: '5,5', name: 'T' }, true);
  assert.equal(man.huntsman.mode, 'shop'); w.h.press(man, 2); const n = man.huntsman.bag.meat; w.shown.at(-1).options[0].action(); assert.equal(man.huntsman.bag.meat, n - 1);
  w.run(0.5); assert.deepEqual(man.ai.walkGoal, [20, 0, 0]); man.ai.feet = [20.5, 0, 0]; const worth = worthOf(man.huntsman.bag); w.run(2.5);
  assert.match(w.said.at(-1), new RegExp(`for ${worth} gold`)); assert.ok(!w.foes.includes(man)); assert.equal(w.sold[0][2], worth); assert.equal(book.state.earned, worth);
  const shelf = []; assert.equal(book.shelve(shelf, 0), n - 1); assert.equal(shelf.length, n - 1); assert.equal(book.shelve(shelf, 0), 0, 'once');
  const s = JSON.parse(JSON.stringify(book.state)); book.reset(); book.load(s); assert.equal(book.state.earned, worth); book.load({ road: [{ k: 5 }, null], sold: { a: null } }); assert.deepEqual(book.state.road, []);
});
