// @ts-check
// SKYRIM-STYLE ELEMENTAL SPELL STATUSES (Burn, Freeze, Shock)
// Gives Fire, Frost, and Shock damage spells distinct secondary effects and timed
// status afflictions stored on canonical `entity.activeEffects`:
//   - Fire  (0) -> Burning (`elemBurn`, 3 rounds): fire DoT per round + 15% fire vulnerability; thaws Freeze.
//   - Frost (1) -> Frozen  (`elemFreeze`, 3 rounds): 50% stamina drain on hit + Speed/Agility penalty + 40% enemy / 35% player slow + frostbite stamina drain; extinguishes Burn.
//   - Shock (3) -> Shocked (`elemShock`, 3 rounds): 50% magicka drain on hit + Willpower penalty + -35% cast speed + ongoing magicka drain.
// Co-op note: `online: 'player'` — runs locally on `applySpell`; respects `bundleDuel` and spar surrender.

import { getPref, addPrefListener } from '../uiPrefs.js';
import { playerEntity } from '../../characters/playerEntity.js';
import {
  hasActiveEffect,
  registerModEffectKind,
  registerCustomEffectRuntime,
  registerSpellAppliedHook,
  registerElementalDamageMod,
} from '../effects.js';
import { registerEntityFold, computeEntityMods, newMods, EMPTY_MODS } from '../entityMods.js';
import { registerCastSpeedMod } from '../castSpeed.js';
import { registerRunSpeedMod } from '../../player/motor.js';
import { registerStatusTip } from '../../ui/hud/statusTips.js';
import { t } from '../textManager.js';

/** Raw-to-display fatigue multiplier (DFU FatigueMultiplier = 64). */
export const FATIGUE_MULTIPLIER = 64;

/** Canonical `activeEffects[].kind` identifiers for elemental statuses. */
export const ELEM_STATUS_KINDS = Object.freeze({
  burn: 'elemBurn',
  freeze: 'elemFreeze',
  shock: 'elemShock',
});

export const ELEM_STATUS_SET = new Set(Object.values(ELEM_STATUS_KINDS));

/** Default limited duration in magic rounds (~5s per round -> ~15s). */
export const ELEMENTAL_STATUS_ROUNDS = 3;

/** Bonus incoming Fire spell damage multiplier while target is Burning. */
export const BURN_FIRE_VULN_MULT = 1.15;

/** Player run-speed multiplier while Frozen/Chilled. */
export const FREEZE_PLAYER_RUN_MULT = 0.65;

/** Cast-speed percentage penalty while Shocked. */
export const SHOCK_CAST_SPEED_PENALTY = -35;

