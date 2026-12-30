// @ts-check
// TACTICAL MODE'S ORDERS (Daggerfall Ultimate): the player's fighters down the left of the screen, with what each is doing and by which rule; one tapped, or all;
// then an order, then whom it is for - an enemy or the ground on the screen, a friend in the list. With no order chosen an enemy tapped is attacked and the ground
// tapped is walked to. The orders are kept for when time runs again. The world opens it with the pause and draws it (scenes/world.js).
import { t } from '../systems/textManager.js';
import { AP, PP, VALOR, VALOR_MOST, DEEDS, SHELVES, canDo, costOf, deedWord, valorWord } from '../systems/squad/gambitLaw.js';

const ID = 'dff-tactics';
const CSS = `
#${ID} { position: fixed; inset: 0; z-index: 24; pointer-events: none; font-family: var(--data, 'Barlow Semi Condensed', system-ui, sans-serif); color: #e6dec6; user-select: none; -webkit-user-select: none; text-shadow: 1px 1px 0 #050608; }
#${ID}[hidden] { display: none; }
/* giving orders: the HUD and the touch buttons stand aside; the phone's own Resume and Inspect stay (android/web/android.js #dff-tac) */
html.${ID}-on body > *:not(#${ID}):not(#dff-tac):not(canvas):not(:has(canvas)):not(#enhanced-townhall) { opacity: 0 !important; pointer-events: none !important; }
html.${ID}-on #dff-tac { top: 6px !important; }
#${ID} button { font: inherit; color: inherit; text-shadow: inherit; cursor: pointer; touch-action: manipulation; border-radius: 0; margin: 0; pointer-events: auto; }
#${ID} .tx-men { position: absolute; left: max(8px, env(safe-area-inset-left)); top: 54px; bottom: 76px; width: min(196px, 27vw); display: flex; flex-direction: column; gap: 4px; overflow-y: auto; pointer-events: auto; scrollbar-width: none; overscroll-behavior: contain; }
#${ID} .tx-man { flex: none; position: relative; min-height: 42px; padding: 3px 7px 6px; text-align: left; background: rgba(14,16,19,.8); border: 2px solid #6d6a5c; font-size: 12.5px; line-height: 1.2; }
#${ID} .tx-man.on { border-color: #e0b03a; background: rgba(70,58,26,.88); }
#${ID} .tx-man b { display: block; font-weight: 600; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
#${ID} .tx-man span { display: block; opacity: .85; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 12px; }
#${ID} .tx-man span.hand { color: rgb(243,239,44); opacity: 1; }
#${ID} .tx-man i { position: absolute; left: 0; bottom: 2px; height: 2px; background: #b04a3c; } #${ID} .tx-man i.mp { bottom: 0; background: #4f74c4; }
#${ID} .tx-man u { position: absolute; right: 5px; top: 3px; text-decoration: none; font-size: 10px; letter-spacing: 1px; color: #e0b03a; } #${ID} .tx-man u em { font-style: normal; color: #7fb4e8; } #${ID} .tx-man b { padding-right: 62px; }
#${ID} .tx-cast { position: absolute; right: max(8px, env(safe-area-inset-right)); top: 54px; padding: 4px 9px; font-size: 13px; line-height: 1.35; text-align: right; background: rgba(14,16,19,.82); border: 1px solid #6d6a5c; } #${ID} .tx-cast b { color: #9fce7c; } #${ID} .tx-cast b.bad { color: #e88a78; }
#${ID} .tx-bar { position: absolute; left: 0; right: 0; bottom: max(6px, env(safe-area-inset-bottom)); display: flex; flex-direction: column; align-items: center; gap: 4px; }
#${ID} .tx-say { padding: 3px 12px; font-size: 13px; background: rgba(14,16,19,.82); border: 1px solid rgba(224,176,58,.55); }
#${ID} .tx-row { display: flex; gap: 4px; max-width: calc(100vw - 16px); overflow-x: auto; pointer-events: auto; scrollbar-width: none; overscroll-behavior: contain; }
#${ID} .tx-row button { flex: none; min-height: 40px; min-width: 44px; padding: 2px 10px; font-size: 13px; background: rgba(38,42,50,.92); border: 2px solid #6d6a5c; }
#${ID} .tx-row button.on { border-color: #e0b03a; color: rgb(243,239,44); } #${ID} .tx-row button:disabled { opacity: .5; } #${ID} .tx-row button.tx-plan { border-color: #8a7a4c; }
`;

