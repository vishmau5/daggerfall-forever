// @ts-check
// THE REALM SIMULATION, WHAT THEY THINK OF EACH OTHER (Daggerfall Ultimate): one-way, -100 to 100. Nature, blood and the oath are worked out when asked;
// only what somebody did is written down, with its reason, and fades. Pure.
import { mix } from '../cityEvents/cityEventLaw.js';
import { natures } from '../politics/courtLaw.js';
import { MONTH, alive, isPlayer } from './characters.js';
import { COUNCIL_SEAT_BONUS, COUNCIL_SNUB_PENALTY, isExcludedPowerfulVassal, isOnCouncil } from './council.js';
import { CROWN_AUTHORITY_LEVELS, crownAuthorityOf } from './contracts.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Character} Character */
export const MODS_MOST = 8;
const clamp = (/** @type {number} */ n) => Math.max(-100, Math.min(100, Math.round(n)));
/** How a reason wears off, points a month, where it is not said. */
export const FADES = Object.freeze(/** @type {Record<string, number>} */ ({ gift: 2, sway: 1, plotted: 0.5, murder: 0.15, broke: 0.4, war: 1, wed: 0, crime: 1.5, quest: 1, refused: 2, freed: 0.5, kin: 0.1, seized: 0.2, talk: 3, heir: 1, secret: 0.3, blackmail: 0.6, stress: 2, embargo: 1 }));
/** What is left of a reason on a day. */
export function worth(/** @type {import('./types.d.ts').OpinionMod} */ m, /** @type {number} */ day) {
  if (m.until != null && day >= m.until) return 0;
  const left = Math.abs(m.value) - ((day - m.since) / MONTH) * (m.fade ?? FADES[m.why] ?? 1);
  return left > 0 ? Math.sign(m.value) * left : 0;
}
/** Something done, remembered. The same reason again is added to what is left of it. */
export function remember(/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b, /** @type {string} */ why, /** @type {number} */ value, /** @type {number|undefined} */ days = undefined) {
  if (a === b || !value || isPlayer(a)) return;
  const k = `${a}>${b}`, l = (s.opinions[k] ??= []), had = l.find((m) => m.why === why), until = days ? { until: s.day + days } : {};
  if (had) { had.value = Math.max(-100, Math.min(100, Math.round((worth(had, s.day) + value) * 10) / 10)); had.since = s.day; if (days) had.until = s.day + days; } else l.push({ why, value: Math.round(value * 10) / 10, since: s.day, ...until });
  if (l.length > MODS_MOST) { l.sort((x, y) => Math.abs(worth(y, s.day)) - Math.abs(worth(x, s.day))); l.length = MODS_MOST; }
}
/** What somebody did, told up: of a player this is all of it, since the towns' own laws say the rest. */
export const memory = (/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b) => (s.opinions[`${a}>${b}`] ?? []).reduce((n, m) => n + worth(m, s.day), 0);
/** Everything that makes one think what they do of another: [[why, points]]. */
export function reasons(/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b, player = /** @type {{ traits: number[], dread: number }|null} */ (null)) {
  const A = s.chars[a], B = isPlayer(b) ? null : s.chars[b], out = /** @type {[string, number][]} */ ([]);
  if (!A || (!B && !isPlayer(b))) return out;
  const put = (/** @type {string} */ why, /** @type {number} */ n) => { if (Math.round(n)) out.push([why, Math.round(n)]); };
  const tr = B?.traits ?? player?.traits ?? [], dread = B?.dread ?? player?.dread ?? 0;
  put('nature', natures(A.traits, tr));
  if (B) {
    put('chance', (mix(A.seed, B.seed) % 31) - 15);
    if (A.spouse === b) put('spouse', 30);
    else if (A.father === b || A.mother === b || B.father === a || B.mother === a) put('blood', 25);
    else if ((A.father && A.father === B.father) || (A.mother && A.mother === B.mother)) put('blood', 10);
  }
  const bHouse = B?.houseId ?? null;
  const legBonus = bHouse ? dynastyLegacyBonuses(s, bHouse) : { opinionBonus: 0, dreadBonus: 0 };
  const lfOp = lifestyleModifiers(s, b).opinionBonus;
  const effDread = Math.min(100, dread + (legBonus.dreadBonus ?? 0));
  put('dread', -effDread * (A.traits.includes(14) ? 0.3 : A.traits.includes(15) ? 0 : 0.1));
  if (lfOp) put('lifestyle', lfOp);
  if (legBonus.opinionBonus) put('dynasty_legacy', legBonus.opinionBonus);
  for (const t of s.by?.holds.get(a) ?? []) {
    const l = t.liege ? s.titles[t.liege] : null;
    if (l?.holder === b) {
      put('liege', A.traits.includes(11) ? 12 : A.traits.includes(10) ? -10 : 3);
      const caOp = /** @type {any} */ (CROWN_AUTHORITY_LEVELS)[crownAuthorityOf(s, b)]?.vassalOpinion ?? 0;
      if (caOp) put('crown_authority', caOp);
      if (isOnCouncil(s, b, a)) put('council', COUNCIL_SEAT_BONUS);
      else if (isExcludedPowerfulVassal(s, b, a)) put('council_snub', COUNCIL_SNUB_PENALTY);
      break;
    }
  }
  for (const m of s.opinions[`${a}>${b}`] ?? []) put(m.why, worth(m, s.day));
  return out;
}
export const opinion = (/** @type {RealmState} */ s, /** @type {string} */ a, /** @type {string} */ b, player = /** @type {any} */ (null)) => (a === b ? 100 : clamp(reasons(s, a, b, player).reduce((n, [, x]) => n + x, 0)));
/** A month's sweep: reasons worn to nothing let go. */
export function wear(/** @type {RealmState} */ s) {
  for (const [k, l] of Object.entries(s.opinions)) { const left = l.filter((m) => Math.abs(worth(m, s.day)) >= 0.5), [a, b] = k.split('>'); if (!left.length || !alive(s.chars[a]) || (!isPlayer(b) && !s.chars[b])) delete s.opinions[k]; else if (left.length !== l.length) s.opinions[k] = left; }
}
