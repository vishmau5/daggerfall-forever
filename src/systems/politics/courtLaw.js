// @ts-check
// TOWN POLITICS, THE COURT'S LAW (Daggerfall Ultimate): what people are like, what they think of each other, what they hide, how a
// plot goes, what a holding makes its holder, and how soldiers are ranked. Pure: every person is a seed, so nobody is kept who was
// never met. townHouse.js plays it.
import { mix } from '../cityEvents/cityEventLaw.js';
import * as L from './townLaw.js';

// ---- people
/** Eight pairs; a trait's opposite is its number with the last bit turned. */
export const TRAITS = Object.freeze(['brave', 'craven', 'generous', 'greedy', 'honest', 'deceitful', 'just', 'arbitrary', 'calm', 'wrathful', 'ambitious', 'content', 'trusting', 'paranoid', 'kind', 'cruel']);
/** What each does for the one who has it: `war` and `tax` of 100, `ally` and `scheme` points of 100, `guard` against plots, `rep` a day. */
export const TRAIT_DOES = Object.freeze([
  { war: 8 }, { war: -8, guard: 8 }, { ally: 8, tax: -5 }, { tax: 10, ally: -5 }, { ally: 6, scheme: -10 }, { scheme: 12, ally: -6 }, { rep: 0.15 }, { tax: 5, rep: -0.1 },
  { ally: 4 }, { war: 6, ally: -6 }, { scheme: 5, war: 4 }, { rep: 0.1, scheme: -5 }, { ally: 8, guard: -10 }, { guard: 12, ally: -6 }, { rep: 0.15, war: -3 }, { scheme: 6, tax: 5, rep: -0.15 }]);
export const TRAITS_EACH = 3;
export function traitsOf(/** @type {number} */ p) {
  const out = /** @type {number[]} */ ([]);
  for (let i = 0; out.length < TRAITS_EACH; i++) { const x = mix(p, 0x7a0 + i) % 16; if (!out.some((y) => y >> 1 === x >> 1)) out.push(x); }
  return out;
}
export const does = (/** @type {number[]} */ traits, /** @type {string} */ what) => traits.reduce((s, x) => s + (/** @type {any} */ (TRAIT_DOES[x] ?? {})[what] ?? 0), 0);
/** What two natures make of each other: alike draws, opposite sours. */
export const natures = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.reduce((s, x) => s + (b.includes(x) ? 12 : b.includes(x ^ 1) ? -12 : 0), 0);
/** What one lord thinks of another, nobody having meddled. */
export const lordsThink = (/** @type {number} */ p, /** @type {number} */ q) => L.clamp(natures(traitsOf(p), traitsOf(q)) + (mix(p, q) % 31) - 15, -100, 100);
/** Who follows a person: their heir. */
export const heirOf = (/** @type {number} */ p) => mix(p, 0x41e1);

// ---- secrets and plots
export const SECRETS = Object.freeze(['embezzler', 'affair', 'poisoner', 'daedra', 'traitor', 'coward', 'imposter']);
export const secretOf = (/** @type {number} */ p) => (mix(p, 0x5ec) % 100 < 55 ? mix(p, 0x5ed) % SECRETS.length : null);
/** `base` of 100, `days` about how long, `cost` of the town's fee, `quiet` nobody minds being found out. */
export const PLOTS = Object.freeze({
  sway: { base: 75, days: 6, cost: 0.05, quiet: true }, spy: { base: 65, days: 7, cost: 0.1 }, hook: { base: 45, days: 10, cost: 0.2 },
  claim: { base: 65, days: 10, cost: 0.3 }, murder: { base: 30, days: 14, cost: 0.5 },
  informant: { base: 60, days: 8, cost: 0.15 }, scandal: { base: 50, days: 9, cost: 0.25 },   // the courts of High Rock (cultureLaw.js PLOT_OF)
  sabotage: { base: 60, days: 6, cost: 0.15 }, falseflag: { base: 45, days: 10, cost: 0.3 }, merchants: { base: 60, days: 7, cost: 0.15 },   // Hammerfell's
  ring: { base: 65, days: 5, cost: 0.2 }, recruit: { base: 65, days: 5, cost: 0.15 },
});
export const PLOTS_MOST = 2;
/** `power` the plotter's (0..100), `opinion` the target's of them, `guard` the target's. */
export function plotChance(/** @type {keyof typeof PLOTS} */ kind, /** @type {number} */ power, /** @type {number} */ opinion, /** @type {number} */ guard) {
  return L.clamp(Math.round(PLOTS[kind].base + (power - 30) * 0.5 + opinion * (kind === 'sway' ? 0.1 : 0.15) - guard), 5, 95);
}
export const plotStep = (/** @type {keyof typeof PLOTS} */ kind, /** @type {number} */ power) => (100 / PLOTS[kind].days) * (0.7 + power / 100);
export const HOOK_REST = 30;

