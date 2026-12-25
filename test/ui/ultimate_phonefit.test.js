// THE PHONE'S OWN HANDS (Daggerfall Ultimate): what the game says and shows where there is a thumb and no key.
//   TIP-NAMES    the tips name the phone's buttons, and the words of a page that spoke of a mouse are a phone's
//   ALL-REACHED  every action the Tools panel lists has a key to press, and the ones a phone could not reach are listed
//   MENU-FIT     the game's questions fit the screen; the helper keys stand down over a window with buttons of its own
//   CO-OP        the menu saver waits for a game that stands still; the two idle arrows are the friend's
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const store = new Map();
globalThis.localStorage ??= { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => { store.set(k, String(v)); }, removeItem: (k) => { store.delete(k); }, clear: () => store.clear(), key: () => null, length: 0 };
const { TUTORIALS, tutorialById, tutorialRows, tutorialText } = await import('../../src/systems/tutorials.js');
const { boundKeyName } = await import('../../src/ui/tutorialPopup.js');
const { ACTIONS, createBindingsStore } = await import('../../src/systems/inputActions.js');
const phone = readFileSync(new URL('../../android/web/android.js', import.meta.url), 'utf8');
/** A stretch of the phone's script, from `a` to the first `b` after it. */
const part = (a, b) => { const i = phone.indexOf(a); assert.ok(i >= 0, a); const j = phone.indexOf(b, i); assert.ok(j > i, b); return phone.slice(i, j); };

afterEach(() => { delete globalThis.DffAndroid; delete globalThis.__dffButtonName; delete globalThis.__dffPrivateServer; });

test('TIP-NAMES: off a phone every page reads as it did', () => {
  const m = tutorialText(tutorialById('movement'), (a) => a);
  assert.match(m.body[0], /the mouse turns your head/);
  assert.equal(m.points.length, 3);
  assert.match(tutorialText(tutorialById('online')).body[0], /does not pause while the menu is open/);
});

test('TIP-NAMES: on a phone no page speaks of a mouse, a click or a scroll, and each key is the button that does it', () => {
  globalThis.DffAndroid = {};
  globalThis.__dffButtonName = (a) => `button ${a}`;
  for (const t of TUTORIALS) {
    const said = tutorialRows(t, { keyName: (a) => boundKeyName(a) }).map((r) => (typeof r === 'string' ? r : r.text)).join('\n');
    assert.doesNotMatch(said, /\bmouse\b|right-click|\bscroll\b|\[unbound\]/i, t.id);
  }
  assert.equal(boundKeyName('Inventory'), 'button Inventory');
  assert.match(tutorialText(tutorialById('movement'), (a) => a).body[0], /left side of the screen/);
});

test('TIP-NAMES: on the players\' own server the pages say what a menu does there', () => {
  globalThis.__dffPrivateServer = 'ws://127.0.0.1:7777';
  assert.match(tutorialText(tutorialById('online')).body[0], /holds the game for all of you/);
  assert.match(tutorialText(tutorialById('menu'), (a) => a).points.join(' '), /holds the game for everyone/);
  globalThis.DffAndroid = {};
  assert.match(tutorialText(tutorialById('online')).body[0], /holds the game for all of you/, 'a phone\'s too');
});

test('ALL-REACHED: every action the Tools panel lists is one of the game\'s, with a key to press; and the ones that had no button are there', () => {
  const tabs = part('var TABS = [', "['abil', 'Abilities', null]");
  const listed = [...tabs.matchAll(/\['(?:[^'\\]|\\.)*', '(?:[^'\\]|\\.)*', '([A-Z][A-Za-z0-9]*)'\]/g)].map((m) => m[1]).filter((a) => a !== 'dodge');
  assert.ok(listed.length > 90, `${listed.length} listed`);
  const keys = part('var DEFAULTS = {', '\n  };');
  for (const a of listed) {
    assert.ok(ACTIONS.includes(a), `${a} is an action of the game`);
    assert.match(keys, new RegExp(`\\b${a}: '`), `${a} has a key`);
  }
  for (const a of ['Professions', 'BoatSailUp', 'Spyglass', 'PartyPing', 'SignatureTechnique', 'ShotCycle', 'WalkMode', 'ActChoice']) assert.ok(listed.includes(a), a);
  // the spare keys the script gives them are ones the game's own table takes
  const spare = part('function extraBinds() {', 'try {');
  const store = createBindingsStore?.();
  const given = [...spare.matchAll(/\['(\w+)', '(F\d+)'\]/g)].map((m) => [m[1], m[2]]);
  assert.ok(given.length >= 16);
  assert.equal(new Set(given.map(([, k]) => k)).size, given.length, 'no key given twice');
  if (store) for (const [a, k] of given) assert.match(keys, new RegExp(`\\b${a}: '${k}'`), a);
});

