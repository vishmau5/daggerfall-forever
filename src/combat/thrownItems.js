// @ts-check
// THROW-ITEMS: Weight-based item throwing law & arc prediction (pure, zero DOM/WebGL).
// Every droppable inventory item can be aimed with a hold-to-charge parabolic arc and thrown.
// Damage, throw speed, arc gravity, fatigue cost, and poise stagger all derive from canonical
// `unitWeightInKg(item)` + live player Strength + throw charge (zero shadow state).

import { getPref } from '../systems/uiPrefs.js';
import { getBool } from '../systems/settings/settings.js';
import { liveStat } from '../systems/statMods.js';
import { unitWeightInKg, isGoldPieces, isSummoned, splitStack, OIL_TEMPLATE } from '../systems/inventory.js';
import { isPotion, TEMPLATES } from '../systems/item/itemKinds.js';
import { ELIXIR_OF_UNLIFE_KEY } from '../systems/potionRecipes.js';
import { potionBundleForItem } from '../systems/potions.js';
import { isToxicPoisonFlask } from '../systems/alchemy/alchemyEngine.js';
import { unequipItem } from '../systems/equip.js';
import { setLightSource } from '../systems/lightSource.js';
import { computeEntityMods } from '../systems/entityMods.js';
import { isKeptSpellbook } from '../systems/item/itemTransfer.js';
import { lockRefuses } from '../systems/item/itemLock.js';
import { boundRefusesPut, isPackOnly } from '../systems/item/itemBound.js';
import { bagMayLeave } from '../systems/materialsBag.js';
import { pickFoeHit } from '../player/activate.js';
import { sparedByPlayer } from './friendlyFire.js';
import { isSparProtected, isSparPeaceful, isPlayerAllyFoe } from '../systems/living/sparSurrender.js';

export const THROW_PREF_KEY = 'dffThrowItems';
export const THROW_CHARGE_MIN = 0.25;
export const THROW_CHARGE_MAX = 1.0;
export const THROW_CHARGE_SECONDS = 0.85;
export const THROW_HAND_RIGHT_OFFSET = 0.28;
export const THROW_HAND_DOWN_OFFSET = 0.14;
export const THROW_UP_ANGLE_RAD = 0.14; // ~8 degrees natural lob above crosshair
export const THROW_SHATTER_SPEED = 6.0;
export const THROW_POTION_SPLASH_R = 2.8;
export const THROW_TOXIC_SPLASH_R = 3.4;
export const RESTORATIVE_TONIC_TEMPLATE = 1703;
export const THROW_FIXED_DT = 0.02;
export const THROW_MAX_FLIGHT_S = 8.0;
export const THROW_MAX_BOUNCES = 2;
export const THROW_MIN_EFFECTIVE_KG = 0.05;
export const THROW_RAW_DAMAGE_CAP = 150;

/** Canonical DFU/DFF harmful effect types (Paralyze, ContinuousDamage, Damage, Disintegrate, Drain, Silence). */
const HARMFUL_EFFECT_TYPES = new Set([0, 1, 4, 5, 7, 19]);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Live toggle for Weighted Item Throwing (`feat:dff-throw-items`, ON by default). */
export const throwItemsEnabled = () => getPref(THROW_PREF_KEY) !== false;

/** Canonical per-unit item weight in kg, finite-guarded. */
export function throwItemWeightKg(item) {
  if (!item || typeof item !== 'object') return 0;
  const kg = unitWeightInKg(item);
  return Number.isFinite(kg) && kg > 0 ? kg : 0;
}

/**
 * Whether an item is fragile glass/ceramic that shatters on enemy impact or hard wall hit.
 * Artifacts, ES Relics, and Elixir of Unlife never shatter so unique items cannot be accidentally lost.
 */
export function isFragileThrownItem(item) {
  if (!item || typeof item !== 'object') return false;
  if (item.artifact || item.esArtifact || item.questItem) return false;
  if (item.potionRecipeKey === ELIXIR_OF_UNLIFE_KEY) return false;
  if (isPotion(item)) return true;
  if (item.alch && (item.alch.kind === 'potion' || item.alch.kind === 'poison')) return true;
  if (item.group === 'UselessItems2' && (item.templateIndex === OIL_TEMPLATE || item.templateIndex === RESTORATIVE_TONIC_TEMPLATE)) return true;
  return false;
}

