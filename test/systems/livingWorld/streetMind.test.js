import test from 'node:test';
import assert from 'node:assert/strict';
import { createStreetMind, eavesOf, isBrave, behind, MIND } from '../../../src/systems/livingWorld/streetMind.js';

const rig = (n = 6) => {
  const g = { rain: '', armed: false, won: 0, bodies: [], fighters: 0, rallied: [], liked: 0, gifts: 0, dangers: [] };
  const town = { _lastPlayer: [0, 0, 0], _realNow: 0, _now: 5000, _inStir: new Map(), o: { dangers: () => g.dangers }, places: { doors: new Map([[1, { x: 10, z: 0, yaw: 0 }]]) }, entryOf: () => ({ e: { kind: 'spot' } }) };
  town.pool = Array.from({ length: n }, (_, i) => ({ active: true, visible: true, res: { id: `r${i}` }, person: { pos: [4 + i, 0, 6], moving: false } }));
  const m = createStreetMind({ on: () => true, weather: () => g.rain, armed: () => g.armed, yaw: () => 0, title: () => 'Tam', won: () => g.won, bodies: () => g.bodies, fighters: () => g.fighters, rally: (r) => { g.rallied.push(r.res.id); g.fighters++; return true; }, liked: () => g.liked, gift: () => { g.gifts++; return 'an apple'; }, rnd: () => 0.3 });
  g.step = (s = 1) => { let w = []; for (let i = 0; i < s * 10; i++) { town._realNow += 0.1; w = town.pool.map((r) => m.will(r, town, 0.1)); } return w; }; g.town = town; g.m = m; g.words = () => m.lines(town).map((l) => l.text).join('|');
  return g;
};
test('RAIN sends those standing about to the nearest wall, and dry weather gives them back to their day', () => {
  const g = rig(); assert.ok(g.step().every((w) => w === null)); g.rain = 'rain'; const w = g.step(); assert.ok(w.every((x) => x && Math.hypot(x.x - 10, x.z) < 3.5)); assert.ok(w[0].z > 0, 'outside the door'); g.rain = 'sunny'; assert.ok(g.step().every((x) => x === null));
  assert.equal(eavesOf([{ x: 200, z: 0 }], 0, 0, 1), null, 'no wall near'); g.town.entryOf = () => ({ e: { kind: 'walk' } }); g.rain = 'thunder'; assert.ok(g.step().every((x) => x === null), 'one on their way goes on');
});
test('A FIGHT: a foe behind the player is shouted, the brave come, three at most, each once', () => {
  const g = rig(40); g.dangers = [[0, -8]]; assert.ok(behind([0, 0], 0, [0, -8])); g.step(); assert.match(g.words(), /[Bb]ehind you|Turn round|Look out/); assert.ok(g.rallied.length > 0 && g.rallied.length <= MIND.most); g.fighters = 0; g.step(2); assert.equal(new Set(g.rallied).size, g.rallied.length); assert.ok(g.rallied.every((id) => isBrave({ id }))); assert.equal(isBrave({ id: 'x', cls: 144, guard: true }), false);
});
test('SAVED: once the foe is down by the player\'s hand they gather round and give thanks', () => {
  const g = rig(8); g.dangers = [[3, 3]]; g.step(3); g.won = 1; g.dangers = [[400, 0]]; g.town.pool.forEach((r) => { r.flee = {}; }); const w = g.step(3).filter(Boolean); assert.equal(w.length, MIND.crowd); assert.ok(w.every((x) => Math.abs(Math.hypot(x.x, x.z) - MIND.ring) < 0.01)); g.town.pool.forEach((r) => { r.person.pos = [2, 0, 2]; }); g.step(1); assert.ok(g.words().length > 5); g.step(MIND.cheer + 2); assert.ok(g.step().every((x) => x === null));
  const k = rig(8); k.dangers = [[3, 3]]; k.step(3); k.dangers = []; assert.ok(k.step(3).every((x) => x === null), 'nobody thanks one who did nothing');
});
test('THE FALLEN are gathered round, once; a drawn blade is given room; one who is liked is brought something once a day', () => {
  const g = rig(); g.bodies = [[5, 5, 'Berich Ash']]; const w = g.step(1).filter(Boolean); assert.equal(w.length, MIND.mourners); g.step(MIND.mourn + 1); assert.ok(g.step().every((x) => x === null));
  const a = rig(2); a.town.pool[0].person.pos = [2, 0, 2]; a.armed = true; const b = a.step(); assert.ok(b[0] && Math.hypot(b[0].x, b[0].z) > MIND.wary); assert.equal(b[1], null); a.liked = 60; assert.equal(a.step()[0], null, 'a friend\'s blade frightens nobody');
  const c = rig(1); c.liked = 60; assert.ok(c.step()[0]); c.town.pool[0].person.pos = [1, 0, 1]; c.step(); assert.equal(c.gifts, 1); assert.match(c.words(), /an apple/); c.step(30); c.town.pool[0].person.pos = [5, 0, 5]; c.step(5); assert.equal(c.gifts, 1); c.town._now += 1440; c.step(1); c.town.pool[0].person.pos = [1, 0, 1]; c.step(1); assert.equal(c.gifts, 2);
});
