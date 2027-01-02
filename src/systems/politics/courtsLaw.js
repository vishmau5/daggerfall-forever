// @ts-check
// THE KINGS' COURTS, THE LAW (Daggerfall Ultimate): what each king wants, what he does about it when nobody asks him, and how he answers what the
// player has done. Pure: kingCourts.js plays it. A king is a seed (courtLaw.js traitsOf), so his nature is the same in every game that knows him.
import { mix } from '../cityEvents/cityEventLaw.js';
import * as C from './courtLaw.js';
import * as L from './townLaw.js';

export const GOALS = Object.freeze(['land', 'web', 'revenge', 'gold', 'safety', 'peace']);
/** @typedef {'land'|'web'|'revenge'|'gold'|'safety'|'peace'} Goal */
// brave craven generous greedy honest deceitful just arbitrary calm wrathful ambitious content trusting paranoid kind cruel
const LEAN = Object.freeze(['land', 'safety', 'peace', 'gold', 'peace', 'web', 'peace', 'revenge', 'safety', 'revenge', 'land', 'peace', 'peace', 'safety', 'peace', 'revenge']);
const FIRST = Object.freeze([10, 5, 9, 15, 3, 13, 1]);   // the traits that rule a man, the strongest first
/** What a king wants above all. @returns {Goal} */
export function goalOf(/** @type {number} */ p) { const tr = C.traitsOf(p); return /** @type {Goal} */ (LEAN[FIRST.find((x) => tr.includes(x)) ?? tr[0]]); }

// ---- what kings do to each other
export const PACT_DAYS = 70, WED_DAYS = 200, MUSTER_DAYS = 5, EVERY = 14, YOU = -1;
export const MOVES = Object.freeze(['pact', 'wed', 'betray', 'claim', 'insult', 'gift', 'spy', 'muster', 'invite']);
/** What each does to how two kings stand. */
export const STANDS = Object.freeze(/** @type {Record<string, number>} */ ({ pact: 12, wed: 30, betray: -60, claim: -15, insult: -18, gift: 14, spy: -12, muster: -5, invite: 0 }));
export const pairOf = (/** @type {number} */ a, /** @type {number} */ b) => `${Math.min(a, b)}-${Math.max(a, b)}`;
/** Whether a king stirs today: about once in EVERY days, the same in every game. */
export const stirs = (/** @type {number} */ r, /** @type {number} */ d) => mix(mix(d, r + 1), 0x6b1) % EVERY === 0;
/**
 * What a king does today. `near` the crowns beside his: { r, likes, power, pact, wed, busy, shut the day before which they may not fight }; `fear` the one he
 * fears (a region, YOU for the player) or null; `you` what he thinks of a player with land beside him, or null.
 * @param {{ r: number, d: number, goal: Goal, power: number, busy: boolean, near: any[], fear: number|null, you: number|null }} k
 * @returns {{ t: string, q: number, vs?: number }|null}
 */
export function moveOf({ r, d, goal, power, busy, near, fear, you }) {
  if (!near.length) return null;
  const dice = mix(mix(d, r * 31 + 7), 0x3c5), roll = dice % 100;
  const best = [...near].sort((a, b) => b.likes - a.likes || a.r - b.r), worst = best[best.length - 1];
  const open = (/** @type {any} */ x) => !busy && !x.busy && !x.wed && !x.pact && x.shut <= d;
  const friend = best.find((x) => !x.pact && !x.busy && x.likes > -10 && x.r !== fear);
  if (roll < 14 && you != null && you >= 20) return { t: 'invite', q: YOU, ...(fear != null && fear !== YOU ? { vs: fear } : {}) };
  if (fear != null && friend && (goal === 'safety' || roll < 55)) return { t: 'pact', q: friend.r, vs: fear };
  if (goal === 'land' || goal === 'revenge') {
    const weak = near.filter((x) => open(x) && x.likes < (goal === 'land' ? 25 : 0) && x.power < power * 1.15).sort((a, b) => a.power - b.power || a.r - b.r)[0];
    const false_ = near.find((x) => x.pact && !x.wed && !busy && !x.busy && x.power < power * 0.75);
    if (false_ && roll < 40) return { t: 'betray', q: false_.r };
    if (weak && roll < 60) return { t: 'claim', q: weak.r };
    return roll < 80 ? { t: 'muster', q: (weak ?? worst).r } : { t: 'insult', q: worst.r };
  }
  if (goal === 'web') {
    const false_ = near.find((x) => x.pact && !x.wed && !busy && !x.busy);
    if (false_ && roll < 30) return { t: 'betray', q: false_.r };
    return { t: roll < 75 ? 'spy' : 'gift', q: [...near].sort((a, b) => b.power - a.power || a.r - b.r)[0].r };
  }
  if (goal === 'gold') return friend && roll < 60 ? { t: 'pact', q: friend.r } : { t: roll < 80 ? 'gift' : 'spy', q: best[0].r };
  if (goal === 'safety') return { t: 'muster', q: worst.r };
  const kin = best.find((x) => !x.wed && x.likes > 10);
  return kin && roll < 60 ? { t: 'wed', q: kin.r } : { t: 'gift', q: worst.r };
}

