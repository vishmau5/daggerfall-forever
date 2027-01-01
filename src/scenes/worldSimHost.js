// @ts-check
// THE WORLD'S PEOPLE IN THE STREET (Daggerfall Ultimate): a historical figure who is in town today is one of its residents while the town stands - they
// walk, go home, talk and may be struck down like anybody (systems/livingWorld/livingTown.js extraPeople, the door Project Legacy's line uses). Leaving
// takes them down with the town; only a death is carried back (politics/worldSimPorts.js slain).

/** A figure's resident id: never a census id (`L...`) nor a family's (`F...`). */
export const figureResId = (/** @type {string} */ id) => `W${id}`;
export const isFigureRes = (/** @type {any} */ res) => typeof res?.figure === 'string';

/** The figure as a resident, dressed as somebody of the town is. `lend(seed)` a house of the town, 0 with none. @returns {any} */
export function figureResident(/** @type {any} */ f, /** @type {any[]} */ residents, /** @type {(seed: string) => number} */ lend) {
  const sex = f.female ? 'female' : 'male', like = residents.filter((r) => r.sex === sex && !r.guard && r.roll === 'h'), from = like[f.seed % Math.max(1, like.length)], home = lend(`W${f.id}`) | 0;
  if (!from || !home) return null;
  const { civvies, legacy, ...worn } = from;
  return { ...worn, id: figureResId(f.id), slot: 9500 + (f.seed % 400), roll: 'f', name: f.name, guard: false, job: 'homemaker', home, work: null, social: 0.7, cls: null, level: f.level, faction: 0, household: figureResId(f.id), figure: f.id };
}

/** @param {{ folk: (k: string) => any[] }} deps */
export function createFigureFolk({ folk }) {
  const kept = /** @type {Map<string, { base: any, sig: string, people: any, list: any[] }>} */ (new Map());
  return {
    /** `base` with the town's figures after it: the SAME list while nothing changed, for the town keeps its day's plans by it. */
    with(/** @type {any[]|null} */ base, /** @type {string} */ k, /** @type {any} */ town) {
      const who = folk(k), was = kept.get(k);
      if (!who.length) { if (was) kept.delete(k); return base; }
      const sig = who.map((f) => `${f.id}:${f.name}`).join('|');
      if (was && was.base === base && was.sig === sig && was.people === town.residents) return was.list;
      const list = [...(base ?? []), ...who.map((f) => figureResident(f, town.residents, (s) => town.homeFor(s))).filter(Boolean)];
      if (kept.size > 12) kept.clear();
      kept.set(k, { base, sig, people: town.residents, list });
      return list;
    },
  };
}
