// @ts-check
// TOWN POLITICS, THE BUILDINGS (Daggerfall Ultimate): what a lord raises beside a town of theirs. Barracks make soldiers of its
// villagers and house more of them; a training ground makes them better. A leaf: the rules, and the list the world stands
// (scenes/townWorksHost.js) - which townPolitics.js gives and nobody else needs to know of.
import * as L from './townLaw.js';

export const WORKS_LEVELS = 3;
export const WORKS = Object.freeze({
  barracks: Object.freeze({ gold: [600, 1500, 3500], days: [2, 4, 6] }),
  training: Object.freeze({ gold: [500, 1200, 3000], days: [2, 4, 6] }),
  stable: Object.freeze({ gold: [700, 1600, 3600], days: [2, 4, 6] }),
  lumber: Object.freeze({ gold: [250, 700, 1800], days: [1, 3, 5] }),
  orchard: Object.freeze({ gold: [200, 600, 1500], days: [1, 3, 5] }),
  mine: Object.freeze({ gold: [500, 1300, 3200], days: [2, 4, 6] }),
});
/** @typedef {keyof typeof WORKS} WorksId */
export const WORKS_IDS = /** @type {readonly WorksId[]} */ (Object.freeze(['barracks', 'training', 'stable', 'lumber', 'orchard', 'mine']));
/** A city's are dearer than a village's. */
export const worksGold = (/** @type {WorksId} */ id, /** @type {number} */ level, /** @type {L.Place} */ p) => Math.round(WORKS[id].gold[level] * ([4, 2, 1, 1][p.type] ?? 1));
export const levelOf = (/** @type {any} */ rec, /** @type {string} */ id) => L.clamp(Math.floor(Number(rec?.b?.[id]) || 0), 0, WORKS_LEVELS);
/** Of a town's own number, how many more soldiers its barracks house. */
export const housed = (/** @type {any} */ rec) => 1 + levelOf(rec, 'barracks') * 0.5;
export const DRAFT_GOLD = 12;       // to arm one villager
export const FOLK_LEAST = 0.3;      // the fields must be worked: so many of them stay
/** How many villagers may take up arms now. */
export function mayDraft(/** @type {L.Place} */ p, /** @type {any} */ rec, /** @type {number} */ room) {
  if (!levelOf(rec, 'barracks')) return 0;
  return Math.max(0, Math.min(room, L.folkNow(p, rec) - Math.ceil(L.folkOf(p) * FOLK_LEAST)));
}
// ---- how good the soldiers are, 0..100
export const skillMost = (/** @type {any} */ rec) => [0, 40, 70, 100][levelOf(rec, 'training')];
export const skillOf = (/** @type {any} */ rec) => L.clamp(Number(rec?.q) || 0, 0, 100);
export const DRILL_GAIN = 12, DRILL_GOLD = 4;
export const skillEdge = (/** @type {number} */ q) => q * 0.3;   // of 100, what training is worth in a fight
export const SKILL_AT = Object.freeze([0, 20, 45, 75]);         // raw, trained, seasoned, elite
export const skillRank = (/** @type {number} */ q) => { let r = 0; for (let i = 0; i < SKILL_AT.length; i++) if (q >= SKILL_AT[i]) r = i; return r; };
/** A garrison's skill once `raw` new men stand among `had`. */
export const diluted = (/** @type {number} */ q, /** @type {number} */ had, /** @type {number} */ raw) => (had + raw > 0 ? (q * had) / (had + raw) : 0);
/** One day over the buildings: the work done, the men drilled. Answers what was finished. */
export function worksDay(/** @type {any} */ rec, /** @type {number} */ day) {
  let done = null;
  if (rec.bq && day >= rec.bq.day) { done = rec.bq.id; rec.b = { ...(rec.b ?? {}), [done]: Math.min(WORKS_LEVELS, levelOf(rec, done) + 1) }; delete rec.bq; }
  const most = skillMost(rec), q = skillOf(rec);
  if (q < most) rec.q = Math.min(most, q + levelOf(rec, 'training') * 1.5);
  return done;
}

/** @type {(() => any[]) | null} */
let _list = null;
export const setTownWorks = (/** @type {(() => any[]) | null} */ fn) => { _list = fn; };
/** What the world is to stand: [{ key, id, level, building, men, n: [x, y, z] in natives, yaw }]. */
export const townWorks = () => _list?.() ?? [];
/** @type {(() => any[]) | null} */
let _riders = null;
export const setTownRiders = (/** @type {(() => any[]) | null} */ fn) => { _riders = fn; };
/** The horsemen in a battle's street now: the foes' pool's own records. */
export const townRiders = () => _riders?.() ?? [];
/** @type {any} */
let _ground = null;
/** The settlement underfoot, for the world to stand its hall and its defences: { ground() (townPolitics.js), rect() -> { x0, x1, z0, z1 } of the
 *  town in the scene or null, open(k), touch(k, i, e), hurt(n), say(text) }. */
export const setTownGround = (/** @type {any} */ d) => { _ground = d; };
export const townGround = () => _ground;
