// CO-OP: ONE FALLEN STAR FOR EVERYONE on a private server. One player's game keeps it - when it burns, falls and ends,
// and what its defense has done - and tells the rest each second; every defender says what they have done at it, and it
// all counts. When the keeper leaves or goes indoors, the next player takes it on where it stands.
import { coopHas, coopId, coopLowest, coopOn, coopOnWord, coopPeers, coopSendNow, coopUpFor } from '../online/coopBus.js';
import { P_HELD } from '../../net/starfall/starfallLaw.js';
import { getOfflineStarfallState } from './offlineStarfall.js';

const TELL_MS = 1000;
const QUIET_MS = 5000;     // a keeper not heard of for this long has gone
const NEW_MS = 6000;       // a player just come listens this long before keeping anything
const WORD_MS = 1000;
const NEAR_MS = 3000;
const KEPT = ['awarded', 'rumorSaid', 'gameMinuteAt'];

let lead = null;           // { id, term, at, indoors }
let term = 0, toldAt = -Infinity, wordAt = -Infinity, wordWas = '', restUntil = -Infinity, bound = false;
const words = new Map();
const idOf = (a) => (a ? `${a.n}.${a.k}.${a.px}.${a.py}` : '');

function hear(from, m) {
  const t = performance.now();
  if (!m || !Number.isSafeInteger(m.t)) return;
  if (lead && lead.id !== from) {
    if (m.t < term) return;
    if (m.t === term && lead.id < from && (lead.id === coopId() || (coopHas(lead.id) && t - lead.at < QUIET_MS))) return;
  }
  lead = { id: from, at: t, indoors: !!m.i };
  term = m.t;
  const st = getOfflineStarfallState(), a = m.a;
  if (!a) {
    st.active = null;
    return;
  }
  if (![a.n, a.k, a.px, a.py].every(Number.isSafeInteger) || !a.led || typeof a.led !== 'object' || !Array.isArray(a.spot) || !a.ring || typeof a.stage !== 'string') return;
  const was = idOf(st.active) === idOf(a) ? st.active : null;
  if (was) {   // the same star: what is mine of it stays
    const mine = Object.fromEntries(KEPT.map((k) => [k, was[k]]));
    Object.assign(was, a, mine);
  } else {
    st.active = { ...a, awarded: a.led.p === P_HELD, rumorSaid: false };   // one held before I came was not held by me
    words.clear();
  }
  st.seq = Math.max(st.seq, a.n + 1);
}

export function bindCoopStar() {
  if (bound) return;
  bound = true;
  coopOnWord('star', hear);
  coopOnWord('starw', (from, m) => {
    if (m && typeof m.s === 'string' && m.w) words.set(from, { id: from, at: performance.now(), s: m.s, w: m.w });
  });
}
export const starLeadIs = () => !coopOn() || lead?.id === coopId();
/** Whether this game keeps the star now - taking it on where nobody does. Alone, or offline, it always does. */
export function starKeeps({ indoors = false } = {}) {
  if (!coopOn()) return true;
  const t = performance.now(), me = coopId();
  if (lead?.id === me) return true;
  if (t < restUntil || coopUpFor(t) < NEW_MS) return false;
  const heard = lead && coopHas(lead.id) && t - lead.at < QUIET_MS;
  if (heard && !(lead.indoors && !indoors)) return false;
  if (!heard && !coopLowest() && (!lead || t - lead.at < QUIET_MS * 2)) return false;   // the lowest first, anyone after
  term++;
  lead = { id: me, at: t, indoors };
  toldAt = -Infinity;
  return true;
}
/** The keeper has travelled off from the star: the others may still be standing at it. True where someone may take it. */
export function starLetGo() {
  if (!coopOn() || !coopPeers().length || lead?.id !== coopId()) return false;
  lead = null;
  restUntil = performance.now() + QUIET_MS * 3;
  return true;
}
/** The clock of a star someone else keeps, between their words. */
export function coastStar(active, dtMs, classicMinutes) {
  if (dtMs > 0) active.activeElapsedMs = (active.activeElapsedMs || 0) + dtMs;
  active.gameMinuteAt = classicMinutes;
}
export function tellStar(indoors = false) {
  if (!coopOn() || lead?.id !== coopId() || !coopPeers().length) return;
  const t = performance.now();
  if (t - toldAt < TELL_MS) return;
  toldAt = t;
  const a = getOfflineStarfallState().active;
  let out = null;
  if (a) {
    out = { ...a };
    for (const k of KEPT) delete out[k];
  }
  coopSendNow('star', { t: term, i: indoors ? 1 : 0, a: out });
}
/** What I have done at the star, told. */
export function tellStarWord(active, w) {
  if (!coopOn() || !w || !coopPeers().length) return;
  const t = performance.now(), key = JSON.stringify(w);
  if (t - wordAt < (key === wordWas ? WORD_MS : 250)) return;
  wordAt = t;
  wordWas = key;
  coopSendNow('starw', { s: idOf(active), w });
}
/** Every defender's word as one: the waves as whoever runs them says, the blows on the star summed. */
export function allStarWords(active, mine) {
  if (!coopOn()) return { word: mine, near: !!mine };
  const t = performance.now(), s = idOf(active), led = active.led;
  const said = [...words.values()].filter((x) => x.s === s);
  const near = said.filter((x) => t - x.at < NEAR_MS && coopHas(x.id));
  const live = [...(mine ? [mine] : []), ...near.map((x) => x.w)];
  if (!live.length) return { word: null, near: false };
  const int = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
  const out = { ...(mine ?? {}), lv: 1, s: 0, kw: 0, kn: 0, wc: 0, mf: 0, hb: 0 };
  for (const w of live) {
    out.lv = Math.max(out.lv, int(w.lv));
    if (w.s === 1) out.s = 1;
    if (w.kw === led.w) {
      out.kw = led.w;
      out.kn = Math.max(out.kn, int(w.kn));
    }
    if (w.wc === led.w) out.wc = led.w;
    if (w.mf === 1) out.mf = 1;
  }
  out.hb = (mine ? int(mine.hb) : 0) + said.reduce((n, x) => n + int(x.w.hb), 0);
  return { word: out, near: true };
}
export function _resetCoopStarForTests() {
  lead = null;
  term = 0;
  toldAt = wordAt = restUntil = -Infinity;
  wordWas = '';
  words.clear();
  bound = false;
}
