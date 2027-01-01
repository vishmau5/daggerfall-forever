// @ts-check
// PC CONTROLS (Daggerfall Ultimate): the action layout for a keyboard and a mouse. The original keys left a dodge to a double tap and the
// class abilities to no key at all, and spent the letters by the left hand on a torch dropped and a cart called. Here the left hand holds the
// fight: Alt dodges, R G X are the class abilities, F the Akaviri art and T its wheel, B the action menu; the left button swings and the right
// one blocks. What gave up its letter keeps a key farther off. It is laid once, over keys nobody has changed; a player's own keys stand until
// they ask for it on the Controls page.
import { addRemovedPrimaryAction, clearBinding, createBindings, resetDefaults, saveKeyBinds, serializeKeyBinds, setBinding } from './inputActions.js';
import { setPref } from './uiPrefs.js';
import { appStorage } from './appStorage.js';
import { isTouchDevice } from '../ui/touch/touchDevice.js';

/** A keyboard and a mouse in hand: the desktop app, or a browser whose first pointer is a mouse. */
export const onPc = (win = globalThis.window) => !!win && !(/** @type {any} */ (win).DffAndroid) && (!!(/** @type {any} */ (win).daggerShell) || (typeof win.matchMedia === 'function' && !isTouchDevice(win)));

/** [key, action]: what the action layout lays over the original keys. */
export const ACTION_LAYOUT = Object.freeze([
  ['AltLeft', 'Dodge'], ['KeyR', 'Ability1'], ['KeyG', 'Ability2'], ['KeyX', 'Ability3'], ['KeyU', 'Ability7'],
  ['KeyF', 'MysticArt'], ['KeyT', 'MysticWheel'], ['KeyB', 'ActionMenu'],
  ['KeyN', 'ModeWheel'], ['F8', 'Rest'], ['ControlRight', 'Transport'], ['F7', 'TorchDrop'], ['ShiftRight', 'TorchThrow'],
  ['F10', 'NoteBook'], ['Numpad0', 'ShoulderSwitch'], ['NumpadDecimal', 'UseMagicItem'],
].map((x) => Object.freeze(x)));
/** It gives its key up and gets none: the mouse is freed by its other key (Free the mouse). */
export const LAYOUT_DROPS = Object.freeze(['HoldFreeMouse']);
const SAID = 'dff.pc.layout';

/** The action layout over the original keys. @param {any} store */
export function layAction(store) {
  resetDefaults(store);
  for (const [code, action] of ACTION_LAYOUT) setBinding(store, code, action, true);
  for (const a of LAYOUT_DROPS) { clearBinding(store, a, true); addRemovedPrimaryAction(store, a); }
}
/** 'action', 'classic', or 'own' where the player has keys of their own. @param {any} store */
export function layoutOf(store) {
  const keys = (/** @type {any} */ s) => JSON.stringify(Object.entries(serializeKeyBinds(s).actionKeyBinds).sort());
  const a = createBindings(), c = createBindings();
  layAction(a); resetDefaults(c);
  const now = keys(store);
  return now === keys(a) ? 'action' : now === keys(c) ? 'classic' : 'own';
}
/** One of the two laid on the live keys, kept, and the mouse with it. @param {any} store @param {'action'|'classic'} which */
export function chooseLayout(store, which) {
  if (which === 'action') layAction(store); else resetDefaults(store);
  setPref('modernMouseCombat', which === 'action');
  saveKeyBinds(store);
  try { appStorage()?.setItem(SAID, which); } catch { /* for this sitting */ }
}
/** The first start on a PC: laid over keys nobody has changed. Answers what was done: 'action', 'own', or null when it was settled before. @param {any} store */
export function settleLayout(store, pc = onPc()) {
  if (!pc) return null;
  let was = null;
  try { was = appStorage()?.getItem(SAID) ?? null; } catch { return null; }
  if (was) return null;
  const now = layoutOf(store);
  if (now === 'classic') { chooseLayout(store, 'action'); return 'action'; }
  try { appStorage()?.setItem(SAID, now); } catch { /* asked again next time */ }
  return now === 'own' ? 'own' : null;
}
