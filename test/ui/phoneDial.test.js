// The phone's quick dial: Skills, Items, Map and, where Magic stood, Rest; all the maps and the spellbook are in the Tools panel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { phoneDial } from '../../src/combat/bunnyfall/dialExtras.js';
const all = () => [['n', 'Skills'], ['e', 'Items'], ['s', 'Map'], ['w', 'Magic']].map(([dir, label]) => ({ dir, label, open() {} }));
test('PHONE-DIAL: Rest on the left where Magic was; a computer keeps its four', () => {
  assert.deepEqual(phoneDial(all()).map((e) => e.label), ['Skills', 'Items', 'Map', 'Magic']);
  /** @type {any} */ (globalThis).DffAndroid = {};
  try { assert.deepEqual(phoneDial(all()).map((e) => [e.dir, e.label]), [['n', 'Skills'], ['e', 'Items'], ['s', 'Map'], ['w', 'Rest']]); } finally { delete /** @type {any} */ (globalThis).DffAndroid; }
});
test('PHONE-DIAL: the map, the travel map and the spellbook are in the Tools panel, not hidden there as on the dial', () => {
  const phone = readFileSync(new URL('../../android/web/android.js', import.meta.url), 'utf8'), seen = phone.slice(phone.indexOf('function onScreenTargets'), phone.indexOf('function onScreenTargets') + 600);
  for (const a of ['AutoMap', 'TravelMap', 'TravelView', 'CastSpell']) { assert.match(phone, new RegExp(`\\['[^']+', '[^']*', '${a}'\\]`)); assert.ok(!seen.includes(`'${a}'`), a); }
});
