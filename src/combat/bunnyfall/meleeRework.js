// @ts-check
// dff-bunnyfall kit: Bunnyfall's MELEE REWORK (Killbow/bunnyfall src/combat/meleeRework.js, AGPL-3.0) - every player
// weapon's own blow and its family's trait, shields that take a share of a blow, and the light flail's quick swing.
// In Daggerfall Forever it rides the same seams Bunnyfall's does (systems/entityMods.js weapon blow + weapon damage
// mods, systems/blowTaken.js, characters/weaponStates.js swing pace) and stacks with Daggerfall Forever's own powers.
// Bunnyfall's crossbow and ballista rows wait for those weapons; its kit hooks (Shatter, Momentum) wait for the kits.
// Off with the Controls switch "Bunnyfall weapon rework".
import { registerWeaponBlowMod, registerWeaponDamageMod } from '../../systems/entityMods.js';
import { registerBlowTakenMod } from '../../systems/blowTaken.js';
import { registerSwingPaceMod } from '../../characters/weaponStates.js';
import { equipTableOf, EQUIP_SLOTS } from '../../systems/equip.js';
import { isShieldTemplate } from '../../systems/armorMaterials.js';
import { weaponMinDamage, weaponMaxDamage } from '../../characters/weapons.js';
import { getPref } from '../../systems/uiPrefs.js';
import { registerArmorPierce } from './armorPierce.js';

export const MELEE_REWORK = { get on() { return getPref('bfMeleeRework') !== false; } };

// Template index to [blow multiplier, measured share of a longsword's damage before the rework].
export const WEAPON_POWER = Object.freeze({
  118: [1.00, 0.94], 119: [1.10, 0.95], 120: [1.00, 1.00], 121: [1.01, 1.03],   // broadsword, saber, longsword, katana
  113: [1.33, 0.71], 114: [1.34, 0.75], 116: [1.20, 0.83], 117: [1.14, 0.88],   // dagger, tanto, shortsword, wakizashi
  124: [1.23, 0.91], 127: [1.09, 0.90], 513: [1.23, 0.76], 514: [1.15, 0.80],   // mace, battle axe, archer's axe, light flail
  122: [1.10, 1.14], 123: [1.12, 1.17], 125: [1.03, 1.11], 126: [1.18, 1.15],   // claymore, dai-katana, flail, warhammer
  128: [1.05, 1.14], 115: [1.31, 0.96],                                         // war axe, staff
  129: [1.42, 0.63], 130: [1.34, 0.67],                                         // short bow, long bow
});

export const FAMILY = Object.freeze({
  straight: Object.freeze([120, 122]),
  hewer: Object.freeze([118]),
  drawCut: Object.freeze([121, 123]),
  flow: Object.freeze([119]),
  short: Object.freeze([113, 114, 116, 117]),
  axe: Object.freeze([127, 128, 513]),
  pierce: Object.freeze([125, 126, 514]),
  breaker: Object.freeze([124]),
  flail: Object.freeze([125]),
  quick: Object.freeze([514]),
  staff: Object.freeze([115]),
});
const inFamily = (/** @type {keyof typeof FAMILY} */ fam, /** @type {any} */ weapon) => !!weapon && FAMILY[fam].includes(weapon.templateIndex);
export const STRENGTH = Object.freeze({
  STEADY_FLOOR: 1 / 3,      // longsword, claymore: the roll never falls below a third of the way up
  HEWER: 1.15,              // broadsword: x1.15 on a foe wearing no armour
  DRAW_CUT: 1.5,            // katana, dai-katana: x1.5 on a foe at full health
  FLOW_STEP: 0.05,          // saber: +5% each blow on the same foe within 3 s, up to +25%
  FLOW_MOST: 0.25,
  FLOW_SECONDS: 3,
  OPPORTUNIST: 1.25,        // short blades: x1.25 on a backstab or sneak attack
  FINISHER_BELOW: 0.5,      // axes: x1.25 on a foe under half health
  FINISHER: 1.25,
  PIERCE: 1 / 3,            // flail, warhammer, light flail: a third of what armour kept back goes through
  BREAKER: 1 / 2,           // mace: half of it
  WHIP_CHANCE: 1 / 7,       // flail: 1 in 7 blows doubles
  LIGHT_FLAIL_PACE: 0.87,   // light flail: swings take 87% of the time
  STAFF_GUARD: 10,          // staff: blocks 10% of each blow like a shield
});

// Percent blocked by shield template: 109 Buckler, 110 Round, 111 Kite, and 112 Tower.
export const SHIELD_BLOCK = Object.freeze({ 109: 5, 110: 8, 111: 12, 112: 18 });

export const weaponPower = (/** @type {any} */ weapon) => (MELEE_REWORK.on && weapon ? (WEAPON_POWER[weapon.templateIndex]?.[0] ?? 1) : 1);

export function heldShield(/** @type {any} */ entity) {   // exported for the shield guard (renaissance/shieldGuard.js)
  const it = entity ? equipTableOf(entity)?.[EQUIP_SLOTS.LeftHand] : null;
  return it && isShieldTemplate(it.templateIndex) && !(it.currentCondition <= 0) ? it : null;
}

