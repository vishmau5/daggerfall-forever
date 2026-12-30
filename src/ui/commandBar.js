// @ts-check
// COMMAND MODE ON THE SCREEN (Daggerfall Ultimate): a small bar under the compass with two pages, the horse and the soldiers, each a
// few tiles that tell them what to do while the game runs. The world opens it (scenes/world.js), and says what the two are doing.
import { t } from '../systems/textManager.js';
import { HORSE_MODE, TRANSPORT } from '../systems/horse/horseCartLaw.js';
import { PIXEL_STACK } from './pixelifyFive.js';
import { isTouchDevice } from './touch/touchDevice.js';

const CSS = `
.cmdbar { position: fixed; left: 50%; top: 64px; transform: translateX(-50%); z-index: 21; width: min(340px, calc(100vw - 24px)); box-sizing: border-box; padding: 3px 4px 4px; font-family: ${PIXEL_STACK}; -webkit-font-smoothing: none;
  color: #e6dec6; background: rgba(14,16,19,.72); border: 2px solid #cfc7a8; text-shadow: 1px 1px 0 #050608; user-select: none; -webkit-user-select: none; }
.cmdbar[hidden] { display: none; }
.cmdbar button { min-width: 0; min-height: 36px; margin: 0; padding: 1px 2px; text-align: center; font: inherit; font-size: 11.5px; line-height: 1.1; color: inherit; text-shadow: inherit; background: rgba(38,42,50,.86); border: 2px solid #6d6a5c; border-radius: 0; cursor: pointer; touch-action: manipulation; }
.cmdbar button.on { border-color: #d9c48a; color: rgb(243,239,44); }
.cmdbar button[disabled] { opacity: .45; cursor: default; }
.cmdbar-head { display: grid; grid-template-columns: 1fr 1fr 44px; gap: 3px; } .cmdbar-head button { min-height: 32px; font-size: 12px; }
.cmdbar-say { margin: 2px; font-size: 11.5px; line-height: 1.2; text-align: center; color: #d9c48a; }
.cmdbar-acts { display: grid; grid-template-columns: repeat(var(--cb-cols, 4), minmax(0, 1fr)); gap: 3px; }
html.dff-menu:not(.dff-editing) .cmdbar { visibility: hidden; }
`;

/** The bar's look, once a page (ui/dwemerBar.js wears it too). */
export function styleCommand(/** @type {Document} */ doc) { if (doc.getElementById?.('cmdbar-css')) return; const s = doc.createElement('style'); s.id = 'cmdbar-css'; s.textContent = CSS; (doc.head ?? doc.body).append(s); }

