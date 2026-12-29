// @ts-check
// DWEMER MODE ON THE SCREEN (Daggerfall Ultimate): Command Mode's bar (ui/commandBar.js, whose look and buttons these are), for the Dwemer
// devices: a name, a line and up to eight things to do on the arrows and A, X, B, Y. systems/dwemer/dwemerDesk.js says what they are.
import { styleCommand } from './commandBar.js';
const ORDER = ['Up', 'Left', 'Right', 'Down', 'A', 'X', 'Y', 'B'], SIGN = /** @type {Record<string, string>} */ ({ Up: '\u2191', Down: '\u2193', Left: '\u2190', Right: '\u2192' });
/** `page()` -> { title, line, acts: { A: { id, label, short, on, off } } }. @param {{ press: (id: string) => void, close: () => void, padded?: () => boolean, doc?: Document }} o */
export function createDwemerBar({ press, close, padded = () => !!(/** @type {any} */ (globalThis).__dffPadOn?.()), doc = globalThis.document }) {
  let box = /** @type {any} */ (null), last = '', acts = /** @type {Record<string, any>} */ ({});
  const tellPad = (/** @type {any} */ x) => { /** @type {any} */ (globalThis).__dffCmd = x; globalThis.dispatchEvent?.(new Event('dff-cmd-pad')); };
  function hit(/** @type {string} */ b) { const a = acts[b]; if (!a || a.off || !box || box.hidden) return false; press(a.id); return true; }
  function paint(/** @type {any} */ v) {
    const slim = padded(), sig = JSON.stringify([v, slim]);
    if (sig === last) return;
    last = sig; acts = v.acts;
    tellPad(slim ? { acts: Object.fromEntries(Object.entries(acts).filter(([, a]) => !a.off).map(([k, a]) => [k, { ...a, label: a.short ?? a.label }])), press: (/** @type {string} */ b) => hit(b) } : null);
    if (!box) { styleCommand(doc); box = doc.createElement('div'); box.className = 'cmdbar dwbar'; for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) box.addEventListener(e, (/** @type {Event} */ x) => x.stopPropagation(), { passive: true }); doc.body.append(box); }
    const el = (/** @type {string} */ tag, /** @type {string} */ cls, text = '') => { const x = doc.createElement(tag); x.className = cls; x.textContent = text; return x; };
    const head = el('div', 'cmdbar-head'), name = el('div', 'cmdbar-say', v.title), shut = /** @type {any} */ (el('button', '', '\u2715')), line = el('div', 'cmdbar-say', v.line), grid = el('div', 'cmdbar-acts');
    head.style.gridTemplateColumns = '1fr 44px'; name.style.fontSize = '13px'; name.style.alignSelf = 'center'; name.style.color = 'rgb(243,239,44)';
    shut.type = 'button'; shut.dataset.act = 'close'; shut.addEventListener('click', (/** @type {any} */ e) => { e.stopPropagation(); shut.blur(); close(); });
    head.append(name, shut);
    const list = ORDER.filter((k) => acts[k]);
    grid.style.setProperty('--cb-cols', '4');
    if (!slim) for (const k of list) { const a = acts[k], b = /** @type {any} */ (el('button', a.on ? 'on' : '', `${SIGN[k] ?? k} ${a.label}`)); b.type = 'button'; b.disabled = !!a.off; b.dataset.act = a.id; b.addEventListener('click', (/** @type {any} */ e) => { e.stopPropagation(); b.blur(); press(a.id); }); grid.append(b); }
    box.replaceChildren(head, line, ...(slim || !list.length ? [] : [grid]));
    doc.documentElement.style.setProperty('--dff-helm-h', `${66 + (slim ? 0 : 39 * Math.ceil(list.length / 4))}px`);
  }
  return {
    hit,
    get up() { return !!box && !box.hidden; },
    draw(/** @type {any} */ v) {
      if (!v) { if (box && !box.hidden) { box.hidden = true; last = ''; tellPad(null); doc.documentElement.classList.remove('dff-cmd'); } return; }
      paint(v);
      if (box.hidden || !doc.documentElement.classList.contains('dff-cmd')) { box.hidden = false; doc.documentElement.classList.add('dff-cmd'); }
    },
  };
}
