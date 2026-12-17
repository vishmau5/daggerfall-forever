// @ts-check
// dff-bunnyfall kit: Bunnyfall's AFTERIMAGES (Killbow/bunnyfall src/combat/abilities/afterimages.js, AGPL-3.0). Short
// blade abilities and the broadsword and staff guards grant charges; each charge stops one enemy blow outright, whatever
// its size, and a blow that glances off (combat/bunnyfall/glance.js) gives one back while they last. A recast tops the
// charges up to the ability's count and renews their time; charges never stack past the largest count granted. Strikes
// that leave an afterimage (Veil Cut, Kidney Step, Vaulting Riposte) add one, up to four, for 15 s. A leaf (no imports),
// so the glance roll and the ability runtime both call in.

/** @type {WeakMap<object, { charges: number, most: number, until: number, guard: boolean }>} */
let images = new WeakMap();
const nowS = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000;
export const STRIKE_IMAGES = Object.freeze({ cap: 4, seconds: 15 });

const live = (/** @type {any} */ entity) => {
  const s = entity && typeof entity === 'object' ? images.get(entity) : null;
  return s && s.charges > 0 && nowS() < s.until ? s : null;
};
/** Grant or top up charges for `seconds`. */
export function grantAfterimages(/** @type {any} */ entity, /** @type {number} */ charges, /** @type {number} */ seconds, guard = false) {
  if (!entity || !(charges > 0)) return 0;
  const was = live(entity);
  const s = { charges: Math.max(charges, was?.charges ?? 0), most: Math.max(charges, was?.most ?? 0), until: Math.max(nowS() + seconds, was?.until ?? 0), guard };
  images.set(entity, s);
  return s.charges;
}
/** A strike that leaves afterimages adds `n` on top, up to the cap. */
export function strikeAfterimages(/** @type {any} */ entity, /** @type {number} */ n) {
  if (!entity || !(n > 0)) return 0;
  const was = live(entity);
  const charges = Math.min(STRIKE_IMAGES.cap, (was?.charges ?? 0) + n);
  images.set(entity, { charges, most: Math.max(charges, was?.most ?? 0), until: Math.max(nowS() + STRIKE_IMAGES.seconds, was?.until ?? 0), guard: false });
  return charges;
}
/** A blow meets the charges: true when one took it. */
export function takeAfterimage(/** @type {any} */ entity) {
  const s = live(entity);
  if (!s) return null;
  s.charges--;
  return { left: s.charges, guard: s.guard };
}
/** A glance gives one back while they last, up to the most granted. */
export function refundAfterimage(/** @type {any} */ entity) {
  const s = live(entity);
  if (s && s.charges < s.most) s.charges++;
}
export const afterimagesLeft = (/** @type {any} */ entity) => live(entity)?.charges ?? 0;
export function _resetAfterimages() { images = new WeakMap(); }
