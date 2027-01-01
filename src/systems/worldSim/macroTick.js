// @ts-check
// A WEEK OF THE WORLD'S PEOPLE (Daggerfall Ultimate): who dies, who draws on whom, who marries, who finds what was lost. Pure of the game: it is given
// the living and answers with what happened; worldSim.js keeps it. The days between are not lived - where somebody is on a day is worked out when asked.
import { deathOdds, mix, seedOfId } from './figureLaw.js';

/** Chances in a million, each for one person and one week. */
export const ODDS = Object.freeze({ duel: 700, wed: 4000, find: 350 });
/**
 * @param {{ week: number, seed: number, age: (f: any) => number, living: any[], spouse: (f: any) => string|undefined, lost: any[] }} o `lost` works nobody holds
 * @returns {({ t: 'die', f: any } | { t: 'duel', f: any, by: any } | { t: 'wed', f: any, by: any } | { t: 'find', f: any, work: any })[]}
 */
export function weekOf(o) {
  const out = /** @type {any[]} */ ([]), gone = new Set(), wed = new Set(), found = new Set(), byRegion = /** @type {Map<number, any[]>} */ (new Map());
  for (const f of o.living) { const l = byRegion.get(f.r); if (l) l.push(f); else byRegion.set(f.r, [f]); }
  for (const f of o.living) {
    if (gone.has(f.id)) continue;
    const base = mix(mix(o.seed, o.week), seedOfId(f.id)), odds = (/** @type {number} */ i, /** @type {number} */ n) => mix(base, i) % 1e6 < n, age = o.age(f), near = /** @type {any[]} */ (byRegion.get(f.r)).filter((x) => x !== f && !gone.has(x.id));
    if (odds(1, deathOdds(age))) { gone.add(f.id); out.push({ t: 'die', f }); continue; }
    if ((f.role === 'outlaw' || f.role === 'knight') && odds(2, ODDS.duel)) {
      const foes = near.filter((x) => x.role === (f.role === 'outlaw' ? 'knight' : 'outlaw')), q = foes[mix(base, 3) % Math.max(1, foes.length)];
      if (q) { const [down, up] = mix(base, 4) % 2 ? [f, q] : [q, f]; gone.add(down.id); out.push({ t: 'duel', f: down, by: up }); continue; }
    }
    if (age >= 20 && age < 46 && !o.spouse(f) && !wed.has(f.id) && odds(5, ODDS.wed)) {
      const q = near.find((x) => !o.spouse(x) && !wed.has(x.id) && (x.p & 1) !== (f.p & 1) && x.par !== f.id && f.par !== x.id && (!f.par || x.par !== f.par) && o.age(x) >= 20 && o.age(x) < 50);
      if (q) { wed.add(f.id).add(q.id); out.push({ t: 'wed', f, by: q }); }
    }
    if (f.role === 'seeker' && odds(6, ODDS.find)) {
      const l = o.lost.filter((w) => !found.has(w.id)), work = l.find((w) => w.r === f.r) ?? l[mix(base, 7) % Math.max(1, l.length)];
      if (work) { found.add(work.id); out.push({ t: 'find', f, work }); }
    }
  }
  return out.filter((x) => x.t !== 'wed' || (!gone.has(x.f.id) && !gone.has(x.by.id)));   // no wedding with one who died the same week
}
