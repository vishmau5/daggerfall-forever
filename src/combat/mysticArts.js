// @ts-check
// MYSTIC-ARTS: Where Winds Meet–inspired Mystic Skills (Akaviri Art & Celestial Seize)
// adapted to Daggerfall Forever's canonical combat, magic, equipment, loot, and crime systems.
// Pure, zero-DOM/WebGL module (unit-testable in Node; zero shadow state).

import { getPref } from '../systems/uiPrefs.js';
import { SKILLS, skillValue, tallySkill } from '../systems/skills.js';
import { liveStat, FATIGUE_MULTIPLIER } from '../systems/statMods.js';
import { applySpell, isInvisible, concealmentFlags } from '../systems/effects.js';
import { computeEntityMods } from '../systems/entityMods.js';
import { EQUIP_SLOTS, equipTableOf, unequipItem } from '../systems/equip.js';
import { addGoldPieces, unitWeightInKg, isGoldPieces, addItem, tellTaken } from '../systems/inventory.js';
import { planTake } from '../systems/item/itemTransfer.js';
import { itemLongName } from '../systems/item/itemInfo.js';
import { canParleyInteract, parleyFoeName } from '../systems/parley/parleyCore.js';
import { isPlayerAllyFoe, isSparProtected, isSparPeaceful } from '../systems/living/sparSurrender.js';
import { sparedByPlayer } from './friendlyFire.js';
import { hasCrimeWitness } from '../systems/witnesses.js';
import { t } from '../systems/textManager.js';
import { MYSTIC_FORMS, isMysticForm, formProfile, executeForm, staggerFoe, pressQi } from './mysticForms.js';   // MYSTIC-FORMS
import { MYSTIC_POWERS, isMysticPower, powerIsSelf, powerProfile, executePower, wingsLive } from './mysticPowers.js';   // MYSTIC-POWERS

export const MYSTIC_ARTS_PREF_KEY = 'dffMysticArts';
export const MYSTIC_ART_ACTION = 'MysticArt';
export const MYSTIC_WHEEL_ACTION = 'MysticWheel';

export const MERIDIAN_RANGE = 14;
export const SEIZE_RANGE = 18;
export const MERIDIAN_COOLDOWN_S = 14;
export const SEIZE_COOLDOWN_S = 6;
export const MERIDIAN_BASE_FATIGUE = 8;
export const MERIDIAN_BASE_MAGICKA = 6;
export const MERIDIAN_DAMAGE_SCALE = 1;   // the whole art's damage: 0.5 is half, 2 is double
export const SEIZE_BASE_FATIGUE = 6;
export const SEIZE_BASE_MAGICKA = 8;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Live toggle for Mystic Arts (`feat:dff-mystic-arts`, ON by default). */
export const mysticArtsEnabled = () => getPref(MYSTIC_ARTS_PREF_KEY) !== false;

/** Canonical catalog of Mystic Arts. */
export const MYSTIC_ARTS = Object.freeze([
  Object.freeze({
    id: 'meridian-touch',
    get name() { return t('mystic.art.meridian.name', 'Meridian Touch'); },
    get shortName() { return t('mystic.art.meridian.short', 'Akaviri'); },
    get summary() { return t('mystic.art.meridian.summary', 'Touch a point on a body from afar: hold it, break it, or set it laughing.'); },
    range: MERIDIAN_RANGE,
    cooldown: MERIDIAN_COOLDOWN_S,
  }),
  Object.freeze({
    id: 'celestial-seize',
    get name() { return t('mystic.art.seize.name', 'Celestial Seize'); },
    get shortName() { return t('mystic.art.seize.short', 'Seize'); },
    get summary() { return t('mystic.art.seize.summary', 'Pull things to you from afar: off the ground, out of a chest or a pocket, or a weapon out of a hand and back at its owner.'); },
    range: SEIZE_RANGE,
    cooldown: SEIZE_COOLDOWN_S,
  }),
]);

/** Selectable Akaviri Art acupoints (anatomical height factor 0..1 from feet to head). */
export const MERIDIAN_ACUPOINTS = Object.freeze([
  Object.freeze({
    id: 'immobilize',
    bodyY: 0.64,
    offsetX: 0,
    get name() { return t('mystic.acu.immobilize.name', 'Immobilized'); },
    get tag() { return t('mystic.acu.immobilize.tag', 'HOLDS STILL'); },
    get desc() { return t('mystic.acu.immobilize.desc', 'The body locks where it stands. A boss only staggers.'); },
  }),
  Object.freeze({
    id: 'vital-break',
    bodyY: 0.44,
    offsetX: 0.14,
    get name() { return t('mystic.acu.vital.name', 'Itchy'); },
    get tag() { return t('mystic.acu.vital.tag', 'VITAL POINT'); },
    get desc() { return t('mystic.acu.vital.desc', 'A vital point breaks: heavy damage, and it scratches instead of fighting.'); },
  }),
  Object.freeze({
    id: 'calm-seal',
    bodyY: 0.84,
    offsetX: -0.1,
    get name() { return t('mystic.acu.calm.name', 'Overjoyed'); },
    get tag() { return t('mystic.acu.calm.tag', 'LOSES QI'); },
    get desc() { return t('mystic.acu.calm.desc', 'It laughs till its Qi is gone, casts nothing, and may forget the quarrel.'); },
  }),
  Object.freeze({
    id: 'grapple',
    bodyY: 0.55,
    offsetX: 0,
    get name() { return t('mystic.acu.grapple.name', 'Grappling Hook'); },
    get tag() { return t('mystic.acu.grapple.tag', 'GRAPPLE'); },
    get desc() { return t('mystic.acu.grapple.desc', 'Throw a grappling hook at any wall, ledge, or ground within 32m to pull yourself there.'); },
  }),
  ...MYSTIC_FORMS,
  ...MYSTIC_POWERS,
]);

