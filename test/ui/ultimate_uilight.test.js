// UI-LIGHT (Daggerfall Ultimate): the phone's interface asks nothing of the screen when nothing changed - no live frosted
// glass over the moving world, no attribute written again as it stood, the compass's heading only for the dress that reads it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const rd = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('UI-LIGHT: the phone drops every backdrop filter but the Spire fall\'s drain, and dims the dial and the pack a little more', () => {
  const a = rd('android/web/android.js');
  assert.ok(a.includes("'*:not(.eg-fall-drain),*::before,*::after{-webkit-backdrop-filter:none !important;backdrop-filter:none !important}'"));
  assert.match(a, /'\.px-dial\{background:rgba\(10,12,17,\.62\) !important/);
  assert.match(a, /'\.pack-shell\{background:rgba\(10,12,17,\.68\) !important/);
  assert.match(rd('src/ui/eliteGates/egSpireHud.js'), /el\('eg-fall-drain'\)/, 'the one exception is still that class');
});

test('UI-LIGHT: the hotbar writes a slot\'s page only when it changes', () => {
  const h = rd('src/ui/enhanced/enhancedHotbar.js');
  // v0.9.1's own way: the row's chrome is written when its signature moves, and the pages with it
  const at = h.indexOf('if (chromeSig !== lastChromeSig) {'), end = h.indexOf('\n  }\n', at);
  assert.ok(at > 0 && end > at); assert.equal((h.match(/\.node\.dataset\.page = /g) ?? []).length, (h.slice(at, end).match(/\.node\.dataset\.page = /g) ?? []).length);
});

test('UI-LIGHT: the heading variable is written only for the dress whose sheet reads it', () => {
  assert.match(rd('src/ui/enhanced/enhancedHud.js'), /const hv = document\.documentElement\?\.dataset\?\.plusDress === 'grimoire' \?/);
  assert.match(rd('src/ui/grimoireDress.js'), /var\(--hud-heading, 0\)/);
});
