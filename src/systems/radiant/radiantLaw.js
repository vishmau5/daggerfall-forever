// @ts-check
// RADIANT MINDS, THE LAW (Daggerfall Ultimate): what a person is like, and what they would do next. Everyone has four traits - how soon
// they take offence, how soon they run, what they will stoop to, how much they stir about - and a stack of packages, tried from the top:
// the first whose hour and questions hold is what they are at. Townspeople's traits are read off who they are (the same each time, for
// every reader); a mod's people have what their maker gave them (the Creation Kit). Pure.
import { lwSeed, textSeed } from '../livingWorld/seed.js';
import { t } from '../textManager.js';

export const AGGRESSION = 4, CONFIDENCE = 5;
/** Below this a person breaks the law to get by, and looks away when another does. */
export const CROOKED = 30;
/** How low their liking must fall before one of each aggression draws: the peaceful never do. */
export const DRAWS_AT = Object.freeze([-Infinity, -60, -25, 20]);
/** The share of their health at which one of each confidence turns and runs: a coward from any fight at all, the foolhardy never. */
export const RUNS_AT = Object.freeze([1.01, 0.6, 0.35, 0.15, 0]);

const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, Math.round(n)));
const roll = (/** @type {number} */ seed, /** @type {number} */ salt) => (lwSeed(seed, salt) % 1000) / 1000;
/** Traits cleaned: { ag 0..3, co 0..4, mo 0..100, en 0..100 }. */
export const cleanTraits = (/** @type {any} */ a, /** @type {any} */ or = { ag: 0, co: 2, mo: 60, en: 50 }) => ({ ag: clamp(Number.isFinite(a?.ag) ? a.ag : or.ag, 0, 3), co: clamp(Number.isFinite(a?.co) ? a.co : or.co, 0, 4), mo: clamp(Number.isFinite(a?.mo) ? a.mo : or.mo, 0, 100), en: clamp(Number.isFinite(a?.en) ? a.en : or.en, 0, 100) });

/** A townsperson's traits. `brave` the street's own word for who runs to a fight (streetMind.js); `thief` what the town's purse knows. */
export function traitsOf(/** @type {any} */ res, { brave = false, thief = false } = {}) {
  const s = textSeed(String(res?.id ?? '')), r = (/** @type {number} */ n) => roll(s, n), job = String(res?.job ?? '');
  if (res?.guard) return { ag: 1, co: 4, mo: 75 + Math.floor(r(1) * 26), en: 80 };
  if (res?.child) return { ag: 0, co: 0, mo: 55, en: 95 };
  let mo = 20 + Math.floor((r(1) + r(2)) * 42);   // most are middling honest
  if (r(3) < 0.14) mo = Math.floor(r(4) * 28);    // and one in seven is not
  if (/priest|healer|monk|scholar/i.test(job)) mo = Math.max(mo, 70);
  if (/beggar|outlaw|thief/i.test(job)) mo = Math.min(mo, 35);
  if (thief) mo = Math.min(mo, 15);
  const fierce = res?.cls != null || brave, a = r(5);
  return { ag: a < (fierce ? 0.45 : 0.78) ? 0 : a < (fierce ? 0.85 : 0.96) ? 1 : a < 0.995 ? 2 : 3, co: brave || res?.cls != null ? 3 + (r(6) < 0.3 ? 1 : 0) : r(6) < 0.35 ? 0 : r(6) < 0.8 ? 1 : 2, mo, en: 20 + Math.floor(r(7) * 80) };
}
/** Whether one who saw a crime tells of it. */
export const reports = (/** @type {any} */ ai) => ai.mo >= CROOKED;
/** Whether one draws on somebody they like so much (-100..100). */
export const draws = (/** @type {any} */ ai, /** @type {number} */ liking) => liking <= DRAWS_AT[ai.ag];
/** Whether one runs now: `share` of their health left, `hurt` once struck or faced with a fight. */
export const runs = (/** @type {any} */ ai, share = 1) => share < RUNS_AT[ai.co];
/** Whether one would take what is not theirs: penniless, hungry, and with no great scruple. */
export const steals = (/** @type {any} */ ai, /** @type {any} */ purse) => !!purse && ai.mo < CROOKED && purse.hunger > 0 && purse.coin < 4;
/** A trader who buys what was stolen. */
export const fences = (/** @type {any} */ ai) => ai.mo < CROOKED;
/** What one is trying with a bow, 0..100: their level, and the trade they follow. */
export const aimOf = (/** @type {any} */ res) => clamp(28 + (res?.level ?? 1) * 3 + (res?.guard ? 22 : res?.cls != null ? 16 : 0) + roll(textSeed(String(res?.id ?? '')), 21) * 24, 5, 96);

