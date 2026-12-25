// ANDROID-UI: the Android layer (android/web/android.js) and the card panels on a phone held sideways. At a card table every button that would stand the player up steps aside, without the table counting as a
// menu (a menu is held to a few frames a second); the panels take the screen's width and keep their presses in reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cardPanelPhoneCss } from '../../../src/ui/card/cardPanelKit.js';
import { CARD_TABLE_CSS } from '../../../src/ui/card/cardTableHud.js';
import { ILIAC_TABLE_CSS } from '../../../src/ui/iliacTableHud.js';

const layer = readFileSync(new URL('../../../android/web/android.js', import.meta.url), 'utf8');

test('ANDROID-UI at a card table the controls step aside, and come back', () => {
  const src = /function refreshTable\(on\) \{[\s\S]*?\n {4}\}/.exec(layer)?.[0];
  assert.ok(src, 'refreshTable is no longer where this test reads it');
  const classes = new Set();
  let closed = 0, letGo = 0;
  const document = { documentElement: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)) } } };
  const refresh = new Function('document', 'closeDrawer', 'closeMysticPop', 'latchers', `let atTable = false, playingNow = false; ${src} return refreshTable;`)(
    document, () => { closed++; }, () => { closed++; }, [() => { letGo++; }]);
  refresh(false);
  assert.equal(classes.size, 0);
  refresh(true); refresh(true);
  assert.deepEqual([[...classes], closed, letGo], [['dff-table'], 2, 1], 'once a seat: the open lists closed, the latched buttons let go');
  refresh(false);
  assert.equal(classes.size, 0, 'standing, they are back');

  const rule = /'(html\.dff-table[^']*)\{display:none !important\}'/.exec(layer)?.[1] ?? '';
  for (const id of ['#dff-pad', '#dff-fight', '#dff-custom', '#dff-actbtn', '#touch-ui > .dftouch-btn', '#touch-ui > .dff-stick', '.dfchat button.dfchat-open']) assert.ok(rule.includes(`:not(.dff-editing) ${id}`), id);
  assert.match(layer, /querySelector\('\.dfcards,\.dfiliac,\.dfgambit,#lockpick-host'\)/, 'every panel at the table, and the lock');
  assert.match(layer, /menuUpNow && .*!playingNow &&/, 'a game is never slowed as an idle menu is');
  assert.match(layer, /menuUpNow = menu \|\| panel\.classList\.contains\('open'\);/, 'the table is no menu: its frame rate stands');
});

test('ANDROID-UI the card panels on a phone held sideways: the width of the screen, the presses at the foot', () => {
  for (const [root, sheet] of [['.dfcards', CARD_TABLE_CSS], ['.dfiliac', ILIAC_TABLE_CSS]]) {
    const css = cardPanelPhoneCss(root);
    assert.ok(!css.includes('card-panel-root'), 'the placeholder is gone');
    assert.match(css, /@media \(pointer: coarse\) and \(max-height: 480px\)/);
    assert.match(css, /safe-area-inset-left[\s\S]*transform: none; width: auto/);
    assert.match(css, /\.tableacts \{ position: sticky; bottom:/);
    assert.ok(sheet.indexOf(css) > sheet.indexOf(`${root}{left:50%`), `${root}: after its own geometry, so it wins`);
  }
});
