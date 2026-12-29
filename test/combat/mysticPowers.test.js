// MYSTIC-POWERS (Daggerfall Ultimate): the eleven arts of the palm, the tether, light, earth, time and the air.
import '../modsOff.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPlayerDoor } from '../../src/systems/playerDoor.js';
import { executeMeridianTouch, computeMeridianProfile, acupointById } from '../../src/combat/mysticArts.js';
import { MYSTIC_POWERS, POWER, stepPowers, resetPowers, wingsUp, wardUp, wardTakes, powersShown, powerIsSelf } from '../../src/combat/mysticPowers.js';
import { vanishedFrom } from '../../src/combat/bunnyfall/kits/vanish.js';
import { guardArrow } from '../../src/combat/activeBlock.js';
import { combatSimScale, focusTime, resetCombatFeel, stepCombatTime } from '../../src/combat/combatFeel.js';

const foeAt = (z, x = 0, over = {}) => ({ ai: { feet: [x, 0, z], isHostile: true, makeEnemyHostileToAttacker() { this.isHostile = true; } }, entity: { health: 100, maxHealth: 100, level: 5, name: 'Foe' }, ...over });
function game(foes = [foeAt(6)]) {
  resetPowers();
  const me = { isPlayer: true, level: 10, health: 40, maxHealth: 100, magicka: 100, maxMagicka: 200, fatigue: 6400, maxFatigue: 6400, stats: { strength: 60, intelligence: 60, luck: 50, endurance: 50 }, skills: {} };
  const g = { me, foes, hits: [], launches: [], feet: [0, 0, 0] };
  g.motor = { grounded: true, velY: 0, pos: g.feet, techniqueLaunch: (d, a, u) => { if (g.stuck) return false; g.launches.push([d, a, u]); g.motor.grounded = false; g.motor.velY = u; return true; } };
  g.door = { feet: () => g.feet, foes: () => foes, hurtFoe: (f, n) => { g.hits.push([f, n]); f.entity.health -= n; if (f.entity.health <= 0) f.dead = true; }, fx() {}, isPuppet: (f) => !!f.puppet };
  setPlayerDoor(/** @type {any} */ (g.door));
  g.use = (id, { foe = foes[0], pitch = 0, unaware = () => false } = {}) => executeMeridianTouch({ entity: me, target: foe ? { foe, name: 'Foe', feet: foe.ai.feet, pos: foe.ai.feet } : { kind: 'self', foe: null }, acupointId: id, door: g.door, playerFeet: g.feet, foes, motor: g.motor, yaw: 0, pitch, unaware });
  g.run = (s) => { for (let i = 0; i < Math.round(s / 0.05); i++) stepPowers(0.05, { me: g.feet, motor: g.motor, yaw: 0, foes: foes.filter((f) => !f.dead), hurt: g.door.hurtFoe }); };
  return g;
}

