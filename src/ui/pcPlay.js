// @ts-check
// PC CONTROLS (Daggerfall Ultimate): what a keyboard and a mouse have that the phone's buttons had alone. The keys of the pages that only a
// touch button opened, the dodge's own key, the action menu, and THE SKILL LIST by the Akaviri circle: each ability by its key and its name,
// dim with the seconds left while it waits. No list on a phone; nothing here runs where there is no window.
import { actionsOf, bindings, isTextEntryTarget, modernMouseCombatOn, mouseCode, weaponSheathedNow } from './input.js';
import { actionLabel, codeForAction } from '../systems/inputActions.js';
import { onPc, settleLayout } from '../systems/pcLayout.js';
import { keyWord } from './tutorialPopup.js';
import { requestDodge } from '../player/motor.js';
import { PIXEL_STACK } from './pixelifyFive.js';
import { t } from '../systems/textManager.js';

/** The pages' actions, and the code each page's own door listens for (scenes/world.js). */
export const PAGE_CODES = Object.freeze({ TownHallPage: 'TownHall', SquadPage: 'Squad', PerksPage: 'Perks', CommandMode: 'Command', BuildMode: 'Creator', DwemerMode: 'Dwemer', GambitsPage: 'Gambits', ActionMenu: 'ActionMenu' });
const SHORT = /** @type {Record<string, string>} */ ({ AltLeft: 'Alt', AltRight: 'R Alt', ControlLeft: 'Ctrl', ControlRight: 'R Ctrl', ShiftLeft: 'Shift', ShiftRight: 'R Shift', Mouse0: 'LMB', Mouse1: 'RMB', Mouse2: 'MMB', Mouse3: 'M4', Mouse4: 'M5', Space: 'Space' });
/** The key an action answers to, short enough for a key cap; '' with none. */
export function capOf(/** @type {string} */ action) {
  if (action === 'BlockParry' && modernMouseCombatOn()) return SHORT.Mouse1;
  if (action === 'SwingWeapon' && modernMouseCombatOn()) return SHORT.Mouse0;
  const code = codeForAction(bindings(), action);
  return !code || /^Joystick/.test(code) ? '' : SHORT[code] ?? keyWord(code);
}
/** An action done as its own key does it. */
export function pressAction(/** @type {string} */ action, win = globalThis.window) {
  const page = /** @type {Record<string, string>} */ (PAGE_CODES)[action], code = page ?? codeForAction(bindings(), action);
  if (!code) return false;
  win.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
  setTimeout(() => win.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })), 90);
  return true;
}

/** An action's name with no aside; an ability by its own name. */
export function shortName(/** @type {string} */ a) {
  const n = /^Ability([1-4])$/.exec(a), v = n ? /** @type {any} */ (globalThis).__dffAbilities?.() : null, x = v?.list?.find((/** @type {any} */ y) => y.slot === Number(n?.[1]));
  if (n) return x?.learned && x.name ? x.name : t('dff.pc.ability', 'Ability {n}', { n: n[1] });
  if (a === 'CommandMode') return t('dff.pc.command', 'Command');
  return actionLabel(a).replace(/\s*\([^)]*\)/g, '').replace(/ \/ logbook$/, '');
}

