// AIR COMBAT and THE TOOL ROW: Flurry Rush, Bullet Time, Shield Jump and Bounce, orbiting arrows, the glider, and the belt the arrows bring up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as A from '../../src/combat/airCombat.js';
import { combatSimScale, focusNow, resetCombatFeel, stepCombatTime } from '../../src/combat/combatFeel.js';
import { glide, gliding, foldGlider, resetPowers, stepPowers, wingsUp } from '../../src/combat/mysticPowers.js';
import { bendShaft, fusedShaft } from '../../src/systems/dwemer/dwemerFuse.js';
import { setPlayerDoor } from '../../src/systems/playerDoor.js';
import * as L from '../../src/systems/dwemer/dwemerLaw.js';
import { TOOLS, createToolBelt } from '../../src/systems/tools/toolBelt.js';

const body = (o = {}) => ({ pos: [0, 0, 0], grounded: true, velY: 0, _pushX: 0, _pushZ: 0, launched: [], techniqueLaunch(d, a, u) { this.launched.push(u); this.velY = u; this.grounded = false; return true; }, ...o });
const foe = (x, z) => ({ ai: { feet: [x, 0, z], isHostile: true, height: 1.8, radius: 0.4 }, entity: { health: 50 } });
const start = () => { A.resetAir(); resetCombatFeel(); resetPowers(); };

test('FLURRY RUSH: a perfect dodge slows the world, not the hands, and the first blow closes in', () => {
  start();
  const f = foe(0, 5), m = body();
  assert.ok(A.perfectDodge(f));
  assert.ok(Math.abs(combatSimScale() - A.AIR.flurryScale) < 1e-6);
  assert.ok(Math.abs(combatSimScale() * A.handsRate() - A.AIR.flurryHands) < 1e-6);
  A.stepAir({ dt: 0.03, motor: m }); assert.equal(m._pushZ, 0);
  A.stepAir({ dt: 0.03, motor: m, striking: true }); assert.equal(m._pushZ, A.AIR.dash);
  m.pos[2] = 3.5; A.stepAir({ dt: 0.03, motor: m, striking: true }); assert.equal(m._pushZ, 0);
  for (let i = 0; i < 100; i++) { stepCombatTime(0.03); A.stepAir({ dt: 0.03, motor: m }); }
  assert.equal(A.flurryLeft(), 0); assert.equal(focusNow(), 1); assert.equal(A.handsRate(), 1);
});

test('BULLET TIME: a bow held high in the air; not on the ground, off a step, spent, or for ever', () => {
  start();
  const m = body(); let tired = 0; const tire = (n) => { tired += n; };
  A.stepAir({ dt: 0.03, motor: m, bow: true, high: 0 }); assert.ok(!A.inBulletTime());
  m.grounded = false; m.velY = -6;
  A.stepAir({ dt: 0.03, motor: m, bow: true, high: 0.6 }); assert.ok(!A.inBulletTime());
  A.stepAir({ dt: 0.03, motor: m, bow: true, high: 3, tired: true }); assert.ok(!A.inBulletTime());
  A.stepAir({ dt: 0.03, motor: m, bow: true, high: 3, tire }); assert.ok(A.inBulletTime());
  assert.equal(m.velY, A.AIR.bulletFall); assert.ok(tired > 0); assert.ok(combatSimScale() < 0.4); assert.ok(Math.abs(combatSimScale() * A.handsRate() - 1) < 1e-6);
  for (let i = 0; i < 260; i++) A.stepAir({ dt: 0.03, motor: m, bow: true, high: 3 });
  assert.ok(!A.inBulletTime(), 'it runs out');
  m.grounded = true; A.stepAir({ dt: 0.03, motor: m }); m.grounded = false; A.stepAir({ dt: 0.03, motor: m, bow: true, high: 3 }); assert.ok(A.inBulletTime(), 'and is back after the ground');
});

test('SHIELD JUMP and SHIELD BOUNCE', () => {
  start();
  const m = body(), up = { dt: 0.03, motor: m, blocking: true, shield: true };
  A.stepAir(up); m.grounded = false; m.velY = 4.4; A.stepAir({ ...up, high: 0.2 });
  assert.deepEqual(m.launched, [A.AIR.jump]);
  A.guardMet(); A.stepAir({ ...up, high: 2 }); assert.deepEqual(m.launched, [A.AIR.jump, A.AIR.bounce]);
  A.stepAir({ ...up, high: 2 }); assert.equal(m.launched.length, 2);
  start(); const n = body(); A.stepAir({ ...up, motor: n, shield: false }); n.grounded = false; n.velY = 4.4; A.stepAir({ ...up, motor: n, shield: false }); assert.equal(n.launched.length, 0);
  A.guardMet(); A.stepAir({ ...up, motor: n, shield: true, high: 0.3 }); assert.equal(n.launched.length, 0, 'not on the ground');
});

