// THE THREE AKAVIRI ARTS (Daggerfall Ultimate): Tai Chi on a crowd, Meridian Touch's three points, Celestial Seize's weapon thrown back, and the long hand.
import '../modsOff.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPlayerDoor } from '../../src/systems/playerDoor.js';
import { executeMeridianTouch, executeCelestialSeize, seizeQi } from '../../src/combat/mysticArts.js';
import { stepWhirl, TAI_CHI } from '../../src/combat/mysticForms.js';
import { pickActivatableHit } from '../../src/player/activate.js';
import { reachOut, pressFar, takeFarPress, farPressing, farSeen, statueHolds, _resetMysticReach } from '../../src/combat/mysticReach.js';
import { _setPostureWorldForTests, foePosture } from '../../src/combat/posture.js';
import { equipTableOf, EQUIP_SLOTS } from '../../src/systems/equip.js';

const foeAt = (x, z, over = {}) => ({ ai: { feet: [x, 0, z], isHostile: true, makeEnemyHostileToAttacker() { this.isHostile = true; } }, entity: { health: 100, maxHealth: 100, level: 5, name: 'Foe', items: [], activeEffects: [] }, ...over });
const player = () => ({ isPlayer: true, level: 10, health: 90, maxHealth: 100, magicka: 100, maxMagicka: 200, fatigue: 9000, stats: { strength: 60, intelligence: 60, luck: 50, agility: 50 }, skills: [], items: [] });
const doorOf = (foes, hits) => { const d = { feet: () => [0, 0, 0], foes: () => foes, hurtFoe: (f, n) => { hits.push([f, n]); f.entity.health -= n; }, fx() {} }; setPlayerDoor(/** @type {any} */ (d)); return d; };

test('TAI CHI: nobody aimed at; those before the player come in and fly off, never one behind, past a wall or too far', () => {
  const near = foeAt(0, 7), wide = foeAt(3, 6), back = foeAt(0, -4), far = foeAt(0, 30), hid = foeAt(-2, 8), calm = foeAt(1, 5), hits = [];
  calm.ai.isHostile = false;
  const foes = [near, wide, back, far, hid, calm], door = doorOf(foes, hits);
  const r = executeMeridianTouch({ entity: player(), target: null, acupointId: 'tai-chi', door, playerFeet: [0, 0, 0], foes, yaw: 0, clear: (a, b) => b !== hid.ai.feet });
  assert.ok(r.ok); assert.equal(r.struck, 2); assert.deepEqual(new Set(r.whirl.foes), new Set([near, wide]));
  const o = { me: [0, 0, 0], hurt: door.hurtFoe, wall: (at) => at === near.ai.feet && at[2] > 10 };
  assert.ok(stepWhirl(r.whirl, 0.05, o)); assert.ok(near.ai.knockbackDir[2] < -0.9, 'drawn in'); assert.equal(hits.length, 0);
  near.ai.feet[2] = 2; wide.ai.feet[0] = 0.5; wide.ai.feet[2] = 2;
  assert.ok(stepWhirl(r.whirl, 0.05, o)); assert.equal(hits.length, 2); assert.ok(near.ai.knockbackDir[2] > 0.9 && wide.ai.knockbackDir[2] > 0.9, 'hurled away');
  const was = near.ai.staggerUntil; near.ai.feet[2] = 12;
  stepWhirl(r.whirl, 0.05, o); assert.equal(hits.length, 3, 'the wall hurts too'); assert.ok(near.ai.staggerUntil >= was + TAI_CHI.wallS - TAI_CHI.stagger - 0.1); assert.equal(near.ai.knockbackSpeed, 0);
  let n = 0; while (stepWhirl(r.whirl, 0.05, o) && n++ < 100); assert.ok(n < 40); assert.equal(hits.length, 3);
  assert.ok(executeMeridianTouch({ entity: player(), target: null, acupointId: 'tai-chi', door, playerFeet: [0, 0, 0], foes: [] }).ok, 'the air alone is no refusal');
});

test('MERIDIAN TOUCH: every point takes Qi, the laughing one the most', () => {
  _setPostureWorldForTests(() => true);
  try {
    const left = (id) => { const f = foeAt(0, 5), hits = []; const r = executeMeridianTouch({ entity: player(), target: { foe: f, name: 'Foe', feet: f.ai.feet, pos: f.ai.feet }, acupointId: id, door: doorOf([f], hits), playerFeet: [0, 0, 0], roll: () => 0.99 }); assert.ok(r.ok); return foePosture(f.entity); };
    const [hold, laugh, itch] = ['immobilize', 'calm-seal', 'vital-break'].map(left);
    assert.ok(hold > 0 && itch > hold && laugh > itch, `${hold} ${itch} ${laugh}`);
  } finally { _setPostureWorldForTests(null); }
});

