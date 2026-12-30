// @ts-check
// THE SQUAD, THE LAW (Daggerfall Ultimate): the player's followers (systems/creator/creatorLaw.js keeps them) as people - five skills that grow with
// use, a trait, a wage, a job while they are not at the player's side, and the arms the player gives them. Pure: who is for hire in a town comes of the
// town and the week, so nobody is kept who was never hired. squadDesk.js plays it.
//
// On a follower: x { fight, scout, heal, craft, trade: 1..100 }  j the job  tr the trait  w gold a day (a hired one's)  owe days unpaid
//   from the town they were hired in  k foes felled  gw a weapon given, ga armour given [items]  id whose place in the hiring they took
import { lwRng, lwSeed, textSeed, pickOf } from '../livingWorld/seed.js';

export const SKILLS = Object.freeze(['fight', 'scout', 'heal', 'craft', 'trade']);
export const JOBS = Object.freeze(/** @type {Record<string, { s: string, tires: number }>} */ ({ rest: { s: '', tires: 0 }, guard: { s: 'fight', tires: 1 }, hunt: { s: 'scout', tires: 1 }, scout: { s: 'scout', tires: 1 }, heal: { s: 'heal', tires: 1 }, craft: { s: 'craft', tires: 1 }, trade: { s: 'trade', tires: 1 } }));
export const TRAITS = Object.freeze(['brave', 'loyal', 'greedy', 'tough', 'quick', 'lucky', 'gentle', 'proud']);
/** How many of them walk with the player at once, and how many days they go unpaid. */
export const SQUAD_SLOTS = 5, PATIENCE = 3;
const HIRE = 0x68697265, clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, v));
/** What each calling is born to: [fight, scout, heal, craft, trade]. */
const LEAN = Object.freeze(/** @type {Record<number, number[]>} */ ({ 128: [14, 8, 14, 16, 8], 129: [24, 8, 10, 10, 6], 130: [24, 8, 8, 12, 6], 131: [14, 10, 12, 16, 8], 132: [8, 8, 34, 12, 8], 133: [22, 22, 6, 8, 8], 134: [12, 14, 12, 8, 26], 135: [14, 24, 4, 14, 16], 136: [20, 20, 4, 8, 14], 137: [16, 24, 6, 8, 10],
  138: [14, 22, 4, 10, 20], 139: [26, 24, 4, 6, 6], 140: [22, 12, 18, 8, 6], 141: [22, 24, 6, 12, 6], 142: [22, 30, 14, 8, 4], 143: [32, 12, 4, 6, 2], 144: [32, 8, 6, 14, 4], 145: [30, 8, 12, 8, 10] }));
const HIRED = Object.freeze([144, 141, 142, 136, 132, 143, 134, 138, 130, 145, 133, 140]);

export function skillsOf(/** @type {number} */ cls, /** @type {number} */ seed, lift = 0) {
  const rng = lwRng(seed >>> 0, HIRE, 1), l = LEAN[cls] ?? [16, 12, 8, 10, 8];
  return /** @type {Record<string, number>} */ (Object.fromEntries(SKILLS.map((s, i) => [s, clamp(Math.round(l[i] * (0.7 + rng() * 0.8) + lift * (l[i] > 18 ? 1 : 0.4)), 1, 100)])));
}
export const traitOf = (/** @type {number} */ seed) => TRAITS[lwSeed(seed >>> 0, HIRE, 2) % TRAITS.length];
/** The one they are best at. */
export const bestOf = (/** @type {Record<string, number>} */ x) => SKILLS.reduce((a, b) => (x[b] > x[a] ? b : a));
export const jobFor = (/** @type {Record<string, number>} */ x) => ({ fight: 'guard', scout: 'hunt', heal: 'heal', craft: 'craft', trade: 'trade' }[bestOf(x)] ?? 'rest');
export const wageOf = (/** @type {Record<string, number>} */ x, /** @type {string} */ tr) => Math.round((3 + SKILLS.reduce((n, s) => n + (x[s] ?? 0), 0) / 14) * (tr === 'greedy' ? 1.5 : 1));
export const priceOf = (/** @type {number} */ wage) => wage * 12;
/** Skills of one made or hired before they had any. */
export function known(/** @type {any} */ c) { if (!c.x) c.x = skillsOf(c.c, c.p ?? c.i); if (!c.tr) c.tr = traitOf(c.p ?? c.i); return c; }