export const mysticArtById = (id) => MYSTIC_ARTS.find((a) => a.id === id) ?? MYSTIC_ARTS[0];
export const acupointById = (id) => MERIDIAN_ACUPOINTS.find((a) => a.id === id) ?? MERIDIAN_ACUPOINTS[0];

/** Whether a foe is a boss, elite, avatar, or special protected actor that resists hard CC/disarm. */
export function isMysticBossOrSpecial(foe) {
  if (!foe?.entity) return false;
  const e = foe.entity;
  return !!(
    foe.elite
    || (Array.isArray(e.bossTraits) && e.bossTraits.length > 0)
    || e.revenant
    || e.apotheosisAvatar
    || e.apotheosisEnemyChampion
    || e.apotheosisChampion
    || e.pacifyImmune
  );
}

/** Whether a foe is a valid Mystic Arts target (live, non-ally, non-puppet, finite coordinates). */
/** CO-OP: `shared` - a friend's foe too (a blow on it goes to the friend's game; a freeze, a theft or a calming cannot). */
export function isValidMysticFoe(foe, { shared = false } = {}) {
  if (!foe || foe.dead || !foe.entity || !foe.ai) return false;
  if ((foe.puppet && !shared) || isPlayerAllyFoe(foe)) return false;
  if ((foe.entity.health ?? 0) <= 0) return false;
  const feet = foe.ai.feet;
  if (!feet || typeof feet.length !== 'number' || feet.length < 3) return false;
  if (!Number.isFinite(feet[0]) || !Number.isFinite(feet[1]) || !Number.isFinite(feet[2])) return false;
  return true;
}

/** Whether a foe is hostile (in combat) vs peaceful/neutral. */
export function isFoeHostile(foe) {
  if (!foe?.ai) return false;
  if (isSparPeaceful(foe) || sparedByPlayer(foe)) return false;
  return foe.ai.isHostile === true;
}

/** Resolve live equipped right-hand weapon on a foe entity (for Celestial Seize disarm). */
export function foeEquippedWeapon(foe) {
  const ent = foe?.entity;
  if (!ent) return null;
  const slots = equipTableOf(ent);
  const rh = slots?.[EQUIP_SLOTS.RightHand] ?? null;
  if (rh && !rh.werecreatureClaws && !rh.questItem) return rh;
  return null;
}

function safeSkill(entity, skillId) {
  if (!entity) return 0;
  try {
    const v = skillValue(entity, skillId);
    return Number.isFinite(v) ? clamp(v, 0, 200) : 0;
  } catch {
    return 0;
  }
}

function safeStat(entity, statName) {
  if (!entity) return 50;
  try {
    const v = liveStat(entity, statName);
    return Number.isFinite(v) ? clamp(v, 10, 200) : 50;
  } catch {
    return 50;
  }
}

/** Compute Akaviri Art numbers: 10% damage scaled by Strength & Intelligence; abilities scaled by Luck. */
export function computeMeridianProfile(entity, acupointId = 'immobilize', foe = null) {
  const acu = acupointById(acupointId);
  const myst = safeSkill(entity, SKILLS.Mysticism);
  const h2h = safeSkill(entity, SKILLS.HandToHand);
  const int = safeStat(entity, 'intelligence');
  const str = safeStat(entity, 'strength');
  const luck = safeStat(entity, 'luck');
  const boss = isMysticBossOrSpecial(foe);
  if (acu.power) return powerProfile(entity, acu, foe, boss);
  if (acu.form) return formProfile(entity, acu, foe, boss);
  const magickaCost = Math.max(2, Math.round(MERIDIAN_BASE_MAGICKA * (1 - Math.min(0.45, myst * 0.003 + int * 0.0015))));
  const fatigueCost = Math.max(2, Math.round(MERIDIAN_BASE_FATIGUE * (1 - Math.min(0.35, h2h * 0.0025 + str * 0.001))));

  if (acu.id === 'grapple') {
    return {
      acupoint: acu,
      boss: false,
      damage: 0,
      durationRounds: 0,
      staggerS: 0,
      fatigueDrain: 0,
      successChance: 100,
      magickaCost: 0,
      fatigueCost: 0,
      cooldown: 6,
    };
  }

  // LEVEL-BALANCE: damage grows with the player's level (Strength and Intelligence add up to half again), and every
  // chance leans on the gap between the two levels. A foe with no level reads as the player's own.
  const level = clamp(Number(entity?.level) || 1, 1, 60);
  const foeLevel = Number(foe?.entity?.level);
  const gap = clamp(level - (foeLevel > 0 ? foeLevel : level), -15, 15);
  const rawBaseDamage = (1 + level * 0.4) * (0.5 + (str + int) / 200) * MERIDIAN_DAMAGE_SCALE;
  let damage = Math.max(1, Math.round(rawBaseDamage));
  const reach = luck + level * 3;   // what lengthens an effect: luck, and three points a level
  let durationRounds = Math.min(2, 1 + Math.floor(reach / 130));   // a round is about 5 s: never as long as the cooldown
  let staggerS = clamp(0.65 + luck * 0.011, 0.75, 1.8);
  let fatigueDrain = 0;
  let successChance = clamp(Math.round(40 + luck * 0.4 + gap * 4 - (boss ? 22 : 0)), 10, 90);

  if (acu.id === 'immobilize') {
    damage = Math.max(1, Math.round(rawBaseDamage * 0.7));
  } else if (acu.id === 'vital-break') {
    damage = Math.max(1, Math.round(rawBaseDamage * 1.65));
    staggerS = clamp(staggerS * 1.35, 1.0, 2.2);
    fatigueDrain = Math.max(5, Math.round(5 + luck * 0.2 + level * 0.8));
    successChance = clamp(Math.round(50 + luck * 0.35 + gap * 3), 20, 95);
  } else if (acu.id === 'calm-seal') {
    damage = 0;
    durationRounds = Math.min(4, 2 + Math.floor(reach / 75));
    successChance = boss ? 0 : clamp(Math.round(25 + luck * 0.5 + gap * 4), 5, 85);
  }

  return {
    acupoint: acu,
    boss,
    damage,
    durationRounds,
    staggerS,
    fatigueDrain,
    successChance,
    magickaCost,
    fatigueCost,
    cooldown: MERIDIAN_COOLDOWN_S,
  };
}