test('POWERS: eleven, each with its words, a wait and a price that grows cheaper with skill; damage grows with level', () => {
  assert.equal(MYSTIC_POWERS.length, 11);
  const g = game();
  for (const p of MYSTIC_POWERS) { const x = computeMeridianProfile(g.me, p.id, g.foes[0]); assert.equal(acupointById(p.id).id, p.id); assert.ok(p.name && p.tag && p.desc); assert.ok(x.cooldown > 0 && x.magickaCost + x.fatigueCost > 0, p.id); }
  assert.ok(computeMeridianProfile({ ...g.me, level: 30 }, 'stab', null).damage > computeMeridianProfile({ ...g.me, level: 3 }, 'stab', null).damage * 2);
});
test('POWERS: Force Palm strikes and throws; looking down or in the air it lifts, three times before landing', () => {
  const g = game([foeAt(6), foeAt(7, 1), foeAt(30)]);
  assert.ok(g.use('force-palm').ok); assert.equal(g.hits.length, 2); assert.ok(g.foes[0].ai.knockbackSpeed > 0);
  for (let i = 0; i < 3; i++) assert.ok(g.use('force-palm', { foe: null, pitch: -1 }).ok);
  assert.equal(g.launches.length, 3); const mp = g.me.magicka;
  assert.equal(g.use('force-palm', { foe: null, pitch: -1 }).ok, false); assert.equal(g.me.magicka, mp, 'a refused lift costs nothing');
  g.motor.grounded = true; g.run(0.1); assert.ok(g.use('force-palm', { foe: null, pitch: -1 }).ok);
  assert.equal(powerIsSelf('force-palm', { pitch: 0, motor: { grounded: true } }), false);
});
test('POWERS: Healing Palm mends the player\'s own and the player, never a foe', () => {
  const ally = foeAt(3, 0, { entity: { health: 20, maxHealth: 100, team: 'PlayerAlly', mobileTeam: 'PlayerAlly', name: 'Ally' } }), foe = foeAt(3, 1); foe.entity.health = 20;
  ally.allied = true;
  const g = game([foe, ally]); assert.ok(g.use('healing-palm', { foe: null }).ok);
  assert.equal(g.me.health, 55); assert.equal(foe.entity.health, 20); assert.equal(ally.entity.health, 60);
});
test('POWERS: Axiom Force drags a foe in and slams it; a boss is struck where it stands', () => {
  const g = game([foeAt(8), foeAt(1.5, 1)]); assert.ok(g.use('axiom-force').ok); assert.equal(g.hits.length, 0);
  g.run(0.2); assert.ok(g.foes[0].ai.knockbackDir[2] < 0, 'toward the player'); g.foes[0].ai.feet[2] = 2; g.run(0.1);
  assert.equal(g.hits.length, 2);
  const b = game([foeAt(8, 0, { elite: true })]); b.use('axiom-force'); assert.equal(b.hits.length, 1); assert.equal(powersShown(), null);
});
test('POWERS: Ambush leaps to a foe; the unaware is slain, the wary struck; a leap refused costs nothing', () => {
  const g = game([foeAt(10)]); assert.ok(g.use('ambush', { unaware: () => true }).ok); assert.equal(g.launches.length, 1);
  g.feet[2] = 8.5; g.run(0.7); assert.ok(g.foes[0].dead);
  const w = game([foeAt(10)]); w.use('ambush'); w.feet[2] = 8.5; w.run(0.7); assert.equal(w.hits.length, 1); assert.ok(!w.foes[0].dead);
  const s = game([foeAt(10)]); s.stuck = true; const mp = s.me.magicka; assert.equal(s.use('ambush').ok, false); assert.equal(s.me.magicka, mp);
});
test('POWERS: Blinding Flash blinds those before the player, not behind or far; it hurts nobody', () => {
  const g = game([foeAt(6), foeAt(-6), foeAt(40)]); g.use('blinding-flash', { foe: null });
  assert.deepEqual(g.foes.map((f) => vanishedFrom(f.ai)), [true, false, false]); assert.equal(g.hits.length, 0);
});
test('POWERS: Nature\'s Snare takes arrows and spells for its while and sends them back', () => {
  const g = game([foeAt(12)]); assert.equal(wardTakes({ foe: g.foes[0], door: g.door }), false);
  g.use('natures-snare', { foe: null }); assert.ok(wardUp());
  assert.equal(guardArrow(9, { from: g.foes[0].ai.feet, playerPos: g.feet, playerYaw: 0, playerEntity: g.me }), 0); assert.deepEqual(g.hits[0], [g.foes[0], 9]);
  assert.ok(wardTakes({ foe: g.foes[0], door: g.door })); assert.equal(g.hits.length, 2);
  g.run(POWER.wardS + 0.1); assert.equal(wardUp(), false);
  for (const f of ['hostMagic', 'dungeonContext']) assert.match(readFileSync(new URL(`../../src/scenes/${f}.js`, import.meta.url), 'utf8'), /wardUp\(\) && wardTakes\(/, f);
});
test('POWERS: Nature\'s Grasp flies to where the foe is then, and strikes those round it', () => {
  const g = game([foeAt(12), foeAt(13, 1), foeAt(25)]); g.use('natures-grasp'); assert.ok(powersShown()?.stone); g.foes[0].ai.feet[0] = 2; g.run(1.3);
  assert.equal(g.hits.length, 2); assert.ok(g.hits[0][1] > g.hits[1][1]); assert.equal(powersShown(), null);
});
test('POWERS: Stab needs to be close, bleeds and holds; Focus slows the world for a while and gives magicka', () => {
  const g = game([foeAt(8)]); const mp = g.me.magicka; assert.equal(g.use('stab').ok, false); assert.equal(g.me.magicka, mp);
  g.foes[0].ai.feet[2] = 2; assert.ok(g.use('stab').ok); assert.equal(g.hits.length, 1); assert.ok(g.foes[0].ai.staggerUntil > 0);
  resetCombatFeel(); const was = g.me.magicka; const r = g.use('focus', { foe: null }); assert.ok(r.ok && r.slowed); assert.equal(g.me.magicka, was + 30); assert.equal(combatSimScale(), POWER.focusScale);
  for (let i = 0; i < 60; i++) stepCombatTime(0.1); assert.equal(combatSimScale(), 1); assert.equal(focusTime(0, 0.5), false);
});
test('POWERS: Explosive Leap throws foes off and the player up; Crow Wings open at the top, steer, and fold on the ground or again', () => {
  const g = game([foeAt(2), foeAt(20)]); assert.ok(g.use('explosive-leap', { foe: null }).ok); assert.equal(g.hits.length, 1); assert.ok(g.launches[0][2] >= 12);
  assert.ok(g.use('crow-wings', { foe: null }).ok); assert.equal(g.launches.length, 1, 'already in the air'); assert.equal(wingsUp(), false, 'not on the way up');
  g.motor.velY = -1; g.run(0.1); assert.ok(wingsUp()); assert.equal(g.motor._airVelZ, POWER.wingSpeed);
  const mp = g.me.magicka; g.use('crow-wings', { foe: null }); assert.equal(wingsUp(), false); assert.equal(g.me.magicka, mp, 'folding is free');
  g.use('crow-wings', { foe: null }); g.motor.velY = -1; g.run(0.1); assert.ok(wingsUp());
  g.me.magicka = 0; g.me.fatigue = 0;
  assert.ok(g.use('crow-wings', { foe: null }).ok, 'folding active Crow Wings works even at 0 MP and 0 Fatigue');
  assert.equal(wingsUp(), false);
  g.me.magicka = 100; g.me.fatigue = 6400;
  g.use('crow-wings', { foe: null }); g.motor.velY = -1; g.run(0.1); g.motor.grounded = true; g.run(0.1); assert.equal(wingsUp(), false);
});