test('MENU-FIT: a question, a message box and the big windows each put the helper keys away', () => {
  const up = part('function windowUp() {', '\n    }');
  for (const w of ["'map'", "'pause'", "'win'", "'dlg'", "'box'"]) assert.ok(up.includes(`return ${w}`), w);
  assert.match(up, /\.dlg-shell:not\(\.dlg-covered\)/);
  for (const k of ['↑', '↓', '+', '−', '⏎', 'abc', '✓', '✕']) assert.ok(phone.includes(`html[data-dff-win] #touch-ui [data-dff-key="g_${k}"]`), k);
});

test('MENU-FIT: a question\'s answers can always be scrolled to, and four of them or more stand beside the text on a phone', () => {
  assert.ok(phone.includes('html .dlg-shell .dlg-win .dlg-acts{overflow-y:auto'));
  assert.match(phone, /@media \(orientation:landscape\) and \(max-height:560px\)\{html \.dlg-shell \.dlg-win\.px-win:has\(\.dlg-btn:nth-child\(4\)\)\{display:grid/);
  const d = readFileSync(new URL('../../src/ui/enhanced/enhancedDialog.js', import.meta.url), 'utf8');
  for (const c of ['dlg-win px-win', 'dlg-body', 'dlg-acts', 'dlg-btn', 'dlg-head']) assert.ok(d.includes(c), `the box still has its ${c}`);
});

test('CO-OP: the menu saver never slows a game a friend is still playing beside me', () => {
  assert.match(phone, /function isMenuIdle\(now\) \{ return inGameNow && menuUpNow && !globalThis\.__dffCoopLive &&/);
  const c = readFileSync(new URL('../../src/systems/online/coopPlay.js', import.meta.url), 'utf8');
  assert.match(c, /pauseFrame\(now\);\n\s*globalThis\.__dffCoopLive = coopOn\(\) && coopPeers\(\)\.length > 0 && !isTacticalSimPaused\(\);/, 'read after the pause of this very frame');
});

test('CO-OP: the two arrows that do nothing alone are the friend before me and the spot I show them - unless the player chose', () => {
  const t = part('function padTarget(id) {', '\n  }');
  assert.ok(t.indexOf('hasOwnProperty.call(m, id)') < t.indexOf('__dffPrivateServer'), 'the player\'s own choice first');
  assert.match(t, /'game:social' : 'PartyPing'/);
  assert.match(phone, /if \(padForCoop !== !!globalThis\.__dffPrivateServer\) \{ padForCoop = !padForCoop; paintPad\(\); \}/);
});

/** The phone's picture governor, as the script has it. */
function governor() {
  const src = part('var PICTURE_STEPS = [', 'var autoSmooth = ');
  return new Function(`${src}\nreturn makeGovernor();`)();
}
/** A phone played for `n` windows: its frames cost `cpu` ms of the page's own work and `gpu` ms of the chip at a whole picture. */
function play(g, n, { cpu, gpu, target = 60 }) {
  for (let i = 0; i < n; i++) g.window(Math.min(target, 1000 / Math.max(cpu, gpu * g.scale() ** 2)), target, cpu);
  return g.scale();
}

test('SHARP-FIRST: where the page\'s own work is late the picture stays whole, and fewer new enemies come', () => {
  const g = governor();
  assert.equal(play(g, 60, { cpu: 21, gpu: 4 }), 1);
  assert.equal(g.busy(), true);
  // and a road ahead that grows lighter and heavier again never talks it into a smaller one
  const h = governor();
  for (let k = 0; k < 40; k++) play(h, 3 + (k % 4), { cpu: k % 2 ? 21 : 14, gpu: 4 });
  assert.equal(h.scale(), 1);
});

test('SHARP-FIRST: where the chip is late the picture still gives way, as far as it helps, and comes back', () => {
  const g = governor();
  const at = play(g, 60, { cpu: 6, gpu: 26 });
  assert.ok(at < 0.9 && at >= 0.56, `a smaller picture (${at})`);
  assert.equal(g.busy(), false);
  assert.equal(play(g, 200, { cpu: 6, gpu: 5 }), 1, 'and whole again on lighter ground');
});

test('SHARP-FIRST: a picture made small before is given back when it is the page that is late; a warm phone keeps its step', () => {
  const g = governor();
  assert.ok(play(g, 60, { cpu: 6, gpu: 26 }) < 0.9);
  assert.equal(play(g, 40, { cpu: 21, gpu: 5 }), 1);
  g.floor(1);
  assert.equal(play(g, 40, { cpu: 21, gpu: 5 }), 0.88, 'the heat\'s own step stands');
});
