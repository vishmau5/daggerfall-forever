// @ts-check
// KIT117 DIAL EXTRAS (the user, on the compass rose: "when press on the lower right add rest button and the right add
// tactical button merge with current ui"). Two more doors on the rose, drawn in its own language (the pixel caps, the
// brass gem, the gold pair on the chosen one):
//   - REST at the lower-right corner gem - the gem itself is the button, its word under it;
//   - TACTICAL in the right margin past ITEMS - an open terminal and its word, like an arm's end;
//   - KIT118 ("add also 1 travel view button 2 use cursor"): TRAVEL at the lower-left corner gem (TravelView, the
//     overworld travel view) and CURSOR in the left margin past MAGIC (FreeMouse, the free cursor - press again to look);
//   - KIT119 ("Add also transport and free mouse"): TRANSPORT at the upper-right corner gem (Transport: horse, cart,
//     ship) and FREE MOUSE at the upper-left one (ActivateCursor, DFU's own free-the-mouse toggle), each word under its gem.
// Each presses its ACTION (Rest, TacticalPause) by its live binding, as the touch layer's buttons do, after the dial
// has gone (the window or pause it raises must not find the dial still eating keys). An action bound to nothing draws
// no door - a drawn door that opens nothing is the lie.
import { bindings } from '../../ui/input.js';
import { t } from '../../systems/textManager.js';
import { getBinding, getCombo } from '../../systems/inputActions.js';