/** What the horse is doing, in words, off horseCart.js stableView(). */
export function horseSays(/** @type {any} */ h) {
  if (!h) return t('dff.cmd.hOff', 'Horses that stand in the world are off (Settings, Transport).');
  if (!h.hasHorse) return t('dff.cmd.hNone', 'You have no horse.');
  const name = h.horseName || t('dff.cmd.hYours', 'Your horse');
  if (h.transport === TRANSPORT.Horse || h.transport === TRANSPORT.Cart) return t('dff.cmd.hRide', '{name}: you are in the saddle', { name });
  if (h.horseMode === HORSE_MODE.FollowingPlayer) return t('dff.cmd.hFollow', '{name}: follows you', { name });
  if (h.horseMode === HORSE_MODE.LooseStationary) return h.horseAt != null ? t('dff.cmd.hWaitAt', '{name}: waits, {n} m away', { name, n: h.horseAt }) : t('dff.cmd.hWait', '{name}: waits far from here', { name });
  if (h.horseMode === HORSE_MODE.HitchedToWagon) return t('dff.cmd.hWagon', '{name}: with the wagon', { name });
  return h.horseStabled ? t('dff.cmd.hStable', '{name}: in the stable', { name }) : t('dff.cmd.hWith', '{name}: with you', { name });
}
/** The horse's tiles. */
export function horseActs(/** @type {any} */ h) {
  if (!h?.hasHorse) return [];
  const rides = h.transport === TRANSPORT.Horse || h.transport === TRANSPORT.Cart, follows = h.horseMode === HORSE_MODE.FollowingPlayer;
  return [
    { id: 'horse:come', label: t('dff.cmd.come_', 'Come here'), off: rides },
    { id: 'horse:follow', label: t('dff.cmd.follow', 'Follow me'), on: follows, off: rides },
    { id: 'horse:stay', label: t('dff.cmd.stay', 'Wait here'), on: h.horseMode === HORSE_MODE.LooseStationary, off: rides },
    { id: 'horse:mount', label: rides ? t('dff.cmd.down', 'Get down') : t('dff.cmd.mount', 'Mount') },
    { id: 'horse:away', label: t('dff.cmd.away', 'To the stable'), off: rides },
  ];
}
/** The soldiers' line, off townPolitics.command.view(). */
export function menSay(/** @type {any} */ m) {
  if (!m?.on) return t('dff.cmd.mOff', 'Town politics is off, so no soldiers follow you.');
  if (m.battle) return t('dff.cmd.mBattle', 'Yours {a}, enemy {b}', { a: m.battle.friends + m.n, b: m.battle.foes });
  if (m.n) return t('dff.cmd.mWith', '{n} soldiers with you', { n: m.n });
  return m.offer ? (m.offer.price ? t('dff.cmd.mHire', 'No soldiers yet. {n} here ask {g} gold.', { n: m.offer.n, g: m.offer.price }) : t('dff.cmd.mNone', 'No soldiers yet. {n} of yours are here.', { n: m.offer.n })) : t('dff.cmd.mTown', 'No soldiers with you. Go to a town to bring some.');
}
/** The soldiers' tiles. */
export function menActs(/** @type {any} */ m) {
  if (!m?.on) return [];
  const led = m.n > 0 || m.battle, one = (/** @type {string} */ id) => ({ id: `men:${id}`, label: m.orders[id], on: m.order === id });
  return [
    ...(led ? [one('follow'), one('hold'), { id: 'men:go', label: t('dff.cmd.go', 'Go there'), on: m.order === 'go' }, one('charge'), one('back'), { id: 'men:form', label: t('dff.cmd.form', 'Shape: {f}', { f: m.form }), short: m.form }] : []),
    ...(m.offer ? [{ id: 'men:bring', label: m.offer.price ? t('dff.cmd.hire', 'Hire {n}: {g} gold', { n: m.offer.n, g: m.offer.price }) : t('dff.cmd.bring', 'Bring {n} soldiers', { n: m.offer.n }) }] : []),
    ...(m.n > 0 && !m.battle ? [{ id: 'men:home', label: t('dff.cmd.sendHome', 'Send home') }] : []),
  ];
}

/** The controller's button each is on, drawn or held in the hands: the arrows and A, X, B, Y. */
export const COMMAND_PAD = Object.freeze({ 'horse:come': 'Up', 'horse:follow': 'A', 'horse:stay': 'X', 'horse:mount': 'Y', 'horse:away': 'B',
  'men:charge': 'Up', 'men:back': 'Down', 'men:form': 'Left', 'men:go': 'Right', 'men:follow': 'A', 'men:hold': 'X', 'men:bring': 'Y', 'men:home': 'B' });
/** The words short enough to stand under a round button. */
const SHORT = () => /** @type {Record<string, string>} */ ({ 'horse:come': t('dff.cmd.s.come', 'Come'), 'horse:follow': t('dff.cmd.s.follow', 'Follow'), 'horse:stay': t('dff.cmd.s.wait', 'Wait'), 'horse:away': t('dff.cmd.s.stable', 'Stable'),
  'men:charge': t('dff.cmd.s.charge', 'Charge'), 'men:back': t('dff.cmd.s.back', 'Fall back'), 'men:follow': t('dff.cmd.s.follow', 'Follow'), 'men:hold': t('dff.cmd.s.hold', 'Hold'), 'men:home': t('dff.cmd.s.home', 'Home'), 'men:bring': t('dff.cmd.s.bring', 'Bring men') });
/** What each button does now: { A: { id, label, on } }. One with nothing to tell keeps its own work. */
export const padOf = (/** @type {any[]} */ acts) => { const s = SHORT(); return Object.fromEntries(acts.filter((a) => !a.off).map((a) => [/** @type {any} */ (COMMAND_PAD)[a.id], { ...a, label: a.short ?? s[a.id] ?? a.label }])); };

/** `padded()` the phone's own arrows and A X B Y are on the screen (android/web/android.js): the commands are on them, and the bar is
 *  the two names and a line. @param {{ press: (id: string) => void, close: () => void, padded?: () => boolean, doc?: Document }} o */
