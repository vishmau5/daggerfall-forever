// @ts-check
// HOW THE PLAYER IS BUILT (Daggerfall Ultimate, 2026-12-31): a head and a hair of their own choosing, a height and a build - picked at the
// Face step of a new character, and again with the `appearance` console command. One small record on the character (`bodyLook`, saved with the
// identity); none is the portrait's own head on a body of the race's own size, as it always was. A leaf: nothing here imports.
//   head, hair - a place in the race and sex's own list (formats/morrowind/mwFirstPerson.js facePools), -1 as the portrait has it. The 3D body's.
//   height, build - times the race's own, both bodies: the 3D one and the sprite.

/** @typedef {{ head: number, hair: number, height: number, build: number }} BodyLook */
export const LOOK_RANGE = Object.freeze({ height: Object.freeze([0.9, 1.1]), build: Object.freeze([0.85, 1.15]) });
export const PLAIN_LOOK = Object.freeze({ head: -1, hair: -1, height: 1, build: 1 });

const place = (/** @type {any} */ v) => (Number.isInteger(v) && v >= 0 && v < 1000 ? v : -1);
const size = (/** @type {any} */ v, /** @type {readonly number[]} */ [lo, hi]) => (Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v)) * 100) / 100 : 1);
/** A look as it may be worn, whatever a save or a caller holds: null when it changes nothing. @param {any} v @returns {BodyLook|null} */
export function cleanLook(v) {
  if (!v || typeof v !== 'object') return null;
  const l = { head: place(v.head), hair: place(v.hair), height: size(v.height, LOOK_RANGE.height), build: size(v.build, LOOK_RANGE.build) };
  return l.head < 0 && l.hair < 0 && l.height === 1 && l.build === 1 ? null : l;
}
/** A look as one string: '' for none. @param {any} v */
export const lookKey = (v) => { const l = cleanLook(v); return l ? `${l.head}/${l.hair}/${l.height}/${l.build}` : ''; };
/** A look's part of who a body is built for: nothing at all with none. @param {any} v @returns {{ look?: string }} */
export const lookPart = (v) => { const look = lookKey(v); return look ? { look } : {}; };
/** The head and hair the body walks to (fpArm.js `npcFace`), or null when both are the portrait's. @param {any} v */
export const lookFace = (v) => { const l = cleanLook(v); return l && (l.head >= 0 || l.hair >= 0) ? { head: l.head, hair: l.hair } : null; };
/** Whether a walk names both halves, so no portrait need be matched. @param {{ head: number, hair: number }|null|undefined} w */
export const walksBoth = (w) => !!w && w.head >= 0 && w.hair >= 0;
