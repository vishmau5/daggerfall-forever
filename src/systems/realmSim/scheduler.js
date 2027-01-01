// @ts-check
// THE REALM SIMULATION, WHEN IT RUNS (Daggerfall Ultimate): days owed are lived a piece at a time, for no longer than they are given. Knows nothing of frames
// or of the game: it is asked to run, handed a clock, and gives back what happened.
import { apply } from './commands.js';
import { dayOf } from './tick.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Command} Command @typedef {import('./types.d.ts').Event} Event */
export const OWED_MOST = 400;   // days slept past this are not lived one by one
/** @param {{ state: () => RealmState, snapshot: (day: number) => Snapshot, clock?: () => number }} o */
export function createScheduler({ state, snapshot, clock = () => performance.now() }) {
  let to = /** @type {number|null} */ (null), job = /** @type {Generator|null} */ (null);
  const said = /** @type {Command[]} */ ([]), out = /** @type {Event[]} */ ([]), stats = { days: 0, pieces: 0, worst: 0, spent: 0 };
  const word = () => { while (said.length) apply(state(), /** @type {Command} */ (said.shift()), out); };
  return {
    stats,
    /** The clock has come to `day`. A day before the last is another calendar: nothing is owed. */
    come(/** @type {number} */ day) { const s = state(); if (day < s.day || day - s.day > OWED_MOST) { const by = day - s.day; if (by < 0) { shift(s, by); } else s.day = day - OWED_MOST; } to = day; },
    /** Said between days, never in the middle of one. */
    say(/** @type {Command} */ c) { said.push(c); if (!job) word(); },
    get owed() { return job ? true : to != null && state().day < to; },
    /** Lives what it can in `ms`; Infinity: all of it. Answers what happened since it was last asked. */
    run(ms = Infinity) {
      const from = clock(); let at = from;
      while (job || (to != null && state().day < to)) {
        if (!job) { word(); job = dayOf(state(), snapshot(state().day + 1), out); }
        const done = job.next().done, now = clock(); stats.pieces++; stats.worst = Math.max(stats.worst, now - at); at = now;
        if (done) { job = null; stats.days++; word(); }
        if (now - from >= ms) break;
      }
      stats.spent += clock() - from;
      return out.splice(0);
    },
    clear() { job = null; to = null; said.length = 0; out.length = 0; },
  };
}
/** Another calendar: everything that has a day keeps its distance from today. */
function shift(/** @type {RealmState} */ s, /** @type {number} */ by) {
  s.day += by; s.day0 += by;
  for (const c of Object.values(s.chars)) { c.born += by; if (c.died) c.died.day += by; }
  for (const l of Object.values(s.opinions)) for (const m of l) { m.since += by; if (m.until != null) m.until += by; }
  for (const h of s.hooks) if (h.usedOn != null) h.usedOn += by;
  for (const x of [...s.schemes, ...s.wars, ...s.factions]) x.since += by;
  for (const f of s.factions) if (f.hot != null) f.hot += by;
  for (const k of Object.keys(s.truces ?? {})) /** @type {any} */ (s.truces)[k] += by;
  for (const r of s.risings ?? []) r.due += by;
  for (const t of Object.values(s.titles)) for (const c of t.claims) c.since += by;
}