/**
 * `units()` as the brain has them; `brain`; `open(key)` the page of lists; `profile(key, who)`; `toggle(unit)` their gambits on or off.
 * @param {any} o
 */
export function createTacticsHud(o) {
  const doc = o.doc ?? globalThis.document;
  let root = /** @type {any} */ (null), chosen = /** @type {string|null} */ (null), deed = /** @type {string|null} */ (null), sig = '', add = false;
  const phone = () => !!(/** @type {any} */ (globalThis).DffAndroid);
  const idOf = (/** @type {any} */ u) => (u.men ? u.id : u.key);
  /** What the list shows: each follower, and each rank of soldiers as one. */
  function rows() {
    const l = o.units().filter((/** @type {any} */ u) => !u.rec.dead), out = l.filter((/** @type {any} */ u) => !u.men).map((/** @type {any} */ u) => ({ id: u.key, key: u.key, name: u.name, l: [u] })), men = /** @type {Map<string, any>} */ (new Map());
    for (const u of l) if (u.men) { const g = men.get(u.key) ?? { id: u.key, key: u.key, name: u.group ?? u.name, l: [] }; g.l.push(u); men.set(u.key, g); }
    return [...out, ...men.values()];
  }
  const picked = () => { const r = rows(); return chosen === 'all' ? r.flatMap((x) => x.l) : r.find((x) => x.id === chosen)?.l ?? []; };
  const whoOf = () => { const l = picked(); return l.length ? { c: l.find((/** @type {any} */ u) => canDo(u.who, 'fire'))?.who.c ?? l[0].who.c, x: Object.fromEntries(['fight', 'scout', 'heal'].map((s) => [s, Math.max(...l.map((/** @type {any} */ u) => u.who.x?.[s] ?? 0))])) } : null; };
  const el = (/** @type {string} */ tag, /** @type {string} */ cls = '', /** @type {string} */ text = '') => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const button = (/** @type {string} */ text, /** @type {() => void} */ act, cls = '') => { const b = /** @type {any} */ (el('button', cls, text)); b.type = 'button'; b.addEventListener('click', (/** @type {any} */ e) => { e.preventDefault(); e.stopPropagation(); b.blur(); act(); sig = ''; draw(); }); return b; };
  /** An order given: to each of the chosen who can carry it out. @returns {boolean} */
  function give(/** @type {any} */ what) {
    const l = picked().filter((/** @type {any} */ u) => what.d === 'go' || canDo(u.who, what.d)); if (!l.length) return false;
    l.forEach((/** @type {any} */ u, /** @type {number} */ i) => {
      const x = { ...what };
      if (x.at) { const a = i * 2.4, r = l.length > 1 ? 0.9 * Math.sqrt(i) : 0; x.at = [x.at[0] + Math.sin(a) * r, x.at[1], x.at[2] + Math.cos(a) * r]; }   // not all on the one spot
      o.brain.order(u, x, add);
    });
    deed = null; sig = '';
    return true;
  }
  function draw() {
    const r = rows(), on = o.on() && r.length > 0;
    if (!on) { if (root && !root.hidden) { root.hidden = true; doc.documentElement?.classList?.remove(`${ID}-on`); sig = ''; deed = null; } return; }
    if (!root) {
      if (!doc.getElementById(`${ID}-css`)) { const s = el('style'); s.id = `${ID}-css`; s.textContent = CSS; doc.head.append(s); }
      root = el('div'); root.id = ID; doc.body.append(root);
      for (const n of ['pointerdown', 'mousedown', 'touchstart', 'wheel']) root.addEventListener(n, (/** @type {Event} */ e) => { if (e.target !== root) e.stopPropagation(); }, { passive: true });
    }
    if (chosen !== 'all' && !r.some((x) => x.id === chosen)) chosen = null;
    const lines = r.map((x) => { const d = o.brain.doing(x.l[0]), pt = o.brain.pointsOf(x.l[0]), ans = o.brain.answer(x.l[0]), q = o.brain.orders(x.l[0]), p = o.profile(x.key, x.l[0].who), hp = x.l.reduce((n, u) => n + u.rec.entity.health / Math.max(1, u.rec.entity.maxHealth), 0) / x.l.length;
      return { x, pt, hp: Math.round(hp * 100), mp: x.l[0].men ? 0 : Math.round(o.brain.manaOf(x.l[0]) * 100), hand: q.length > 0, text: q.length ? q.map((/** @type {any} */ z) => (z.d === 'go' ? t('dff.gb.goThere', 'Go there') : deedWord(z.d, z.n || null))).join(' \u2192 ') : !p?.on ? t('dff.gb.off', 'Gambits: off') : ans ? `! ${deedWord(ans.d, ans.n || null)}` : d ? `${d.i >= 0 ? `${d.i + 1}. ` : ''}${d.text}` : p.l[p.s].n }; });
    const who = whoOf(), cast = o.brain.forecast(), now = JSON.stringify([lines.map((l) => [l.x.id, l.x.l.length, l.hp, l.mp, l.text, l.pt]), cast, o.brain.valor, o.leader?.(), chosen, deed, add]);
    if (root.hidden || !sig) doc.documentElement?.classList?.add(`${ID}-on`);
    root.hidden = false;
    if (now === sig) return; sig = now;
    const was = root.querySelector('.tx-men')?.scrollTop ?? 0, side = root.querySelector('.tx-deeds')?.scrollLeft ?? 0, men = el('div', 'tx-men'), bar = el('div', 'tx-bar');
    const target = (/** @type {any} */ x) => { if (deed && DEEDS[deed].on === 'friend' && x) { give({ d: deed, to: x.l[0].rec }); return true; } return false; };
    if (r.length > 1) { const b = button('', () => { chosen = chosen === 'all' ? null : 'all'; deed = null; }, `tx-man${chosen === 'all' ? ' on' : ''}`); b.append(el('b', '', t('dff.gb.toAll', 'Everyone')), el('span', '', t('dff.gb.nMen', '{n} fighters', { n: r.reduce((n, x) => n + x.l.length, 0) }))); men.append(b); }
    for (const l of lines) {
      const b = button('', () => { if (target(l.x)) return; chosen = chosen === l.x.id ? null : l.x.id; deed = null; }, `tx-man${chosen === l.x.id || chosen === 'all' ? ' on' : ''}`), hp = el('i');
      hp.style.width = `${l.hp}%`; b.append(el('b', '', l.x.l.length > 1 ? `${l.x.name} (${l.x.l.length})` : `${o.leader?.() === l.x.key ? '\u2605 ' : ''}${l.x.name}`), el('span', l.hand ? 'hand' : '', l.text), hp);
      if (!l.x.l[0].men) { const u = el('u', '', '\u25c6'.repeat(l.pt.ap) + '\u25c7'.repeat(AP.most - l.pt.ap)); u.append(el('em', '', ` ${'\u25cf'.repeat(l.pt.pp)}${'\u25cb'.repeat(PP.most - l.pt.pp)}`)); b.append(u); }
      if (l.mp > 0) { const mp = el('i', 'mp'); mp.style.width = `${l.mp}%`; b.append(mp); }
      men.append(b);
    }
    bar.append(el('div', 'tx-say', !chosen ? `${t('dff.gb.pickOne', 'Tap a fighter to give orders')}  \u2726 ${t('dff.gb.valor', 'Valor {n} of {m}', { n: Math.floor(o.brain.valor), m: VALOR_MOST })}` : !deed ? t('dff.gb.tapWhat', 'Tap an enemy to attack, the ground to move, or choose an order') : DEEDS[deed].on === 'foe' ? t('dff.gb.tapFoe', '{d}: tap the enemy', { d: deedWord(deed) }) : t('dff.gb.tapFriend', '{d}: tap a fighter, or yourself', { d: deedWord(deed) })));
    if (chosen && who) {
      const first = el('div', 'tx-row'), deeds = el('div', 'tx-row tx-deeds'), l = picked();
      if (deed && DEEDS[deed].on === 'friend') first.append(button(t('dff.gb.meB', 'Me'), () => give({ d: deed, to: o.me() }), 'on'));
      first.append(button(add ? t('dff.gb.queueOn', 'One after another: on') : t('dff.gb.queue', 'One after another'), () => { add = !add; }, add ? 'on' : ''), button(t('dff.gb.closeB', 'Come to me'), () => give({ d: 'close', to: null })), button(t('dff.gb.stayB', 'Stand still'), () => give({ d: 'stay', to: null })), button(t('dff.gb.free', 'Back to gambits'), () => { for (const u of l) o.brain.release(u); }));
      if (chosen !== 'all') first.append(button(o.profile(l[0].key, l[0].who)?.on ? t('dff.gb.on', 'Gambits: on') : t('dff.gb.off', 'Gambits: off'), () => o.toggle(l[0]), 'tx-plan'), button(t('dff.gb.edit', 'Edit list'), () => o.open(l[0].key), 'tx-plan'));
      for (const g of SHELVES.slice(0, 3)) for (const d of Object.keys(DEEDS)) {
        if (DEEDS[d].g !== g || d === 'attack' || !canDo(who, d)) continue;
        const wait = l.length === 1 ? Math.ceil(o.brain.waitOf(l[0], d)) : 0;
        deeds.append(button(`${deedWord(d)}${costOf(d) ? ` \u25c6${costOf(d)}` : ''}${wait > 0 ? ` ${wait}s` : ''}`, () => { if (d === 'melee' || d === 'shoot') { for (const u of l) o.brain.hand(u, d); } else if (DEEDS[d].on === 'none') give({ d, to: null }); else deed = deed === d ? null : d; }, deed === d ? 'on' : ''));
      }
      bar.append(first, deeds);
    } else if (!chosen) { const row = el('div', 'tx-row'); row.append(...Object.keys(VALOR).filter((k) => k !== 'raise' || o.fallen?.()).map((k) => { const b = button(`${valorWord(k)} \u2726${VALOR[k]}`, () => o.valor(k)); b.disabled = o.brain.valor < VALOR[k]; return b; }), button(t('dff.gb.title', 'Gambits'), () => o.open(null), 'tx-plan'), ...(phone() ? [] : [button(t('dff.gb.resume', 'Resume'), () => o.resume())])); bar.append(row); }
    const box = cast ? el('div', 'tx-cast', `${t('dff.gb.forecast', 'Forecast')}: `) : null;
    if (box) { box.append(el('b', cast.win ? '' : 'bad', cast.win ? t('dff.gb.fWin', 'victory') : t('dff.gb.fLose', 'defeat')), el('div', '', t('dff.gb.fUs', 'We lose {n}% health', { n: cast.us })), el('div', '', t('dff.gb.fThem', 'They lose {n}%', { n: cast.them }))); }
    root.replaceChildren(men, bar, ...(box ? [box] : []));
    men.scrollTop = was; const d2 = root.querySelector('.tx-deeds'); if (d2) d2.scrollLeft = side;
  }
  return {
    draw,
    /** A tap on the world while the pause stands: `foe` the body under it, `at` the ground. Whether it was an order. */
    tap(/** @type {{ foe: any, at: number[]|null }} */ x) {
      if (!root || root.hidden) return false;
      const mine = x.foe ? o.units().find((/** @type {any} */ u) => u.rec === x.foe) : null;
      if (mine) { if (deed && DEEDS[deed].on === 'friend') give({ d: deed, to: mine.rec }); else { chosen = mine.key; deed = null; } sig = ''; draw(); return true; }
      if (!chosen) return false;
      const ok = x.foe ? give({ d: deed && DEEDS[deed].on === 'foe' ? deed : 'attack', to: x.foe }) : x.at && !deed ? give({ d: 'go', at: x.at, hold: true }) : false;
      sig = ''; draw();
      return ok;
    },
    get up() { return !!root && !root.hidden; }, idOf,
  };
}
