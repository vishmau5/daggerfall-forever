// BODY-WEIGHT (Daggerfall Ultimate, src/combat/bodyWeight.js): a foe rocks, reels, goes down, gets up and dies by the
// weight of the blow - and never a boss, a flyer, a player, a friend's foe or a public server's.
import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage ??= { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), clear: () => store.clear(), key: () => null, length: 0 };
const { BODY, blowAgainst, bodyStruck, cutLanded, fatalBlow, flowTempo, isDown, momentumOf, poseAt, poseBody, rockWay, stepBodyWeight } = await import('../../src/combat/bodyWeight.js');
const { DEATHS, deathPose, DEATH_FALL } = await import('../../src/combat/bunnyfall/deathFall.js');
const { setTacticsClock } = await import('../../src/ai/tacticsClock.js');
const { setPref } = await import('../../src/systems/uiPrefs.js');
const { setPlayerDoor } = await import('../../src/systems/playerDoor.js');
const { WEAPONS } = await import('../../src/characters/weapons.js');
let now = 100, puppet = false;
beforeEach(() => { now += 100; puppet = false; setTacticsClock(() => now); setPlayerDoor({ feet: () => [0, 0, 0], isPuppet: () => puppet, foes: () => [] }); setPref('bodyWeight', true); stepBodyWeight(null, 0); });
afterEach(() => { setTacticsClock(null); setPlayerDoor(null); });
const hammer = { templateIndex: WEAPONS.Warhammer }, dagger = { templateIndex: WEAPONS.Dagger };
const foe = (o = {}) => ({ entity: { health: 40, maxHealth: 40, stats: { strength: 50 }, ...o.entity }, ai: { feet: [0, 0, 2], staggerUntil: 0 }, attack: { machine: { state: 'StrikeDown', acc: 1 }, _held: true }, mobile: { basics: { behaviour: o.behaviour ?? 'General' } }, batch: { size: { w: 1, h: o.h ?? 2 }, origin: [0, 0, 2] } });
const smash = (f, d = 14) => bodyStruck(f, d, { weapon: hammer, state: 'StrikeDown', heavy: 1 });

