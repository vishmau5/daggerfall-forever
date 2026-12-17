// @ts-check
// dff-bunnyfall kit: Bunnyfall's GLANCE (Killbow/bunnyfall src/combat/glance.js + balance/defence.js, AGPL-3.0).
// Dodging and Agility turn a foe's landed blow on the player into a glance: a quarter of it lands. Worn armour weight
// gates it (1 - armourKg / 28): unarmoured and leather characters glance, plate does not. At Dodging 100 and Agility
// 100 in no armour about 44% of landed blows glance. Daggerfall Forever's formula tail calls glanceBlow on every
// resolved blow (combat/formulas.js, BF-COMBAT1). Off with the Controls switch "Glancing blows".
import { getPref } from '../../systems/uiPrefs.js';
import { skillValue } from '../../systems/skills.js';
import { SKILLS } from '../../systems/skills.js';
import { liveStat } from '../../systems/statMods.js';
import { equipTableOf } from '../../systems/equip.js';
import { effectiveUnitWeightInKg } from '../../systems/inventory.js';
import { refundAfterimage } from './abilities/bfAfterimages.js';
import { kitGlanceBonus, kitGlanced } from './kits/kitHooks.js';   // BF-KIT1: Iron Body, Momentum

export const GLANCE = Object.freeze({ share: 0.25, atFull: 0.44, dodgeWeight: 0.75, agilityWeight: 0.25, reflexSpan: 0.25, weightKg: 28 });
export const GLANCE_MOST = GLANCE.atFull * (1 + GLANCE.reflexSpan);

/** balance/offence.js: whole up to the knee, then bending towards knee + span. */
function hyperbolicAboveKnee(/** @type {number} */ b, /** @type {number} */ knee, /** @type {number} */ span) {
  if (!(b > knee)) return b;
  const over = b - knee;
  return knee + (span * over) / (span + over);
}

/** The glance chance from Dodging (0..100), Agility (0..100) and worn armour (kg). */
export function glanceChance(/** @type {number} */ dodging, /** @type {number} */ agility, /** @type {number} */ wornKg) {
  const gate = 1 - Math.max(0, Number(wornKg) || 0) / GLANCE.weightKg;
  if (!(gate > 0)) return 0;
  const reflex = (GLANCE.dodgeWeight * Math.max(0, Number(dodging) || 0)) / 100 + (GLANCE.agilityWeight * ((Number(agility) || 0) - 50)) / 50;
  if (!(reflex > 0)) return 0;
  return GLANCE.atFull * hyperbolicAboveKnee(reflex, 1, GLANCE.reflexSpan) * Math.min(1, gate);
}

/** Kilograms of armour (shields included) the entity wears. @param {any} entity */
export function wornArmourKg(entity) {
  const seen = new Set();
  let kg = 0;
  for (const it of Object.values(equipTableOf(entity) ?? {})) {
    if (!it || it.group !== 'Armor' || seen.has(it)) continue;
    seen.add(it);
    kg += effectiveUnitWeightInKg(it) || 0;
  }
  return kg;
}

/** The chance a foe's landed blow glances off this player (0..GLANCE_MOST). @param {any} entity */
export const playerGlanceChance = (entity) =>
  Math.min(GLANCE_MOST, glanceChance(skillValue(entity, SKILLS.Dodging), liveStat(entity, 'agility'), wornArmourKg(entity)));

/**
 * A foe's landed blow at the player after the glance roll: unchanged, or a quarter of it (at least 1). A player's
 * blow, a blow at a foe or a peer, and a blow that did no damage draw no roll.
 * @param {any} attacker @param {any} target @param {number} damage @param {() => number} [rolls] @param {((t: string) => void) | null} [say]
 */
export function glanceBlow(attacker, target, damage, rolls = Math.random, say = null) {
  if (getPref('bfGlance') === false) return damage;
  if (!(damage > 0) || !target?.isPlayer || target.peer || !attacker || attacker.isPlayer || attacker.peer) return damage;
  let chance = 0;
  try { chance = playerGlanceChance(target) + (Number(kitGlanceBonus(target)) || 0); } catch { return damage; }   // BF-KIT1: Iron Body adds
  if (!(chance > 0) || !(rolls() < chance)) return damage;
  try { say?.('The blow glances off.'); } catch { /* a HUD is not the blow's problem */ }
  refundAfterimage(target);   // BF-ABIL4: a glance brings an afterimage back
  try { kitGlanced(target); } catch { /* the kit's count */ }   // BF-KIT1: Momentum from a glance
  return Math.max(1, Math.round(damage * GLANCE.share));
}
