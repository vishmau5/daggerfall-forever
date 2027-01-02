// THE SYSTEM LIST'S TOWN AND TRANSPORT (Daggerfall Ultimate): a page each, in place of the phone's Town and Action buttons.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SYSTEM_PANES, ACTION_PANES, PAUSE_TAB_IDS } from '../../../src/ui/enhanced/enhancedMenu.js';
import { CATEGORIES } from '../../../src/ui/settings/settingsMap.js';
import { TAB_ACTS, tabActs } from '../../../src/ui/settings/settingsActs.js';
const read = (/** @type {string} */ p) => readFileSync(new URL(`../../../${p}`, import.meta.url), 'utf8');
const phone = read('android/web/android.js');
const doc = /** @type {any} */ ({ createElement: () => ({ kids: [], append(/** @type {any} */ x) { this.kids.push(x); } }) });

test('SYSTEM PAGES: the two are on the Town tab, each with switches and buttons of its own', () => {
  assert.deepEqual(ACTION_PANES.map(([id]) => id), ['transport', 'squad', 'gambits']);
  assert.ok(PAUSE_TAB_IDS.includes('family'), 'Family has its own pause tab');
  assert.ok(!SYSTEM_PANES.some(([id]) => ACTION_PANES.some(([a]) => a === id)), 'out of the System list');
  assert.deepEqual(PAUSE_TAB_IDS.slice(0, 4), ['quests', 'stats', 'growth', 'town']);
  for (const id of ['town', 'transport']) {
    assert.ok(CATEGORIES.find((c) => c.id === id)?.sections.some((s) => s.items.length), id);
    assert.ok(/** @type {any} */ (TAB_ACTS)[id]().length, id);
  }
});
test('SYSTEM PAGES: every button presses an action the Tools panel knows', () => {
  for (const acts of Object.values(TAB_ACTS)) for (const [act] of acts()) assert.ok(phone.includes(`'${act}'`), act);
});
test('SYSTEM PAGES: a press with no game to hear it says so; off the phone there are none', () => {
  assert.equal(tabActs('town', doc, () => true), null);
  /** @type {any} */ (globalThis).DffAndroid = {};
  try {
    assert.equal(tabActs('graphics', doc), null);
    const sent = /** @type {string[]} */ ([]), box = /** @type {any} */ (tabActs('transport', doc, (a) => { sent.push(a); return sent.length === 1; }));
    const ev = { stopPropagation() {} };
    box.kids[0].onclick(ev); box.kids[1].onclick(ev);
    assert.deepEqual(sent, ['Transport', 'HorseMount']);
    assert.equal(box.kids[0].textContent, 'Choose transport');
    assert.equal(box.kids[1].textContent, 'Load a game first');
  } finally { delete /** @type {any} */ (globalThis).DffAndroid; }
});
test('SYSTEM PAGES: the Action and Town buttons are off the phone screen', () => {
  assert.doesNotMatch(phone, /makeMovable\('actbtn'|n_town|openDrawer/);
  assert.match(read('src/ui/townHud.js'), /DffAndroid\)\) doc\.body\.append\(btn\)/);
});
test('SYSTEM PAGES: town settings and colony live in the Town tab and town settings stay out of pause System -> Settings', () => {
  const menu = read('src/ui/enhanced/enhancedMenu.js');
  assert.match(menu, /SYSTEM_TABS\s*=\s*Object\.freeze\(\['town',\s*'transport'\]\)/);
  assert.match(menu, /extraTabs:\s*\[\{\s*id:\s*'colony'/);
  assert.match(menu, /id:\s*'settings'/);
});
