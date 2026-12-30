// @ts-check
// WHAT THE AKAVIRI ARTS REACH BEYOND FOES (Daggerfall Ultimate). A leaf the hosts and the arts' rig (mysticArtsRig.js) both read:
// THE LONG HAND - while an art is aimed or its press is on its way, the use key's own ray (player/activate.js) takes what the art may touch at the
// art's range, so a chest, a quest's item or a lever answers from afar by the game's own rules: a lock is still a lock.
// THE PLACE - the townspeople in the street (scenes/world.js) and the statues of the place (dungeonContext.js, interiorContext.js).

/** What each art's long hand may take: things to hold for the Seize, things that move for the Touch. Never a door, a bed or a person. */
export const HANDS = Object.freeze({
  seize: /^(loot|corpse|container|shelf|search|droppedLoot|droppedTorch|questflat|spoil|aurum|md:cont)/,
  touch: /^act:/,
});
const now = () => (globalThis.performance?.now?.() ?? 0) / 1000;
let hand = /** @type {{ allow: RegExp, range: number, until: number }|null} */ (null);
let seen = /** @type {{ key: string, distance: number, aabb: any, at: number }|null} */ (null);
let asked = false, pressing = 0;
/** The keys the hand was let have: a body lies under its pool's own key, and is known by its producer's word (`body`, corpseMarker.js). */
let may = /** @type {Set<string>} */ (new Set());
const takes = (/** @type {any} */ x, /** @type {any} */ h) => x.door !== true && (h.allow.test(String(x.key)) || (x.body === true && h.allow === HANDS.seize));

/** Called each frame of an aim: the ray reaches `range` for what `kind` may take. */
export function reachOut(/** @type {'seize'|'touch'} */ kind, /** @type {number} */ range, s = 0.2) { hand = { allow: HANDS[kind], range, until: now() + s }; }
/** The use key pressed for the player, down the middle of the view. What it finds is told by `farSeen`. */
export function pressFar(/** @type {'seize'|'touch'} */ kind, /** @type {number} */ range) { reachOut(kind, range, 1); seen = null; asked = true; pressing = now() + 1; }
/** world.js, each frame: whether a press was asked for since. */
export function takeFarPress() { const a = asked; asked = false; return a; }
/** Whether such a press is on its way: it casts no readied spell. */
export const farPressing = () => pressing > now();
/** player/activate.js: the targets of the ray, those the hand may take brought within reach. The very list when no hand is out. */
export function handTargets(/** @type {any[]} */ targets) {
  if (!hand) return targets;
  if (now() > hand.until) { hand = null; may.clear(); return targets; }
  const h = hand;
  if (may.size > 4000) may.clear();
  return targets.map((x) => (takes(x, h) && may.add(String(x.key)) ? { ...x, distance: Math.max(x.distance ?? 0, h.range), reach: Math.max(x.reach ?? 0, h.range) } : x));
}
/** player/activate.js: what the ray met. */
export function handMet(/** @type {{ key: string, distance: number }|null} */ hit, /** @type {any} */ aabb) {
  if (!hand || !hit || !aabb || !may.has(String(hit.key)) || !(hand.allow === HANDS.seize || hand.allow.test(String(hit.key))) || hit.distance > hand.range) return;
  seen = { key: hit.key, distance: hit.distance, aabb, at: now() };
}
/** What the hand's ray met within the last `s` seconds, or null. */
export const farSeen = (s = 0.15) => (seen && now() - seen.at <= s ? seen : null);

/**
 * The street: `list()` its people [{ person, pos, name }], `touched(person, kind)` what one does of a touch (their words, or null),
 * `rob(person)` a hand in their purse. Null where there is none.
 * @type {{ list: () => any[], touched: (person: any, kind: string) => string|null, rob: (person: any) => boolean }|null}
 */
let street = null;
export function setMysticStreet(/** @type {any} */ s) { street = s; }
export const mysticStreet = () => street;

/**
 * The statues of the place the player is in: `id` the place, `statues` [{ at: [x, foot, z], h }], `free(at)` one let out of the stone stands
 * there, or null where nobody can.
 * @type {{ id: string, statues: { at: number[], h: number, k?: number[] }[], free?: ((at: number[]) => Promise<any>)|null }[]}
 */
const places = [];
/** A place's statues while it stands; the answer takes them away. */
export function addMysticPlace(/** @type {any} */ p) { places.push(p); return () => { const i = places.indexOf(p); if (i >= 0) places.splice(i, 1); }; }
export const mysticPlace = () => places[places.length - 1] ?? null;
/** A flat of the game's statues (TEXTURE.097, 098, 202). */
export const isStatueFlat = (/** @type {number} */ archive) => archive === 97 || archive === 98 || archive === 202;

/** What a statue holds, by where it stands: one in six a living body turned to stone, one in three a hidden drawer, the rest are stone. */
export function statueHolds(/** @type {string} */ id, /** @type {number[]} */ at) {
  let h = 2166136261;
  for (const c of `${id}|${Math.round(at[0] * 4)}|${Math.round(at[1] * 4)}|${Math.round(at[2] * 4)}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = (Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) % 6;
  return h === 0 ? 'petrified' : h < 3 ? 'drawer' : 'stone';
}
export const statueKey = (/** @type {string} */ who, /** @type {string} */ id, /** @type {number[]} */ at) => `${who}|${id}|${at.map((n) => Math.round(n * 4)).join(',')}`;
export function _resetMysticReach() { hand = null; may.clear(); seen = null; asked = false; pressing = 0; street = null; places.length = 0; }
