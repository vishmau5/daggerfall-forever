// THE STRIP (Daggerfall Ultimate): on a phone held sideways the corner is one line over the bars (ui/enhanced/enhancedHud.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripFit, STRIP } from '../../../src/ui/enhanced/enhancedHud.js';
const read = (/** @type {string} */ p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');

test('STRIP: a few effects leave the temperature whole; more take its scale, then its word, and the last fold', () => {
  assert.deepEqual(stripFit({ width: 600, rest: 400, count: 4 }), { columns: 5, tight: 0 });
  const a = stripFit({ width: 600, rest: 400, count: 7 }); assert.equal(a.tight, 1); assert.ok(a.columns >= 7);
  const b = stripFit({ width: 600, rest: 400, count: 9 }); assert.equal(b.tight, 2); assert.ok(b.columns >= 9);
  const c = stripFit({ width: 600, rest: 400, count: 30 }); assert.equal(c.columns, Math.floor((200 + STRIP.scale + STRIP.word) / STRIP.tile));
  assert.equal(stripFit({ width: 600, rest: 400, count: 9, plate: false }).tight, 0, 'comfortable, the plate has nothing to leave off'); assert.equal(stripFit({ width: 100, rest: 400, count: 9 }).columns, 1);
});
test('STRIP: only a phone held sideways, never beside the diamond; the line stands in the foot, its tiles with it', () => {
  const hud = read('src/ui/enhanced/enhancedHud.js'), css = read('src/ui/enhanced/enhancedStyle.js');
  assert.match(hud, /STRIP_QUERY = '\(max-height: 500px\) and \(orientation: landscape\) and \(pointer: coarse\) and \(hover: none\)'/);
  assert.match(hud, /\(last\.qhotbar \|\| last\.qoff\) && !\(parts\.gemDock\?\.childElementCount > 0\)/); assert.match(hud, /hudBottom\.insertBefore\(parts\.quick, parts\.vitalBars\)/);
  assert.match(css, /\.hud \.hud-quick\.hud-oneline \{ position: relative;/);
});