export function shieldBlockShare(/** @type {any} */ entity) {
  if (!MELEE_REWORK.on || !entity?.isPlayer || entity.peer) return 0;
  const s = heldShield(entity);
  if (s) return (SHIELD_BLOCK[s.templateIndex] ?? 0) / 100;
  const r = equipTableOf(entity)?.[EQUIP_SLOTS.RightHand];
  return inFamily('staff', r) && !(r.currentCondition <= 0) ? STRENGTH.STAFF_GUARD / 100 : 0;
}

const healthOf = (/** @type {any} */ e) => (e && e.maxHealth > 0 ? Math.max(0, e.health ?? e.maxHealth) / e.maxHealth : 1);

function unarmoured(/** @type {any} */ e) {
  if (!e || e.isPlayer) return false;
  for (const it of Object.values(equipTableOf(e) ?? {})) if (it && it.group === 'Armor') return false;
  return true;
}
// The Saber's flow is each attacker's own: one striker's run never feeds or breaks another's.
/** @type {WeakMap<object, { target: any, n: number, at: number }>} */
let _flows = new WeakMap();
const NO_ATTACKER = {};
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()) / 1000;
function flowBlow(/** @type {any} */ attacker, /** @type {any} */ target, /** @type {boolean} */ estimate) {
  const key = attacker ?? NO_ATTACKER;
  let f = _flows.get(key);
  if (!f) { f = { target: null, n: 0, at: -Infinity }; if (!estimate) _flows.set(key, f); }
  const t = now();
  if (f.target !== target || t - f.at > STRENGTH.FLOW_SECONDS) { if (estimate) return 1; f.target = target; f.n = 0; }
  const k = 1 + Math.min(STRENGTH.FLOW_MOST, f.n * STRENGTH.FLOW_STEP);
  if (!estimate) { f.n++; f.at = t; }
  return k;
}
export function resetFlow() { _flows = new WeakMap(); }

/** @param {any} weapon @param {number} damage @param {any} target @param {any} info @param {any} [attacker] */
export function familyBlow(weapon, damage, target, info, attacker = null) {
  let d = damage;
  if (inFamily('hewer', weapon) && unarmoured(target)) d *= STRENGTH.HEWER;
  if (inFamily('drawCut', weapon) && target && !target.isPlayer && healthOf(target) >= 1) d *= STRENGTH.DRAW_CUT;
  if (inFamily('flow', weapon) && target && !target.isPlayer) d *= flowBlow(attacker, target, !!info?.estimate);
  if (inFamily('short', weapon) && (info?.unaware || info?.backstab)) d *= STRENGTH.OPPORTUNIST;
  if (inFamily('axe', weapon) && target && healthOf(target) < STRENGTH.FINISHER_BELOW) d *= STRENGTH.FINISHER;
  if (inFamily('flail', weapon)) d *= info?.estimate ? 1 + STRENGTH.WHIP_CHANCE : ((info?.rolls ?? Math.random)() < STRENGTH.WHIP_CHANCE ? 2 : 1);
  return d;
}

registerWeaponBlowMod('bf-melee-rework', (/** @type {any} */ weapon, /** @type {number} */ damage, /** @type {any} */ attacker, /** @type {any} */ target, /** @type {any} */ info) => {
  if (!MELEE_REWORK.on || !attacker?.isPlayer || attacker.peer || !weapon) return damage;
  return familyBlow(weapon, damage * weaponPower(weapon), target, info, attacker);
});
// The straight swords' steady roll. Daggerfall Forever's weapon damage mods are told the attacker by the kit's edit
// (systems/entityMods.js weaponDamageMods' third argument, BF-COMBAT2); without one the floor stays off.
registerWeaponDamageMod('bf-melee-steady', (/** @type {any} */ weapon, /** @type {number} */ roll, /** @type {any} */ attacker) => {
  if (!MELEE_REWORK.on || !attacker?.isPlayer || attacker.peer || !inFamily('straight', weapon)) return roll;
  const lo = weaponMinDamage(weapon.templateIndex), hi = weaponMaxDamage(weapon.templateIndex);
  if (!(hi > lo)) return roll;
  return Math.max(roll, Math.floor(lo + (hi - lo) * STRENGTH.STEADY_FLOOR));
});
registerArmorPierce((/** @type {any} */ attacker, /** @type {any} */ _target, /** @type {any} */ weapon) => {
  if (!MELEE_REWORK.on || !attacker?.isPlayer || attacker.peer) return 0;
  return inFamily('breaker', weapon) ? STRENGTH.BREAKER : inFamily('pierce', weapon) ? STRENGTH.PIERCE : 0;
});
registerBlowTakenMod('bf-shield-block', (/** @type {any} */ _attacker, /** @type {any} */ target, /** @type {any} */ _weapon, /** @type {any} */ info) =>
  (info?.kind === 'spell' ? 1 : 1 - shieldBlockShare(target)));
// The light flail's quick swing: Bunnyfall's burden of 0.87 (the swing takes 87% of the time) is Daggerfall Forever's
// pace of +15% (a frame's time / 1.15).
registerSwingPaceMod('bf-melee-rework', (/** @type {any} */ ctx) => {
  if (!MELEE_REWORK.on || !ctx?.entity?.isPlayer || ctx.weaponType === 15) return 0;
  const held = equipTableOf(ctx.entity)?.[ctx.usingRightHand === false ? EQUIP_SLOTS.LeftHand : EQUIP_SLOTS.RightHand];
  return inFamily('quick', held) ? (1 / STRENGTH.LIGHT_FLAIL_PACE - 1) * 100 : 0;
});
