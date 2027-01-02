// @ts-check
// THE TOWN'S COIN (Daggerfall Ultimate, NPC overhaul 1.0): each of a town's people keeps a purse and a larder of their own. A day's work pays a
// day's wage; the lord's tax, so many of every 100, comes out of it; bread is bought at the
// market when the larder is low, and what is spent there is what the town's sellers earn. Whoever has neither coin nor bread goes hungry, begs,
// looks for food outside, and may turn to stealing; a thief takes from the fullest purses by night and the watch may catch them.
// Kept for the town the player is in and the towns they rule: ts.purses { [id]: [coin, meals, days hungry] }, ts.thieves { [id]: [stolen, locked up until, times caught] },
// ts.coin { d the last day reckoned, last what that day came to }. Pure: no scene, no page.
import { mix } from '../cityEvents/cityEventLaw.js';
import * as W from '../politics/workerLaw.js';
import { pushThought } from '../livingWorld/dfNpcMind.js';
import * as V from '../politics/villageLaw.js';

export const COIN = Object.freeze({ meal: 2, larder: 4, buys: 3, souls: 320, kept: 480, towns: 8, catchUp: 7, goods: 25, goodsShare: 0.08, jail: 3, hungry: 2, starved: 9, alms: 5, takes: 0.35, takesMost: 18 });
const r1 = (/** @type {number} */ n) => Math.round(n * 10) / 10;
const clamp = (/** @type {number} */ n, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, n));

// ---- who does the town's smaller works, where no lord gives them out: one's own number says, so it is the same on every visit
const FREE = new Set(['labourer', 'homemaker', 'helper', 'crafter', 'beggar']);
/** 'thief', 'messenger', 'trainer', 'ringer', 'guard', 'fisher', 'trader', or null for a trade of their own. @param {any} w */
export function roleOf(w) {
  if (!FREE.has(w?.job ?? '')) return null;
  const n = mix(w.seed >>> 0, 0x726f6c65) % 100;
  if (w.job === 'beggar') return n < 25 ? 'thief' : null;
  return n < 5 ? 'thief' : n < 10 ? 'messenger' : n < 14 ? 'trainer' : n < 17 ? 'ringer' : n < 21 ? 'guard' : n < 26 ? 'fisher' : n < 31 ? 'trader' : null;
}
/** The work somebody is at: the lord's, one they took up themselves, or the town's own. */
export const workAt = (/** @type {any} */ ts, /** @type {any} */ w, /** @type {any} */ x) => x?.j ?? ts?.selfJobs?.[w.id] ?? roleOf(w);
/** A work they took up themselves, as a lord's would be written. */
export const recAt = (/** @type {any} */ ts, /** @type {any} */ w, /** @type {any} */ x, /** @type {number} */ day) => { if (x?.j) return x; const j = workAt(ts, w, x); return j ? { j, d: Math.max(0, day - 10), g: 15 } : x; };

export const purseIn = (/** @type {any} */ ts, /** @type {string} */ id) => { const p = ts?.purses?.[id]; return p ? { coin: p[0], food: p[1], hunger: p[2] } : null; };
export const lockedUp = (/** @type {any} */ ts, /** @type {string} */ id, /** @type {number} */ day) => (ts?.thieves?.[id]?.[1] ?? -1) >= day;
/** A thief the watch has caught before: everybody knows it. */
export const knownThief = (/** @type {any} */ ts, /** @type {string} */ id) => (ts?.thieves?.[id]?.[2] ?? 0) > 0;
/** The work people say they do: nobody says they steal. */
export const saidWork = (/** @type {any} */ ts, /** @type {any} */ w, /** @type {any} */ x) => { const j = workAt(ts, w, x); return j === 'thief' && !x?.j && !knownThief(ts, w.id) ? null : j; };

/** What a wage pays in tax: of every 100 the lord's rate, half of it from those who work for the lord. */
export const taxOn = (/** @type {number} */ wage, /** @type {number} */ rate, lords = false) => wage * clamp(rate, 0, V.TAX_MOST) / 100 * (lords ? V.WORKER_TAX : 1);

const SELLS = new Set(['trader', 'merchant', 'keeper', 'farmer', 'fisher', 'hunter', 'innkeeper']);   // the market's spending is theirs
const FEEDS = /** @type {Record<string, number>} */ ({ farmer: 1, fisher: 1, hunter: 1, homemaker: 0.7, innkeeper: 1, server: 1, noble: 1, courtier: 1 });   // meals their own day puts on the table

/**
 * One day of a town's coin.
 * @param {any} ts the town's autonomy state
 * @param {{ day: number, souls: any[], workerMap?: Record<string, any>, taxRate?: number, priceFactor?: number, foodRatio?: number, guards?: number, crisisType?: string, underSiege?: boolean,
 *   onTheft?: (thief: any, victim: any, n: number, caught: boolean) => void }} c
 */