const KEY_NAMES = { Space: ' ', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Control', AltLeft: 'Alt', Tab: 'Tab', Escape: 'Escape', Enter: 'Enter', Equal: '=', Minus: '-', Slash: '/', Backquote: '`' };
const keyName = (code) => KEY_NAMES[code] ?? (/^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : /^Digit\d$/.test(code) ? code.slice(5) : code);

/** The action's live code (primary, then secondary), or null. */
export function actionCode(action) {
  try {
    const b = bindings();
    return getBinding(b, action) ?? getBinding(b, action, false) ?? null;
  } catch {
    return null;
  }
}

/** One press of the action's key (a combo as its two keys, the modifier first). */
export function pressAction(action) {
  const code = actionCode(action);
  if (!code) return false;
  const ks = getCombo(code) ?? [code];
  for (const k of ks) window.dispatchEvent(new KeyboardEvent('keydown', { code: k, key: keyName(k), bubbles: true }));
  for (const k of [...ks].reverse()) window.dispatchEvent(new KeyboardEvent('keyup', { code: k, key: keyName(k), bubbles: true }));
  return true;
}

const CSS = `
.px-extra { position: absolute; font: inherit; font-size: 16px; letter-spacing: 0.18em; text-indent: 0.18em;
  text-transform: uppercase; color: #c5bda2; background: none; border: 0; cursor: pointer; min-height: 44px;
  min-width: 44px; padding: 8px 12px; display: flex; flex-direction: column; align-items: center; gap: 10px;
  text-shadow: 2px 2px 0 rgba(0,0,0,0.85); transition: none; z-index: 1; }
.px-extra .px-gem { display: block; margin-top: 5px; }
.px-extra .px-term { font-size: 11px; color: rgba(125,116,96,0.7); text-shadow: 2px 2px 0 rgba(0,0,0,0.8); }
.px-extra:hover, .px-extra:active, .px-extra:focus-visible, .px-extra.on { outline: none; color: rgb(243,239,44);
  text-shadow: 2px 2px 0 rgb(93,77,12); }
.px-extra:hover .px-term, .px-extra:active .px-term, .px-extra.on .px-term { color: var(--brass); }
.px-extra:active .px-gem { filter: brightness(1.6); }
.px-rose .px-extra-rest { right: -1px; top: calc(100% - 14px); transform: translateX(50%); }
.px-rose .px-extra-transport { right: -1px; top: -14px; transform: translateX(50%); }
.px-rose .px-extra-freemouse { left: -1px; top: -14px; transform: translateX(-50%); }
.px-rose .px-extra-travel { left: -1px; top: calc(100% - 14px); transform: translateX(-50%); }
.px-dial .px-extra-tactical { right: calc((100vw - min(560px, 86vw)) / 4); top: 50%; transform: translate(50%, -50%);
  flex-direction: row; gap: 10px; }
.px-dial .px-extra-cursor { left: calc((100vw - min(560px, 86vw)) / 4); top: 50%; transform: translate(-50%, -50%);
  flex-direction: row; gap: 10px; }
`;
let styled = false;
function style() {
  if (styled || typeof document === 'undefined') return;
  styled = true;
  const s = document.createElement('style');
  s.id = 'dff-dial-extras';
  s.textContent = CSS;
  document.head.appendChild(s);
}

/**
 * PHONE-DIAL (the user: "Rem travel and map and in place of magic add rest"): on the phone the dial is Skills, Items and, where Magic
 * stood, Rest. The map, the travel map and the spellbook are in the Tools panel. Everywhere else the host's own four stand.
 */
const onPhone = () => !!(/** @type {any} */ (globalThis).DffAndroid);
/** @param {any[]} entries */
export function phoneDial(entries) {
  if (!onPhone()) return entries;
  const kept = entries.filter((e) => e.dir !== 'w');   // Skills, Items and the Map stay; Rest stands where Magic was
  if (actionCode('Rest')) kept.push({ dir: 'w', id: 'rest', label: t('dial.rest', 'Rest'), open: () => pressAction('Rest') });
  return kept;
}

/**
 * Hangs the two doors on a mounted dial. `close(handoff)` the dial's own exit.
 * @param {HTMLElement} root the .px-dial @param {HTMLElement} rose the .px-rose @param {(handoff?: boolean) => void} close
 */
export function addDialExtras(root, rose, close) {
  if (onPhone()) { arrowLayout(rose); return; }   // PHONE-DIAL: its four are arms (phoneDial)
  style();
  const door = (cls, action, build) => {
    if (!actionCode(action)) return null;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `px-extra ${cls}`;
    build(b);
    b.onclick = (e) => {
      e.stopPropagation();
      close(true);   // the dial leaves first
      pressAction(action);
    };
    return b;
  };
  const corner = (cls, action, word, gemSel) => {
    const b = door(cls, action, (el) => {
      const gem = document.createElement('span');
      gem.className = 'px-gem';
      el.append(gem, document.createTextNode(word));
    });
    if (b) {
      rose.querySelector(gemSel)?.remove();   // the corner's gem is the door's own now
      rose.append(b);
    }
  };
  corner('px-extra-rest', 'Rest', 'Rest', '.px-corner.px-br');
  corner('px-extra-travel', 'TravelView', 'Travel', '.px-corner.px-bl');   // KIT118
  // the margins, each levelled with the rose's centre (the hint row sits under the rose)
  const margin = (cls, action, word, termFirst) => {
    const b = door(cls, action, (el) => {
      const term = document.createElement('span');
      term.className = 'px-term';
      term.textContent = '\u25c7';
      if (termFirst) el.append(term, document.createTextNode(word));
      else el.append(document.createTextNode(word), term);
    });
    if (!b) return;
    root.append(b);
    requestAnimationFrame(() => {
      if (rose.classList.contains('px-arrows')) return;   // KIT131: on the ring, placed there
      const r = rose.getBoundingClientRect(), o = root.getBoundingClientRect();
      if (r.height) b.style.top = `${r.top - o.top + r.height / 2}px`;
    });
  };
  if (circleWanted()) arrowLayout(rose);   // KIT132
}

// KIT132 (Vishesh: "use skyrim arrow select"): on a touch screen the rose is a direction pad - a long arrow points from
// the knot at each window (up Skills, right Items, down Map, left Magic) and two short ones at Travel and Rest in the
// lower corners. The whole wedge is the button, and the arrow under the finger lights. A keyboard player keeps the cross.
function circleWanted() {
  try {
    return !!(globalThis.DffAndroid || globalThis.matchMedia?.('(pointer: coarse)').matches);
  } catch {
    return false;
  }
}
const ARROW_CSS = `
.px-dial:has(.px-arrows) { grid-template-rows: 1fr; }
.px-dial:has(.px-arrows) .px-dialhint { display: none; }
.px-rose.px-arrows { width: min(680px, 84vw); height: min(520px, 90vh); }
.px-arrows .px-corner, .px-arrows .px-term, .px-arrows .px-extra .px-gem, .px-arrows .px-arm .px-c { display: none !important; }
.px-arrows .px-arm::before, .px-arrows .px-arm::after { display: none !important; }
.px-arrows .px-arm, .px-arrows .px-extra { position: absolute; display: flex; align-items: center; margin: 0; white-space: nowrap;
  box-sizing: border-box; letter-spacing: 0.14em; text-indent: 0; padding: 4px; gap: clamp(6px, 2vh, 14px); }
.px-arrows .px-arm { font-size: clamp(20px, 6.4vh, 30px); }
.px-arrows .px-extra { font-size: clamp(14px, 4.4vh, 20px); color: #b3ab92; }
.px-arrow { flex: none; order: 1; display: block; filter: drop-shadow(0 2px 2px rgba(0,0,0,0.9)); }
.px-arrow i { display: block; width: clamp(30px, 10vh, 46px); height: clamp(40px, 14vh, 64px);
  background: linear-gradient(90deg, #d8cfae 50%, #8d8469 50%); clip-path: polygon(50% 0, 100% 100%, 50% 76%, 0 100%); }
.px-arrows .px-extra .px-arrow i { width: clamp(18px, 6vh, 28px); height: clamp(24px, 8.4vh, 38px); opacity: 0.85; }
.px-arrows :is(.px-e, .px-w) .px-arrow { margin: 0 clamp(5px, 2vh, 10px); }
.px-arrows .px-e .px-arrow i { transform: rotate(90deg); }
.px-arrows .px-s .px-arrow i { transform: rotate(180deg); }
.px-arrows .px-w .px-arrow i { transform: rotate(-90deg); }
.px-arrows .px-extra-rest .px-arrow i { transform: rotate(125deg); }
.px-arrows .px-extra-travel .px-arrow i { transform: rotate(-125deg); }
.px-arrows :is(.px-arm, .px-extra):is(.on, :active, :focus-visible) { color: rgb(243,239,44); outline: none; }
.px-arrows :is(.px-arm, .px-extra):is(.on, :active, :focus-visible) .px-arrow { filter: drop-shadow(0 0 7px rgba(243,210,60,0.75)); }
.px-arrows :is(.px-arm, .px-extra):is(.on, :active, :focus-visible) .px-arrow i { background: linear-gradient(90deg, #fbf27a 50%, #d59a2c 50%); opacity: 1; }
.px-arrows .px-knot-outer { font-size: clamp(34px, 12vh, 56px); }
.px-arrows .px-knot-mid { font-size: clamp(18px, 6.4vh, 30px); }
.px-arrows .px-knot-core { font-size: clamp(8px, 2.6vh, 12px); }
@media (orientation: portrait) {
  .px-rose.px-arrows { width: 94vw; height: min(420px, 90vh); }
  .px-arrows .px-arm { font-size: 17px; letter-spacing: 0.08em; }
  .px-arrows .px-extra { font-size: 14px; }
  .px-arrows .px-arm .px-arrow i { width: 30px; height: 40px; }
}
`;
// each door's box on the rose, in percent: left, top, width, height; its flow, and which end its word stands at
const ARROW_BOXES = [
  ['.px-arm.px-n', 34, 0, 32, 42, 'column', 'flex-end'],
  ['.px-arm.px-s', 34, 58, 32, 42, 'column-reverse', 'flex-end'],
  ['.px-arm.px-w', 0, 36, 43, 28, 'row', 'flex-end'],
  ['.px-arm.px-e', 57, 36, 43, 28, 'row-reverse', 'flex-end'],
  ['.px-extra-travel', 4, 68, 30, 22, 'row', 'flex-end'],
  ['.px-extra-rest', 66, 68, 30, 22, 'row-reverse', 'flex-end'],
];
let arrowStyled = false;
function arrowLayout(rose) {
  if (!arrowStyled && typeof document !== 'undefined') {
    arrowStyled = true;
    const st = document.createElement('style');
    st.id = 'dff-dial-arrows';
    st.textContent = ARROW_CSS;
    document.head.appendChild(st);
  }
  rose.classList.add('px-arrows');
  for (const [sel, x, y, w, h, flow, end] of ARROW_BOXES) {
    const d = rose.querySelector(sel);
    if (!d) continue;
    const tip = document.createElement('span');
    tip.className = 'px-arrow';
    tip.setAttribute('aria-hidden', 'true');
    tip.append(document.createElement('i'));
    d.append(tip);
    const set = (k, v) => d.style.setProperty(k, v, 'important');
    set('left', `${x}%`); set('top', `${y}%`); set('right', 'auto'); set('bottom', 'auto');
    set('width', `${w}%`); set('height', `${h}%`); set('transform', 'none');
    set('flex-direction', flow); set('justify-content', end);
  }
}
