// The phone's magicka refill (android/web/android.js) asks the game itself, so a Developer Console switched off never stops it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const phone = readFileSync(new URL('../../android/web/android.js', import.meta.url), 'utf8');
const src = phone.slice(phone.indexOf('    var REGEN_RATES'), phone.indexOf('    setInterval(regenTick, 2000);'));
const rig = (/** @type {Record<string, string>} */ kept, off = false) => {
  const g = { mp: [10, 100], now: 0, menu: false, kept };
  const world = { __dffPlayerMp: (/** @type {number} */ add) => { if (add > 0) g.mp[0] = Math.min(g.mp[1], g.mp[0] + add); return g.mp; }, __console: () => (off ? 'the developer console is disabled' : ''), __dffIsInCombat: () => false };
  const tick = new Function('recall', 'remember', 'document', 'inGame', 'editing', 'panel', 'globalThis', 'Date', `${src}\nreturn regenTick;`)((/** @type {string} */ k) => kept[k] ?? null, (/** @type {string} */ k, /** @type {string} */ v) => { kept[k] = v; }, { hidden: false, documentElement: { classList: { contains: () => g.menu } } }, true, false, { classList: { contains: () => false } }, world, { now: () => g.now });
  return { g, run: (/** @type {number} */ s) => { for (let i = 0; i < s / 2; i++) { g.now += 2000; tick(); } } };
};
test('MAGICKA comes back by itself, the console on or off; not in a menu, and never past full', () => {
  for (const off of [false, true]) { const { g, run } = rig({}, off); g.now = 1; run(22); assert.ok(g.mp[0] >= 28 && g.mp[0] <= 32, `${g.mp[0]}`); g.menu = true; const at = g.mp[0]; run(20); assert.equal(g.mp[0], at); g.menu = false; run(400); assert.equal(g.mp[0], 100); }
});
test('MAGICKA: a refill left off comes back on once; switched off after that it stays off', () => {
  const a = rig({ 'dff.android.regen': 'off' }); a.g.now = 1; a.run(20); assert.ok(a.g.mp[0] > 20); a.g.kept['dff.android.regen'] = 'off';
  const b = rig(a.g.kept); b.g.now = 1; b.run(20); assert.equal(b.g.mp[0], 10);
});
