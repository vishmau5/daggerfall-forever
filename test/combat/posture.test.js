// POSTURE (Daggerfall Ultimate): the guard, the deflect, the two bars and the deathblow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPref } from '../../src/systems/uiPrefs.js';
import { setTacticsClock } from '../../src/ai/tacticsClock.js';
import { clearPlayerStagger, playerStaggerLocked } from '../../src/systems/blowEffects.js';
import { stepActiveBlock, resolveIncomingBlock, resetActiveBlock, isPlayerBlocking, postureStrike, guardArrow, drawBlockHud } from '../../src/combat/activeBlock.js';
import * as PO from '../../src/combat/posture.js';

let now = 100;
setTacticsClock(() => now);
PO._setPostureWorldForTests(() => true);
const shield = { isShield: true, templateIndex: 110 };
function game() {
  setPref('postureGuard', true); setPref('activeBlock', true);
  resetActiveBlock(); clearPlayerStagger(); now += 1000;
  const me = { isPlayer: true, health: 100, maxHealth: 100, fatigue: 6400, maxFatigue: 6400, stats: { strength: 50, endurance: 50 } };
  const foe = (hp = 60) => ({ ai: { feet: [0, 0, 1.6], isHostile: true }, entity: { health: hp, maxHealth: hp } });
  const g = { me, foe, f: foe() };
  g.step = (dt, held, attack = false) => { now += dt; return stepActiveBlock(dt, { inputHeld: held, attackHeld: attack, entity: me, shield }); };
  g.run = (s, held) => { for (let i = 0; i < Math.round(s / 0.05); i++) g.step(0.05, held); };
  g.hit = (damage = 20, f = g.f, at = [0, 0, 1.6]) => resolveIncomingBlock({ damage, attackerPos: at, playerPos: [0, 0, 0], playerYaw: 0, foeAi: f.ai, foeEntity: f.entity, playerEntity: me, shield });
  return g;
}

