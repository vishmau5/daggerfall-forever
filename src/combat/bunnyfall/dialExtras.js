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
 * Hangs the two doors on a mounted dial. `close(handoff)` the dial's own exit.
 * @param {HTMLElement} root the .px-dial @param {HTMLElement} rose the .px-rose @param {(handoff?: boolean) => void} close
 */
export function addDialExtras(root, rose, close) {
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
  corner('px-extra-transport', 'Transport', 'Transport', '.px-corner.px-tr');   // KIT119
  corner('px-extra-freemouse', 'ActivateCursor', 'Free mouse', '.px-corner.px-tl');   // KIT119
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
      if (rose.classList.contains('px-circle')) return;   // KIT131: on the ring, placed there
      const r = rose.getBoundingClientRect(), o = root.getBoundingClientRect();
      if (r.height) b.style.top = `${r.top - o.top + r.height / 2}px`;
    });
  };
  margin('px-extra-tactical', 'TacticalPause', 'Tactical', true);
  margin('px-extra-cursor', 'FreeMouse', 'Cursor', false);   // KIT118
  if (circleWanted()) circleLayout(root, rose);   // KIT131
}

// KIT131 ("Make all on the same circle"): on a touch screen every door stands on ONE ring round the knot, clockwise
// from the top - Skills, Transport, Items, Tactical, Rest, Map, Travel, Cursor, Magic, Free mouse - the arms' rules
// and terminals folded away, the ring drawn as one brass ellipse. A keyboard player keeps the cross.
const CIRCLE_ORDER = ['.px-arm.px-n', '.px-extra-transport', '.px-arm.px-e', '.px-extra-tactical', '.px-extra-rest',
  '.px-arm.px-s', '.px-extra-travel', '.px-extra-cursor', '.px-arm.px-w', '.px-extra-freemouse'];
function circleWanted() {
  try {
    return !!(globalThis.DffAndroid || globalThis.matchMedia?.('(pointer: coarse)').matches);
  } catch {
    return false;
  }
}
const CIRCLE_CSS = `
.px-rose.px-circle::before { content: ''; position: absolute; left: 4%; right: 4%; top: 7%; bottom: 7%;
  border: 2px solid rgba(125,116,96,0.5); border-radius: 50%; pointer-events: none; }
.px-rose.px-circle .px-arm::before, .px-rose.px-circle .px-arm::after, .px-rose.px-circle .px-term,
.px-rose.px-circle .px-corner { display: none; }
.px-rose.px-circle .px-arm, .px-rose.px-circle .px-extra { font-size: 15px; letter-spacing: 0.12em; text-indent: 0.12em;
  padding: 6px 8px; gap: 4px; flex-direction: column; white-space: nowrap; }
.px-rose.px-circle .px-arm .px-c { display: none; }
.px-rose.px-circle .px-extra .px-gem { margin: 0; }
.px-rose.px-circle .px-arm.on, .px-rose.px-circle .px-extra.on { transform: translate(-50%,-50%) scale(1.12) !important; }
`;
let circleStyled = false;
function circleLayout(root, rose) {
  if (!circleStyled && typeof document !== 'undefined') {
    circleStyled = true;
    const st = document.createElement('style');
    st.id = 'dff-dial-circle';
    st.textContent = CIRCLE_CSS;
    document.head.appendChild(st);
  }
  rose.classList.add('px-circle');
  const doors = CIRCLE_ORDER.map((sel) => rose.querySelector(sel) ?? root.querySelector(sel)).filter(Boolean);
  const n = doors.length;
  doors.forEach((d, i) => {
    if (d.parentNode !== rose) rose.append(d);   // the margins come onto the ring
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    const st = d.style;
    for (const k of ['right', 'bottom']) st.setProperty(k, 'auto', 'important');
    st.setProperty('left', `${50 + Math.cos(a) * 46}%`, 'important');
    st.setProperty('top', `${50 + Math.sin(a) * 43}%`, 'important');
    st.setProperty('transform', 'translate(-50%,-50%)', 'important');
  });
}

