// BALANCED-30: the phone's Balanced preset holds 30 frames and a whole picture at pixels x1, and lets effects go instead.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { meadowReach, relief } from '../../src/systems/frameRoom.js';

const phone = readFileSync(new URL('../../android/web/android.js', import.meta.url), 'utf8');
const part = (a, b) => { const i = phone.indexOf(a); assert.ok(i >= 0, a); return phone.slice(i, phone.indexOf(b, i)); };
const presets = () => new Function(`${part('var COOL_PREFS = {', '  readCap();').replace(/\n  function (setItem|getItem)[\s\S]*$/, '')}\nreturn PRESETS;`)();

test('BALANCED-30: 30 frames, pixels x1, the 3D picture whole; the costly effects off, and its own world settings leave with it', () => {
  const P = presets(), b = P.balanced;
  assert.deepEqual([b.fps, b.afps, b.dpr, b.held, b.prefs.renderScale], ['30', 0, 1, true, 1]);
  for (const k of ['coloredAo', 'sunContactShadows', 'dualKawaseBloom', 'waterCaustics', 'steadyShadows', 'fxaa', 'surfaceDetail']) assert.equal(b.prefs[k], false, k);
  assert.deepEqual([b.prefs.landViewDistance, b.prefs.grassDensity, b.prefs.wodMountains, b.prefs.dffWodExpanded], [2, 0.25, 'few', 'sparse']);
  for (const n of ['saver', 'cool', 'full']) { assert.ok(!P[n].held, n); assert.equal(P[n].prefs.wodMountains, null); assert.equal(P[n].prefs.dffWodExpanded, null); }
});

/** The shell's own frame cap and its word to the game, at a warmth. */
function shell({ held30, temp, thermal = 0, autoCool = true }) {
  const src = part('  var WARM_C = 37', '  var warm = false;') + part('  function readTemp() {', '  readTemp();') + part('  function effectiveCap(now) {', '  // ---- 2a.') + part('  function makeRelief() {', '  var autoSmooth = ')
    + part('  function governTell() {', '  function governFrame(');
  return new Function('globalThis', `var lagRun = false, cap = 30, androidCap = 0, MENU_IDLE_FPS = 6, isMenuIdle = function () { return false; }, warm = false, hot = false, veryHot = false, tooHot = false, tempC = -1, charging = false, TOO_HOT_C = 46;
    var held30 = ${held30}, autoCool = ${autoCool}, autoSmooth = true, document = { hidden: false }, governor = { scale: function () { return 0.76; }, busy: function () { return false; } };
    var PICTURE_STEPS = [1, 0.88], bridge = function () { return { batteryTemp: function () { return ${temp}; }, charging: function () { return false; }, thermalStatus: function () { return ${thermal}; } }; };
    ${src}
    readTemp(); governTell();
    return { cap: effectiveCap(0), scale: globalThis.__dffAutoScale, relief: globalThis.__dffRelief, busy: globalThis.__dffBusy, late: function (n, fps) { for (var i = 0; i < n; i++) relief.window(fps, 30); governTell(); return globalThis.__dffRelief; } };`)({});
}
test('BALANCED-30: warmth takes effects a step at a time, never the frame rate or the picture; only the phone\'s own danger does', () => {
  const at = (temp, o = {}) => { const s = shell({ held30: true, temp, ...o }); return [s.cap, s.scale, s.relief]; };
  assert.deepEqual([at(33), at(37), at(40), at(43), at(45)], [[30, 1, 0], [30, 1, 1], [30, 1, 2], [30, 1, 3], [30, 1, 3]]);
  assert.deepEqual([at(46), at(35, { thermal: 4 })], [[25, 1, 3], [25, 1, 3]]);
  assert.deepEqual(at(43, { autoCool: false }), [30, 1, 0]);
  const other = shell({ held30: false, temp: 43 }); assert.deepEqual([other.cap, other.scale, other.relief], [20, 0.76, 0], 'the other presets as they were');
});
test('BALANCED-30: late frames take effects too, and they come back once frames have been on time', () => {
  const s = shell({ held30: true, temp: 30 });
  assert.equal(s.late(1, 22), 0, 'one late moment is nothing'); assert.equal(s.late(1, 22), 1); assert.equal(s.late(20, 22), 3); assert.equal(s.late(19, 30), 3);
  assert.ok(s.late(400, 30) === 0);
});
test('BALANCED-30: the game reads the step - the meadow draws in smoothly, and nothing moves without it', () => {
  assert.equal(relief(), 0); assert.equal(meadowReach(0.033), 1);
  globalThis.__dffRelief = 3;
  const one = meadowReach(0.033); assert.ok(one < 1 && one > 0.99);
  for (let i = 0; i < 400; i++) meadowReach(0.033);
  assert.equal(meadowReach(0.033), 0.45);
  delete globalThis.__dffRelief; for (let i = 0; i < 400; i++) meadowReach(0.033); assert.equal(meadowReach(0.033), 1);
});
