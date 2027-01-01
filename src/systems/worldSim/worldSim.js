// @ts-check
// THE WORLD'S PEOPLE (Daggerfall Ultimate): persistent historical figures over whatever keeps the settlements, the great works and the chronicle. This
// owns the figures and nothing else: a site, a work and an event stay with who kept them before, and are asked for and changed through `ports`.
import { ADULT, HERE_MOST, NEW_MOST, GONE_NEW_MOST, ROLES, SPANS, cleanFigures, legOf, mix, regionOfId, roams, seedOfId } from './figureLaw.js';
import { homeOf, knownAtOnce, livesOf } from './prehistory.js';
import { weekOf } from './macroTick.js';

export const START_YEAR = 405, WEEK = 7;
const WEEKS_MOST = 5200;   // a hundred years slept away: before that nobody of today was born

/**
 * @param {{
 *   on: () => boolean, kept: () => ReturnType<typeof import('./figureLaw.js').freshFigures>, put: (s: any) => void, seed: () => number, pastKey?: () => string, yearOf: (day: number) => number, today: () => number,
 *   regions: () => number[], towns: (r: number) => { k: string, name: string, type: number }[], past: (r: number, from: number) => any[], person: (seed: number, r: number) => string,
 *   works: () => { id: number, r: number, name: string, state: string, by?: string|null }[], give: (work: number, id: string) => void, drop: (work: number, k: string|null) => void,
 *   write: (kind: string, x: any, at: { k?: string, r?: number, d: number }) => void,
 * }} ports `works` each great work's state now and the figure who carries it; `drop` leaves one with a settlement, or (null) where it first lay
 */
