// @ts-check
// HISTORICAL FIGURES, THE LAW (Daggerfall Ultimate): the people the world remembers by name. Pure, and knows nothing of towns' politics or scenes.
//
// A figure is { id 'region.n', r region, p seed (name, sex, looks), n a name of their own, role, b year born, y the year they are first heard of, home
// the settlement, par a parent's id, sp a spouse's id, ev the ids of what the chronicle tells of them, d the year they died, dc how }. Those of the
// years before the game are worked out of one number and never kept; what play has changed is: see freshFigures.

import { mix } from '../cityEvents/cityEventLaw.js';   // the one dice of the towns' laws: pure, and imports nothing

export { mix };
/** Never reorder: a role is dealt by its place here. */
export const ROLES = Object.freeze(['knight', 'seeker', 'healer', 'trader', 'scholar', 'outlaw']);
export const SPANS = Object.freeze([50, 100, 200]);
export const ADULT = 16, LEG_DAYS = 4, HERE_MOST = 3, NEW_MOST = 400, GONE_NEW_MOST = 40;
/** Who is seldom at home. */
const ROAMS = Object.freeze(/** @type {Record<string, number>} */ ({ knight: 45, seeker: 70, healer: 25, trader: 65, scholar: 20, outlaw: 60 }));

export const seedOfId = (/** @type {string} */ id) => { let h = 17; for (let i = 0; i < id.length; i++) h = (Math.imul(h, 31) + id.charCodeAt(i)) | 0; return h >>> 0; };
export const regionOfId = (/** @type {string} */ id) => Number(id.split('.')[0]);
export const legOf = (/** @type {number} */ day) => Math.floor(day / LEG_DAYS);
/** Whether they are on the road in these days, rather than at home. */
export const roams = (/** @type {{ id: string, role: string }} */ f, /** @type {number} */ leg) => mix(seedOfId(f.id), leg) % 100 < (ROAMS[f.role] ?? 0);
/** The chance in a million, for one week, that somebody of this age dies in bed. */
export const deathOdds = (/** @type {number} */ age) => (age < 50 ? 150 : age < 65 ? 700 : age < 75 ? 2200 : age < 88 ? 6000 : 25000);

const ID = /^\d{1,3}\.\d{1,4}$/, KEY = /^\d+,\d+$/, CAUSES = Object.freeze(['age', 'duel', 'slain']);
const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
/**
 * What is kept: sp which span of years, wk the last week lived, n the next number for one born in play, gone { id: { d day, c how } },
 * wed { id: id } both ways, at { id: [leg, settlement] } where one on the road was met, nw the figures come up in play.
 */
export const freshFigures = () => ({ sp: 1, wk: -1, n: 0, gone: /** @type {Record<string, { d: number, c: string }>} */ ({}), wed: /** @type {Record<string, string>} */ ({}), at: /** @type {Record<string, [number, string]>} */ ({}), nw: /** @type {any[]} */ ([]) });
export function cleanFigures(/** @type {any} */ v) {
  const s = freshFigures();
  if (!isObj(v)) return s;
  if (Number.isInteger(v.sp)) s.sp = Math.max(0, Math.min(SPANS.length - 1, v.sp));
  if (Number.isInteger(v.wk)) s.wk = v.wk;
  if (Number.isInteger(v.n) && v.n > 0) s.n = v.n;
  for (const f of Array.isArray(v.nw) ? v.nw : []) {
    if (!isObj(f) || !ID.test(String(f.id)) || !ROLES.includes(f.role) || !KEY.test(String(f.home)) || !Number.isInteger(f.p) || !Number.isInteger(f.b) || !Number.isInteger(f.y)) continue;
    s.nw.push({ id: f.id, r: regionOfId(f.id), p: f.p, role: f.role, b: f.b, y: f.y, home: f.home, ev: [], ...(typeof f.n === 'string' ? { n: f.n.slice(0, 60) } : {}), ...(ID.test(String(f.par)) ? { par: f.par } : {}) });
  }
  s.nw = s.nw.slice(-NEW_MOST);
  for (const [id, x] of Object.entries(isObj(v.gone) ? v.gone : {})) if (ID.test(id) && isObj(x) && Number.isInteger(x.d)) s.gone[id] = { d: x.d, c: CAUSES.includes(x.c) ? x.c : 'age' };
  for (const [id, x] of Object.entries(isObj(v.wed) ? v.wed : {})) if (ID.test(id) && ID.test(String(x)) && v.wed[String(x)] === id) s.wed[id] = String(x);
  for (const [id, x] of Object.entries(isObj(v.at) ? v.at : {})) if (ID.test(id) && Array.isArray(x) && Number.isInteger(x[0]) && KEY.test(String(x[1]))) s.at[id] = [x[0], String(x[1])];
  return s;
}