/** Who is for hire in a settlement this week: { id, seed, c, g, x, tr, w, price }. @param {string} k @param {number} week @param {number} size its people @param {number} level */
export function forHire(k, week, size, level) {
  const rng = lwRng(textSeed(k), week, HIRE), n = Math.min(5, (size > 2000 ? 3 : size > 500 ? 2 : 1) + Math.floor(rng() * 2)), out = [];
  for (let i = 0; i < n; i++) {
    const seed = lwSeed(textSeed(k), week, i, HIRE), c = pickOf(rng, HIRED), x = skillsOf(c, seed, Math.min(30, level) * (0.6 + rng() * 0.6)), tr = traitOf(seed), w = wageOf(x, tr);
    out.push({ id: `${k}:${week}:${i}`, seed, c, g: rng() < 0.4 ? 1 : 0, x, tr, w, price: priceOf(w) });
  }
  return out;
}
/** A skill used: it grows more slowly the better it is. */
export function train(/** @type {any} */ c, /** @type {string} */ s, /** @type {number} */ n) { const x = known(c).x; const was = x[s] ?? 1; x[s] = Math.min(100, Math.round((was + n * (c.tr === 'quick' ? 1.6 : 1) * (1.1 - was / 100)) * 100) / 100); return Math.floor(x[s]) > Math.floor(was); }

/** What a day of a job brings in. @returns {{ gold?: number, meat?: number, mend?: number, lost?: number }} */
export function dayOf(/** @type {any} */ c, /** @type {() => number} */ roll) {
  const x = known(c).x, luck = c.tr === 'lucky' ? 1.25 : 1;
  if (c.j === 'hunt') return { meat: Math.floor((0.6 + x.scout / 32) * luck + roll()) };
  if (c.j === 'trade') return roll() * 100 < 4 && c.tr !== 'lucky' ? { lost: 1 } : { gold: Math.round((6 + x.trade * 0.9) * (0.6 + roll() * 0.8) * luck) };
  if (c.j === 'craft') return { mend: 0.02 + x.craft / 900, gold: Math.round(x.craft * 0.25 * roll()) };
  return {};
}
/** How much sooner the fallen are up again, with healers at home. */
export const healPace = (/** @type {any[]} */ crew) => 1 + crew.filter((c) => c.st === 'home' && c.j === 'heal').reduce((n, c) => n + known(c).x.heal / 60, 0);
/** What the squad's guards are worth to the defence of the player's own towns, of 100. */
export const guardEdge = (/** @type {any[]} */ crew) => Math.round(crew.filter((c) => c.st === 'home' && c.j === 'guard').reduce((n, c) => n + 1 + known(c).x.fight / 25, 0));
/** How strongly one stands: their health's and their blows' share of their calling's. */
export const mettle = (/** @type {any} */ c) => { const f = known(c).x.fight; return { health: (0.8 + f / 110) * (c.tr === 'tough' ? 1.25 : 1), blow: 0.8 + f / 130 }; };
export const healOf = (/** @type {any} */ c) => 2 + known(c).x.heal / 7;
/** How far off a scout knows of a gang (metres). */
export const sightOf = (/** @type {any} */ c) => 90 + known(c).x.scout * 3;

// ---- as it is saved
const item = (/** @type {any} */ v) => { if (!v || typeof v !== 'object' || !Number.isInteger(v.templateIndex)) return null; try { const s = JSON.stringify(v); return s.length < 4000 ? JSON.parse(s) : null; } catch { return null; } };
/** The squad's own fields of a follower's record, clean. */
export function cleanSquad(/** @type {any} */ p) {
  const o = /** @type {any} */ ({});
  if (p?.x && typeof p.x === 'object') o.x = Object.fromEntries(SKILLS.map((s) => [s, clamp(Number.isFinite(p.x[s]) ? p.x[s] : 1, 1, 100)]));
  if (JOBS[p?.j]) o.j = p.j;
  if (TRAITS.includes(p?.tr)) o.tr = p.tr;
  if (p?.w > 0) o.w = clamp(Math.round(p.w), 1, 999);
  if (p?.owe > 0) o.owe = clamp(Math.round(p.owe), 1, 9);
  if (typeof p?.from === 'string') o.from = p.from.replace(/[\u0000-\u001f<>]/g, ' ').slice(0, 40);
  if (typeof p?.hid === 'string') o.hid = p.hid.slice(0, 40);
  if (p?.k > 0) o.k = clamp(Math.round(p.k), 1, 1e6);
  const w = item(p?.gw); if (w) o.gw = w;
  const a = (Array.isArray(p?.ga) ? p.ga : []).slice(0, 8).map(item).filter(Boolean); if (a.length) o.ga = a;
  return o;
}