// ---- titles
export const RANK_AT = Object.freeze([0, 1, 4, 10, 25, 60]);   // commoner, lord, baron, count, duke, king
export const landWorth = (/** @type {L.Place} */ p) => [8, 3, 1, 1][p.type] ?? 1;
export const rankOf = (/** @type {number} */ worth) => { let r = 0; for (let i = 0; i < RANK_AT.length; i++) if (worth >= RANK_AT[i]) r = i; return r; };
/** The rank a lone settlement's lord has: a village's a lord, a town's a baron, a city's a count. */
export const seatRank = (/** @type {L.Place} */ p) => [3, 2, 1][p.type] ?? 1;
export const landsMost = (/** @type {number} */ rank) => 2 + rank * 2;   // what one hand can hold well
/** The settlement a settlement's lord answers to: the nearest of a greater kind in its region; null for a city, which answers to the region. */
export function liegeOf(/** @type {L.Place} */ p, /** @type {L.Place[]} */ region) {
  const want = p.type === 2 ? [1, 0] : p.type === 1 ? [0] : [];
  let best = null, far = Infinity;
  for (const q of region) { if (!want.includes(q.type)) continue; const d = L.apart(p, q) + (q.type === 0 && p.type === 2 ? 4 : 0); if (d < far || (d === far && best && (q.px - best.px || q.py - best.py) < 0)) { far = d; best = q; } }
  return best;
}
export const LIEGE_TAKES = 0.1, VASSAL_GIVES = 0.25;
export const fealtyChance = (/** @type {number} */ opinion, /** @type {number} */ mine, /** @type {number} */ theirs, /** @type {number} */ rankOver) =>
  rankOver < 1 ? 0 : L.clamp(Math.round(-20 + opinion * 0.6 + Math.min(40, (mine / Math.max(1, theirs)) * 12) + rankOver * 10), 0, 95);

// ---- the family
export const HEIR_LAWS = Object.freeze(['choice', 'eldest', 'vote']);
export const ROLES = Object.freeze(['none', 'marshal', 'steward', 'spymaster']);
export const deathOdds = (/** @type {number} */ age) => (age < 50 ? 0 : (age - 46) / 9000);
/** Who inherits: `kin` [{ id, age, liked, votes }] the living, the player among them. */
export function inherits(/** @type {string} */ law, /** @type {{ id: string, age: number, liked: number, votes: number }[]} */ kin) {
  const by = law === 'eldest' ? (/** @type {any} */ x) => x.age : law === 'vote' ? (/** @type {any} */ x) => x.votes : (/** @type {any} */ x) => x.liked;
  return [...kin].sort((a, b) => by(b) - by(a) || (a.id === 'me' ? -1 : b.id === 'me' ? 1 : a.id < b.id ? -1 : 1))[0] ?? null;
}