// ---- PACKAGES
/** Each kind and what it is told: a place, somebody, how far, what is used. */
export const PACKAGES = Object.freeze({
  sleep: { at: 'place' }, eat: { at: 'place' }, work: { at: 'place' }, travel: { at: 'place' }, sandbox: { at: 'place', n: 'num' }, find: { who: 'people' }, use: { at: 'place', use: 'use' }, guard: { at: 'place' }, follow: {}, flee: {},
});
export const USES = Object.freeze(['bow', 'blade', 'pray', 'read']);
/** Does `hour` (0..24) fall from `a` to `b`, round midnight or not; the same hour twice is the whole day. */
export const inHours = (/** @type {number} */ hour, /** @type {number} */ a, /** @type {number} */ b) => (a === b ? true : a < b ? hour >= a && hour < b : hour >= a || hour < b);
/** The package at work now: the first whose hours and questions hold, or null. */
export const packageNow = (/** @type {any[]} */ stack, /** @type {number} */ hour, /** @type {(list: any[]) => boolean} */ ask = () => true) => stack.find((p) => inHours(hour, p.h[0], p.h[1]) && ask(p.if ?? [])) ?? null;

// ---- THE WORDS
export const AGGRESSION_WORD = () => [t('dff.ai.ag0', 'Peaceful'), t('dff.ai.ag1', 'Quick to anger'), t('dff.ai.ag2', 'Hostile'), t('dff.ai.ag3', 'Attacks on sight')];
export const CONFIDENCE_WORD = () => [t('dff.ai.co0', 'Runs from any fight'), t('dff.ai.co1', 'Timid'), t('dff.ai.co2', 'Steady'), t('dff.ai.co3', 'Brave'), t('dff.ai.co4', 'Fights to the death')];
export const moralWord = (/** @type {number} */ n) => (n < 15 ? t('dff.ai.mo0', 'Lawless') : n < CROOKED ? t('dff.ai.mo1', 'Crooked') : n < 60 ? t('dff.ai.mo2', 'Ordinary') : n < 85 ? t('dff.ai.mo3', 'Honest') : t('dff.ai.mo4', 'Upright'));
export const energyWord = (/** @type {number} */ n) => (n < 30 ? t('dff.ai.en0', 'Idle') : n < 70 ? t('dff.ai.en1', 'Active') : t('dff.ai.en2', 'Restless'));
export const PACKAGE_WORD = /** @type {Record<string, () => string>} */ ({
  sleep: () => t('dff.ai.sleep', 'Sleep'), eat: () => t('dff.ai.eat', 'Eat'), work: () => t('dff.ai.work', 'Work'), travel: () => t('dff.ai.travel', 'Go to a place'), sandbox: () => t('dff.ai.sandbox', 'Do as they please near a place'), find: () => t('dff.ai.find', 'Find somebody and talk'),
  use: () => t('dff.ai.use', 'Use something at a place'), guard: () => t('dff.ai.guard', 'Guard a place'), follow: () => t('dff.ai.follow', 'Follow the player'), flee: () => t('dff.ai.flee', 'Keep away from the player'),
});
export const USE_WORD = /** @type {Record<string, () => string>} */ ({ bow: () => t('dff.ai.bow', 'Practise archery'), blade: () => t('dff.ai.blade', 'Practise with a weapon'), pray: () => t('dff.ai.pray', 'Pray'), read: () => t('dff.ai.read', 'Read') });
