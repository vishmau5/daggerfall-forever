// @ts-check
// THE REALM SIMULATION, WARS BETWEEN REGIONS (Daggerfall Ultimate): who marches, and by what right. Where the player is near, the game fights the war itself
// and says who won; elsewhere it is decided by soldiers, captains and luck. Pure.
import { dice, isPlayer } from './characters.js';
import { opinion, remember } from './opinions.js';
import { pass } from './state.js';
import { causeFor, dId, heldBy, index, levyOf, over, primary } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Event} Event */
export const WARS_MOST = 6, FAR_DAYS = 60, LOST_DAYS = 150, TRUCE_DAYS = 360 * 4;
export const truce = (/** @type {RealmState} */ s, /** @type {number} */ a, /** @type {number} */ b) => (s.truces?.[`${Math.min(a, b)}-${Math.max(a, b)}`] ?? -1) > s.day;
const regionsOf = (/** @type {RealmState} */ s, /** @type {string} */ id) => heldBy(s, id).filter((t) => t.tier === 'duchy').map((t) => t.region);
const busy = (/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {number} */ r) => snap.busy.includes(r) || s.wars.some((w) => w.a === dId(r) || w.b === dId(r));
/** A ruler looks over the border. Answers whether they march. */
export function consider(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {string} */ id, /** @type {Event[]} */ out) {
  const c = s.chars[id], rs = regionsOf(s, id); if (!c || !rs.length || s.wars.length >= WARS_MOST) return false;
  const bold = (c.traits.includes(10) ? 30 : 0) + (c.traits.includes(0) ? 12 : 0) + (c.traits.includes(9) ? 12 : 0) - (c.traits.includes(11) ? 25 : 0) - (c.traits.includes(1) ? 20 : 0) - (c.traits.includes(8) ? 8 : 0);
  for (const r of rs) {
    if (busy(s, snap, r)) continue;
    const mine = levyOf(s, snap.men, dId(r));
    for (const q of snap.beside[r] ?? []) {
      const d = s.titles[dId(q)], foe = d?.holder; if (!d || !foe || foe === id || isPlayer(foe) || truce(s, r, q) || busy(s, snap, q) || over(s, dId(r), d.id) || over(s, d.id, dId(r)) || snap.bound.includes(`${Math.min(r, q)}-${Math.max(r, q)}`)) continue;
      let cause = causeFor(s, id, foe)?.[0] ?? null;
      const k = s.titles[dId(r)].liege; if (!cause && k && s.titles[k]?.holder === foe && opinion(s, id, foe) < -35) cause = /** @type {any} */ ('free');
      if (!cause) continue;
      const ratio = mine / Math.max(1, levyOf(s, snap.men, d.id)), want = 8 + bold + (ratio - 1) * 25 - opinion(s, id, foe) * 0.25;
      if (ratio < 1.05 || dice(s, c.seed, q, 100) >= want) continue;
      s.wars.push({ a: dId(r), b: d.id, cause, since: s.day, by: id }); remember(s, foe, id, 'war', -35);
      out.push({ t: 'war', day: s.day, region: r, a: r, b: q, cause, by: c.seed, near: snap.near.includes(r) || snap.near.includes(q) });
      return true;
    }
  }
  return false;
}
/** A war is over. What was fought for changes hands. */
export function settle(/** @type {RealmState} */ s, /** @type {import('./types.d.ts').War} */ w, /** @type {'a'|'b'|null} */ won, /** @type {Event[]} */ out) {
  s.wars = s.wars.filter((x) => x !== w);
  const a = s.titles[w.a], b = s.titles[w.b], A = a?.holder, B = b?.holder; if (!a || !b || !A || !B) return;
  (s.truces ??= {})[`${Math.min(a.region, b.region)}-${Math.max(a.region, b.region)}`] = s.day + TRUCE_DAYS;
  for (const k of Object.keys(s.truces)) if (s.truces[k] <= s.day) delete s.truces[k];
  const seed = (/** @type {string} */ id) => s.chars[id]?.seed;
  if (won === 'a' && !isPlayer(A) && !isPlayer(B)) {
    if (w.cause === 'dejure') { const k = heldBy(s, A).find((t) => t.id === b.deJure); if (k) { b.liege = k.id; remember(s, B, A, 'war', -10); } }
    else if (w.cause === 'free') { a.liege = null; }
    else if (!s.chars[B].kept) { pass(s, b, A, out); b.liege = primary(s, A)?.tier === 'kingdom' ? /** @type {any} */ (primary(s, A)).id : b.liege; b.claims.push({ by: B, kind: 'taken', since: s.day }); remember(s, B, A, 'seized', -70); }
    else {   // one of the story's own is not put out of their seat: they pay, and the claim is bought off
      const paid = Math.round(s.chars[B].gold / 2); s.chars[B].gold -= paid; s.chars[A].gold += paid;
      for (const t of Object.values(s.titles)) if (t.region === b.region) t.claims = t.claims.filter((c) => c.by !== A);
      b.liege = heldBy(s, A).find((t) => t.tier === 'kingdom')?.id ?? b.liege;
    }
    s.chars[A].dread = Math.min(100, s.chars[A].dread + 8);
    index(s);
  } else if (won === 'b' && !isPlayer(A)) for (const t of Object.values(s.titles)) if (t.region === b.region) t.claims = t.claims.filter((c) => c.by !== A);
  out.push({ t: 'warSettled', day: s.day, region: b.region, a: a.region, b: b.region, cause: w.cause, won, by: seed(A), on: seed(B), ...(won === 'a' && w.cause !== 'dejure' && w.cause !== 'free' && s.chars[B]?.kept ? { paid: true } : {}) });
}
export function day(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Event[]} */ out) {
  for (const w of [...s.wars]) {
    const ra = s.titles[w.a]?.region, rb = s.titles[w.b]?.region, age = s.day - w.since, played = snap.near.includes(ra) || snap.near.includes(rb);
    if (played ? age < LOST_DAYS : age < FAR_DAYS) continue;
    if (played) { s.wars = s.wars.filter((x) => x !== w); continue; }   // the game never said: nobody won
    const A = s.chars[/** @type {string} */ (s.titles[w.a].holder)], B = s.chars[/** @type {string} */ (s.titles[w.b].holder)], n = levyOf(s, snap.men, w.a), m = levyOf(s, snap.men, w.b);
    const odds = 50 * (n / Math.max(1, m)) + ((A?.skills.martial ?? 8) - (B?.skills.martial ?? 8)) * 2, roll = dice(s, ra * 97 + rb, 0x3a9, 100);
    settle(s, w, roll < Math.min(80, odds) ? 'a' : roll > 90 ? null : 'b', out);
  }
}