test('POSTURE: a held guard turns the whole blow, asks no fatigue, and fills the bar until it breaks', () => {
  const g = game(); g.run(0.6, true);
  const r = g.hit(30);
  assert.deepEqual([r.outcome, r.damage, g.me.fatigue], ['block', 0, 6400]); assert.ok(PO.myPosture() > 0.1);
  let n = 1; while (isPlayerBlocking() && n < 20) { g.hit(30); n++; }
  assert.ok(n >= 3 && n <= 9, `${n} blows`); assert.ok(playerStaggerLocked()); assert.equal(PO.myPosture(), 0);
});
test('POSTURE: Block pressed just before the blow deflects: no harm, little posture, and the foe\'s bar fills', () => {
  const g = game(); g.step(0.05, true); g.step(0.1, true);
  const r = g.hit(30);
  assert.deepEqual([r.outcome, r.damage], ['parry', 0]); assert.ok(PO.myPosture() < 0.08);
  assert.ok(Math.abs(PO.foePosture(g.f.entity) - PO.POSTURE.foeDeflect) < 1e-9);
  g.run(0.6, true); assert.equal(g.hit(30).outcome, 'block', 'held on, it only guards');
});
test('POSTURE: a tap is enough, and the guard comes down by itself after it', () => {
  const g = game(); g.step(0.03, true); g.step(0.03, false); g.step(0.1, false);
  assert.equal(isPlayerBlocking(), true); assert.equal(g.hit().outcome, 'parry');
  g.run(0.5, false); assert.equal(isPlayerBlocking(), false); assert.equal(g.hit().outcome, 'none');
});
test('POSTURE: pressing in a hurry earns a shorter deflect; a deflect or a breath gives it back', () => {
  const g = game(), w = [];
  for (let i = 0; i < 5; i++) { w.push(PO.deflectWindow()); now += 0.2; }
  assert.deepEqual(w, [0.30, 0.22, 0.15, 0.10, 0.10]);
  PO.deflected(); assert.equal(PO.deflectWindow(), 0.30); now += 1; assert.equal(PO.deflectWindow(), 0.30);
  assert.ok(g);
});
test('POSTURE: three deflects open a common foe; the next blow is the deathblow, on a great one a third of its life', () => {
  const g = game(); let n = 0;
  while (!PO.foeOpen(g.f.entity) && n < 9) { g.run(0.6, false); g.step(0.05, true); g.hit(); n++; }
  assert.equal(n, 3); assert.ok(g.f.ai.staggerUntil > now + 2.5); assert.ok(PO.openFoeNear([0, 0, 0])); assert.ok(!PO.openFoeNear([0, 0, 40]));
  assert.ok(postureStrike(g.f, 4) >= 60); assert.ok(!PO.foeOpen(g.f.entity));
  const big = g.foe(400); while (!PO.foeOpen(big.entity)) PO.pressFoe(big.ai, big.entity, 0.5, () => true);
  const d = postureStrike(big, 10, true); assert.ok(d >= 120 && d < 200, `${d}`);
});
test('POSTURE: a foe nobody strikes closes again; the bars drain, faster with the guard held', () => {
  const g = game(); while (!PO.foeOpen(g.f.entity)) PO.pressFoe(g.f.ai, g.f.entity, 0.5, () => true);
  now += PO.POSTURE.openS + 0.1; assert.ok(!PO.foeOpen(g.f.entity)); assert.ok(PO.foePosture(g.f.entity) <= PO.POSTURE.after); now += 60; assert.equal(PO.foePosture(g.f.entity), 0);
  const left = (held) => { const h = game(); h.run(0.6, true); h.hit(40); const was = PO.myPosture(); h.run(2, held); return was - PO.myPosture(); };
  assert.ok(left(true) > left(false) * 1.5);
});
test('POSTURE: a blow no guard stops lands through it, and can be deflected; from behind neither helps', () => {
  const g = game(); g.f.ai._blowFx = { iron: true }; g.run(0.6, true);
  assert.equal(g.hit(30).handled, false); assert.ok(PO.myPosture() > 0.4);
  g.run(0.8, false); g.step(0.05, true); assert.equal(g.hit(30).outcome, 'parry'); assert.ok(PO.foePosture(g.f.entity) > 0.6);
  g.step(0.05, true); assert.equal(g.hit(30, g.foe(), [0, 0, -1.6]).outcome, 'none');
});
test('POSTURE: arrows stop on the guard; a foe that cannot be thrown open never is; an attack lets a tapped guard down', () => {
  const g = game(); g.run(0.6, true);
  assert.equal(guardArrow(12, { from: [0, 0, 20], playerPos: [0, 0, 0], playerYaw: 0, playerEntity: g.me }), 0);
  assert.equal(guardArrow(12, { from: [0, 0, -20], playerPos: [0, 0, 0], playerYaw: 0, playerEntity: g.me }), 12);
  const boss = g.foe(); for (let i = 0; i < 9; i++) assert.equal(PO.pressFoe(boss.ai, boss.entity, 0.5, () => false), false);
  assert.ok(PO.foePosture(boss.entity) <= 0.9);
  const h = game(); h.step(0.03, true); h.step(0.03, false); const s = h.step(0.03, false, true); assert.equal(s.shoveTriggered, false); assert.equal(s.blocking, false);
});
test('POSTURE: off, or on a public server, the older block stands; the bars draw without a texture', () => {
  const g = game(); const quads = []; g.run(0.6, true); g.hit(30); PO.pressFoe(g.f.ai, g.f.entity, 9, () => true);
  drawBlockHud(/** @type {any} */ ({ drawScreenQuad: (t, r) => { assert.equal(t, null); quads.push({ ...r }); } }), { width: 780, height: 360 }, { entity: g.me });
  assert.ok(quads.length > 8); assert.ok(quads.every((q) => Number.isFinite(q.x + q.y) && q.w > 0 && q.h > 0));
  PO._setPostureWorldForTests(() => false); assert.equal(PO.postureOn(), false); assert.equal(postureStrike(g.f, 5), 5); assert.equal(guardArrow(5, {}), 5);
  PO._setPostureWorldForTests(() => true); setPref('postureGuard', false); assert.equal(PO.postureOn(), false); setPref('postureGuard', true);
  for (const f of ['world', 'worldModes', 'dungeonContext']) assert.match(readFileSync(new URL(`../../src/scenes/${f}.js`, import.meta.url), 'utf8'), /guardArrow\(/);
});