/** Compute Celestial Seize numbers scaled by Luck, Pickpocket, Stealth, and Mysticism. */
export function computeSeizeProfile(entity, target = null, { witnessed = false } = {}) {
  const myst = safeSkill(entity, SKILLS.Mysticism);
  const pick = safeSkill(entity, SKILLS.Pickpocket);
  const stealth = safeSkill(entity, SKILLS.Stealth);
  const agi = safeStat(entity, 'agility');
  const luck = safeStat(entity, 'luck');
  const magickaCost = Math.max(2, Math.round(SEIZE_BASE_MAGICKA * (1 - Math.min(0.45, myst * 0.004))));
  const fatigueCost = Math.max(2, Math.round(SEIZE_BASE_FATIGUE * (1 - Math.min(0.35, agi * 0.002))));

  const kind = target?.kind ?? 'none';
  if (kind === 'loot') {
    return {
      mode: 'loot',
      damage: 0,
      successChance: 100,
      magickaCost: Math.max(1, Math.round(magickaCost * 0.5)),
      fatigueCost: Math.max(1, Math.round(fatigueCost * 0.5)),
      cooldown: 3,
      witnessed: false,
      weaponName: null,
      boss: false,
    };
  }

  const foe = target?.foe ?? null;
  const boss = isMysticBossOrSpecial(foe);
  const weapon = foeEquippedWeapon(foe);

  if (kind === 'disarm') {
    const kg = weapon ? Math.max(0.5, unitWeightInKg(weapon) || 1) : 1.5;
    const damage = Math.max(5, Math.round((5 + 5.5 * Math.pow(kg, 0.58)) * (0.75 + myst * 0.006 + agi * 0.003)));
    const successChance = boss
      ? clamp(Math.round(30 + luck * 0.45 + myst * 0.15), 25, 85)
      : clamp(Math.round(32 + luck * 0.45 + myst * 0.2 + pick * 0.12), 20, 96);
    return {
      mode: 'disarm',
      damage,
      successChance,
      magickaCost,
      fatigueCost,
      cooldown: SEIZE_COOLDOWN_S,
      witnessed: false,
      weaponName: weapon ? itemLongName(weapon) : null,
      boss,
    };
  }

  // Covert pickpocket (out-of-combat NPC/foe)
  const conceal = entity ? concealmentFlags(entity) : null;
  const hiddenBonus = (entity && isInvisible(entity)) ? 25 : (conceal?.chameleon || conceal?.shade) ? 15 : 0;
  const witnessPenalty = witnessed ? 32 : 0;
  const dist = Number.isFinite(target?.distance) ? target.distance : 8;
  const distPenalty = Math.max(0, Math.round((dist - 5) * 1.4));
  const successChance = clamp(
    Math.round(18 + luck * 0.45 + pick * 0.28 + stealth * 0.16 + myst * 0.1 + hiddenBonus - witnessPenalty - distPenalty),
    5,
    95,
  );
  return {
    mode: 'pickpocket',
    damage: 0,
    successChance,
    magickaCost,
    fatigueCost,
    cooldown: SEIZE_COOLDOWN_S,
    witnessed: !!witnessed,
    weaponName: null,
    boss,
  };
}

/** What a foe's own weapon thrown back takes off its Qi, by its weight: a dagger a quarter, a great sword most of it. */
export const seizeQi = (weapon) => clamp(0.22 + (Math.max(0, unitWeightInKg(weapon) || 1)) * 0.055, 0.25, 0.85);

