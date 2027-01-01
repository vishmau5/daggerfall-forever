// THE NOISE METER: systems/noiseMeter.js, ui/hud/hudNoise.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PACE, BURST, NOISE_PREF, createNoiseMeter, hushOf, noiseBurst, noiseFrame, paceOf, setNoiseSource } from '../../../src/systems/noiseMeter.js';
import { createNoiseWave, waveAt } from '../../../src/ui/hud/hudNoise.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';
import { setPref } from '../../../src/systems/uiPrefs.js';
import { HUD_PIECES } from '../../../src/ui/hud/hudLayout.js';

const still = { standing: true, grounded: true, movingLessThanHalfSpeed: true };
const walk = { standing: false, grounded: true, movingLessThanHalfSpeed: false };
const run = { ...walk, isRunning: true }, sneak = { ...walk, isSneaking: true, movingLessThanHalfSpeed: true };
const settle = (p, stealth = 0) => { const m = createNoiseMeter({ motor: () => p, stealth: () => stealth }); let r; for (let i = 0; i < 120; i++) r = m.frame(1 / 30); return r; };

test('PACE: still is silent, and sneaking, walking, running and riding are each louder', () => {
  const got = [still, sneak, walk, run].map((p) => settle(p).level);
  assert.equal(got[0], 0); for (let i = 1; i < 4; i++) assert.ok(got[i] > got[i - 1] + 0.05, got.join());
  assert.equal(paceOf({ ...walk, crouching: true }), 'crouch'); assert.equal(paceOf({ ...run, riding: true }), 'gallop'); assert.equal(paceOf({ ...walk, climb: { isClimbing: true } }), 'climb');
  assert.equal(paceOf({ ...walk, swimming: true }), 'swim'); assert.equal(paceOf({ ...walk, grounded: false }), 'still', 'in the air'); assert.equal(paceOf(null), 'still');
});
test('LOUD: warm exactly while the foes roll every minute - the senses\' own half speed', () => {
  assert.deepEqual([still, sneak, walk, run].map((p) => settle(p).loud), [false, false, true, true]);
  assert.match(readFileSync('src/characters/enemy/enemyMotor.js', 'utf8'), /movingLessThanHalfSpeed/, 'the senses read it');
});
test('STEALTH hushes, a blow and a landing leap up and die away, and nothing is ever past the window or no number', () => {
  assert.equal(hushOf(0), 1); assert.equal(hushOf(100), 0.5); assert.equal(hushOf(NaN), 1); assert.ok(settle(run, 100).level < settle(run).level * 0.6);
  const p = { ...still }, m = createNoiseMeter({ motor: () => p, stealth: () => 0 });
  m.burst(BURST.swing); let top = 0; for (let i = 0; i < 10; i++) top = Math.max(top, m.frame(1 / 30).level); assert.ok(top > 0.35, `${top}`);
  let r; for (let i = 0; i < 90; i++) r = m.frame(1 / 30); assert.equal(r.level, 0, 'silent again');
  p.landedFallDistance = 8; top = m.frame(1 / 30).level; assert.ok(top > 0.3); p.landedFallDistance = 0;
  m.burst(NaN); m.burst(99); for (const dt of [NaN, -1, 5, 0]) { const { level } = m.frame(dt); assert.ok(level >= 0 && level <= 1, `${level}`); }
  for (const x of Object.values(PACE)) assert.ok(x >= 0 && x <= 1);
});
test('WAVE: flat in silence, pinned at both ends, inside the window; drawn twenty times a second, and not at all while flat or off', () => {
  for (let u = 0; u <= 1; u += 0.05) { assert.equal(Math.abs(waveAt(u, 3, 0)), 0); assert.ok(Math.abs(waveAt(u, 3, 1)) <= 1); }
  assert.ok(Math.abs(waveAt(1, 9, 1)) < 1e-9);
  let strokes = 0; const g = { clearRect() {}, beginPath() {}, moveTo() {}, lineTo(x, y) { assert.ok(Number.isFinite(x + y)); }, stroke() { strokes++; } };
  const doc = { createElement: () => ({ style: {}, setAttribute() {}, append() {}, getContext: () => g }) };
  const p = { ...still }, w = createNoiseWave(/** @type {any} */ (doc)); setNoiseSource(null); w.draw(1 / 60); assert.equal(w.el.style.display, 'none', 'nobody plays');
  setNoiseSource({ motor: () => p, stealth: () => 0 });
  try {
    for (let i = 0; i < 60; i++) w.draw(1 / 60); assert.equal(w.el.style.display, ''); assert.equal(strokes, 2, 'one flat line');
    Object.assign(p, run); strokes = 0; for (let i = 0; i < 60; i++) w.draw(1 / 60); assert.ok(strokes >= 28 && strokes <= 42, `${strokes}`);
    setPref(NOISE_PREF, false); strokes = 0; for (let i = 0; i < 60; i++) w.draw(1 / 60); assert.equal(w.el.style.display, 'none'); assert.equal(strokes, 0);
    noiseBurst(1); assert.ok(noiseFrame(1 / 30));
  } finally { setPref(NOISE_PREF, true); setNoiseSource(null); }
});
test('SETTING: one row under Interface, a piece to move, wired once, and its words in every tongue', () => {
  const f = FEATURES.find((x) => x.id === 'dff-noise-meter'); assert.deepEqual(checkFeature(f), []); const at = whereIs('feat:dff-noise-meter'); assert.deepEqual([at.tab.id, at.section.id], ['interface', 'hud']);
  assert.ok(HUD_PIECES.some((x) => x.sel === '.hud .hud-noise'));
  const w = readFileSync('src/scenes/world.js', 'utf8'); assert.equal(w.split('setNoiseSource({').length, 2); assert.equal(w.split("'noise-meter'").length, 3);
  const en = readFileSync('locales/en/Port_Strings.csv', 'utf8'); assert.ok(en.includes(f.title) && en.includes(f.note));
  for (const l of readdirSync('locales')) { const s = readFileSync(`locales/${l}/Port_Strings.csv`, 'utf8'); for (const k of ['title', 'note']) assert.equal(s.split(`features.dffNoiseMeter.${k},`).length, 2, `${l} ${k}`); }
});