export function createWorldSim(ports) {
  const S = ports.kept;
  let made = { key: '', by: /** @type {Map<number, { l: any[], of: Map<string, any> }>} */ (new Map()) };
  const span = () => SPANS[S().sp];
  /** One region's figures of the years before the game, lived through when first asked for and kept in memory alone. */
  function before(/** @type {number} */ r) {
    const key = `${ports.seed()}|${S().sp}|${ports.pastKey?.() ?? ''}`;
    if (made.key !== key) made = { key, by: new Map() };
    let x = made.by.get(r);
    if (!x) {
      const from = START_YEAR - span(), towns = ports.towns(r), l = towns.length ? livesOf({ seed: ports.seed(), region: r, from, to: START_YEAR, towns, events: ports.past(r, from) }) : [];
      made.by.set(r, (x = { l, of: new Map(l.map((f) => [f.id, f])) }));
    }
    return x;
  }
  const get = (/** @type {string|null|undefined} */ id) => (id ? before(regionOfId(id)).of.get(id) ?? S().nw.find((f) => f.id === id) ?? null : null);
  const alive = (/** @type {any} */ f) => !!f && f.d == null && !S().gone[f.id];
  const of = (/** @type {number} */ r) => [...before(r).l, ...S().nw.filter((f) => f.r === r)];
  const living = (/** @type {number} */ r) => of(r).filter(alive);
  const name = (/** @type {any} */ f) => f.n ?? ports.person(f.p, f.r);
  const spouse = (/** @type {any} */ f) => S().wed[f.id] ?? f.sp;
  const widowed = (/** @type {any} */ f) => { const q = get(spouse(f)); return q && alive(q) ? q.id : undefined; };
  const ageOn = (/** @type {any} */ f, /** @type {number} */ d) => ports.yearOf(d) - f.b;

  /** Somebody new is heard of: a child of `par`, or one nobody knew. */
  function rise(/** @type {number} */ r, /** @type {number} */ d, /** @type {any} */ par = null) {
    const s = S(), towns = ports.towns(r); if (!towns.length) return null;
    const n = 1000 + s.n++, seed = mix(mix(ports.seed(), r), n), y = ports.yearOf(d), p = mix(seed, 1) & 0x7fffffff;
    if (n > 9999) return null;
    const f = /** @type {any} */ ({ id: `${r}.${n}`, r, p, role: par && mix(seed, 2) % 100 < 60 ? par.role : ROLES[mix(seed, 3) % ROLES.length], b: par ? Math.min(y - ADULT, Math.max(par.b + 18, y - 18 - (mix(seed, 4) % 16))) : y - 18 - (mix(seed, 4) % 20), y, home: par?.home ?? homeOf(towns, mix(seed, 5)), ev: [] });
    if (par) { f.par = par.id; f.n = `${ports.person(p, r).split(' ')[0]} ${name(par).split(' ').pop()}`; }
    s.nw.push(f);
    return f;
  }
  /** One of them dies: what they carried stays in their town, and a child may take up the name. */
  function die(/** @type {any} */ f, /** @type {number} */ d, /** @type {string} */ how, keep = true) {
    if (!alive(f)) return;
    const works = keep ? ports.works().filter((w) => w.by === f.id) : [];   // asked while they live: the dead carry nothing
    S().gone[f.id] = { d, c: how }; delete S().at[f.id];
    for (const w of works) ports.drop(w.id, f.home);
    if (ageOn(f, d) >= 18 + ADULT && mix(seedOfId(f.id), d) % 100 < 70) rise(f.r, d, f);
  }
  function week(/** @type {number} */ w) {
    const d = w * WEEK, all = ports.regions().flatMap(living), x = (/** @type {any} */ f, more = {}) => ({ who: name(f), town: ports.towns(f.r).find((q) => q.k === f.home)?.name ?? '?', f: f.id, ...more });
    const lost = ports.works().filter((q) => q.state === 'lost' && !q.by);
    for (const e of weekOf({ week: w, seed: ports.seed(), living: all, age: (f) => ageOn(f, d), spouse: widowed, lost })) {
      const at = { k: e.f.home, r: e.f.r, d };
      if (e.t === 'die') { ports.write('fgdied', x(e.f, { n: Math.max(0, ageOn(e.f, d)) }), at); die(e.f, d, 'age'); }
      else if (e.t === 'duel') { ports.write('fgduel', x(e.f, { by: name(e.by) }), at); die(e.f, d, 'duel'); }
      else if (e.t === 'wed') { S().wed[e.f.id] = e.by.id; S().wed[e.by.id] = e.f.id; ports.write('fgwed', x(e.f, { by: name(e.by) }), at); }
      else { ports.give(e.work.id, e.f.id); ports.write('fgfound', x(e.f, { work: e.work.name }), at); }
    }
    for (const r of ports.regions()) if (living(r).length < knownAtOnce(ports.towns(r).length) && mix(mix(ports.seed(), w), r) % 100 < 4) rise(r, d);
  }
  /** The oldest dead of those come up in play are forgotten, save who somebody living is the child of. */
  function forget() {
    const s = S(), kin = new Set(s.nw.filter(alive).map((f) => f.par)), dead = s.nw.filter((f) => !alive(f) && !kin.has(f.id));
    const drop = new Set(dead.slice(0, Math.max(0, dead.length - GONE_NEW_MOST, s.nw.length - NEW_MOST)).map((f) => f.id));
    if (drop.size) { s.nw = s.nw.filter((f) => !drop.has(f.id)); for (const id of drop) { delete s.gone[id]; delete s.wed[id]; } for (const [a, b] of Object.entries(s.wed)) if (drop.has(b)) delete s.wed[a]; }
  }

  return {
    /** One more region's past made ready, so that the first week needs none: a region's chronicle is dear to work out the first time. Answers whether any was left. */
    warm() {
      if (!ports.on()) return false;
      before(-1);   // the key of the day
      const r = ports.regions().find((x) => !made.by.has(x)); if (r == null) return false;
      before(r); return true;
    },
    /** The clock has come to day `d`: every week since the last is lived, however long the journey. Answers how many were. */
    tick(/** @type {number} */ d) {
      if (!ports.on() || !Number.isFinite(d)) return 0;
      const s = S(), now = Math.floor(d / WEEK);
      if (s.wk < 0 || now < s.wk) { s.wk = now; return 0; }   // the first day, or another calendar
      if (now === s.wk) return 0;
      const from = Math.max(s.wk + 1, now - WEEKS_MOST + 1);
      for (let w = from; w <= now; w++) { s.wk = w; week(w); }
      forget();
      const leg = legOf(d); for (const [id, x] of Object.entries(s.at)) if (x[0] < leg) delete s.at[id];
      return now - from + 1;
    },
    /** Who is at settlement `k` of region `r` today: those at home in it, and those met there on the road. */
    hydrate(/** @type {string} */ k, /** @type {number} */ r, /** @type {number} */ d) {
      if (!ports.on()) return [];
      const leg = legOf(d), s = S();
      return living(r).filter((f) => (roams(f, leg) ? s.at[f.id]?.[0] === leg && s.at[f.id][1] === k : f.home === k)).slice(0, HERE_MOST);
    },
    /** The player comes into `k`: one of the region's travellers nobody has seen these days may prove to be here. Settled once, and kept. */
    arrive(/** @type {string} */ k, /** @type {number} */ r, /** @type {number} */ d, sure = false) {
      if (!ports.on()) return null;
      const leg = legOf(d), s = S(), dice = mix(mix(ports.seed(), seedOfId(k)), leg);
      if (Object.values(s.at).some((x) => x[0] === leg && x[1] === k) || (!sure && dice % 100 >= 45)) return null;
      const free = living(r).filter((f) => roams(f, leg) && s.at[f.id]?.[0] !== leg && f.home !== k), f = free[mix(dice, 3) % Math.max(1, free.length)];
      if (!f) return null;
      s.at[f.id] = [leg, k];
      return f;
    },
    /** What befell one of them before the player's eyes. @returns {{ f: any, works: number[] }|null} the works they carried, if it is the player's to take them */
    dehydrate(/** @type {string} */ id, /** @type {number} */ d, byPlayer = false) {
      const f = get(id); if (!alive(f)) return null;
      const works = ports.works().filter((w) => w.by === id).map((w) => w.id);
      die(f, d, 'slain', !byPlayer);
      return { f, works: byPlayer ? works : [] };
    },
    /** The settlement they are at today, or null on the road. */
    where(/** @type {any} */ f, /** @type {number} */ d) { const leg = legOf(d), x = S().at[f.id]; return roams(f, leg) ? (x?.[0] === leg ? x[1] : null) : f.home; },
    /** Which years are lived through before the game; another span is another past, and what play did to the last is let go. */
    setSpan(/** @type {number} */ i) {
      for (const w of ports.works()) if (w.by) ports.drop(w.id, null);
      ports.put({ ...cleanFigures(null), sp: Math.max(0, Math.min(SPANS.length - 1, i)), wk: S().wk });
    },
    get, of, living, alive, name, span, spouse: (/** @type {any} */ f) => get(spouse(f)), parent: (/** @type {any} */ f) => get(f.par),
    /** The day they died in play, or null. */
    diedOn: (/** @type {any} */ f) => S().gone[f.id]?.d ?? null, ageOn,
  };
}