test('a light cut rocks it, a hard one staggers, a full hammer blow puts it down', () => {
  const b = (o) => blowAgainst({ max: 40, health: 40, ...o });
  assert.ok(b({ weight: 0.72, damage: 4 }) < BODY.STAGGER);
  const mid = b({ weight: 1, heavy: 1, damage: 9 }); assert.ok(mid >= BODY.STAGGER && mid < BODY.DOWN, String(mid));
  assert.ok(b({ weight: 1.35, heavy: 1, momentum: 1, damage: 14 }) >= BODY.DOWN);
  assert.ok(b({ weight: 1, damage: 9, strength: 100 }) < b({ weight: 1, damage: 9, strength: 20 }), 'the strong stand');
});
test('down: held for the whole of it, its swing dropped, up again at the end, and not twice in a while', () => {
  const f = foe(); smash(f);
  assert.equal(isDown(f), true);
  assert.equal(f.attack.machine.state, 'Idle'); assert.equal(f.attack._held, false);
  const until = f.ai.staggerUntil; assert.ok(Math.abs(until - now - (BODY.FALL_S + BODY.LIE_S + BODY.RISE_S)) < 1e-9);
  now += BODY.FALL_S + 0.1; poseBody(f); assert.ok(f.batch.tip[2] > 1.3, 'flat');
  bodyStruck(f, 3, { weapon: dagger }); assert.equal(f.ai.staggerUntil, until, 'struck lying, it is not held longer');
  now = until + 0.01; assert.equal(isDown(f), false);
  f.batch.origin = [0, 0, 2]; poseBody(f); assert.equal(f.batch.tip, null, 'it stands');
  smash(f); assert.equal(isDown(f), false, 'not at once again');
  now += 12; smash(f); assert.equal(isDown(f), true);
});
test('never down: a boss, a flyer, a swimmer, a giant, a friend\'s foe', () => {
  for (const o of [{ entity: { boss: true } }, { behaviour: 'Flying' }, { behaviour: 'Aquatic' }, { h: 4 }]) { const f = foe(o); smash(f); assert.equal(isDown(f), false, JSON.stringify(o)); }
  puppet = true; const f = foe(); smash(f); assert.equal(isDown(f), false); assert.equal(f.ai.staggerUntil, 0, 'nor held'); poseBody(f); now += 0.05; poseBody(f); assert.ok(f.batch.tip[2] > 0, 'but it rocks');
});
test('off by the switch: the blow and the body are as they were', () => {
  setPref('bodyWeight', false); const f = foe(); assert.equal(smash(f), 14); assert.equal(isDown(f), false); poseBody(f); assert.equal(f.batch.tip, undefined); assert.equal(fatalBlow(f.batch), null);
});
test('running or falling into a blow, not away from it; at most 15% more', () => {
  assert.equal(momentumOf([0, 0, 3], [0, 1]), 0); assert.equal(momentumOf([0, 0, 9], [0, 1]), 1); assert.equal(momentumOf([0, 0, -9], [0, 1]), 0); assert.equal(momentumOf([0, -8, 0], [0, 1]), 1);
  assert.equal(bodyStruck(foe(), 20, { weapon: dagger }), 20, 'standing');
  for (let i = 0; i < 90; i++) stepBodyWeight([0, 0, -20 + i * 0.3], 1 / 30);
  assert.equal(bodyStruck(foe(), 20, { weapon: dagger }), 23);
  for (let i = 0; i < 40; i++) stepBodyWeight([0, 0, i * 900], 1 / 30); assert.equal(bodyStruck(foe(), 20, { weapon: dagger }), 20, 'a journey is no run');
});
test('a cut flows out of the one it ends in, once landed and in time', () => {
  const pw = {}; assert.equal(flowTempo(pw, 'StrikeLeft'), 1); cutLanded(pw, 'StrikeLeft'); flowTempo(pw, 'Idle'); now += 0.4;
  assert.equal(flowTempo(pw, 'StrikeRight'), BODY.FLOW_TEMPO); now += 5; assert.equal(flowTempo(pw, 'StrikeRight'), BODY.FLOW_TEMPO, 'to its end');
  flowTempo(pw, 'Idle'); assert.equal(flowTempo(pw, 'StrikeRight'), 1, 'too late');
});
test('poses begin and end standing, never jump, and a left cut rocks it left', () => {
  for (const k of ['flinch', 'stagger', 'down']) { let was = 0; for (let t = 0; ; t += 0.005) { const p = poseAt(k, t); if (!p) { assert.ok(was < 0.02, k); break; } assert.ok(Math.abs(p.lean - was) < 0.08, `${k} at ${t}`); was = p.lean; } }
  assert.ok(rockWay([0, 1], 'StrikeLeft')[0] * rockWay([0, 1], 'StrikeRight')[0] < 0);
});
test('dying: it kneels, then slumps; a crushing blow drops it; one already lying only goes still', () => {
  const f = foe(); bodyStruck(f, 5, { weapon: dagger }); assert.equal(fatalBlow(f.batch), 'kneel');
  const g = foe(); smash(g); assert.equal(fatalBlow(g.batch), 'drop'); now += 0.5; bodyStruck(g, 5, { weapon: dagger }); assert.equal(fatalBlow(g.batch), 'lying');
  assert.equal(fatalBlow({}), 'kneel', 'an arrow, a spell');
  const knee = deathPose('kneel', 0.4); assert.ok(knee.sink > 0.2 && knee.lean < 0.3);
  const end = deathPose('kneel', DEATHS.kneel); assert.equal(end.sink, 0); assert.ok(Math.abs(end.lean - DEATH_FALL.ANGLE) < 1e-9);
});