/** Live canonical gate — never cached at boot. */
export function elementalStatusesEnabled() {
  return getPref('dffElementalStatuses') !== false;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function drainTargetFatigue(target, sinks, displayFp, duelCast) {
  const fp = Math.max(0, Math.round(Number(displayFp) || 0));
  if (!(fp > 0)) return 0;
  const raw = fp * FATIGUE_MULTIPLIER;
  if (sinks?.drainFatigue) {
    sinks.drainFatigue(raw, duelCast ? { bundleDuel: true, passive: true } : { passive: true });
  } else if (target && Number.isFinite(target.fatigue)) {
    target.fatigue = Math.max(0, target.fatigue - raw);
  }
  return fp;
}

function drainTargetMagicka(target, sinks, amount) {
  const mp = Math.max(0, Math.round(Number(amount) || 0));
  if (!(mp > 0)) return 0;
  if (sinks?.drainMagicka) {
    sinks.drainMagicka(mp);
  } else if (target && Number.isFinite(target.magicka)) {
    target.magicka = Math.max(0, target.magicka - mp);
  }
  return mp;
}

function removeStatusKind(target, kind) {
  if (!Array.isArray(target?.activeEffects)) return false;
  const before = target.activeEffects.length;
  target.activeEffects = target.activeEffects.filter((a) => !a || a.kind !== kind);
  return target.activeEffects.length !== before;
}

function upsertElementalStatus(target, entry, mergeFn) {
  if (!target) return entry;
  target.activeEffects = target.activeEffects || [];
  const inc = target.activeEffects.find((a) => a && !a.ended && a.kind === entry.kind);
  if (inc) {
    inc.roundsRemaining = Math.max(inc.roundsRemaining ?? 0, entry.roundsRemaining);
    if (mergeFn) mergeFn(inc, entry);
    return inc;
  }
  target.activeEffects.push(entry);
  return entry;
}

/**
 * Apply Skyrim-style elemental secondary effects & timed statuses after an offensive
 * Fire (0), Frost (1), or Shock (3) spell lands.
 * @param {{ spell: any, casterLevel: number, target: any, sinks?: any, caster?: any, ctx?: any, out: any, duelCast?: boolean, canAffectElement?: (el: number) => boolean }} info
 */
export function onElementalSpellApplied(info) {
  if (!elementalStatusesEnabled()) return;
  const { spell, casterLevel = 1, target, sinks, caster, ctx, out, duelCast = false, canAffectElement } = info ?? {};
  if (!spell || !target || !out) return;
  if (target.health != null && target.health <= 0) return;

  const el = spell.element;
  if (el !== 0 && el !== 1 && el !== 3) return;

  const dealtDamage = (out.damage ?? 0) > 0;
  const landedContinuous = (out.continuous ?? 0) > 0 && (!canAffectElement || canAffectElement(el));
  if (!dealtDamage && !landedContinuous) return;

  // Base magnitude for rider scaling: actual damage dealt, or level-scaled fallback for DoT-only spells.
  const baseDmg = dealtDamage
    ? out.damage
    : Math.max(6, Math.round(6 + Math.max(1, Number(casterLevel) || 1) * 1.5));

  const casterEnt = caster?.entity ?? null;
  const commonFlags = {
    ...(duelCast ? { bundleDuel: true } : {}),
    ...(ctx?.noAggro ? { noAggro: true } : {}),
  };

  if (el === 0) {
    // FIRE -> Burning: fire DoT per round + fire vulnerability; thaws Freeze
    const thawed = removeStatusKind(target, ELEM_STATUS_KINDS.freeze);
    const burnPerRound = clamp(Math.round(baseDmg * 0.2), 2, 35);
    upsertElementalStatus(
      target,
      {
        kind: ELEM_STATUS_KINDS.burn,
        customEffectKey: 'dff:elemBurn',
        element: 0,
        burnPerRound,
        caster: casterEnt,
        roundsRemaining: ELEMENTAL_STATUS_ROUNDS,
        ...commonFlags,
      },
      (inc, next) => {
        inc.burnPerRound = Math.max(inc.burnPerRound ?? 0, next.burnPerRound);
        if (next.caster) inc.caster = next.caster;
      },
    );
    out.elementalStatus = ELEM_STATUS_KINDS.burn;
    if (thawed) computeEntityMods(target);
    return;
  }

  if (el === 1) {
    // FROST -> Frozen: 50% stamina drain on hit + slow + frostbite; extinguishes Burn
    removeStatusKind(target, ELEM_STATUS_KINDS.burn);
    const staminaDrain = clamp(Math.round(baseDmg * 0.5), 1, 120);
    drainTargetFatigue(target, sinks, staminaDrain, duelCast);
    const frostDrain = clamp(Math.round(baseDmg * 0.15), 1, 15);
    upsertElementalStatus(
      target,
      {
        kind: ELEM_STATUS_KINDS.freeze,
        customEffectKey: 'dff:elemFreeze',
        element: 1,
        frostDrain,
        caster: casterEnt,
        roundsRemaining: ELEMENTAL_STATUS_ROUNDS,
        ...commonFlags,
      },
      (inc, next) => {
        inc.frostDrain = Math.max(inc.frostDrain ?? 0, next.frostDrain);
        if (next.caster) inc.caster = next.caster;
      },
    );
    out.elementalStatus = ELEM_STATUS_KINDS.freeze;
    out.elementalFatigueDrained = staminaDrain;
    computeEntityMods(target);
    return;
  }

  if (el === 3) {
    // SHOCK -> Shocked: 50% magicka drain on hit + cast disruption + ongoing magicka drain
    const magickaDrain = clamp(Math.round(baseDmg * 0.5), 1, 150);
    drainTargetMagicka(target, sinks, magickaDrain);
    const shockDrain = clamp(Math.round(baseDmg * 0.15), 1, 20);
    upsertElementalStatus(
      target,
      {
        kind: ELEM_STATUS_KINDS.shock,
        customEffectKey: 'dff:elemShock',
        element: 3,
        shockDrain,
        caster: casterEnt,
        roundsRemaining: ELEMENTAL_STATUS_ROUNDS,
        ...commonFlags,
      },
      (inc, next) => {
        inc.shockDrain = Math.max(inc.shockDrain ?? 0, next.shockDrain);
        if (next.caster) inc.caster = next.caster;
      },
    );
    out.elementalStatus = ELEM_STATUS_KINDS.shock;
    out.elementalMagickaDrained = magickaDrain;
    computeEntityMods(target);
  }
}

function computeElementalMods(entity) {
  if (!elementalStatusesEnabled() || !entity) return EMPTY_MODS;
  const frozen = hasActiveEffect(entity, ELEM_STATUS_KINDS.freeze);
  const shocked = hasActiveEffect(entity, ELEM_STATUS_KINDS.shock);
  if (!frozen && !shocked) return EMPTY_MODS;
  const m = newMods();
  if (frozen) {
    m.stats.speed = (m.stats.speed ?? 0) - 25;
    m.stats.agility = (m.stats.agility ?? 0) - 15;
  }
  if (shocked) {
    m.stats.willpower = (m.stats.willpower ?? 0) - 20;
  }
  return m;
}

let _registered = false;
export function registerElementalStatuses() {
  if (_registered) return;
  _registered = true;

  registerModEffectKind(ELEM_STATUS_KINDS.burn, elementalStatusesEnabled);
  registerModEffectKind(ELEM_STATUS_KINDS.freeze, elementalStatusesEnabled);
  registerModEffectKind(ELEM_STATUS_KINDS.shock, elementalStatusesEnabled);

  registerCustomEffectRuntime('dff:elemBurn', {
    kind: ELEM_STATUS_KINDS.burn,
    hostile: true,
    onTick: ({ entry, helpers }) => {
      if (!elementalStatusesEnabled()) {
        entry.ended = true;
        return;
      }
      const dmg = Math.max(1, Math.round(Number(entry?.burnPerRound) || 2));
      helpers.hurtTarget(dmg, { element: 0 });
    },
  });

  registerCustomEffectRuntime('dff:elemFreeze', {
    kind: ELEM_STATUS_KINDS.freeze,
    hostile: true,
    onTick: ({ entry, target, sinks }) => {
      if (!elementalStatusesEnabled()) {
        entry.ended = true;
        computeEntityMods(target);
        return;
      }
      const fp = Math.max(1, Math.round(Number(entry?.frostDrain) || 1));
      drainTargetFatigue(target, sinks, fp, !!entry?.bundleDuel);
    },
    onExpire: ({ entry, target }) => {
      if (entry) entry.ended = true;
      computeEntityMods(target);
    },
  });

  registerCustomEffectRuntime('dff:elemShock', {
    kind: ELEM_STATUS_KINDS.shock,
    hostile: true,
    onTick: ({ entry, target, sinks }) => {
      if (!elementalStatusesEnabled()) {
        entry.ended = true;
        computeEntityMods(target);
        return;
      }
      const mp = Math.max(1, Math.round(Number(entry?.shockDrain) || 1));
      drainTargetMagicka(target, sinks, mp);
    },
    onExpire: ({ entry, target }) => {
      if (entry) entry.ended = true;
      computeEntityMods(target);
    },
  });

  registerSpellAppliedHook('dff_elemental_statuses', onElementalSpellApplied);

  registerElementalDamageMod('dff_elemental_statuses', (amount, { spell, target }) => {
    if (!elementalStatusesEnabled() || !spell || !target) return amount;
    if (spell.element === 0 && hasActiveEffect(target, ELEM_STATUS_KINDS.burn)) {
      return Math.max(1, Math.round(amount * BURN_FIRE_VULN_MULT));
    }
    return amount;
  });

  registerEntityFold('dff_elemental_statuses', computeElementalMods);

  registerCastSpeedMod('dff_elemental_statuses', (entity) => {
    if (!elementalStatusesEnabled() || !entity) return 0;
    return hasActiveEffect(entity, ELEM_STATUS_KINDS.shock) ? SHOCK_CAST_SPEED_PENALTY : 0;
  });

  registerRunSpeedMod('dff_elemental_statuses', () => {
    if (!elementalStatusesEnabled()) return 1;
    return hasActiveEffect(playerEntity, ELEM_STATUS_KINDS.freeze) ? FREEZE_PLAYER_RUN_MULT : 1;
  });

  registerStatusTip(ELEM_STATUS_KINDS.burn, (a) =>
    t('status.elemBurn', 'Burning: taking {n} fire damage each round and +15% damage from Fire.', {
      n: Math.max(1, Math.round(Number(a?.burnPerRound) || 2)),
    }),
  );
  registerStatusTip(ELEM_STATUS_KINDS.freeze, () =>
    t('status.elemFreeze', 'Frozen: movement slowed, Speed -25, Agility -15, draining fatigue.'),
  );
  registerStatusTip(ELEM_STATUS_KINDS.shock, () =>
    t('status.elemShock', 'Shocked: Willpower -20, cast speed -35%, draining magicka.'),
  );

  addPrefListener((key, val) => {
    if (key !== 'dffElementalStatuses') return;
    if (val === false && Array.isArray(playerEntity?.activeEffects)) {
      playerEntity.activeEffects = playerEntity.activeEffects.filter((a) => !a || !ELEM_STATUS_SET.has(a.kind));
    }
    computeEntityMods(playerEntity);
  });
}

registerElementalStatuses();