/** The action menu's page (ui/enhanced/enhancedTownHall.js draws it). @param {{ shut: () => void, page: (id: string) => boolean }} o */
export function actionMenu({ shut, page }) {
  const go = (/** @type {string} */ a) => () => { shut(); setTimeout(() => pressAction(a), 70); };
  const item = (/** @type {string} */ a, /** @type {string} */ label = shortName(a)) => { const k = capOf(a); return { label: k ? `${label} [${k}]` : label, act: go(a) }; };
  const GROUPS = () => /** @type {[string, string[]][]} */ ([
    [t('dff.pc.land', 'Your land and people'), ['TownHallPage', 'SquadPage', 'GambitsPage', 'CommandMode', 'BuildMode']],
    [t('dff.pc.self', 'You'), ['PerksPage', 'DwemerMode', 'Rest', 'Transport', 'UseMagicItem']],
    [t('dff.pc.field', 'In the field'), ['TacticalPause', 'InspectTarget', 'GrapplingHook', 'ThrowItem', 'TravelMap', 'TogglePerspective']],
  ]);
  const KEYS = () => /** @type {[string, string[]][]} */ ([
    [t('dff.pc.fight', 'Fight'), ['SwingWeapon', 'BlockParry', 'Dodge', 'Jump', 'Crouch', 'Run', 'Ability1', 'Ability2', 'Ability3', 'Ability7', 'WeaponTechnique', 'ReadyWeapon']],
    [t('dff.pc.magic', 'Magic and arts'), ['CastSpell', 'RecastSpell', 'AbortSpell', 'MysticArt', 'MysticWheel']],
    [t('dff.pc.world', 'The world'), ['Interact', 'ModeWheel', 'Rest', 'Transport', 'Inventory', 'CharacterSheet', 'LogBook', 'AutoMap', 'TravelMap', 'QuickSave', 'QuickLoad']],
  ]);
  return {
    name: t('dff.pc.menu', 'Actions'), tab: 'do', tabs: () => [{ id: 'do', label: t('dff.pc.menu', 'Actions') }, { id: 'keys', label: t('dff.pc.keys', 'Keys') }],
    view: (/** @type {string} */ tab) => (tab === 'keys'
      ? { title: t('dff.pc.keys', 'Keys'), sub: t('dff.pc.keysSub', 'change them in Settings, Controls'), picked: null, blocks: KEYS().map(([h, l]) => ({ type: 'text', h, lines: l.map((a) => [capOf(a), shortName(a)]).filter(([k]) => k).map(([k, n]) => `${k}: ${n}`) })) }
      : { title: t('dff.pc.menu', 'Actions'), sub: '', picked: null, blocks: GROUPS().map(([h, l]) => ({ type: 'acts', wide: true, h, items: l.filter((a) => (a in PAGE_CODES ? page(a) : !!codeForAction(bindings(), a))).map((a) => item(a)) })).filter((b) => b.items.length) }),
    /** The menu's own key puts it away. */
    key: (/** @type {string} */ code) => { if (code !== 'ActionMenu' && !actionsOf(/** @type {any} */ ({ code })).includes('ActionMenu')) return false; shut(); return true; },
  };
}

const CSS = `
#pc-skills { position: fixed; right: 22px; bottom: 142px; z-index: 19; display: flex; flex-direction: column; gap: 4px; align-items: flex-end; pointer-events: none; font: 600 13px ${PIXEL_STACK}; color: #e8dfc4; text-shadow: 1px 1px 0 #000, 0 0 3px #000; transition: opacity .25s; }
#pc-skills[hidden] { display: none; }
#pc-skills[data-calm="1"] { opacity: .55; }
#pc-skills div { display: flex; align-items: center; gap: 8px; min-height: 24px; }
#pc-skills kbd { box-sizing: border-box; min-width: 28px; height: 24px; padding: 0 6px; display: inline-flex; align-items: center; justify-content: center; font: 700 12px ${PIXEL_STACK}; color: #f0cf85; text-shadow: none; background: rgba(18,21,26,.86); border: 1px solid #7d6a45; border-bottom-width: 3px; }
#pc-skills [data-wait] { color: #9aa0a8; } #pc-skills [data-wait] kbd { color: #8d949d; border-color: #4a4f57; }
#pc-skills [data-on] kbd { background: #6a5320; color: #fff2cf; }
#pc-skills b { min-width: 24px; text-align: right; color: #e8b04a; font-weight: 700; }
#pc-skills b:empty { display: none; }
html.dff-pcplay .town-open { top: auto; bottom: 22px; right: 170px; }
html.dff-pcplay:is(.dff-creating, .dff-menu) #pc-skills { display: none; }
html.dff-pcplay .px-dialhint { margin-bottom: 176px; }
@media (max-height: 560px) { #pc-skills { display: none; } }
`;
/** What the list says now: [action, name, seconds to wait, on]. */
export function skillRows(g = /** @type {any} */ (globalThis)) {
  const rows = /** @type {{ a: string, name: string, wait: number, on: boolean, always?: boolean }[]} */ ([]), d = g.__dffDodgeState?.();
  rows.push({ a: 'Dodge', name: d?.tired ? t('dff.pc.tired', 'Too tired to dodge') : t('dff.pc.dodge', 'Dodge'), wait: (d?.wait ?? 0) / 1000, on: false, always: true });
  const v = g.__dffAbilities?.();
  if (v?.on !== false) for (const x of v?.list ?? []) if (x.learned && !x.passive && x.slot <= 4) rows.push({ a: `Ability${x.slot}`, name: x.mode ? `${x.name}: ${x.mode}` : x.name, wait: x.wait ?? 0, on: !!x.on });
  if (v?.racial?.fits !== false && v?.racial?.name) rows.push({ a: 'Ability7', name: v.racial.name, wait: v.racial.wait ?? 0, on: (v.racial.stance ?? 0) > 0 });
  rows.push({ a: 'ActionMenu', name: t('dff.pc.menu', 'Actions'), wait: 0, on: false, always: true });
  return rows;
}

