// @ts-check
// dff-bunnyfall kit (BF-AB1): gloomWOLF's ACTIVE BLOCK (Daggerfall Unity mod, nexusmods daggerfallunity/mods/1483, v1.8)
// rebuilt as rules for Daggerfall Forever's own block (combat/activeBlock.js), so ONE Block button follows them for every
// kind of guard. The mod is C# and is not used; its published rules are:
//  - who can block: a shield in the left hand, a two-handed melee weapon, two one-handed weapons, or bare fists (weapon
//    drawn). Bows cannot. A single one-handed weapon alone (refused by the mod) blocks weakly here: 5% + half the
//    material, half the body pool (update 67).
//  - PERFECT PARRY: raised within 0.40 s before the blow - all of it turned (the game's parry: stagger, riposte, shove).
//  - SUSTAINED GUARD, from two pools of up to 50% each: equipment (Buckler 10%, Round 15%, Kite 20%, Tower or two-handed
//    25%, plus up to 25% for the material, Orcish and Daedric highest; bare hands up to 50% at Hand-to-Hand 100; two
//    weapons 12.5% plus half the off-hand's material) and the body (Dodging and Strength 0.25% a point each, up to 25%
//    each; half that for two weapons). With PCAAO (Daggerfall Forever's default combat) the guard is capped at 55%.
//  - FATIGUE by the blow's force (the game's own cost), 1% less per point of Endurance (none at 100); out of fatigue the
//    guard breaks (the game's guard break).
//  - extras, each switchable: the 160-degree FRONT ARC (a flank or rear blow passes the guard), 50% SLOWER while blocking
//    (Running skill takes it back, all of it at 100), "Deflected!" when a frontal blow misses the raised guard.
// The game's stamina pips, guard break, riposte and shove stay. Off with the Controls switch "Active Block rules".
import { getPref } from '../../systems/uiPrefs.js';
import { liveStat } from '../../systems/statMods.js';
import { skillValue, SKILLS } from '../../systems/skills.js';
import { registerFootSpeedMod, registerRunSpeedMod } from '../../player/motor.js';
import { ITEM_GROUPS } from '../../characters/equipRules.js';

export const abRulesOn = () => getPref('bfActiveBlockRules') !== false;
export const abArcOn = () => abRulesOn() && getPref('bfBlockArc') !== false;
export const abSlowOn = () => abRulesOn() && getPref('bfBlockSlow') !== false;
export const abDeflectOn = () => abRulesOn() && getPref('bfBlockDeflect') !== false;

export const AB = Object.freeze({
  parryS: 0.40,
  shieldBase: Object.freeze({ 109: 0.10, 110: 0.15, 111: 0.20, 112: 0.25 }),
  twoHandedBase: 0.25, dualBase: 0.125, oneBase: 0.05,
  materialMax: 0.25, equipMax: 0.50,
  perPoint: 0.0025, statMax: 0.25,
  cap: 0.55,             // with PCAAO
  arcHalfDeg: 80,        // the 160-degree front
  slow: 0.5,
});