test('ORBITING: an arrow with an eye loosed in the air goes round its mark, then in, half as hard again', () => {
  start(); L._resetDwemerForTests();
  const f = foe(0, 14); setPlayerDoor({ foes: () => [f], feet: () => [0, 0, 0], hurtFoe() {}, isPuppet: () => false });
  L.dwemer().arrows = { id: 'eye', n: 5 };
  assert.ok(!fusedShaft({}).dwHead.orbit, 'from the ground it only seeks');
  A.stepAir({ dt: 0.03, motor: body({ grounded: false }), high: 4 });
  const m = { pos: [0, 4, 0], dir: [1, 0, 0], age: 0, ...fusedShaft({}) };
  assert.ok(m.dwHead.orbit > 0);
  let turns = 0, was = null, hit = false;
  for (let i = 0; i < 400 && !hit; i++) {
    m.age += 1 / 30; bendShaft(m, 1 / 30);
    for (let k = 0; k < 3; k++) m.pos[k] += m.dir[k] * 33.75 * (m.speedScale ?? 1) / 30;
    const a = Math.atan2(m.pos[0] - 0, m.pos[2] - 14), d = Math.hypot(m.pos[0], m.pos[2] - 14);
    if (m.dwHead.orbiting) { if (was !== null) turns += Math.abs(Math.atan2(Math.sin(a - was), Math.cos(a - was))); was = a; assert.ok(d < 6, `ring ${d}`); }
    hit = d < 0.9 && m.pos[1] > 0 && m.pos[1] < 2 && !m.dwHead.orbiting;
  }
  assert.ok(turns > Math.PI * 1.5, `round ${turns}`); assert.ok(hit, 'and in'); assert.equal(m.dwHead.mul, 1.5);
  setPlayerDoor(null);
});

test('THE GLIDER opens in the air alone, holds until the ground, and folds', () => {
  start();
  const m = body(); assert.equal(glide(m), null);
  m.grounded = false; m.velY = -3; assert.equal(glide(m), true); assert.ok(wingsUp() && gliding());
  for (let i = 0; i < 900; i++) stepPowers(0.1, { motor: m, yaw: 0 });
  assert.ok(gliding(), 'for as long as the fall lasts'); assert.ok(m._airVelZ > 1);
  assert.equal(glide(m), false); assert.ok(!wingsUp());
  glide(m); m.grounded = true; stepPowers(0.1, { motor: m, yaw: 0 }); assert.ok(!gliding());
  m.grounded = false; glide(m); foldGlider(); assert.ok(!wingsUp());
});

test('THE TOOL BELT: what is owned, its badges, and what each tool does', () => {
  L._resetDwemerForTests();
  let arts = false;
  const did = [], desk = { open: false, press: (x) => did.push(x), wait: (id) => (id === 'recall' ? 4.2 : 0), fusable: () => 7, holding: () => false };
  const belt = createToolBelt({ desk: () => desk, grapple: () => did.push('hook'), grappleWait: () => 0, glide: () => 'jump', gliding: () => false, art: (id) => did.push(`art:${id}`), artWait: (id) => (id === 'crow-wings' ? 3.1 : 0), arts: () => arts, wings: () => false });
  belt.pick(0); assert.deepEqual(belt.view().tools.filter((x) => x.own).map((x) => x.id), ['grapple', 'glider']);
  belt.pick(TOOLS.indexOf('crow-wings')); assert.match(belt.use(), /switched off/); arts = true; assert.equal(belt.view().tools.find((x) => x.id === 'crow-wings').text, '4s'); belt.use(); assert.equal(did.pop(), 'art:crow-wings'); belt.pick(0);
  belt.use(); assert.deepEqual(did, ['hook']); belt.step(1); assert.equal(belt.use(), 'jump');
  belt.pick(TOOLS.indexOf('fuse')); assert.match(belt.use(), /Not yours/); assert.equal(did.length, 1);
  L.giveAll();
  assert.ok(belt.view().tools.every((x) => x.own)); assert.equal(belt.view().tools.find((x) => x.id === 'recall').text, '5s'); assert.equal(belt.view().tools.find((x) => x.id === 'fuse').text, '7');
  belt.use(); assert.ok(desk.open); assert.equal(did.at(-1), 'page:fuse');
  belt.pick(TOOLS.indexOf('ultrahand')); desk.open = false; belt.use(); assert.equal(did.at(-1), 'grab');
  belt.pick(0); belt.step(-1); assert.equal(belt.at, TOOLS.length - 1);
});

test('they are wired where they belong', () => {
  const src = (f) => readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8');
  assert.match(src('src/scenes/hostCombat.js'), /perfectDodge\(f\)/); assert.match(src('src/combat/activeBlock.js'), /guardMet\(\)/);
  assert.match(src('src/combat/weapon/weaponRig.js'), /combatSimScale\(\) \* handsRate\(\)/); assert.match(src('android/web/android.js'), /__dffTools\.open\(\)/);
});
