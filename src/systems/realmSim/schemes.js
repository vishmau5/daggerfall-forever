// @ts-check
// THE REALM SIMULATION, SCHEMES AND HOOKS (Daggerfall Ultimate): one in hand for each, a step a day, found out or not. What is aimed at a player is not
// done here: the game is told, and plays it. Pure.
import { dice, isPlayer } from './characters.js';
import { councilBonuses } from './council.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { opinion, remember } from './opinions.js';
import { addSecret } from './secrets.js';
import { applyActionStress } from './stress.js';
import { claim } from './titles.js';
import { die } from './succession.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Scheme} Scheme @typedef {import('./types.d.ts').Event} Event */
export const KINDS = Object.freeze({ sway: { days: 40, base: 75, seen: 0 }, hook: { days: 70, base: 45, seen: 25 }, claim: { days: 90, base: 60, seen: 20 }, murder: { days: 120, base: 32, seen: 45 } });
export const SCHEMES_MOST = 120, HOOK_REST = 180;
const skill = (/** @type {RealmState} */ s, /** @type {string} */ id, /** @type {'intrigue'|'diplomacy'} */ k) => s.chars[id]?.skills[k] ?? 10;
export const hookOn = (/** @type {RealmState} */ s, /** @type {string} */ by, /** @type {string} */ on) => s.hooks.find((h) => h.by === by && h.on === on) ?? null;
export function grant(/** @type {RealmState} */ s, /** @type {string} */ by, /** @type {string} */ on, strong = false) { const h = hookOn(s, by, on); if (h) { h.strong ||= strong; return h; } const n = { on, by, strong }; s.hooks.push(n); return n; }
/** A hook pressed: a weak one is spent, a strong one rests. Answers whether there was one to press. */
export function press(/** @type {RealmState} */ s, /** @type {string} */ by, /** @type {string} */ on) { const h = hookOn(s, by, on); if (!h || (h.usedOn != null && s.day - h.usedOn < HOOK_REST)) return false; if (h.strong) h.usedOn = s.day; else s.hooks = s.hooks.filter((x) => x !== h); return true; }
export function begin(/** @type {RealmState} */ s, /** @type {Scheme['kind']} */ kind, /** @type {string} */ by, /** @type {string} */ on, /** @type {string|undefined} */ title = undefined, /** @type {Event[]|null} */ out = null) {
  if (by === on || s.schemes.length >= SCHEMES_MOST || s.schemes.some((x) => x.by === by) || !s.chars[by] || (!isPlayer(on) && !s.chars[on]) || (kind === 'murder' && s.chars[on]?.kept)) return null;
  const x = /** @type {Scheme} */ ({ id: s.next++, kind, by, on, progress: 0, since: s.day, ...(title ? { title } : {}) });
  s.schemes.push(x);
  if (kind !== 'sway') applyActionStress(s, s.chars[by], kind, out);
  return x;
}
/** Of 100, that it comes off. */
export function odds(/** @type {RealmState} */ s, /** @type {Scheme} */ x) {
  const k = x.kind === 'sway' ? 'diplomacy' : 'intrigue', edge = (skill(s, x.by, k) - (x.kind === 'sway' ? 8 : skill(s, x.on, 'intrigue'))) * 3, guard = s.chars[x.on]?.traits.includes(13) ? 12 : s.chars[x.on]?.traits.includes(12) ? -8 : 0;
  const spyDef = x.kind === 'sway' ? 0 : councilBonuses(s, x.on).spymasterDefense * 0.5;
  const chanBonus = x.kind === 'sway' ? councilBonuses(s, x.by).diplomacyBonus : 0;
  const lfPower = x.kind === 'sway' ? 0 : lifestyleModifiers(s, x.by).schemePower;
  const byHouse = s.chars[x.by]?.houseId;
  const legPower = x.kind === 'sway' || !byHouse ? 0 : dynastyLegacyBonuses(s, byHouse).schemePower;
  return Math.max(5, Math.min(95, KINDS[x.kind].base + edge + chanBonus + lfPower + legPower - (x.kind === 'sway' ? 0 : guard + spyDef) + opinion(s, x.on, x.by) * 0.1));
}
export function day(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  for (const x of [...s.schemes]) {
    const by = s.chars[x.by], on = s.chars[x.on];
    if (!by || !on || by.died || on.died) { s.schemes = s.schemes.filter((y) => y !== x); continue; }
    x.progress = Math.round((x.progress + (100 / KINDS[x.kind].days) * (0.7 + by.skills[x.kind === 'sway' ? 'diplomacy' : 'intrigue'] / 30)) * 10) / 10;   // as the save has it
    if (x.progress < 100) continue;
    s.schemes = s.schemes.filter((y) => y !== x);
    const won = dice(s, x.id, 1, 100) < odds(s, x), seen = dice(s, x.id, 2, 100) < KINDS[x.kind].seen;
    if (won) {
      if (x.kind === 'sway') remember(s, x.on, x.by, 'sway', 22);
      else if (x.kind === 'hook') grant(s, x.by, x.on, dice(s, x.id, 3, 4) === 0);
      else if (x.kind === 'claim') { const t = x.title ? s.titles[x.title] : null; if (t) claim(t, x.by, 'forged', s.day); }
      else { const heir = die(s, on, 'murder', seen ? x.by : undefined, out); if (!seen) addSecret(s, 'murder_plot', x.by, x.on); out.push({ t: 'murder', day: s.day, region: on.region, on: on.seed, onName: on.name, by: seen ? by.seed : undefined, byName: seen ? by.name : undefined }); if (heir && seen) by.dread = Math.min(100, by.dread + 15); continue; }
    }
    if (seen) { remember(s, x.on, x.by, x.kind === 'murder' ? 'murder' : 'plotted', x.kind === 'murder' ? -60 : -30); grant(s, x.on, x.by, x.kind === 'murder'); out.push({ t: 'plotFound', day: s.day, region: on.region, kind: x.kind, on: on.seed, onName: on.name, by: by.seed, byName: by.name }); }
  }
}