const SHIELDS = new Set([109, 110, 111, 112]);
const LEFT_HAND = 21, RIGHT_HAND = 19;   // systems/equip.js EQUIP_SLOTS
const slot = (/** @type {any} */ e, /** @type {number} */ i) => e?.equip?.slots?.[i] ?? null;
const isShield = (/** @type {any} */ it) => !!it && (it.isShield === true || SHIELDS.has(Number(it.templateIndex)));
const isWeapon = (/** @type {any} */ it) => !!it && !isShield(it) && (it.group === 'Weapons' || it.group === ITEM_GROUPS.Weapons);
const HAND_WRAPS = 563;   // characters/handWrapsIds.js: wraps are bare hands
const num = (/** @type {any} */ v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const skill = (/** @type {any} */ e, /** @type {number} */ id) => { try { return num(skillValue(e, id)); } catch { return num(e?.skills?.[id]); } };
const stat = (/** @type {any} */ e, /** @type {string} */ k) => { try { return num(liveStat(e, k), 50); } catch { return num(e?.stats?.[k], 50); } };

/** The material's rank 0 (iron, leather, chain) .. 9 (Daedric), from the item's native material value. */
const materialRank = (/** @type {any} */ it) => Math.max(0, Math.min(9, num(it?.nativeMaterialValue) & 0xff));
const materialBonus = (/** @type {any} */ it) => AB.materialMax * materialRank(it) / 9;

/** What the player blocks with under these rules: 'shield' | 'twoHanded' | 'dualWield' | 'unarmed' | 'oneHanded', or null. */
export function abGuardKind(/** @type {any} */ entity, /** @type {any} */ weapon, /** @type {any} */ shield, /** @type {boolean} */ twoHanded) {
  const left = shield ?? slot(entity, LEFT_HAND);
  if (isShield(left)) return 'shield';
  if (weapon && Number(weapon.templateIndex) === HAND_WRAPS && !left) return 'unarmed';
  if (weapon && twoHanded) return 'twoHanded';
  if (weapon && isWeapon(left)) return 'dualWield';
  if (!weapon && !left) return 'unarmed';
  // A single one-handed weapon alone: the mod refuses it; here it blocks with a weak guard (update 67, the user's ask)
  if (weapon) return 'oneHanded';
  return null;
}

/** The share of a blow the raised guard keeps off, 0..0.55. */
export function abReduction(/** @type {any} */ entity, /** @type {string} */ kind, /** @type {any} */ weapon, /** @type {any} */ shield) {
  const left = shield ?? slot(entity, LEFT_HAND);
  const body = Math.min(AB.statMax, skill(entity, SKILLS.Dodging) * AB.perPoint) + Math.min(AB.statMax, stat(entity, 'strength') * AB.perPoint);
  let gear = 0, bodyShare = 1;
  if (kind === 'shield') gear = (/** @type {Record<number, number>} */ (AB.shieldBase)[Number(left?.templateIndex)] ?? 0.15) + materialBonus(left);
  else if (kind === 'twoHanded') gear = AB.twoHandedBase + materialBonus(weapon);
  else if (kind === 'dualWield') { gear = AB.dualBase + materialBonus(left) / 2; bodyShare = 0.5; }
  else if (kind === 'unarmed') gear = 0.5 * Math.min(100, skill(entity, SKILLS.HandToHand)) / 100;
  else if (kind === 'oneHanded') { gear = AB.oneBase + materialBonus(weapon) / 2; bodyShare = 0.5; }   // weak: 5% + half the material, half the body
  const total = Math.min(AB.equipMax, gear) + body * bodyShare;
  return Math.max(0, Math.min(AB.cap, total));
}

/** Endurance's cut of the blow's fatigue cost: 1% a point, none left at 100. */
export const abFatigueMult = (/** @type {any} */ entity) => Math.max(0, 1 - Math.min(100, stat(entity, 'endurance')) / 100);

/** Whether a blow from `attackerPos` comes from outside the 160-degree front (and so passes the guard). */
export function abOutsideArc(/** @type {any} */ attackerPos, /** @type {any} */ playerPos, /** @type {number} */ playerYaw) {
  if (!attackerPos || !playerPos || !Number.isFinite(playerYaw)) return false;
  const dx = attackerPos[0] - playerPos[0], dz = attackerPos[2] - playerPos[2];
  const len = Math.hypot(dx, dz);
  if (!(len > 1e-4)) return false;
  const dot = (dx * Math.sin(playerYaw) + dz * Math.cos(playerYaw)) / len;
  return dot < Math.cos(AB.arcHalfDeg * Math.PI / 180);
}

/** The game's block profile for a kind, with the 0.40 s parry (frozen copies, made once). */
const _profiles = new Map();
export function abProfile(/** @type {string} */ kind, /** @type {any} */ shield, /** @type {any} */ PROFILES) {
  const idx = Number(shield?.templateIndex) | 0;
  const base = kind === 'shield' ? (idx === 109 ? PROFILES.buckler : idx === 110 ? PROFILES.round : PROFILES.heavyShield)
    : kind === 'twoHanded' ? PROFILES.twoHanded
    : kind === 'dualWield' ? { ...PROFILES.oneHanded, kind: 'dualWield', pips: 3 }
    : kind === 'oneHanded' ? PROFILES.oneHanded
    : { ...PROFILES.oneHanded, kind: 'unarmed', pips: 2 };
  const key = `${kind}:${base.kind}`;
  if (!_profiles.has(key)) _profiles.set(key, Object.freeze({ ...base, parryWindow: AB.parryS, abKind: kind }));
  return _profiles.get(key);
}

// ---- 50% slower while blocking; Running skill takes it back ----
/** @type {() => boolean} */
let _blocking = () => false;
/** @type {any} */
let _player = null;
export function bindAbBlocking(/** @type {() => boolean} */ fn) { if (typeof fn === 'function') _blocking = fn; }
export function bindAbPlayer(/** @type {any} */ entity) { _player = entity; }
export function abMoveMult(/** @type {any} */ entity = _player) {
  if (!abSlowOn() || !_blocking()) return 1;
  const run = Math.min(100, skill(entity, SKILLS.Running));
  return 1 - AB.slow * (1 - run / 100);
}
const register = (/** @type {() => void} */ f) => { try { f(); } catch { queueMicrotask(() => { try { f(); } catch (e) { console.warn('[bf-active-block] a seam did not take', e); } }); } };
register(() => registerFootSpeedMod('bf-active-block-slow', () => abMoveMult()));
register(() => registerRunSpeedMod('bf-active-block-slow', () => abMoveMult()));
