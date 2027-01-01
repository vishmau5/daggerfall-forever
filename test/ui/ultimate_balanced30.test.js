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
function shell({ held30, temp, thermal = 0, room = null, autoCool = true }) {
  const src = part('  var WARM_C = 37', '  var warm = false;') + part('  function readTemp() {', '  readTemp();') + part('  function effectiveCap(now) {', '  // ---- 2a.') + part('  function makeRelief() {', '  var autoSmooth = ')
    + part('  function governTell() {', '  function governFrame(');
  return new Function('globalThis', `var lagRun = false, cap = 30, androidCap = 0, MENU_IDLE_FPS = 6, isMenuIdle = function () { return false; }, warm = false, hot = false, veryHot = false, tooHot = false, tempC = -1, charging = false, TOO_HOT_C = 46;
    var held30 = ${held30}, autoCool = ${autoCool}, autoSmooth = true, document = { hidden: false }, governor = { scale: function () { return 0.76; }, busy: function () { return false; } };
    var PICTURE_STEPS = [1, 0.88], bridge = function () { return { batteryTemp: function () { return ${temp}; }, charging: function () { return false; }, thermalStatus: function () { return ${thermal}; }${room === null ? '' : `, thermalHeadroom: function () { return ${room}; }`} }; };
    ${src}
    readTemp(); governTell();
    return { cap: effectiveCap(0), scale: globalThis.__dffAutoScale, relief: globalThis.__dffRelief, busy: globalThis.__dffBusy, late: function (n, fps) { for (var i = 0; i < n; i++) relief.window(fps, 30); governTell(); return globalThis.__dffRelief; } };`)({});
}
test('BALANCED-30: warmth takes effects a step at a time, never the frame rate or the picture; only the phone\'s own danger does', () => {
  const at = (temp, o = {}) => { const s = shell({ held30: true, temp, ...o }); return [s.cap, s.scale, s.relief]; };
  assert.deepEqual([at(33), at(37), at(40), at(43), at(45)], [[30, 1, 0], [30, 1, 1], [30, 1, 2], [30, 1, 3], [30, 1, 3]]);
  assert.deepEqual([at(46), at(35, { thermal: 4 })], [[20, 1, 3], [20, 1, 3]]);
  assert.deepEqual(at(43, { autoCool: false }), [30, 1, 0]);
});
test('EVEN-COOL: the other presets give effects up as the phone warms, and only ever keep a rate a 60 Hz screen shows evenly', () => {
  const at = (temp, o = {}) => { const s = shell({ held30: false, temp, ...o }); return [s.cap, s.relief, s.busy]; };
  assert.deepEqual([at(33), at(37), at(40), at(42)], [[30, 0, false], [30, 1, false], [30, 2, true], [20, 3, true]]);
  assert.deepEqual(at(43, { autoCool: false }), [30, 0, false], 'switched off, nothing is taken');
  assert.deepEqual([at(33, { room: 0.86 }), at(33, { room: 0.96 }), at(33, { room: -1 })], [[30, 1, false], [30, 2, true], [30, 0, false]], 'the forecast acts before the battery is warm');
  for (const t of [33, 37, 40, 42, 46]) for (const held30 of [true, false]) assert.equal(60 % shell({ held30, temp: t }).cap, 0);
});
test('EVEN-COOL: no later step switches Cool\'s contact shadows back on', () => {
  assert.equal(presets().cool.prefs.sunContactShadows, false);
  assert.doesNotMatch(phone, /sunContactShadows = true/);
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
test('ONE-CLOCK: the shell looks at the game after a drawn frame, each look at its own pace, and one failing stops no other', () => {
  const src = part('  var looks = []', '  setInterval(function () { var n = performance.now()');
  const c = new Function('setTimeout', `${src}\nreturn { everyMs, runLooks };`)(() => {});
  const n = { a: 0, b: 0 };
  c.everyMs(300, () => { throw new Error('one'); }); c.everyMs(60, () => n.a++); c.everyMs(300, () => n.b++);
  for (let t = 1000; t < 4000; t += 1000 / 30) c.runLooks(t);
  assert.ok(n.a >= 44 && n.a <= 46, `${n.a}`); assert.ok(n.b >= 9 && n.b <= 10, `${n.b}`);
  assert.doesNotMatch(phone, /setInterval\((refreshInGame|refreshFight)/);
});
test('WINDOW-FIT: a phone draws the windows of play smaller, a tablet whole, and the sheet closes every brace', () => {
  const auto = (h) => new Function('window', `${part('  function winSizeAuto()', '\n  function applyMenuSize')}\nreturn winSizeAuto();`)({ innerHeight: h });
  assert.deepEqual([auto(360), auto(424), auto(800)], [0.85, 1, 1]);
  const css = [...part('    // WINDOW-FIT: drawn at their size', "    '#touch-ui .dftouch-btn.dff-modebtn").matchAll(/'([^']*)'/g)].map((m) => m[1]).join('');
  assert.ok(css.includes('.talk-panel')); assert.equal(css.split('{').length, css.split('}').length); assert.equal(css.split('(').length, css.split(')').length);
});
