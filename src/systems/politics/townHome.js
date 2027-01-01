// @ts-check
// TOWN POLITICS, THE LORD'S OWN HOME (Daggerfall Ultimate): whoever rules a village, a town or a city has a house in it. It is given once, the first time
// they stand in its streets as its lord, and is a home like any bought one - their door, their bed, their cupboards - and stays theirs if the town is lost.
import { registerModSaveData } from '../modSaveData.js';
import { t } from '../textManager.js';

export const LORD_HOME_VENDOR = 'dff-lordhome', HOMES_MOST = 200;
const clean = (/** @type {any} */ d) => ({ h: Object.fromEntries(Object.entries(d?.h && typeof d.h === 'object' ? d.h : {}).filter(([k, v]) => /^[\w,:.-]{1,40}$/.test(k) && Number.isFinite(/** @type {any} */ (v)?.m) && /** @type {any} */ (v).b > 0).slice(0, HOMES_MOST).map(([k, v]) => [k, { m: Number(/** @type {any} */ (v).m) >>> 0, b: Math.floor(Number(/** @type {any} */ (v).b)) }])) });
let _s = clean(null);
registerModSaveData(LORD_HOME_VENDOR, { newSaveData: () => clean(null), getSaveData: () => JSON.parse(JSON.stringify(_s)), restoreSaveData: (/** @type {any} */ d) => { _s = clean(d); } });
/** The home given in a town, or null. @returns {{ m: number, b: number }|null} */
export const homeGiven = (/** @type {string} */ k) => _s.h[k] ?? null;
export const _setHome = (/** @type {string} */ k, /** @type {any} */ v) => { if (v) _s.h[k] = v; else delete _s.h[k]; };

/** The house a lord gets: an empty one before one that is lived in, a large one before a small, never one with no door on the street. */
export function bestHouse(/** @type {any[]} */ l) { return [...l].filter((h) => h.door).sort((a, b) => Number(b.empty) - Number(a.empty) || b.size - a.size || a.key - b.key)[0] ?? null; }
const DIRS = () => [t('dff.hall.n', 'north'), t('dff.hall.ne', 'north-east'), t('dff.hall.e', 'east'), t('dff.hall.se', 'south-east'), t('dff.hall.s', 'south'), t('dff.hall.sw', 'south-west'), t('dff.hall.w', 'west'), t('dff.hall.nw', 'north-west')];
/** `dx` east, `dz` north, in metres. */
export const wayWords = (/** @type {number} */ dx, /** @type {number} */ dz) => ({ m: Math.round(Math.hypot(dx, dz)), dir: DIRS()[(Math.round(Math.atan2(dx, dz) / (Math.PI / 4)) + 8) % 8] });

/**
 * `at()` the town stood in, `mine(k)`, `nameOf(k)`; `o`: `on()`, `houses()` [{ key, map, empty, size, door }] those of the town here a player may have, `give(house)` 'given', 'waits' or null,
 * `owned(map, key)`, `door(key)` its door here [x, z] from the player (east, north), `say(text)`.
 * @param {any} c
 */
export function createTownHome(c) {
  let next = 0, clock = 0, told = '';
  const { o } = c;
  /** Whether the home still is the player's: one they sold is gone, and no other is given. */
  const has = (/** @type {string} */ k) => { const h = homeGiven(k); return !!h && o.owned(h.m, h.b); };
  function give(/** @type {string} */ k) {
    if (homeGiven(k)) return false;
    const h = bestHouse(o.houses());
    if (!h) return false;
    const r = o.give(h);
    if (r === 'waits') { if (told !== k) { told = k; o.say(t('dff.home.full', 'You are lord of {town}, but you own three houses in this region already. Sell one to be given a home here.', { town: c.nameOf(k) })); } return false; }
    if (r !== 'given') return false;
    _setHome(k, { m: h.map, b: h.key });
    const w = where(k);
    o.say(w ? t('dff.home.given', 'As lord of {town} you have a home here. It stands {m} metres to the {dir}, and is marked on your compass.', { town: c.nameOf(k), ...w }) : t('dff.home.givenFar', 'As lord of {town} you have a home here now.', { town: c.nameOf(k) }));
    return true;
  }
  function where(/** @type {string} */ k) { const h = homeGiven(k), d = h && c.at() === k ? o.door(h.b) : null; return d ? wayWords(d[0], d[1]) : null; }
  return {
    has, give, where,
    /** The mark for the compass: the door of the home in the town stood in, [east, north] from the player. */
    mark() { const k = c.at(), h = k ? homeGiven(k) : null; return h && has(/** @type {string} */ (k)) ? o.door(h.b) : null; },
    frame(/** @type {number} */ dt) {
      clock += dt; if (clock < next) return; next = clock + 3;
      const k = c.at(); if (k && o.on() && c.mine(k) && !homeGiven(k)) give(k);
    },
    /** The town hall's page of it. */
    view(/** @type {string} */ k) {
      const h = homeGiven(k), w = has(k) ? where(k) : null, name = c.nameOf(k);
      const lines = !h ? [t('dff.home.none', 'You are given a house the first time you walk the streets of {town} as its lord.', { town: name })] : !has(k) ? [t('dff.home.sold', 'You had a home in {town} and gave it up.', { town: name })]
        : [w ? t('dff.home.at', 'Your home stands {m} metres to the {dir} of you.', w) : t('dff.home.there', 'You have a home in {town}.', { town: name }), t('dff.home.does', 'Its door opens for you alone. Sleep in its bed, keep your things in its cupboards, and furnish it as you like.')];
      return [{ type: 'text', wide: true, h: t('dff.home.h', 'Your home'), lines }, ...(!h && c.at() === k ? [{ type: 'acts', wide: true, items: [{ label: t('dff.home.ask', 'Give me a house now'), kind: 'main', act: () => { if (!give(k)) o.say(t('dff.home.no', 'There is no house free in {town}.', { town: name })); } }] }] : [])];
    },
  };
}