test('CELESTIAL SEIZE: the weapon flies before it strikes, heavier the harder on its Qi, and lies at its owner\'s feet after', () => {
  const f = foeAt(0, 5), hits = [], sword = { group: 'Weapons', templateIndex: 118, name: 'Sword', weightInKg: 5, equipSlot: EQUIP_SLOTS.RightHand }, piles = [];
  f.entity.items = [sword]; equipTableOf(f.entity)[EQUIP_SLOTS.RightHand] = sword;
  const r = executeCelestialSeize({ entity: player(), target: { kind: 'disarm', foe: f, name: 'Foe', feet: f.ai.feet }, door: doorOf([f], hits), lootPool: { dropPile: (i) => { piles.push(i); return {}; } }, roll: () => 0, flies: true });
  assert.equal(r.outcome, 'disarmed'); assert.equal(hits.length, 0); assert.equal(piles.length, 0); assert.equal(f.entity.items.length, 0);
  r.flight.drop(); r.flight.strike(); assert.equal(hits.length, 1); assert.deepEqual(piles, [[sword]]);
  assert.ok(seizeQi({ weightInKg: 0.5 }) < seizeQi({ weightInKg: 9 }));
});

test('THE LONG HAND: a chest and a lever answer from afar while their art is out, a door never, and nothing once it is gone', async () => {
  _resetMysticReach();
  const box = (z) => ({ min: [-1, 0, z], max: [1, 3, z + 1] }), wall = { raycast: () => Infinity, raycastHit: () => ({ dist: Infinity, key: null }) }, look = (t) => pickActivatableHit([0, 1.5, 0], [0, 0, 1], [t], /** @type {any} */ (wall));
  const chest = { key: 'loot:3', aabb: box(12), distance: 76, reach: 3.2 }, lever = { key: 'act:0:9', aabb: box(9), distance: 3.2 }, door = { key: 'act:0:4', aabb: box(9), distance: 76, reach: 3.2, door: true };
  assert.equal(look(chest).reach, 3.2); assert.equal(look(lever), null);
  reachOut('seize', 18); assert.ok(look(chest).reach >= 12); assert.equal(farSeen()?.key, 'loot:3'); assert.equal(look(lever), null);
  reachOut('touch', 14); assert.ok(look(lever).reach >= 9); assert.equal(look(door).reach, 3.2); assert.equal(look(chest).reach, 3.2);
  pressFar('seize', 18); assert.ok(farPressing()); assert.equal(farSeen(), null); assert.ok(takeFarPress()); assert.equal(takeFarPress(), false);
  await new Promise((r) => setTimeout(r, 1100)); assert.equal(look(chest).reach, 3.2); assert.equal(farPressing(), false);
  const held = new Set(); for (let i = 0; i < 60; i++) held.add(statueHolds('a', [i, 0, 0])); assert.equal(held.size, 3); assert.equal(statueHolds('a', [5, 0, 1]), statueHolds('a', [5, 0, 1]));
});

test('the hosts hear the press, and hand over the street and the statues', () => {
  const read = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');
  assert.match(read('scenes/world.js'), /takeFarPress\(\) && !_tapArmed/); assert.match(read('scenes/world.js'), /setMysticStreet\(\{/);
  for (const p of ['scenes/dungeonContext.js', 'scenes/interiorContext.js']) { assert.match(read(p), /addMysticPlace\(\{/); assert.match(read(p), /isStatueFlat\(/); }
});
test('MERIDIAN TOUCH: the freeze and the silence land on the foe\'s own body, through the host\'s spell door', () => {
  for (const [id, key] of [['immobilize', 'Paralyze'], ['calm-seal', 'Silence']]) {
    const f = foeAt(0, 5), cast = [], door = { ...doorOf([f], []), castOnFoe: (e, b) => cast.push([e, b.effects[0].key]) };
    executeMeridianTouch({ entity: player(), target: { foe: f, name: 'Foe', feet: f.ai.feet, pos: f.ai.feet }, acupointId: id, door, playerFeet: [0, 0, 0], roll: () => 0 });
    assert.equal(cast[0][0], f.entity); assert.equal(cast[0][1], key);
  }
});