/**
 * Classify a throwable glass bottle (classic potion, Skyrim alchemy potion/elixir/poison/venom,
 * Toxic Poison Flask, or Restorative Tonic) so throw targeting, HUD preview, and impact splash
 * know whether to heal/buff allies or poison/harm enemies.
 * @param {any} item
 * @returns {{
 *   isBottle: boolean,
 *   bottleKind: 'none'|'beneficial'|'harmful'|'toxic'|'mixed',
 *   splashRadius: number,
 *   bundle: any,
 *   isTonic: boolean,
 * }}
 */
export function classifyThrownBottle(item) {
  if (!isFragileThrownItem(item)) {
    return { isBottle: false, bottleKind: 'none', splashRadius: 0, bundle: null, isTonic: false };
  }
  if (item.group === 'UselessItems2' && item.templateIndex === RESTORATIVE_TONIC_TEMPLATE) {
    return { isBottle: true, bottleKind: 'beneficial', splashRadius: THROW_POTION_SPLASH_R, bundle: null, isTonic: true };
  }
  // ALCHEMY ARMS: a flask or a bomb - its burst is scenes/alchemyBurst.js's own, and no bundle's
  if (item.alch?.form) return { isBottle: true, bottleKind: 'harmful', splashRadius: Number(item.alch.r) || THROW_POTION_SPLASH_R, bundle: potionBundleForItem(item), isTonic: false };
  const bundle = potionBundleForItem(item);
  if (!bundle?.effects?.length) {
    return { isBottle: false, bottleKind: 'none', splashRadius: 0, bundle: null, isTonic: false };
  }
  if (isToxicPoisonFlask(item)) {
    return { isBottle: true, bottleKind: 'toxic', splashRadius: THROW_TOXIC_SPLASH_R, bundle, isTonic: false };
  }
  let hasHarm = false;
  let hasHelp = false;
  for (let i = 0; i < bundle.effects.length; i++) {
    const e = bundle.effects[i];
    if (HARMFUL_EFFECT_TYPES.has(e?.type)) hasHarm = true;
    else hasHelp = true;
  }
  const bottleKind =
    item.alch?.kind === 'poison'
      ? 'harmful'
      : hasHarm && hasHelp
        ? 'mixed'
        : hasHarm
          ? 'harmful'
          : 'beneficial';
  return {
    isBottle: true,
    bottleKind,
    splashRadius: THROW_POTION_SPLASH_R,
    bundle,
    isTonic: false,
  };
}

/**
 * Whether an item is eligible to be thrown from `entity.items`.
 * Mirrors standard drop refusals so quest items, spellbook, horses/carts, locked, bound, and summoned items stay safe.
 */
export function canThrowItem(item, entity, { dropRefusal = null } = {}) {
  if (!item || typeof item !== 'object') return false;
  if (dropRefusal) return false;
  if (item.group === 'Transportation') return false;
  if (isGoldPieces(item)) return false;
  if (isKeptSpellbook(item)) return false;
  if (isSummoned(item)) return false;
  if (item.questItem && !getBool('GUI', 'CanDropQuestItems')) return false;
  if (lockRefuses(item, 'drop')) return false;
  if (isPackOnly(item)) return false;
  if (boundRefusesPut(item, 'elsewhere')) return false;
  if (entity && !bagMayLeave(entity) && item.templateIndex === 600) return false;
  return true;
}

/**
 * List all throwable items currently in `entity.items`.
 * Keeps canonical inventory order, putting lit light sources first only if caller asks.
 */
export function listThrowableItems(entity, opts = {}) {
  const items = Array.isArray(entity?.items) ? entity.items : [];
  const out = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (canThrowItem(it, entity, opts)) out.push(it);
  }
  return out;
}

/**
 * Compute all weight-driven throw physics & combat numbers for `item` thrown by `entity` at `charge01` (0..1).
 * Pure, finite-guarded, zero shadow state.
 */