// ---- soldiers
export const RANKS = Object.freeze(['foot', 'archer', 'knight', 'shock']);
/** What each rank breaks: foot the knights, archers the shock troops, knights the archers, shock troops the foot. */
const BREAKS = Object.freeze({ foot: 'knight', archer: 'shock', knight: 'archer', shock: 'foot' });
export const ARMY = Object.freeze({ foot: 40, archer: 30, knight: 20, shock: 10 });
export const FORMATIONS = Object.freeze(['line', 'wall', 'wedge', 'loose', 'square']);
/** `hit` and `hold` of 100 beside a plain line; `attack` and `defend` in a battle nobody watched. */
export const FORM_DOES = Object.freeze({ line: { hit: 0, hold: 0, attack: 0, defend: 0 }, wall: { hit: -10, hold: 30, attack: -4, defend: 12 }, wedge: { hit: 25, hold: -10, attack: 12, defend: -6 },
  loose: { hit: 5, hold: 5, attack: 4, defend: 2 }, square: { hit: -5, hold: 20, attack: -2, defend: 8 } });
export const ORDERS = Object.freeze(['follow', 'hold', 'charge', 'back']);
export function cleanArmy(/** @type {any} */ a) {
  const n = /** @type {any} */ ({});
  for (const r of RANKS) n[r] = L.clamp(Math.round((Number(a?.[r]) || 0) / 10) * 10, 0, 100);
  return RANKS.reduce((s, r) => s + n[r], 0) === 100 ? n : { ...ARMY };
}
/** Ten more of a hundred in one rank, taken from the largest other. */
export function moreOf(/** @type {any} */ army, /** @type {string} */ rank) {
  const a = { ...army }, from = RANKS.filter((r) => r !== rank && a[r] > 0).sort((x, y) => a[y] - a[x])[0];
  if (from && a[rank] < 100) { a[rank] += 10; a[from] -= 10; }
  return a;
}
/** `lean` [more of, less of]: how its people fight. */
export const armyOfTown = (/** @type {number} */ seed, /** @type {readonly string[]|null} */ lean = null) => { let a = /** @type {any} */ ({ ...ARMY }); if (lean) { a[lean[0]] += 10; a[lean[1]] -= 10; } for (let i = 0; i < 4; i++) a = /** @type {any} */ (moreOf(a, RANKS[mix(seed, 40 + i) % 4])); return a; };
/** How much better than its number an army fights: its ranks against the other's, its formation, its marshal and its lord. */
export function might(/** @type {any} */ army, /** @type {any} */ foe, /** @type {string} */ form, /** @type {boolean} */ attacking, /** @type {number} */ extra) {
  let edge = 0;
  for (const r of RANKS) { const b = /** @type {any} */ (BREAKS)[r]; edge += (army[r] * foe[b] - foe[r] * army[b]) / 100; }
  const f = /** @type {any} */ (FORM_DOES)[form] ?? FORM_DOES.line;
  return L.clamp(1 + (edge * 0.8 + (attacking ? f.attack : f.defend) + extra) / 100, 0.6, 1.6);
}
/** The next fighter's rank, so that ranks stand in the street as often as they are in the army. */
export function rankAt(/** @type {any} */ army, /** @type {number} */ i) {
  let best = 'foot', most = -Infinity;
  const sent = /** @type {any} */ ({ foot: 0, archer: 0, knight: 0, shock: 0 });
  for (let j = 0; j <= i % 10; j++) { most = -Infinity; for (const r of RANKS) { const due = (army[r] / 100) * (j + 1) - sent[r]; if (due > most) { most = due; best = r; } } sent[best]++; }
  return best;
}
/** Where the `i`th of `n` stands: [right, ahead] in metres of the leader, who faces ahead. Archers stand behind. */
export function slotOf(/** @type {string} */ form, /** @type {number} */ i, /** @type {number} */ n, /** @type {string} */ rank) {
  const mid = i - (n - 1) / 2, rear = rank === 'archer' ? -2.5 : 0;
  if (form === 'wall') return [mid * 1.5, 3 + rear];
  if (form === 'wedge') { const row = Math.ceil(i / 2), flank = i === 0 ? 0 : i % 2 ? 1 : -1; return [flank * row * 1.8, 5 - row * 1.8 + rear * 0.6]; }
  if (form === 'loose') return [mid * 4, 2 + (i % 2) * 3 + rear];
  if (form === 'square') { const a = (i / Math.max(1, n)) * Math.PI * 2; return [Math.sin(a) * 3.2, Math.cos(a) * 3.2]; }
  return [mid * 2.4, 3 + rear];
}