/** Check whether entity can afford a Mystic Art's magicka + fatigue costs. */
export function canPayMysticCost(entity, profile) {
  if (!entity || !profile) return { ok: false, reason: '' };
  const mp = Number(entity.magicka ?? entity.spellPoints ?? 0);
  if (profile.magickaCost > 0 && mp < profile.magickaCost) {
    return { ok: false, reason: t('mystic.msg.noMagicka', 'Not enough magicka.') };
  }
  const fatNeed = (profile.fatigueCost ?? 0) * FATIGUE_MULTIPLIER;
  const fat = Number(entity.fatigue ?? 0);
  if (fatNeed > 0 && fat < fatNeed) {
    return { ok: false, reason: t('mystic.msg.noFatigue', 'You are too tired.') };
  }
  return { ok: true, reason: '' };
}

/** Deduct magicka & fatigue cleanly via canonical doors. */
export function payMysticCost(entity, profile, drainFatigue = null) {
  if (!entity || !profile) return;
  if (profile.magickaCost > 0) {
    if (Number.isFinite(entity.magicka)) {
      entity.magicka = Math.max(0, entity.magicka - profile.magickaCost);
    } else if (Number.isFinite(entity.spellPoints)) {
      entity.spellPoints = Math.max(0, entity.spellPoints - profile.magickaCost);
    }
  }
  const fatNeed = (profile.fatigueCost ?? 0) * FATIGUE_MULTIPLIER;
  if (fatNeed > 0) {
    if (typeof drainFatigue === 'function') drainFatigue(fatNeed);
    else if (Number.isFinite(entity.fatigue)) entity.fatigue = Math.max(0, entity.fatigue - fatNeed);
  }
}

/**
 * Scan for the best Mystic Art target under the player's crosshair within `maxRange`.
 * Pure & allocation-light: checks foes (for Akaviri Art & Celestial Seize) and
 * ground loot piles (for Celestial Seize).
 */
export function pickMysticTarget({
  artId,
  camera,
  foes = [],
  lootPiles = [],
  collider = null,
}) {
  if (!camera?.pos || typeof camera.pos.length !== 'number' || camera.pos.length < 3) return null;
  const ox = camera.pos[0], oy = camera.pos[1], oz = camera.pos[2];
  if (!Number.isFinite(ox) || !Number.isFinite(oy) || !Number.isFinite(oz)) return null;
  const yaw = Number.isFinite(camera.yaw) ? camera.yaw : 0;
  const pitch = Number.isFinite(camera.pitch) ? camera.pitch : 0;
  const cp = Math.cos(pitch);
  const fx = Math.sin(yaw) * cp;
  const fy = Math.sin(pitch);
  const fz = Math.cos(yaw) * cp;

  const maxRange = artId === 'celestial-seize' ? SEIZE_RANGE : MERIDIAN_RANGE;
  const minDot = artId === 'celestial-seize' ? 0.92 : 0.90;

  let best = null;
  let bestScore = Infinity;

  const losClear = (tx, ty, tz, dist) => {
    if (!collider?.raycast || dist <= 0.4) return true;
    const inv = 1 / dist;
    const hit = collider.raycast([ox, oy, oz], [(tx - ox) * inv, (ty - oy) * inv, (tz - oz) * inv], dist - 0.25);
    return !(Number.isFinite(hit) && hit < dist - 0.35);
  };

  // 1. Scan live foes (Akaviri Art + Celestial Seize Disarm / Pickpocket)
  for (let i = 0; i < (foes?.length ?? 0); i++) {
    const foe = foes[i];
    if (!isValidMysticFoe(foe, { shared: artId !== 'celestial-seize' })) continue;
    const feet = foe.ai.feet;
    const h = Number.isFinite(foe.height) && foe.height > 0.4 ? foe.height : 1.75;
    const cx = feet[0], cy = feet[1] + h * 0.55, cz = feet[2];
    const dx = cx - ox, dy = cy - oy, dz = cz - oz;
    const dist = Math.hypot(dx, dy, dz);
    if (!(dist > 0.3 && dist <= maxRange)) continue;
    const dot = (dx * fx + dy * fy + dz * fz) / dist;
    if (dot < minDot) continue;
    if (!losClear(cx, cy, cz, dist)) continue;

    const score = (1 - dot) * 28 + dist * 0.12;
    if (score < bestScore) {
      bestScore = score;
      const hostile = isFoeHostile(foe);
      const kind = artId === 'meridian-touch'
        ? 'foe'
        : hostile
          ? 'disarm'
          : 'pickpocket';
      best = {
        kind,
        foe,
        pile: null,
        name: parleyFoeName(foe),
        pos: [cx, cy, cz],
        feet: [feet[0], feet[1], feet[2]],
        height: h,
        distance: dist,
        hostile,
      };
    }
  }

  // 2. For Celestial Seize, also scan active ground loot piles & dropped items
  if (artId === 'celestial-seize' && Array.isArray(lootPiles)) {
    for (let i = 0; i < lootPiles.length; i++) {
      const pile = lootPiles[i];
      if (!pile || pile.dead || pile.inactive || !Array.isArray(pile.items) || !pile.items.length) continue;
      const p = pile.pos;
      if (!p || typeof p.length !== 'number' || p.length < 3) continue;
      if (!Number.isFinite(p[0]) || !Number.isFinite(p[1]) || !Number.isFinite(p[2])) continue;
      const cx = p[0], cy = p[1] + 0.3, cz = p[2];
      const dx = cx - ox, dy = cy - oy, dz = cz - oz;
      const dist = Math.hypot(dx, dy, dz);
      if (!(dist > 0.4 && dist <= maxRange)) continue;
      const dot = (dx * fx + dy * fy + dz * fz) / dist;
      if (dot < minDot) continue;
      if (!losClear(cx, cy, cz, dist)) continue;

      // Slightly prefer direct loot lock when aimed right at the pile
      const score = (1 - dot) * 26 + dist * 0.1;
      if (score < bestScore) {
        bestScore = score;
        const first = pile.items[0];
        const label = pile.items.length === 1
          ? itemLongName(first)
          : t('mystic.target.lootPile', '{item} (+{more})', { item: itemLongName(first), more: pile.items.length - 1 });
        best = {
          kind: 'loot',
          foe: null,
          pile,
          name: label,
          pos: [cx, cy, cz],
          feet: [p[0], p[1], p[2]],
          height: 0.6,
          distance: dist,
          hostile: false,
        };
      }
    }
  }

  return best;
}