export function computeThrowProfile(item, entity, charge01 = 1) {
  const kg = throwItemWeightKg(item);
  const effKg = Math.max(THROW_MIN_EFFECTIVE_KG, kg);
  const rawStr = entity ? liveStat(entity, 'strength') : 50;
  const strength = clamp(Number.isFinite(rawStr) ? rawStr : 50, 10, 200);
  const charge = clamp(Number.isFinite(charge01) ? charge01 : 1, THROW_CHARGE_MIN, THROW_CHARGE_MAX);

  // Monotonic sublinear weight curve:
  // 0.1kg -> 3.1, 0.25kg -> 4.3, 0.5kg -> 5.7, 1kg -> 8.0, 3.5kg -> 15.6, 8kg -> 25.1, 15kg -> 36.3, 85kg -> 103.7
  const weightTerm = 1.5 + 6.5 * Math.pow(effKg, 0.62);
  const strMult = 0.65 + (strength / 100) * 0.7;
  const chargeMult = 0.45 + 0.55 * charge;
  const rawDamage = clamp(Math.round(weightTerm * strMult * chargeMult), 1, THROW_RAW_DAMAGE_CAP);

  // Heavier items fly slower & drop faster; higher Strength lets you hurl heavy gear farther.
  const weightSpeedFactor = 1 / (1 + 0.14 * Math.pow(effKg, 0.65));
  const strSpeedFactor = 0.72 + (strength / 100) * 0.56;
  const chargeSpeedFactor = 0.45 + 0.55 * charge;
  const speed = clamp(24.5 * weightSpeedFactor * strSpeedFactor * chargeSpeedFactor, 5.5, 28);

  const gravity = 9.81 * (1 + Math.min(0.85, effKg * 0.04));
  const bounciness = clamp(0.44 - Math.min(0.28, effKg * 0.022), 0.14, 0.46);
  const fatigueCost = Math.max(1, Math.round((2 + Math.min(18, effKg * 0.9)) * (0.5 + 0.5 * charge)));
  const staggerPower = effKg >= 4 ? clamp((0.25 + (effKg - 4) * 0.06) * charge, 0, 1) : 0;
  const fragile = isFragileThrownItem(item);
  const bottle = classifyThrownBottle(item);
  const isLitTorch = !!(entity?.lightSource && entity.lightSource === item && item?.templateIndex === TEMPLATES.Torch);
  const isToxicBottle = bottle.bottleKind === 'toxic';
  const isPoisonBottle = isToxicBottle || bottle.bottleKind === 'harmful' || !!(fragile && item?.alch?.kind === 'poison');
  const isPotionBottle = bottle.bottleKind === 'beneficial' || bottle.bottleKind === 'mixed';
  const effectiveRawDamage = bottle.bottleKind === 'beneficial' ? 0 : rawDamage;

  /** @type {'light'|'medium'|'heavy'|'massive'} */
  const weightClass = effKg < 1 ? 'light' : effKg < 4.5 ? 'medium' : effKg < 12 ? 'heavy' : 'massive';

  return {
    kg,
    effKg,
    strength,
    charge,
    rawDamage: effectiveRawDamage,
    speed,
    gravity,
    bounciness,
    fatigueCost,
    staggerPower,
    fragile,
    bottleKind: bottle.bottleKind,
    splashRadius: bottle.splashRadius,
    isLitTorch,
    isToxicBottle,
    isPoisonBottle,
    isPotionBottle,
    weightClass,
    ...(item?.alch?.form ? { arms: item.alch.form, armsDmg: Number(item.alch.dmg) || 0 } : {}),
  };
}

/**
 * Resolve final HP damage dealt to `targetEntity` by a thrown item impact.
 * Applies modest armor mitigation so heavy blunt objects remain effective while armor still matters.
 */
export function computeThrownImpactDamage(rawDamage, targetEntity, item = null) {
  const base = Number.isFinite(rawDamage) ? Math.max(1, rawDamage) : 1;
  // Daggerfall armorValue on enemy entities is typically in -10..+20 (lower/negative = better AC in DFU,
  // or positive armor rating on some custom mobs). Compute a safe bounded mitigation in [0.55, 1.0].
  let armorMitigation = 0;
  const av = targetEntity?.armorValue;
  if (Number.isFinite(av)) {
    // Classic DFU: base 10, lower values mean heavier armor (e.g. 0 or -5).
    const armorBonus = Math.max(0, 10 - av);
    armorMitigation = clamp(armorBonus * 0.02, 0, 0.4);
  }
  // Very heavy items (blunt crushing momentum) partially punch through armor mitigation.
  const kg = throwItemWeightKg(item);
  const crushPierce = kg >= 5 ? clamp((kg - 5) * 0.02, 0, 0.25) : 0;
  const effMult = clamp(1 - Math.max(0, armorMitigation - crushPierce), 0.55, 1.0);
  return Math.max(1, Math.round(base * effMult));
}