// ---- how he answers the player
/** What the player did, and how much it weighs with a king: over nothing he is angry, under it he is glad. */
export const DEEDS = Object.freeze(/** @type {Record<string, number>} */ ({ took: 40, ambush: 25, broke: 35, against: 25, defied: 30, meddled: 30, stayed: 15, aided: -30, sworn: -15 }));
export const ANSWER_IN = Object.freeze([2, 5]);
export const answerDay = (/** @type {number} */ r, /** @type {number} */ d) => d + ANSWER_IN[0] + mix(d, r ^ 0x77) % (ANSWER_IN[1] - ANSWER_IN[0] + 1);
/**
 * His answer: 'gold' or 'men' a gift, 'demand' a letter, 'assassin', 'army', 'truce' he would buy peace.
 * `w` the weight of what was done, `mood` what he thinks of the player, `times` he has been wronged lately, `strong` the player's power beside his (1 even), `reach` whether he can march on them.
 */
export function answerOf(/** @type {number} */ p, /** @type {{ w: number, mood: number, times: number, strong: number, reach: boolean, dice: number }} */ x) {
  const tr = C.traitsOf(p), goal = goalOf(p), is = (/** @type {number} */ n) => tr.includes(n);
  if (x.w < 0) return is(3) || x.dice % 3 === 0 ? 'men' : 'gold';
  const hot = x.w + x.times * 15 - x.mood * 0.4 + (is(9) ? 20 : 0) + (is(8) ? -15 : 0) + (is(15) ? 10 : 0) + (is(14) ? -15 : 0);
  if (x.strong > 1.2 && (is(1) || is(11) || goal === 'safety' || goal === 'peace')) return 'truce';
  if (hot < 45) return 'demand';
  if (goal === 'web' || is(15) || is(5)) return 'assassin';
  if (x.reach && (goal === 'land' || goal === 'revenge' || is(0) || hot > 75)) return 'army';
  return hot > 70 ? 'assassin' : 'demand';
}
export const demandOf = (/** @type {number} */ level, /** @type {number} */ w, /** @type {number} */ times) => Math.round((150 + level * 45) * (0.6 + w / 60) * (1 + times * 0.4) / 10) * 10;
export const giftOf = (/** @type {number} */ level, /** @type {number} */ w) => Math.round((80 + level * 30) * (0.6 + Math.abs(w) / 50) / 10) * 10;
/** Of 100, that a king takes an apology. */
export const sorryChance = (/** @type {number} */ speech, /** @type {number} */ mood, /** @type {number} */ times) => L.clamp(Math.round(25 + speech * 0.5 + mood * 0.3 - times * 15), 5, 85);
export const slanderChance = (/** @type {number} */ power, /** @type {boolean} */ wed) => L.clamp(Math.round(30 + power * 0.5 - (wed ? 25 : 0)), 5, 80);