export function createCommandBar({ press, close, padded = () => !!(/** @type {any} */ (globalThis).__dffPadOn?.()), doc = globalThis.document }) {
  let pad = /** @type {Record<string, any>} */ ({});
  /** The phone's buttons told what they are now (null: themselves again). */
  const tellPad = (/** @type {any} */ x) => { /** @type {any} */ (globalThis).__dffCmd = x; globalThis.dispatchEvent?.(new Event('dff-cmd-pad')); };
  let box = /** @type {any} */ (null), page = 'horse', last = '', seen = /** @type {any} */ (null);
  let shownActs = /** @type {any[]} */ ([]);
  let keyBound = false;
  const onPcKey = (/** @type {KeyboardEvent} */ e) => {
    if (!box || box.hidden || padded() || isTouchDevice()) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      page = page === 'horse' ? 'men' : 'horse';
      paint();
      return;
    }
    const idx = Number(e.key) - 1;
    if (Number.isInteger(idx) && idx >= 0 && idx < shownActs.length) {
      const a = shownActs[idx];
      if (a && !a.off) {
        e.preventDefault();
        e.stopPropagation();
        press(a.id);
      }
    }
  };
  const button = (/** @type {any} */ a, /** @type {() => void} */ run, /** @type {string} */ keyHint = '') => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = keyHint ? `[${keyHint}] ${a.label}` : a.label;
    b.disabled = !!a.off;
    b.className = a.on ? 'on' : '';
    if (a.id) b.dataset.act = a.id;
    b.addEventListener('click', (e) => { e.stopPropagation(); b.blur(); run(); });
    return b;
  };
  function paint() {
    const v = seen, acts = page === 'horse' ? horseActs(v.horse) : menActs(v.men), says = page === 'horse' ? horseSays(v.horse) : menSay(v.men);
    const slim = padded(), pc = !slim && !isTouchDevice(), sig = JSON.stringify([page, says, acts, slim, pc]);
    if (sig === last) return;
    last = sig;
    shownActs = acts;
    pad = padOf(acts);
    tellPad(slim ? { acts: pad, press: (/** @type {string} */ b) => hit(b) } : null);
    if (!box) {
      styleCommand(doc);
      box = doc.createElement('div'); box.className = 'cmdbar';
      for (const e of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) box.addEventListener(e, (/** @type {Event} */ x) => x.stopPropagation(), { passive: true });
      doc.body.append(box);
      if (!keyBound && doc.defaultView?.addEventListener) {
        doc.defaultView.addEventListener('keydown', onPcKey, true);
        keyBound = true;
      }
    }
    const head = doc.createElement('div'), line = doc.createElement('div'), grid = doc.createElement('div');
    head.className = 'cmdbar-head'; line.className = 'cmdbar-say'; grid.className = 'cmdbar-acts';
    const turn = (/** @type {string} */ p) => () => { page = p; paint(); };
    head.append(
      button({ label: t('dff.cmd.horse', 'Horse'), on: page === 'horse' }, turn('horse')),
      button({ label: t('dff.cmd.soldiers', 'Soldiers'), on: page === 'men' }, turn('men')),
      button({ id: 'close', label: pc ? 'Esc' : '\u2715' }, close),
    );
    line.textContent = says;
    const cols = acts.length > 6 ? 4 : acts.length < 3 ? Math.max(1, acts.length) : 3;
    grid.style.setProperty('--cb-cols', String(cols));
    grid.append(...acts.map((a, i) => button(a, () => press(a.id), pc && i < 9 ? String(i + 1) : '')));
    box.replaceChildren(head, line, ...(slim ? [] : [grid]));
    doc.documentElement.style.setProperty('--dff-helm-h', `${60 + (slim ? 0 : 39 * Math.ceil(acts.length / cols))}px`);   // the phone's messages stand under it (android/web/android.js)
  }
  /** A button of the controller pressed: whether it was a command. */
  function hit(/** @type {string} */ b) { const a = pad[b]; if (!a || !box || box.hidden) return false; press(a.id); return true; }
  return {
    hit,
    get up() { return !!box && !box.hidden; },
    /** `v` null: down. Else `{ horse: stableView(), men: command.view() }`. */
    draw(/** @type {any} */ v) {
      if (!v) { if (box && !box.hidden) { box.hidden = true; last = ''; tellPad(null); doc.documentElement.classList.remove('dff-cmd'); } return; }
      seen = v;
      paint();
      if (box.hidden || !doc.documentElement.classList.contains('dff-cmd')) { box.hidden = false; doc.documentElement.classList.add('dff-cmd'); }
    },
    turn(/** @type {string} */ p) { page = p; },
  };
}