/**
 * Compute and apply condition wear to a durable thrown item upon impact.
 * Artifacts/relics never break below condition 1; unbreakable/bound items take 0 wear.
 */
export function applyThrownConditionWear(item, impactSpeed = 10) {
  if (!item || typeof item !== 'object') return 0;
  if (item.apotheosisUnbreakable || item.boundConjured) return 0;
  if (!(item.maxCondition > 0) || !Number.isFinite(item.currentCondition)) return 0;
  const kg = Math.max(THROW_MIN_EFFECTIVE_KG, throwItemWeightKg(item));
  const spd = Number.isFinite(impactSpeed) ? Math.max(0, impactSpeed) : 0;
  const wear = Math.max(1, Math.round(1 + spd * 0.22 + kg * 0.35));
  const floor = item.artifact || item.esArtifact ? 1 : 0;
  const prev = item.currentCondition;
  item.currentCondition = Math.max(floor, prev - wear);
  return prev - item.currentCondition;
}

/**
 * Remove exactly ONE unit of `item` from `entity.items` for throwing.
 * Unequips cleanly if worn, splits stack cleanly if stacked, clears lightSource if lit.
 * Returns `{ thrownItem, wasLitTorch }` or `null` if unavailable.
 */
export function extractOneForThrow(entity, item) {
  if (!entity || !Array.isArray(entity.items) || !item) return null;
  if (!entity.items.includes(item)) return null;

  const wasLitTorch = entity.lightSource === item && item.templateIndex === TEMPLATES.Torch;

  if (entity.lightSource === item) {
    setLightSource(entity, null);
  }

  let thrownItem = item;
  let wasEquipped = false;
  if (item.equipSlot != null) {
    unequipItem(entity, item);
    wasEquipped = true;
  }

  if ((item.stackCount ?? 1) > 1) {
    const picked = splitStack(entity.items, item, 1);
    if (!picked) return null;
    const idx = entity.items.indexOf(picked);
    if (idx >= 0) entity.items.splice(idx, 1);
    thrownItem = picked;
  } else {
    const idx = entity.items.indexOf(item);
    if (idx < 0) return null;
    entity.items.splice(idx, 1);
  }

  if (wasEquipped) {
    try {
      computeEntityMods(entity);
    } catch {
      /* entity without full mod bag in unit tests */
    }
  }
  return { thrownItem, wasLitTorch };
}

/** Compute the 3D launch origin (from the throwing hand) and initial velocity vector. */
export function computeThrowLaunch(cam, profile) {
  const pos = cam?.pos;
  if (!pos || pos.length < 3 || !Number.isFinite(pos[0]) || !Number.isFinite(pos[1]) || !Number.isFinite(pos[2])) {
    return null;
  }
  const yaw = Number.isFinite(cam?.yaw) ? cam.yaw : 0;
  const pitch = Number.isFinite(cam?.pitch) ? cam.pitch : 0;
  const cp = Math.cos(pitch);
  const forward = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
  const right = [Math.cos(yaw), 0, -Math.sin(yaw)];
  // Pitch up slightly for a natural parabolic arc (clamped near straight up)
  const launchPitch = clamp(pitch + THROW_UP_ANGLE_RAD, -Math.PI * 0.47, Math.PI * 0.47);
  const clp = Math.cos(launchPitch);
  const dir = [Math.sin(yaw) * clp, Math.sin(launchPitch), Math.cos(yaw) * clp];

  const origin = [
    pos[0] + right[0] * THROW_HAND_RIGHT_OFFSET + forward[0] * 0.32,
    pos[1] - THROW_HAND_DOWN_OFFSET + forward[1] * 0.2,
    pos[2] + right[2] * THROW_HAND_RIGHT_OFFSET + forward[2] * 0.32,
  ];
  const vel = [dir[0] * profile.speed, dir[1] * profile.speed, dir[2] * profile.speed];
  return { origin, dir, vel, right, forward };
}

/** Filter foes/NPCs that can legally be hit by a player thrown item (`includeAllies` for beneficial potions). */
export function filterThrowableFoes(foes, { includeAllies = false } = {}) {
  if (!Array.isArray(foes) || !foes.length) return [];
  const out = [];
  for (let i = 0; i < foes.length; i++) {
    const f = foes[i];
    if (!f || f.dead || !f.ai?.feet || !f.entity) continue;
    if (!includeAllies) {
      if (sparedByPlayer(f) || isSparProtected(f) || isPlayerAllyFoe(f)) continue;
      if (isSparPeaceful(f)) continue;
    }
    out.push(f);
  }
  return out;
}

