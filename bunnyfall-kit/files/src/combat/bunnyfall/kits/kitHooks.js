// @ts-check
// dff-bunnyfall kit (BF-KIT1): from Killbow/bunnyfall src/combat/kits/kitHooks.js (AGPL-3.0), import paths refitted to
// Daggerfall Forever; the logic is Bunnyfall's.
// A zero-import leaf for the weapon kits (kits.js): the readers that low-level combat files (meleeRework.js, glance.js,
// weaponRig.js) call without importing the kits, which would pull the ability rig into the damage formulas.
// kits.js installs the real functions when it loads; until then every reader answers "nothing".

/** @typedef {{ pierce: (attacker: any, target: any) => number, pace: (entity: any) => number, glance: (entity: any) => number, glanced: (entity: any) => void, shot: (weapon: any) => void, foeBar: (foe: any) => any, power: (blow: any) => number }} KitReaders */

/** @type {KitReaders} */
const none = { pierce: () => 0, pace: () => 1, glance: () => 0, glanced: () => {}, shot: () => {}, foeBar: () => null, power: () => 1 };
/** @type {KitReaders} */
let readers = none;

/** @param {Partial<KitReaders> | null} r */
export function setKitReaders(r) { readers = r ? { ...none, ...r } : none; }

/** Armor pierce share a kit adds to a player's blow on this target (Shatter). */
export const kitArmorPierce = (/** @type {any} */ attacker, /** @type {any} */ target) => readers.pierce(attacker, target);
/** Swing time multiplier for the player (below 1 swings faster: Momentum). */
export const kitSwingPace = (/** @type {any} */ entity) => readers.pace(entity);
/** Glance chance a kit adds for the player (Iron Body). */
export const kitGlanceBonus = (/** @type {any} */ entity) => readers.glance(entity);
/** A foe's blow glanced off the player. */
export const kitGlanced = (/** @type {any} */ entity) => readers.glanced(entity);
/** The player loosed a plain arrow or bolt. */
export const kitShotFired = (/** @type {any} */ weapon) => readers.shot(weapon);
/** The foe bar's Daze reading for a foe (null when none). */
export const kitFoeBarOf = (/** @type {any} */ foe) => readers.foeBar(foe);

// dff-bunnyfall kit (BF-KIT1): two more doors for Daggerfall Forever's technique runner, kept in this leaf so the runner
// never imports the kits.
/** The power a kit adds to a technique blow (Edge, Seals): combat/technique/techniqueBlow.js blowMult reads it. */
export const kitBlowPower = (/** @type {any} */ blow) => { try { const p = Number(readers.power(blow)); return Number.isFinite(p) && p > 0 ? p : 1; } catch { return 1; } };
/** @type {(ids: string[], seconds: number) => void} */
let _cut = () => {};
/** The runner's own cooldown cutter (combat/techniques.js): Bloodrush shortens every axe ability's wait. */
export function setKitWaitCutter(/** @type {(ids: string[], seconds: number) => void} */ fn) { if (typeof fn === 'function') _cut = fn; }
export const kitCutWaits = (/** @type {string[]} */ ids, /** @type {number} */ seconds) => { try { _cut(ids, seconds); } catch { /* the wait runs out on its own */ } };
