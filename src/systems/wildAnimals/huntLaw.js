// @ts-check
// THE HUNT (Daggerfall Ultimate): which beasts live on the wild animals (animalLaw.js), what a huntsman's bag is worth, and the book of what the
// huntsmen have sold - the meat a town's General Store has on its shelves from them (scenes/wildHuntHost.js stands them all). Saved with the character.
import { registerModSaveData } from '../modSaveData.js';
import { MOBILE_TYPES as M } from '../../characters/mobile/mobileTypes.js';
import { createSurvivalItem } from '../survival/items.js';
import { survivalOn } from '../survival/switch.js';
import { TEMPLATE } from '../survival/food.js';

/** The meat-eaters: Daggerfall's own, Daggerfall Enemy Expansion's (262, 263, 267, 280) and the Morrowind Bestiary's (306-308, 312, 313, 323). */
export const CARNIVORES = Object.freeze(new Set([M.GrizzlyBear, M.SabertoothTiger, M.Werewolf, 262, 263, 267, 280, 306, 307, 308, 312, 313, 323]));
/** Who follows the herds of a climate, nearest to the player's strength first. */
const PROWL = Object.freeze(/** @type {Record<number, number[]>} */ ({ 224: [280, 5], 225: [280, 5], 226: [262, 263, 4], 227: [280, 5], 228: [262, 5], 229: [280, 5], 230: [262, 4], 231: [262, 4], 232: [262, 306, 4] }));
/** A beast to follow a herd here, or null: none far over the player's head. @param {number} climate @param {number} level @param {Record<string, any>} rows ENEMY_BASICS @param {() => number} [rnd] */
export function prowler(climate, level, rows, rnd = Math.random) {
  const may = (PROWL[climate] ?? []).filter((id) => rows[id] && rows[id].level <= level + 4);
  return may.length ? may[Math.floor(rnd() * may.length)] : null;
}

export const PRICE = Object.freeze({ meat: 8, sell: 11, hide: Object.freeze(/** @type {Record<string, number>} */ ({ deer: 18, sheep: 12, goat: 10, chicken: 3, rabbit: 4, horse: 20 })) });
/** @typedef {{ meat: number, hides: Record<string, number> }} Bag */
export const emptyBag = () => /** @type {Bag} */ ({ meat: 0, hides: {} });
export const hidesIn = (/** @type {Bag} */ b) => Object.values(b.hides).reduce((n, x) => n + x, 0);
export const worthOf = (/** @type {Bag} */ b) => b.meat * PRICE.meat + Object.entries(b.hides).reduce((n, [k, x]) => n + x * (PRICE.hide[k] ?? 5), 0);
export const bagFull = (/** @type {Bag} */ b) => b.meat >= 7 || hidesIn(b) >= 4;
/** A morning's bag, for one who comes to market from beyond the player's sight. @param {() => number} [rnd] */
export function rolledBag(rnd = Math.random) { const b = emptyBag(); b.meat = 3 + Math.floor(rnd() * 5); b.hides[['deer', 'goat', 'sheep', 'rabbit'][Math.floor(rnd() * 4)]] = 1 + Math.floor(rnd() * 2); return b; }

/** THE BOOK. `sold`: a town's unsold meat and the day it came; `road`: bags on their way to a town; `earned`: all the huntsmen's coin. */
const fresh = () => ({ sold: /** @type {Record<string, { m: number, d: number }>} */ ({}), road: /** @type {{ k: string, bag: Bag, at: number }[]} */ ([]), earned: 0 });
let S = fresh(), here = '';
const num = (/** @type {any} */ v) => (Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
export const KEEPS_DAYS = 3;
export const book = {
  get state() { return S; },
  reset() { S = fresh(); },
  load(/** @type {any} */ r) {
    S = fresh();
    if (!r || typeof r !== 'object') return;
    for (const [k, x] of Object.entries(r.sold ?? {}).slice(-60)) if (num(/** @type {any} */ (x)?.m)) S.sold[k] = { m: Math.min(60, num(/** @type {any} */ (x).m)), d: num(/** @type {any} */ (x).d) };
    for (const x of (Array.isArray(r.road) ? r.road : []).slice(-8)) if (typeof x?.k === 'string') S.road.push({ k: x.k, at: num(x.at), bag: { meat: Math.min(20, num(x.bag?.meat)), hides: Object.fromEntries(Object.entries(x.bag?.hides ?? {}).filter(([k]) => k in PRICE.hide).map(([k, n]) => [k, Math.min(9, num(n))])) } });
    S.earned = num(r.earned);
  },
  /** The town whose streets the player last stood in: the one a shelf belongs to. */
  stand(/** @type {string} */ k) { here = k; },
  get here() { return here; },
  /** A bag on its way to town, there by minute `at`. */
  send(/** @type {string} */ k, /** @type {Bag} */ bag, /** @type {number} */ at) { if (bag.meat || hidesIn(bag)) { S.road.push({ k, bag, at }); if (S.road.length > 8) S.road.shift(); } },
  /** The first bag due at a town, taken off the road; else null. */
  due(/** @type {string} */ k, /** @type {number} */ now) { const i = S.road.findIndex((x) => x.k === k && x.at <= now); return i < 0 ? null : S.road.splice(i, 1)[0].bag; },
  /** Every other bag that has come in unseen. @param {number} now @param {(k: string, bag: Bag) => void} each */
  arrive(now, each) { for (const x of S.road.filter((y) => y.at + 240 <= now)) { S.road.splice(S.road.indexOf(x), 1); each(x.k, x.bag); } },
  /** Sold to a town's shops: the coin it brought. */
  sell(/** @type {string} */ k, /** @type {Bag} */ bag, /** @type {number} */ day) {
    const gold = worthOf(bag), was = S.sold[k];
    S.sold[k] = { m: Math.min(40, (was && day - was.d < KEEPS_DAYS ? was.m : 0) + bag.meat), d: day };
    const ks = Object.keys(S.sold); if (ks.length > 60) delete S.sold[ks[0]];
    S.earned += gold;
    return gold;
  },
  /** The huntsmen's meat put out on a General Store's shelf of the town last stood in: at most six pieces, and gone from the book. @param {any[]} items @param {number} day */
  shelve(items, day) {
    const x = S.sold[here];
    if (!x || !survivalOn()) return 0;
    if (day - x.d >= KEEPS_DAYS) { delete S.sold[here]; return 0; }
    const n = Math.min(6, x.m);
    for (let i = 0; i < n; i++) { const it = createSurvivalItem(TEMPLATE.RawMeat); if (it) items.push(it); }
    if ((x.m -= n) <= 0) delete S.sold[here];
    return n;
  },
};
registerModSaveData('dff-huntsmen', { newSaveData: () => fresh(), getSaveData: () => JSON.parse(JSON.stringify(S)), restoreSaveData: (/** @type {any} */ r) => book.load(r), newGame: () => book.reset() });