/**
 * Predict the exact parabolic arc for the PUBG-style aim preview.
 * Uses the same gravity & initial velocity as the live thrown projectile so the preview matches reality.
 */
export function predictThrowArc({
  origin,
  vel,
  gravity,
  collider = null,
  foes = null,
  includeAllies = false,
  maxSteps = 88,
  dt = 0.025,
}) {
  if (!origin || !vel || !Number.isFinite(gravity)) {
    return { points: [], land: null, normal: null, hitFoe: null, flightTime: 0, distance: 0 };
  }
  const points = [[origin[0], origin[1], origin[2]]];
  let px = origin[0], py = origin[1], pz = origin[2];
  let vx = vel[0], vy = vel[1], vz = vel[2];
  const validFoes = foes?.length ? filterThrowableFoes(foes, { includeAllies }) : null;
  /** @type {number[] | null} */
  let land = null;
  /** @type {number[] | null} */
  let normal = null;
  /** @type {any} */
  let hitFoe = null;
  let flightTime = 0;

  for (let i = 0; i < maxSteps; i++) {
    vy -= gravity * dt;
    const dx = vx * dt, dy = vy * dt, dz = vz * dt;
    const len = Math.hypot(dx, dy, dz);
    if (!(len > 1e-6)) break;
    const dir = [dx / len, dy / len, dz / len];

    // Check mesh geometry + solid trees/rocks/props hit
    let wallDist = Infinity;
    /** @type {number[] | null} */
    let wallNormal = null;
    if (collider?.raycastHit) {
      const h = collider.raycastHit([px, py, pz], dir, len);
      if (h && Number.isFinite(h.dist) && h.dist <= len) {
        wallDist = h.dist;
        wallNormal = h.normal ? [h.normal[0], h.normal[1], h.normal[2]] : [0, 1, 0];
      }
    }

    // Check foe capsule hit along this arc segment
    if (validFoes && validFoes.length) {
      const foeHit = pickFoeHit([px, py, pz], dir, validFoes, collider, Math.min(len, wallDist));
      if (foeHit && Number.isFinite(foeHit.distance) && foeHit.distance <= wallDist) {
        const at = [px + dir[0] * foeHit.distance, py + dir[1] * foeHit.distance, pz + dir[2] * foeHit.distance];
        points.push(at);
        land = at;
        normal = [-dir[0], -dir[1], -dir[2]];
        hitFoe = foeHit.foe;
        flightTime += dt * (foeHit.distance / len);
        break;
      }
    }

    if (Number.isFinite(wallDist)) {
      const at = [px + dir[0] * wallDist, py + dir[1] * wallDist, pz + dir[2] * wallDist];
      points.push(at);
      land = at;
      normal = wallNormal ?? [0, 1, 0];
      flightTime += dt * (wallDist / len);
      break;
    }

    const nx = px + dx, ny = py + dy, nz = pz + dz;
    // Check terrain heightAt floor (mesh raycast does not hit bare terrain)
    if (collider?.heightAt) {
      const floorY = collider.heightAt(nx, nz);
      if (Number.isFinite(floorY) && ny <= floorY) {
        const prevDiff = py - (collider.heightAt(px, pz) ?? floorY);
        const denom = prevDiff - (ny - floorY);
        const frac = denom > 1e-6 ? clamp(prevDiff / denom, 0, 1) : 0.5;
        const lx = px + dx * frac;
        const lz = pz + dz * frac;
        const ly = collider.heightAt(lx, lz);
        const at = [lx, Number.isFinite(ly) ? ly : floorY, lz];
        points.push(at);
        land = at;
        normal = collider.groundNormal ? collider.groundNormal(lx, lz) : [0, 1, 0];
        flightTime += dt * frac;
        break;
      }
    }

    px = nx;
    py = ny;
    pz = nz;
    flightTime += dt;
    // Keep arc points dense enough for smooth curves (~45 points max on screen)
    if (i % 2 === 0 || i === maxSteps - 1) points.push([px, py, pz]);
  }

  const end = land ?? points[points.length - 1];
  const distance = end ? Math.hypot(end[0] - origin[0], end[1] - origin[1], end[2] - origin[2]) : 0;
  return { points, land, normal, hitFoe, flightTime, distance };
}
