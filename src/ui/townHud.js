// @ts-check
// TOWN POLITICS ON THE SCREEN (Daggerfall Ultimate): the Town button, there while the player stands in a settlement or a war
// is on, its rim the colour of what the place is to them (on a phone it is a tab of the settings instead); and the panel over a battle or an army on its way.
import { t } from '../systems/textManager.js';
import { TOWN_INK } from './enhanced/enhancedTownHall.js';
import { PIXEL_STACK } from './pixelifyFive.js';

const CSS = `
.town-open { position: fixed; right: 24px; top: 46%; z-index: 21; min-width: 56px; min-height: 48px; padding: 4px 10px; font: 600 14px ${PIXEL_STACK}; color: #d8cfae; cursor: pointer;
  background: rgba(24,27,31,.72); border: 2px solid var(--town-ink, #93a3b3); text-shadow: 1px 1px 0 #000; touch-action: manipulation; }
.town-open[hidden], .town-hud[hidden] { display: none; } html.dff-editing .town-open[hidden] { display: inline-flex; }
.town-open > i { display: block !important; visibility: visible !important; opacity: 1; box-sizing: content-box; position: absolute; right: -5px; top: -5px; width: 12px; height: 12px; border-radius: 50%; background: var(--town-ink, #93a3b3); border: 2px solid #14171a; } .town-open[data-war="1"] > i { background: #e24040; }
.town-hud { position: fixed; top: 58px; right: calc(50% + 20px); z-index: 20; width: min(148px, 22vw); padding: 6px 9px; box-sizing: border-box; pointer-events: none; font-family: ${PIXEL_STACK}; font-size: 13px; line-height: 1.3; color: #e8e0c4;
  background: rgba(14,16,19,.62); border: 1px solid var(--town-ink, #93a3b3); text-shadow: 1px 1px 0 #000; }
.town-hud b { display: block; font-weight: 600; font-size: 12px; color: var(--town-ink, #93a3b3); } .town-hud p { display: flex; justify-content: space-between; gap: 8px; margin: 3px 0 1px; }
.town-hud .town-ord { display: flex; gap: 4px; margin-top: 6px; } .town-hud .town-ord button { flex: 1; min-width: 0; min-height: 40px; padding: 2px; pointer-events: auto; touch-action: manipulation; font: 600 12px/1.1 ${PIXEL_STACK}; color: #e8e0c4; background: rgba(40,44,50,.85); border: 1px solid rgba(224,176,58,.8); cursor: pointer; text-shadow: 1px 1px 0 #000; }
.town-hud s { display: block; height: 6px; background: rgba(0,0,0,.6); } .town-hud s > i { display: block; height: 100%; }
@media (max-width: 820px) { .town-hud { right: calc(50% - 74px); } }
html.dff-menu:not(.dff-editing) :is(.town-hud, .town-open) { visibility: hidden; }
`;

/** @param {{ open: () => void, order?: () => void, form?: () => void, doc?: Document }} o */
export function createTownHud({ open, order, form, doc = globalThis.document }) {
  let btn = /** @type {any} */ (null), panel = /** @type {any} */ (null), last = '';
  function make() {
    const style = doc.createElement('style');
    style.textContent = CSS;
    btn = doc.createElement('button');
    btn.type = 'button'; btn.className = 'town-open'; btn.hidden = true;
    btn.setAttribute('aria-label', t('dff.town.hall', 'Town hall'));
    btn.append(t('dff.town.button', 'Town'), doc.createElement('i'));
    for (const e of ['pointerdown', 'mousedown', 'touchstart']) btn.addEventListener(e, (/** @type {Event} */ x) => x.stopPropagation(), { passive: true });
    btn.addEventListener('click', (/** @type {Event} */ e) => { e.stopPropagation(); btn.blur(); open(); });
    panel = doc.createElement('div');
    panel.className = 'town-hud'; panel.hidden = true;
    doc.body.append(style, panel);
    if (!(/** @type {any} */ (globalThis).DffAndroid)) doc.body.append(btn);   // the phone's is in the settings, on the Town tab
  }
  const bar = (/** @type {string} */ label, /** @type {number} */ n, /** @type {number} */ of, /** @type {string} */ ink) => {
    const p = doc.createElement('p'), a = doc.createElement('span'), b = doc.createElement('span'), s = doc.createElement('s'), i = doc.createElement('i');
    a.textContent = label; b.textContent = String(n); p.append(a, b);
    i.style.width = `${of > 0 ? Math.round((n / of) * 100) : 0}%`; i.style.background = ink; s.append(i);
    return [p, s];
  };
  const leader = (/** @type {string} */ name) => { const p = doc.createElement('p'); p.textContent = t('dff.town.hudWith', '{name} leads', { name }); return p; };   // co-op: a friend's battle
  /** The two that are pressed in the fight itself: what to do, and how to stand. */
  function orders(/** @type {any} */ b) {
    const row = doc.createElement('div');
    row.className = 'town-ord';
    for (const [label, press] of /** @type {[string, (() => void)|undefined][]} */ ([[b.order, order], [b.form, form]])) {
      const x = doc.createElement('button');
      x.type = 'button'; x.textContent = label;
      for (const e of ['pointerdown', 'mousedown', 'touchstart']) x.addEventListener(e, (y) => y.stopPropagation(), { passive: true });
      x.addEventListener('click', (y) => { y.stopPropagation(); x.blur(); press?.(); });
      row.append(x);
    }
    return row;
  }
  return {
    /** `v` null: nothing to say. Else `{ stance, war, battle: { town, foes, foesOf, friends, friendsOf } | null, coming: string | null }`. Touches the page only when it changes. */
    draw(/** @type {any} */ v) {
      const sig = v ? JSON.stringify(v) : '';
      if (sig === last) return;
      last = sig;
      if (!btn) make();
      btn.hidden = !v;
      panel.hidden = !v || !(v.battle || v.coming);
      if (!v) return;
      btn.style.setProperty('--town-ink', /** @type {any} */ (TOWN_INK)[v.stance] ?? TOWN_INK.neutral);
      btn.dataset.war = v.war ? '1' : '0';
      if (panel.hidden) return;
      panel.style.setProperty('--town-ink', TOWN_INK.enemy);
      const head = doc.createElement('b');
      if (v.battle) {
        const b = v.battle;
        head.textContent = t('dff.town.hudBattle', 'Battle for {town}', { town: b.town });
        panel.replaceChildren(head, ...bar(t('dff.town.hudFoes', 'Enemy soldiers'), b.foes, b.foesOf, TOWN_INK.enemy), ...(b.friendsOf ? [...bar(t('dff.town.hudFriends', 'Your soldiers'), b.friends, b.friendsOf, TOWN_INK.ally), ...(b.with ? [leader(b.with)] : [orders(b)])] : []));
      } else { const p = doc.createElement('p'); p.textContent = v.coming; head.textContent = t('dff.town.hudWar', 'War'); panel.replaceChildren(head, p); }
    },
    remove() { btn?.remove(); panel?.remove(); btn = panel = null; last = ''; },
  };
}