// ---- the colours a crown marches under: three things of a region's number, the same for everyone
const FIELDS = Object.freeze(['azure', 'crimson', 'sable', 'vert', 'purpure', 'sanguine', 'teal', 'murrey', 'umber', 'celeste']), TRIMS = Object.freeze(['gold', 'argent', 'ochre', 'tenne']);
const DEVICES = Object.freeze(['lion', 'eagle', 'dragon', 'stag', 'wolf', 'bear', 'tower', 'crown', 'sun', 'sword', 'boar', 'raven', 'serpent', 'star', 'rose', 'ship']);
export const armsOf = (/** @type {number} */ r) => { const s = mix(r + 3, 0x2ab); return { field: FIELDS[s % FIELDS.length], border: TRIMS[(s >>> 5) % TRIMS.length], device: DEVICES[(s >>> 9) % DEVICES.length] }; };

// ---- what is kept
/** ties { 'a-b': { n how they stand, p: a pact until, vs: whom against, w: wed until } }   ms the shows of force { r, a, b, day, n }   mv the last moves, for the page
 *  q what is on its way to the player { r, t: the deed, w, at, a: the answer once worked out }   tm { r: { n wrongs, d } }   pp { r: the player's pact with a king, until }   sd the day of the last slander */
export const freshCourts = () => ({ ties: /** @type {Record<string, any>} */ ({}), ms: /** @type {any[]} */ ([]), mv: /** @type {any[]} */ ([]), q: /** @type {any[]} */ ([]), tm: /** @type {Record<string, any>} */ ({}), pp: /** @type {Record<string, number>} */ ({}), sd: -100 });
const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), int = Number.isInteger, KEY = /^-?\d+,-?\d+$/;
export function cleanMove(/** @type {any} */ m) {
  if (!isObj(m) || !MOVES.includes(m.t) || !int(m.r) || m.r < 0 || !int(m.q) || m.q < YOU || !int(m.d)) return null;
  return { t: m.t, r: m.r, q: m.q, d: m.d, ...(int(m.vs) && m.vs >= YOU ? { vs: m.vs } : {}), ...(KEY.test(m.a) && KEY.test(m.b) && m.n > 0 ? { a: m.a, b: m.b, n: L.clamp(Math.round(m.n), 1, 9999) } : {}) };
}
const cleanTie = (/** @type {any} */ x) => ({ n: L.clamp(Number(x?.n) || 0, -100, 100), ...(int(x?.p) ? { p: x.p } : {}), ...(int(x?.vs) ? { vs: x.vs } : {}), ...(int(x?.w) ? { w: x.w } : {}) });
export function cleanCourts(/** @type {any} */ v) {
  const c = freshCourts();
  if (!isObj(v)) return c;
  for (const [k, x] of Object.entries(isObj(v.ties) ? v.ties : {}).slice(0, 300)) if (/^\d+-\d+$/.test(k) && isObj(x)) c.ties[k] = cleanTie(x);
  if (Array.isArray(v.ms)) c.ms = v.ms.filter((/** @type {any} */ x) => isObj(x) && int(x.r) && int(x.day) && KEY.test(x.a) && KEY.test(x.b) && x.n > 0).slice(-6).map((/** @type {any} */ x) => ({ r: x.r, a: x.a, b: x.b, day: x.day, n: Math.round(x.n) }));
  if (Array.isArray(v.mv)) c.mv = v.mv.map(cleanMove).filter(Boolean).slice(-MOVES_KEPT);
  if (Array.isArray(v.q)) c.q = v.q.filter((/** @type {any} */ x) => isObj(x) && int(x.r) && int(x.at) && typeof x.t === 'string' && Number.isFinite(x.w)).slice(0, 8).map((/** @type {any} */ x) => ({ r: x.r, t: x.t.slice(0, 12), w: L.clamp(x.w, -100, 100), at: x.at, ...(int(x.vs) ? { vs: x.vs } : {}), ...(typeof x.a === 'string' ? { a: x.a.slice(0, 12) } : {}) }));
  for (const [k, x] of Object.entries(isObj(v.tm) ? v.tm : {})) if (/^\d+$/.test(k) && isObj(x) && int(x.d)) c.tm[k] = { n: L.clamp(Number(x.n) || 0, 0, 9), d: x.d };
  for (const [k, n] of Object.entries(isObj(v.pp) ? v.pp : {})) if (/^\d+$/.test(k) && int(n)) c.pp[k] = Number(n);
  if (int(v.sd)) c.sd = v.sd;
  return c;
}
export const MOVES_KEPT = 16;