/** The world's own part: keys, dodge and list. Answers the frame's call and the way out. @param {{ shown: () => boolean, say: (text: string) => void }} o */
export function createPcPlay({ shown, say }, win = globalThis.window, doc = globalThis.document) {
  if (!onPc(win) || !doc?.body) return null;
  const how = settleLayout(bindings());
  doc.documentElement.classList.add('dff-pcplay');
  const style = doc.createElement('style'); style.id = 'pc-play-style'; style.textContent = CSS;
  doc.getElementById(style.id)?.remove(); doc.head.append(style);
  doc.getElementById('pc-skills')?.remove();
  const root = doc.createElement('div'); root.id = 'pc-skills'; root.hidden = true; root.setAttribute('aria-hidden', 'true'); doc.body.append(root);
  const act = (/** @type {any} */ e, /** @type {string} */ code) => {
    for (const a of actionsOf(/** @type {any} */ ({ code }))) {
      if (a === 'Dodge') { e.preventDefault?.(); if (shown()) requestDodge('held'); }
      else if (a in PAGE_CODES) { e.preventDefault?.(); if (shown()) setTimeout(() => win.dispatchEvent(new KeyboardEvent('keydown', { code: /** @type {any} */ (PAGE_CODES)[a] })), 0); }
    }
  };
  const down = (/** @type {any} */ e) => { if (!e.repeat && !isTextEntryTarget(e.target)) act(e, e.code); };
  const mouse = (/** @type {any} */ e) => { const c = mouseCode(e.button); if (c && doc.pointerLockElement) act({}, c); };
  win.addEventListener('keydown', down, true); win.addEventListener('mousedown', mouse, true);   // first: a key that closes a window does not open it again
  let next = 0, was = '';
  if (how) setTimeout(() => say(how === 'action'
    ? t('dff.pc.laid', 'New PC keys: {d} dodges, {a} {b} {c} are your abilities, {m} opens the action menu. Left click attacks, right click blocks.', { d: capOf('Dodge'), a: capOf('Ability1'), b: capOf('Ability2'), c: capOf('Ability3'), m: capOf('ActionMenu') })
    : t('dff.pc.own', 'Dodge has a key of its own now. Set it in Settings, Controls, or take the action layout there.')), 6000);
  return {
    frame() {
      const now = performance.now();
      if (now < next) return;
      next = now + 120;
      const on = shown();
      if (root.hidden === on) root.hidden = !on;
      if (!on) return;
      const calm = weaponSheathedNow(), rows = skillRows().map((r) => ({ ...r, cap: capOf(r.a) })).filter((r) => r.cap && (!calm || r.always || r.wait > 0)), sig = JSON.stringify([calm, rows.map((r) => [r.cap, r.name, Math.ceil(r.wait * (r.a === 'Dodge' ? 5 : 1)), r.on])]);
      if (sig === was) return;
      was = sig;
      root.dataset.calm = calm ? '1' : '0';
      root.replaceChildren(...rows.map((r) => {
        const d = doc.createElement('div'), k = doc.createElement('kbd'), s = doc.createElement('span'), b = doc.createElement('b');
        k.textContent = r.cap; s.textContent = r.name; b.textContent = r.wait >= 1 ? String(Math.ceil(r.wait)) : '';
        if (r.wait > 0) d.dataset.wait = '1'; if (r.on) d.dataset.on = '1';
        d.append(b, s, k); return d;
      }));
    },
    dispose() { win.removeEventListener('keydown', down, true); win.removeEventListener('mousedown', mouse, true); root.remove(); style.remove(); doc.documentElement.classList.remove('dff-pcplay'); },
  };
}
