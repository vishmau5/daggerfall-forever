// @ts-check
// THE CREATOR'S BAR (Daggerfall Ultimate): while a thing is in hand, the presses that turn, raise, grow and set it down. It
// stands at the foot of the screen, where the hotbar is (put away meanwhile, with the fight's buttons - `html.dff-creating`),
// between the thumbs: the left still walks and the right still looks. It decides nothing: `press(what)` is the desk's.
import { t } from '../systems/textManager.js';
import { PIXEL_STACK } from './pixelifyFive.js';

const ID = 'creator-bar';
const CSS = `
#creator-bar { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 8px); transform: translateX(-50%); z-index: 37; width: min(720px, calc(100vw - 24px)); box-sizing: border-box; padding: 4px 6px 6px;
  display: flex; flex-direction: column; gap: 4px; font-family: ${PIXEL_STACK}; color: #d8cfae; background: rgba(14,16,19,.86); border: 2px solid rgba(125,116,96,.7); touch-action: none; user-select: none; -webkit-user-select: none; }
#creator-bar .cb-line { display: flex; align-items: center; gap: 5px; } #creator-bar .cb-name { flex: 1; min-width: 0; text-align: center; font-size: 15px; color: rgb(243,239,44); text-shadow: 1px 1px 0 #000; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#creator-bar button { flex: 1 1 0; display: flex; align-items: center; justify-content: center; text-align: center; min-width: 0; min-height: 42px; padding: 2px 3px; font: 600 14px/1.1 ${PIXEL_STACK}; color: #d8cfae; background: rgba(38,42,48,.9); border: 2px solid rgba(125,116,96,.55); border-radius: 0; cursor: pointer; touch-action: none; }
#creator-bar button:active { background: rgba(80,70,40,.95); } #creator-bar button[aria-pressed=true] { color: rgb(243,239,44); border-color: #e0b03a; } #creator-bar button:disabled { opacity: .4; }
#creator-bar .cb-step { flex: 0 0 58px; min-height: 36px; font-size: 18px; } #creator-bar .cb-step[hidden] { display: none; } #creator-bar .cb-go { border-color: #e0b03a; color: rgb(243,239,44); flex-grow: 1.6; } #creator-bar .cb-off { color: #f0a79a; }
html.dff-creating :is(.town-open, .town-hud) { display: none !important; }
html.dff-menu #creator-bar { visibility: hidden; }
@media (max-width: 520px) { #creator-bar .cb-all { flex-wrap: wrap; } #creator-bar .cb-all button { flex-basis: 15%; } }
`;

/** @param {{ press: (what: string) => void, doc?: Document }} o */
export function createCreatorBar({ press, doc = globalThis.document }) {
  let root = /** @type {any} */ (null), last = '';
  const parts = /** @type {Record<string, any>} */ ({});
  let again = /** @type {any} */ (null);
  const stop = () => { clearTimeout(again); again = null; };
  function button(/** @type {string} */ what, /** @type {string} */ text, /** @type {string} */ label, cls = '', keep = false) {
    const b = doc.createElement('button');
    b.type = 'button'; b.textContent = text; b.className = cls; b.setAttribute('aria-label', label); b.title = label;
    // a turn, a rise or a push goes on while the finger stays
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); stop(); press(what); if (keep) { const go = () => { press(what); again = setTimeout(go, 90); }; again = setTimeout(go, 380); } });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, (e) => { e.stopPropagation(); stop(); });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(what); } });
    parts[what] = b;
    return b;
  }
  const line = (/** @type {any[]} */ ...kids) => { const d = doc.createElement('div'); d.className = 'cb-line'; d.append(...kids); return d; };
  function make() {
    if (!doc.getElementById(`${ID}-style`)) { const s = doc.createElement('style'); s.id = `${ID}-style`; s.textContent = CSS; doc.head.append(s); }
    root = doc.createElement('div');
    root.id = ID; root.setAttribute('role', 'toolbar'); root.setAttribute('aria-label', t('dff.make.title', 'Creator'));
    for (const n of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup', 'click', 'wheel']) root.addEventListener(n, (/** @type {Event} */ e) => e.stopPropagation(), { passive: true });
    parts.name = doc.createElement('div'); parts.name.className = 'cb-name'; parts.name.setAttribute('role', 'status');
    parts.list = line(button('left', '\u25c0', t('dff.make.left', 'Push left'), 'cb-step cb-push', true), button('right', '\u25b6', t('dff.make.right', 'Push right'), 'cb-step cb-push', true), button('prev10', '\u00ab', t('dff.make.prev10', 'Ten back'), 'cb-step', true), button('prev', '\u2039', t('dff.make.prev', 'The one before'), 'cb-step', true), parts.name, button('next', '\u203a', t('dff.make.next', 'The next one'), 'cb-step', true), button('next10', '\u00bb', t('dff.make.next10', 'Ten on'), 'cb-step', true), button('back', '\u25bc', t('dff.make.nearer', 'Pull nearer'), 'cb-step cb-push', true), button('ahead', '\u25b2', t('dff.make.farther', 'Push away'), 'cb-step cb-push', true));
    root.append(parts.list,
      line(button('turnL', '\u21ba', t('dff.make.turnL', 'Turn left'), '', true), button('turnR', '\u21bb', t('dff.make.turnR', 'Turn right'), '', true), button('up', t('dff.make.up', 'Up'), t('dff.make.upLong', 'Raise it'), '', true), button('down', t('dff.make.down', 'Down'), t('dff.make.downLong', 'Lower it'), '', true),
        button('smaller', '\u2212', t('dff.make.smaller', 'Smaller'), '', true), button('bigger', '+', t('dff.make.bigger', 'Bigger'), '', true),
        button('snap', '', t('dff.make.snapLong', 'Set it on a grid')), button('hold', t('dff.make.hold', 'Hold'), t('dff.make.holdLong', 'Leave it where it is and push it by hand')), button('done', t('dff.make.done', 'Done'), t('dff.make.doneLong', 'Put it away'), 'cb-off'), button('place', t('dff.make.place', 'Place'), t('dff.make.placeLong', 'Set it down here'), 'cb-go')));
    root.lastChild.classList.add('cb-all');
    doc.body.append(root);
    doc.documentElement.classList.add('dff-creating');
  }
  return {
    /** `v` null: put away. Else { name, list, snap, held, ready, sized }. */
    draw(/** @type {any} */ v) {
      const sig = v ? JSON.stringify(v) : '';
      if (sig === last) return;
      last = sig;
      if (!v) { stop(); root?.remove(); root = null; doc?.documentElement?.classList?.remove('dff-creating'); return; }
      if (!root) make();
      parts.name.textContent = v.name;
      for (const k of ['prev', 'next', 'prev10', 'next10']) parts[k].hidden = !v.list || v.held;   // held, the pushes stand in their place
      for (const k of ['left', 'right', 'back', 'ahead']) parts[k].hidden = !v.held;
      parts.snap.textContent = v.snap; parts.hold.setAttribute('aria-pressed', String(!!v.held)); parts.place.disabled = !v.ready;
      parts.smaller.disabled = parts.bigger.disabled = !v.sized;
    },
    up: () => root != null,
  };
}