/** MYSTIC-FORMS: the foes an art that spreads may touch - the hostile ones, and the one aimed at. */
export const mysticCrowd = (foes, aimed = null) => (foes ?? []).filter((f) => isValidMysticFoe(f, { shared: true }) && (f === aimed || isFoeHostile(f)));

/**
 * Execute Akaviri Art on a locked foe target.
 * Uses canonical `applySpell` (`Paralyze` 0,255 / `Silence` 19,255), `hurtFoe`, and `ai.stagger`.
 */
export function executeMeridianTouch({
  entity,
  target,
  acupointId = 'immobilize',
  door = null,
  playerFeet = null,
  drainFatigue = null,
  roll = Math.random,
  foes = [],
  motor = null,
  yaw = 0,
  pitch = 0,
  unaware = undefined,
  clear = undefined,
}) {
  if (isMysticPower(acupointId)) {   // MYSTIC-POWERS: paid for once it is done - a leap refused costs nothing; folding Crow Wings is free
    const foe = target?.foe ?? null;
    const foldingWings = acupointId === 'crow-wings' && wingsLive();
    if (!entity || (!foldingWings && !powerIsSelf(acupointId, { pitch, motor }) && !isValidMysticFoe(foe, { shared: true }))) return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };
    const profile = computeMeridianProfile(entity, acupointId, foe);
    if (!foldingWings) {
      const afford = canPayMysticCost(entity, profile);
      if (!afford.ok) return { ok: false, message: afford.reason };
    }
    const res = executePower({ entity, target, profile, foes: mysticCrowd(foes, foe), everyone: foes, boss: isMysticBossOrSpecial, door, playerFeet, motor, yaw, pitch, unaware });
    if (res.ok && !res.refundAll) payMysticCost(entity, profile, drainFatigue);
    return res;
  }
  if (isMysticForm(acupointId)) {   // MYSTIC-FORMS: Serene Breeze needs no one, Blinding Mist takes whoever stands in it
    const foe = target?.foe ?? null;
    if (!entity || (acupointId !== 'serene-breeze' && acupointId !== 'tai-chi' && !isValidMysticFoe(foe, { shared: true }))) return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };
    const profile = computeMeridianProfile(entity, acupointId, foe);
    const afford = canPayMysticCost(entity, profile);
    if (!afford.ok) return { ok: false, message: afford.reason };
    payMysticCost(entity, profile, drainFatigue);
    return executeForm({ entity, target, profile, door, playerFeet, boss: isMysticBossOrSpecial, foes: mysticCrowd(foes, foe), yaw, clear });
  }
  if (!entity || !target?.foe || !isValidMysticFoe(target.foe, { shared: true })) {
    return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };
  }
  const foe = target.foe;
  const profile = computeMeridianProfile(entity, acupointId, foe);
  if (foe.puppet && !(profile.damage > 0)) return { ok: false, message: t('mystic.msg.friendFoe', 'Only your friend can still that enemy.') };
  const afford = canPayMysticCost(entity, profile);
  if (!afford.ok) return { ok: false, message: afford.reason };

  payMysticCost(entity, profile, drainFatigue);
  try { tallySkill(entity, SKILLS.Mysticism, 1); } catch { /* ignore */ }
  try { tallySkill(entity, SKILLS.HandToHand, 1); } catch { /* ignore */ }

  const r100 = Math.floor(roll() * 100);
  const foeEnt = foe.entity;
  const foeName = target.name || parleyFoeName(foe);
  const hurt = (dmg) => {
    if (!(dmg > 0)) return;
    if (door?.hurtFoe) door.hurtFoe(foe, dmg);
    else foeEnt.health = Math.max(0, (foeEnt.health ?? 0) - dmg);
  };

  /** What each point takes off a foe's Qi (its posture, combat/posture.js): most from the one that laughs. */
  if (!foe.puppet) pressQi(foe, profile.acupoint.id === 'calm-seal' ? 0.7 : profile.acupoint.id === 'vital-break' ? 0.55 : 0.3);

  if (foe.puppet) {   // CO-OP: the blow alone, sent to the friend's game
    const full = r100 < profile.successChance;
    const dmg = full ? profile.damage : Math.max(1, Math.round(profile.damage * 0.6));
    hurt(dmg);
    return { ok: true, outcome: full && profile.acupoint.id === 'vital-break' ? 'vital-break' : 'glancing', damage: dmg, cooldown: profile.cooldown,
      message: t('mystic.msg.meridianFriend', 'Meridian Touch strikes {target} for {dmg} damage.', { target: foeName, dmg }) };
  }

  // Acupoint 1: Stillpoint (Immobilize)
  if (profile.acupoint.id === 'immobilize') {
    if (!isSparProtected(foe)) {
      foe.ai?.makeEnemyHostileToAttacker?.(entity, playerFeet);
    }
    if (profile.boss) {
      // Bosses resist full freeze, taking poise stagger + strike damage instead
      hurt(profile.damage);
      staggerFoe(foe, Math.min(0.9, profile.staggerS * 0.6));   // the game's own stagger: `ai.stagger` is no member of a foe, so none ever took
      return {
        ok: true,
        outcome: 'boss-stagger',
        damage: profile.damage,
        cooldown: profile.cooldown,
        message: t('mystic.msg.meridianBoss', 'Meridian Touch staggers {target} for {dmg} damage (resists freeze).', {
          target: foeName,
          dmg: profile.damage,
        }),
      };
    }
    if (r100 >= profile.successChance) {
      const resistDmg = Math.max(1, Math.round(profile.damage * 0.4));
      hurt(resistDmg);
      return {
        ok: true,
        outcome: 'resisted',
        damage: resistDmg,
        cooldown: profile.cooldown,
        message: t('mystic.msg.meridianResist', '{target} resists your touch!', { target: foeName }),
      };
    }
    const paraEffect = {
      type: 0,
      subType: 255,
      key: 'Paralyze',
      durationBase: profile.durationRounds,
      durationMod: 0,
      durationPerLevel: 1,
      chanceBase: 100,
      chanceMod: 0,
      chancePerLevel: 1,
      magnitudeBaseLow: 1,
      magnitudeBaseHigh: 1,
      magnitudeLevelBase: 0,
      magnitudeLevelHigh: 0,
      magnitudePerLevel: 1,
    };
    const bundle = { name: 'Akaviri Art', rangeType: 1, element: 4, effects: [paraEffect] };
    try {
      if (door?.castOnFoe) door.castOnFoe(foeEnt, bundle);
      else applySpell(bundle, entity.level ?? 1, foeEnt, { hurt }, roll, { entity, bypassChance: true });
      computeEntityMods(foeEnt);
    } catch { /* fallback below */ }
    staggerFoe(foe, profile.staggerS);
    hurt(profile.damage);
    return {
      ok: true,
      outcome: 'immobilized',
      damage: profile.damage,
      cooldown: profile.cooldown,
      message: t('mystic.msg.meridianFreeze', '{target} cannot move! ({dmg} damage)', {
        target: foeName,
        dmg: profile.damage,
      }),
    };
  }

  // Acupoint 2: Vital Break (Stagger + Heavy Burst + Fatigue Drain)
  if (profile.acupoint.id === 'vital-break') {
    if (!isSparProtected(foe)) {
      foe.ai?.makeEnemyHostileToAttacker?.(entity, playerFeet);
    }
    const crit = r100 < profile.successChance;
    const dmg = crit ? profile.damage : Math.max(1, Math.round(profile.damage * 0.6));
    hurt(dmg);
    if (Number.isFinite(foeEnt.fatigue)) {
      const fatPts = crit ? profile.fatigueDrain : Math.max(2, Math.round(profile.fatigueDrain * 0.6));
      foeEnt.fatigue = Math.max(0, foeEnt.fatigue - fatPts * FATIGUE_MULTIPLIER);
    }
    staggerFoe(foe, crit ? profile.staggerS : profile.staggerS * 0.5);
    return {
      ok: true,
      outcome: crit ? 'vital-break' : 'glancing',
      damage: dmg,
      cooldown: profile.cooldown,
      message: crit
        ? t('mystic.msg.meridianVital', 'A vital point breaks: {target} scratches wildly! ({dmg} damage)', {
          target: foeName,
          dmg,
        })
        : t('mystic.msg.meridianGlance', 'Meridian Touch grazes {target} for {dmg} damage.', {
          target: foeName,
          dmg,
        }),
    };
  }

  // Acupoint 3: Qi Seal (Silence + Pacify susceptible foes)
  if (profile.boss || r100 >= profile.successChance) {
    if (!isSparProtected(foe)) {
      foe.ai?.makeEnemyHostileToAttacker?.(entity, playerFeet);
    }
    staggerFoe(foe, profile.boss ? 0.6 : profile.staggerS + 0.8);   // it laughs all the same; the quarrel stands
    return {
      ok: true,
      outcome: 'laughing',
      damage: 0,
      cooldown: profile.cooldown,
      message: t('mystic.msg.meridianLaugh', '{target} doubles up laughing!', { target: foeName }),
    };
  }
  staggerFoe(foe, profile.staggerS + 0.8);

  const silenceEffect = {
    type: 19,
    subType: 255,
    key: 'Silence',
    durationBase: profile.durationRounds,
    durationMod: 0,
    durationPerLevel: 1,
    chanceBase: 100,
    chanceMod: 0,
    chancePerLevel: 1,
    magnitudeBaseLow: 1,
    magnitudeBaseHigh: 1,
    magnitudeLevelBase: 0,
    magnitudeLevelHigh: 0,
    magnitudePerLevel: 1,
  };
  const silBundle = { name: 'Akaviri Qi Seal', rangeType: 1, element: 4, effects: [silenceEffect] };
  try {
    if (door?.castOnFoe) door.castOnFoe(foeEnt, silBundle);
    else applySpell(silBundle, entity.level ?? 1, foeEnt, { hurt }, roll, { entity, bypassChance: true });
    computeEntityMods(foeEnt);
  } catch { /* ignore */ }

  let calmed = false;
  if (canParleyInteract(foe) && foe.ai) {
    foe.ai.isHostile = false;
    calmed = true;
  }
  return {
    ok: true,
    outcome: calmed ? 'calmed' : 'silenced',
    damage: 0,
    cooldown: profile.cooldown,
    message: calmed
      ? t('mystic.msg.meridianCalm', '{target} laughs, and forgets the quarrel.', { target: foeName })
      : t('mystic.msg.meridianSilence', '{target} laughs too hard to speak a spell!', { target: foeName }),
  };
}

