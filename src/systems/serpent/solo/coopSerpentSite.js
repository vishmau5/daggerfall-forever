// @ts-check
// SOLO-SERPENT, CO-OP: ONE PLACE FOR EVERYONE. The private server runs the fight itself and takes its place from the crews; each game would
// find a serpent of its own near its own player. So one finds it - the lowest id, by whom it rises - and tells the rest.
import { coopId, coopLowest, coopOn, coopOnJoin, coopOnWord, coopSendNow, coopUpFor } from '../../online/coopBus.js';
import { serpentRing } from '../../../net/serpent/serpentLaw.js';

const LISTEN_MS = 6000;   // a game just come listens this long before it finds one
const WAIT_MS = 25_000;   // and the others this long for the one whose task it is
/** @type {any} */ let kept = null;   // { by, site }
let askedAt = -Infinity, askedDay = -1, bound = false;

const wire = (/** @type {any} */ s) => ({ d: s.day, sx: s.sx, sz: s.sz, px: s.px, py: s.py, n: s.near, r: s.region, p: s.place, b: s.between });
const tell = () => { if (kept?.by === coopId()) coopSendNow('serpent', wire(kept.site)); };
const str = (/** @type {any} */ v) => (typeof v === 'string' ? v.slice(0, 60) : '');

function hear(/** @type {string} */ from, /** @type {any} */ m) {
  if (!m || !Number.isSafeInteger(m.d) || ![m.sx, m.sz, m.px, m.py].every(Number.isFinite)) return;
  if (kept && kept.site.day === m.d && kept.by <= from) { tell(); return; }   // two found one: the lower id's stands
  kept = { by: from, site: Object.freeze({ day: m.d, lane: null, px: m.px, py: m.py, sx: m.sx, sz: m.sz, near: str(m.n), region: str(m.r), place: str(m.p),
    between: Array.isArray(m.b) ? [str(m.b[0]) || null, str(m.b[1]) || null] : [null, null], ring: serpentRing(m.d, m.sx, m.sz), told: true }) };
}
/** @param {number} day @param {() => any} find this game's own search */
export function coopSerpentSite(day, find, now = performance.now()) {
  if (!bound) { bound = true; coopOnWord('serpent', hear); coopOnJoin(tell); }
  if (kept?.site.day === day) return kept.site;
  if (askedDay !== day) { askedDay = day; askedAt = now; }
  if (coopOn() && (coopUpFor(now) < LISTEN_MS || (!coopLowest() && now - askedAt < WAIT_MS))) return null;
  const site = find();
  if (!site) return null;
  kept = { by: coopId(), site };
  tell();
  return site;
}
export const _resetCoopSerpentForTests = () => { kept = null; askedAt = -Infinity; askedDay = -1; bound = false; };