export function coinDay(ts, c) {
  const { day } = c, wk = c.workerMap ?? {}, purses = (ts.purses ??= {}), thieves = (ts.thieves ??= {});
  const price = COIN.meal * clamp(c.priceFactor ?? 1, 0.5, 2), rate = c.taxRate ?? 20, bare = clamp(c.foodRatio ?? 0.5, 0, 1), short = (bare < 0.08 ? 55 : bare < 0.2 ? 25 : 0) + (String(c.crisisType ?? '').toUpperCase() === 'FAMINE' ? 25 : 0) + (c.underSiege ? 15 : 0);
  const out = { people: 0, wages: 0, tax: 0, spent: 0, meals: 0, hungry: 0, stolen: 0, caught: 0, coin: 0 };
  const all = c.souls.filter((w) => w && !ts.migrated?.[w.id] && !ts.elderDead?.[w.id]).slice(0, COIN.souls).map((w) => {
    const x = recAt(ts, w, wk[w.id] ?? null, day), work = wk[w.id]?.j === 'thief' ? 'lordsthief' : x?.j ?? w.job ?? '';   // a lord's own thief robs other towns
    purses[w.id] ??= [W.purseOf(w, wk[w.id] ?? null, day - 1), 1 + (mix(w.seed >>> 0, 0x6d) % 3), 0];
    return { w, x, work, p: purses[w.id], dice: (/** @type {number} */ n) => mix(mix(w.seed >>> 0, day), n) % 100 };
  });
  const sellers = all.filter((y) => SELLS.has(y.work));
  let pot = 0;
  const pay = (/** @type {any} */ y, /** @type {number} */ n) => { const g = Math.min(y.p[0], n); y.p[0] -= g; return g; };
  for (const y of all) {
    const { w, x, p } = y, idle = W.workless(w, x), jailed = lockedUp(ts, w.id, day), n = W.natureOf(w);
    out.people++;
    // work, and its wage
    let earned = 0;
    if (jailed) { p[1] = Math.max(p[1], 1); }   // the watch feeds who it holds
    else if (y.work !== 'thief') {
      const wage = idle ? 0 : W.payOf(w, x, day).pay * (p[2] >= COIN.hungry ? 0.7 : 1) * (SELLS.has(y.work) ? 0.5 : 1) * (c.underSiege ? 0.6 : 1);
      p[0] += wage; earned = wage; out.wages += wage;
      if (wage >= 1) pushThought(w, { tag: 'paid_wages', label: 'earned an honest day\'s wage', delta: -5, day });
      else if (idle || wage < 1) pushThought(w, { tag: 'unpaid_wages', label: 'earned scarcely a copper for their labour', delta: 7, day });
      p[1] = Math.min(COIN.larder, p[1] + (FEEDS[y.work] ?? 0) * (c.underSiege ? 0.4 : 1));
    }
    // the lord's tax
    if (earned > 0) out.tax += pay(y, taxOn(earned, rate, !!wk[w.id]?.j));
    // bread
    if (p[1] < 2 && !jailed && !(short && y.dice(0x66) < short)) for (let i = 0; i < COIN.buys && p[0] >= price; i++) { pot += pay(y, price); p[1]++; out.meals++; }
    if (p[1] < 1 && (idle || y.work === 'thief' || p[2] > 0)) {   // no coin for it: alms, the temple's pot, or what grows outside
      const d = y.dice(0x67);
      if (d < 30) p[0] += 1 + (d % 3);
      if (d >= 20 && d < 20 + 25 + (n.strength === 'sharp' || n.strength === 'hardy' ? 15 : 0) + (short ? 0 : 10)) p[1]++;
    }
    if (p[1] >= 1) { p[1]--; p[2] = Math.max(0, p[2] - 2); } else { p[2] = Math.min(COIN.starved, p[2] + 1); pushThought(w, { tag: 'hungry', label: 'went to bed on an empty stomach', delta: 12, day }); }
    // the rest: drink for a drinker, and clothes and pots for whoever has the coin
    if (n.traits.includes('drinker') && p[0] > 8) pot += pay(y, 1.5);
    if (p[0] > COIN.goods) pot += pay(y, (p[0] - COIN.goods) * COIN.goodsShare * (n.traits.includes('thrifty') ? 0.5 : 1));
  }
  out.spent = pot;
  if (sellers.length) { const each = Math.min(8, pot / sellers.length); for (const y of sellers) { y.p[0] += each; out.wages += each; } }
  // by night
  const guards = all.filter((y) => y.work === 'guard' && !lockedUp(ts, y.w.id, day)).reduce((s, y) => s + W.ableAt(y.w, 'guard'), 0), watch = clamp(8 + (c.guards ?? 0) * 0.6 + guards * 9, 5, 70);
  for (const y of all) {
    if (lockedUp(ts, y.w.id, day)) continue;
    const thief = y.work === 'thief', driven = !thief && y.p[2] >= 3 && !y.w.guard && !W.natureOf(y.w).traits.includes('pious') && y.dice(0x68) < 12;
    if (!(thief ? y.dice(0x69) < 55 : driven)) continue;
    const rich = all.filter((z) => z !== y && z.p[0] >= 10 && z.work !== 'guard').sort((a, b) => b.p[0] - a.p[0]).slice(0, 8), z = rich[mix(mix(y.w.seed >>> 0, day), 0x6a) % (rich.length || 1)];
    if (!z) continue;
    const n = r1(Math.min(COIN.takesMost, z.p[0] * COIN.takes)), caught = y.dice(0x6b) < watch + (W.natureOf(y.w).strength === 'nimble' ? -8 : 0), was = thieves[y.w.id] ?? [0, -1, 0];
    if (caught) { thieves[y.w.id] = [was[0], day + COIN.jail, was[2] + 1]; pay(y, 5); out.caught++; pushThought(y.w, { tag: 'jailed_shame', label: 'was caught by the watch and thrown in a cell', delta: 26, day }); }   // what was taken goes back, and a fine
    else { z.p[0] -= n; y.p[0] += n; out.stolen += n; thieves[y.w.id] = [r1(was[0] + n), was[1], was[2]]; if (!thief && y.p[0] >= price) y.p[1]++; pushThought(z.w, { tag: 'robbed', label: `woke to find ${Math.round(n)} gold stolen`, delta: 20, day }); }
    c.onTheft?.(y.w, z.w, Math.round(n), caught);
  }
  for (const { p } of all) { p[0] = r1(clamp(p[0], 0, W.PURSE_MOST)); p[1] = r1(p[1]); if (p[2] > 0) out.hungry++; out.coin += p[0]; }
  // those long gone are let go
  const ids = Object.keys(purses);
  if (ids.length > COIN.kept) { const here = new Set(all.map((y) => y.w.id)); for (const id of ids) if (!here.has(id)) delete purses[id]; }
  for (const id of Object.keys(thieves)) if (!purses[id]) delete thieves[id];
  ts.coin = { d: day, last: Object.fromEntries(Object.entries(out).map(([k, v]) => [k, r1(v)])) };
  return out;
}
/** The days since the town was last reckoned, a week of them at most. */
export function coinTurn(/** @type {any} */ ts, /** @type {any} */ c) {
  const last = ts.coin?.d ?? c.day - 1;
  if (last === c.day) return null;
  let out = null;
  for (let d = Math.max(Math.min(last, c.day - 1) + 1, c.day - COIN.catchUp + 1); d <= c.day; d++) out = coinDay(ts, { ...c, day: d, ...(d < c.day ? { onTheft: undefined } : {}) });
  return out;
}
/** Alms from the player: bread with some of it at once. */
export function giveAlms(/** @type {any} */ ts, /** @type {any} */ w, /** @type {number} */ gold, /** @type {number} */ day) {
  const p = ((ts.purses ??= {})[w.id] ??= [W.purseOf(w, null, day), 0, 0]);
  p[1] = Math.min(COIN.larder, p[1] + Math.floor(gold / COIN.meal)); p[0] = r1(p[0] + (gold % COIN.meal)); p[2] = 0;
}
/** What is kept, read back from a save. */
export function cleanCoin(/** @type {any} */ t) {
  const id = /^[\w.~:-]{1,40}$/, num = (/** @type {any} */ v) => Number.isFinite(v), purses = /** @type {Record<string, number[]>} */ ({}), thieves = /** @type {Record<string, number[]>} */ ({});
  const rows = (/** @type {any} */ o) => (o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o).filter(([k, v]) => id.test(k) && k !== '__proto__' && Array.isArray(v) && v.length === 3 && v.every(num)) : []);
  for (const [k, v] of rows(t?.purses).slice(0, COIN.kept)) purses[k] = [r1(clamp(v[0], 0, W.PURSE_MOST)), r1(clamp(v[1], 0, COIN.larder)), clamp(Math.floor(v[2]), 0, COIN.starved)];
  for (const [k, v] of rows(t?.thieves)) if (purses[k]) thieves[k] = [r1(Math.max(0, v[0])), Math.floor(v[1]), Math.max(0, Math.floor(v[2]))];
  const last = t?.coin?.last && typeof t.coin.last === 'object' ? Object.fromEntries(Object.entries(t.coin.last).filter(([, v]) => num(v)).slice(0, 12)) : {};
  return { purses, thieves, ...(Number.isInteger(t?.coin?.d) ? { coin: { d: t.coin.d, last } } : {}) };
}