/**
 * Execute Celestial Seize on a locked loot pile, combat enemy (disarm), or peaceful target (pickpocket).
 * Maintains Seam 2 (item factories), Seam 3 (3D mob gear in equipTableOf + entity.items),
 * and Pitfall 4 (`delete item.equipSlot` on transfer/drop).
 */
export function executeCelestialSeize({
  entity,
  target,
  door = null,
  lootPool = null,
  playerFeet = null,
  drainFatigue = null,
  witnessOpts = null,
  roll = Math.random,
  flies = false,
}) {
  if (!entity || !target) {
    return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };
  }

  const witnessRes = target.kind === 'pickpocket' && witnessOpts
    ? hasCrimeWitness({ ...witnessOpts, playerEntity: entity, playerFeet, victim: target.foe })
    : { witnessed: false, byGuard: false, witness: null };

  const profile = computeSeizeProfile(entity, target, { witnessed: witnessRes.witnessed });
  const afford = canPayMysticCost(entity, profile);
  if (!afford.ok) return { ok: false, message: afford.reason };

  // Mode 1: Telekinetic Loot Pull
  if (target.kind === 'loot' && target.pile) {
    const pile = target.pile;
    if (pile.dead || pile.inactive || !Array.isArray(pile.items) || !pile.items.length) {
      return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };
    }
    // FIX: loot rules - quest items stay (they must be picked up by hand), and so does what is too heavy to carry
    if (!Array.isArray(entity.items)) entity.items = [];
    const taken = [];
    for (const it of [...pile.items]) {
      if (!it || it.questItem) continue;
      if (!isGoldPieces(it)) {
        const plan = planTake(it, { bag: entity.items, entity, dryRun: true });
        if (!plan.ok || plan.map || (plan.amount ?? 1) < (it.stackCount ?? 1)) continue;
      }
      pile.items.splice(pile.items.indexOf(it), 1);
      delete it.equipSlot;
      if (isGoldPieces(it)) addGoldPieces(entity, Math.max(0, Number(it.stackCount) || 1));
      else { addItem(entity.items, it); tellTaken(it); }
      taken.push(it);
    }
    if (!taken.length) return { ok: false, message: t('mystic.msg.seizeNothing', 'You cannot pull any of that. Pick it up by hand.') };
    payMysticCost(entity, profile, drainFatigue);
    try { tallySkill(entity, SKILLS.Mysticism, 1); } catch { /* ignore */ }
    try { lootPool?.releaseEmptied?.(); } catch { /* ignore */ }
    const label = taken.length === 1
      ? itemLongName(taken[0])
      : t('mystic.msg.seizeMulti', '{count} items', { count: taken.length });
    return {
      ok: true,
      outcome: 'loot-pulled',
      damage: 0,
      cooldown: profile.cooldown,
      taken,
      message: t('mystic.msg.seizeLoot', 'Celestial Seize pulls {item} into your grasp.', { item: label }),
    };
  }

  if (!target.foe || !isValidMysticFoe(target.foe)) {
    return { ok: false, message: t('mystic.msg.noTarget', 'No valid target in sight.') };
  }

  const foe = target.foe;
  const foeEnt = foe.entity;
  const foeName = target.name || parleyFoeName(foe);
  const r100 = Math.floor(roll() * 100);

  // Mode 2: Combat Disarm & Rebound Strike
  if (target.kind === 'disarm') {
    payMysticCost(entity, profile, drainFatigue);
    try { tallySkill(entity, SKILLS.Mysticism, 1); } catch { /* ignore */ }
    if (!isSparProtected(foe)) {
      foe.ai?.makeEnemyHostileToAttacker?.(entity, playerFeet);
    }

    const hurt = (dmg) => {
      if (!(dmg > 0)) return;
      if (door?.hurtFoe) door.hurtFoe(foe, dmg);
      else foeEnt.health = Math.max(0, (foeEnt.health ?? 0) - dmg);
    };

    const weapon = !profile.boss ? foeEquippedWeapon(foe) : null;
    if (weapon && r100 < profile.successChance) {
      // Seam 3 & Pitfall 4: remove from BOTH equipTableOf(foeEnt) AND foeEnt.items, strip equipSlot
      try { unequipItem(foeEnt, weapon); } catch { /* ignore */ }
      const slots = equipTableOf(foeEnt);
      if (slots?.[EQUIP_SLOTS.RightHand] === weapon) slots[EQUIP_SLOTS.RightHand] = null;
      if (Array.isArray(foeEnt.items)) {
        const idx = foeEnt.items.indexOf(weapon);
        if (idx >= 0) foeEnt.items.splice(idx, 1);
      }
      delete weapon.equipSlot;
      try { computeEntityMods(foeEnt); } catch { /* ignore */ }

      // Drop the wrenched weapon near the foe (or into player pack if no lootPool)
      const drop = () => {
        if (lootPool?.dropPile && foe.ai?.feet) {
          const pile = lootPool.dropPile([weapon], [foe.ai.feet[0], foe.ai.feet[1], foe.ai.feet[2]]);
          if (pile && lootPool.dropPhysical) pile.physical = true;
        } else if (Array.isArray(entity.items)) {
          entity.items.push(weapon);
        }
      };
      /** Its own blade back at it: the heavier, the harder on its Qi. */
      const strike = () => { pressQi(foe, seizeQi(weapon)); hurt(profile.damage); staggerFoe(foe, 1.1); };
      staggerFoe(foe, 1.1);
      if (flies) {   // on the wing: out of the hand, to the player's, and back (mysticArtsRig.js)
        return { ok: true, outcome: 'disarmed', damage: 0, disarmedWeapon: weapon, cooldown: profile.cooldown, flight: { foe, weapon, damage: profile.damage, drop, strike },
          message: t('mystic.msg.seizeFly', 'You tear {weapon} from {target} and send it back!', { weapon: itemLongName(weapon), target: foeName }) };
      }
      drop();
      strike();
      return {
        ok: true,
        outcome: 'disarmed',
        damage: profile.damage,
        disarmedWeapon: weapon,
        cooldown: profile.cooldown,
        message: t('mystic.msg.seizeDisarm', 'Celestial Seize wrenches {weapon} from {target} for {dmg} damage!', {
          weapon: itemLongName(weapon),
          target: foeName,
          dmg: profile.damage,
        }),
      };
    }

    // Fallback when unarmed, boss, or disarm resisted: telekinetic yank + stagger + impact
    const yankDmg = Math.max(3, Math.round(profile.damage * (weapon ? 0.55 : 0.8)));
    pressQi(foe, 0.3);
    hurt(yankDmg);
    staggerFoe(foe, 0.65);
    return {
      ok: true,
      outcome: 'yank',
      damage: yankDmg,
      cooldown: profile.cooldown,
      message: t('mystic.msg.seizeYank', 'Celestial Seize jerks {target} off-balance for {dmg} damage!', {
        target: foeName,
        dmg: yankDmg,
      }),
    };
  }

  // Mode 3: Covert Ranged Pickpocket
  payMysticCost(entity, profile, drainFatigue);
  try { tallySkill(entity, SKILLS.Pickpocket, 1); } catch { /* ignore */ }
  try { tallySkill(entity, SKILLS.Mysticism, 1); } catch { /* ignore */ }

  if (r100 < profile.successChance) {
    // Pick a stealable non-equipped, non-quest item from target.items, or mint a small gold pouch via goldPieces()
    const bag = Array.isArray(foeEnt.items) ? foeEnt.items : [];
    const stealable = bag.find((it) => it && !it.questItem && !it.equipSlot && !isGoldPieces(it));
    if (!Array.isArray(entity.items)) entity.items = [];

    if (stealable) {
      const idx = bag.indexOf(stealable);
      if (idx >= 0) bag.splice(idx, 1);
      delete stealable.equipSlot;
      entity.items.push(stealable);
      return {
        ok: true,
        outcome: 'stolen-item',
        damage: 0,
        stolen: stealable,
        witnessed: witnessRes.witnessed,
        cooldown: profile.cooldown,
        message: t('mystic.msg.seizeSteal', 'Celestial Seize covertly snatches {item} from {target}.', {
          item: itemLongName(stealable),
          target: foeName,
        }),
      };
    }

    // Gold pouch fallback via canonical addGoldPieces() counter helper
    if (foeEnt._mysticPurseTaken) {
      return {
        ok: true,
        outcome: 'nothing-left',
        damage: 0,
        witnessed: witnessRes.witnessed,
        cooldown: profile.cooldown,
        message: t('mystic.msg.seizeEmpty', '{target} has nothing left to take.', { target: foeName }),
      };
    }
    foeEnt._mysticPurseTaken = true;
    const lvl = Math.max(1, Number(foeEnt.level) || 1);
    const coins = Math.max(2, Math.round(4 + lvl * 3 + roll() * (6 + lvl * 4)));
    addGoldPieces(entity, coins);
    return {
      ok: true,
      outcome: 'stolen-gold',
      damage: 0,
      coins,
      witnessed: witnessRes.witnessed,
      cooldown: profile.cooldown,
      message: t('mystic.msg.seizeGold', 'Celestial Seize lifts {gold} gold from {target}.', {
        gold: coins,
        target: foeName,
      }),
    };
  }

  // Failed covert seize: target notices and turns hostile
  if (!isSparProtected(foe)) {
    foe.ai?.makeEnemyHostileToAttacker?.(entity, playerFeet);
  }
  return {
    ok: true,
    outcome: 'caught',
    damage: 0,
    witnessed: true,
    cooldown: profile.cooldown,
    message: t('mystic.msg.seizeCaught', '{target} catches your Celestial Seize!', { target: foeName }),
  };
}
