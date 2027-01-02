// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// KENSHI-STYLE NPC SURVIVAL, LIMB INJURIES, POST-FIGHT AI, AUTONOMOUS CLASHES,
// SKILL-BY-DOING & DESPERATE RECRUITMENT (Daggerfall Ultimate)
//
// Gated behind canonical setting `feat:dff-kenshi-npcs` (`getPref('kenshiNpcs')`).
// Zero per-frame heap allocations; bounded state caps; full QuickLoad reset safety.
// ═══════════════════════════════════════════════════════════════════════════════

import { getPref } from '../uiPrefs.js';
import { registerModSaveData } from '../modSaveData.js';
import { lwSeed, textSeed } from './seed.js';
import { personalityOf, pushThought, mindOf } from './dfNpcMind.js';

export const KENSHI_VENDOR = 'dff-kenshi-npcs';
export const MAX_KENSHI_NPCS = 128;
export const MAX_CLASH_HISTORY = 24;
export const LIMBS = Object.freeze(/** @type {const} */ (['head', 'torso', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']));

/**
 * Live runtime toggle check (never cached at module load).
 * @returns {boolean}
 */
export function isKenshiNpcsOn() {
  return getPref('kenshiNpcs') === true;
}

/**
 * @typedef {{ hp: number, permanent: boolean, bleeding: number, treated: boolean, lastDay: number }} LimbState
 * @typedef {{ attackerId: string, attackerName: string, day: number, count: number }} NemesisRecord
 * @typedef {{
 *   id: string,
 *   name: string,
 *   role: 'townsfolk'|'guard'|'bandit'|'companion',
 *   faction: string,
 *   essential: boolean,
 *   conscious: 'awake'|'unconscious'|'dead',
 *   comaSecs: number,
 *   bleedRate: number,
 *   blood: number,
 *   carriedBy: string|null,
 *   jailedUntilDay: number,
 *   ransomGold: number,
 *   beatenDay: number,
 *   limbs: Record<'head'|'torso'|'leftArm'|'rightArm'|'leftLeg'|'rightLeg', LimbState>,
 *   skills: { melee: number, toughness: number, athletics: number, medicine: number, stealth: number },
 *   nemeses: NemesisRecord[],
 *   lastDay: number,
 * }} KenshiNpcState
 *
 * @typedef {{
 *   day: number,
 *   townKey: string,
 *   townName: string,
 *   attackerFaction: 'bandits'|'army'|'caravan'|'guards'|'town',
 *   defenderFaction: 'bandits'|'army'|'caravan'|'guards'|'town',
 *   winner: string,
 *   nearby: boolean,
 *   casualties: number,
 *   knockdowns: number,
 *   priceDelta: number,
 *   safetyDelta: number,
 *   controlDelta: number,
 *   populationDelta: number,
 * }} ClashResult
 */

/** @type {Map<string, KenshiNpcState>} */
const _npcs = new Map();
/** @type {ClashResult[]} */
const _clashes = [];

function freshLimbs(/** @type {number} */ day) {
  /** @type {any} */
  const out = {};
  for (const limb of LIMBS) {
    out[limb] = { hp: 100, permanent: false, bleeding: 0, treated: false, lastDay: day };
  }
  return out;
}

export function resetKenshiNpcs() {
  _npcs.clear();
  _clashes.length = 0;
}

/** @type {{ woke: readonly string[], died: readonly string[] }} */
const EMPTY_STEP = Object.freeze({ woke: Object.freeze([]), died: Object.freeze([]) });

/** Pick an eviction victim that is neither a companion, essential, nor actively unconscious/carried. */
function pickEvictionKey() {
  let fallback = null;
  for (const [k, v] of _npcs) {
    if (fallback === null) fallback = k;
    if (v.role !== 'companion' && !v.essential && v.conscious !== 'unconscious' && !v.carriedBy) {
      return k;
    }
  }
  return fallback;
}

/**
 * Get or initialize bounded Kenshi state for an NPC.
 * @param {string} id
 * @param {{ name?: string, role?: 'townsfolk'|'guard'|'bandit'|'companion', faction?: string, essential?: boolean, day?: number }} [meta]
 * @returns {KenshiNpcState|null}
 */
export function ensureKenshiNpc(id, meta = {}) {
  const key = String(id ?? '').trim();
  if (!key) return null;
  let st = _npcs.get(key);
  if (!st) {
    if (_npcs.size >= MAX_KENSHI_NPCS) {
      const oldest = pickEvictionKey();
      if (oldest != null) _npcs.delete(oldest);
    }
    const day = Math.round(Number(meta.day) || 0);
    st = {
      id: key,
      name: String(meta.name || 'Fighter'),
      role: meta.role ?? 'townsfolk',
      faction: String(meta.faction || meta.role || 'townsfolk'),
      essential: !!meta.essential,
      conscious: 'awake',
      comaSecs: 0,
      bleedRate: 0,
      blood: 100,
      carriedBy: null,
      jailedUntilDay: -1,
      ransomGold: 0,
      beatenDay: -999,
      limbs: freshLimbs(day),
      skills: { melee: 10, toughness: 10, athletics: 10, medicine: 8, stealth: 8 },
      nemeses: [],
      lastDay: day,
    };
    _npcs.set(key, st);
  } else {
    if (meta.name) st.name = String(meta.name);
    if (meta.role) st.role = meta.role;
    if (meta.faction) st.faction = String(meta.faction);
    if (meta.essential !== undefined) st.essential = !!meta.essential;
  }
  return st;
}

export function kenshiStateOf(/** @type {string|null|undefined} */ id) {
  if (id == null) return null;
  return _npcs.get(String(id)) ?? null;
}

// =========================================================================
// 1) UNCONSCIOUSNESS, BLEEDOUT, WAKE-UP & CARRYING (Essential-Safe)
// =========================================================================

/**
 * Drop a beaten fighter into unconsciousness instead of instant death (reusing downfallHost coma ideas).
 * Respects essential NPCs: essential fighters never bleed out to death.
 * @param {string} id
 * @param {{ name?: string, role?: 'townsfolk'|'guard'|'bandit'|'companion', faction?: string, essential?: boolean, damage?: number, attackerId?: string, attackerName?: string, day?: number }} [opts]
 */
export function knockdownNpc(id, opts = {}) {
  const st = ensureKenshiNpc(id, opts);
  if (!st) return null;
  const dmg = Math.max(5, Number(opts.damage) || 20);
  const day = Math.round(Number(opts.day) || st.lastDay || 0);

  // Already unconscious & severely bleeding non-essential fighter can succumb on a heavy finishing blow
  if (st.conscious === 'unconscious' && !st.essential && (st.blood <= 15 || dmg >= 65)) {
    st.conscious = 'dead';
    st.comaSecs = 0;
    st.bleedRate = 0;
    return st;
  }

  st.conscious = 'unconscious';
  const rawComa = Math.round(25 + dmg * 1.4 - st.skills.toughness * 0.4);
  st.comaSecs = Math.max(st.comaSecs, Math.max(12, Math.min(180, rawComa)));
  st.bleedRate = st.essential ? 0 : Math.min(4.5, Math.max(0.4, dmg * 0.045));
  st.blood = Math.max(st.essential ? 25 : 12, st.blood - Math.round(dmg * 0.6));
  st.beatenDay = day;
  st.lastDay = day;

  // Getting beaten builds Toughness (Kenshi signature progression!) and records nemesis
  recordSkillUse(id, 'toughness', 6 + Math.round(dmg * 0.12));
  if (opts.attackerId) {
    const aId = String(opts.attackerId);
    const aName = String(opts.attackerName || 'Foe');
    const existing = st.nemeses.find((n) => n.attackerId === aId);
    if (existing) {
      existing.count += 1;
      existing.day = day;
    } else {
      st.nemeses.push({ attackerId: aId, attackerName: aName, day, count: 1 });
      if (st.nemeses.length > 4) st.nemeses.shift();
    }
    pushThought({ id: st.id, name: st.name }, { tag: 'beaten_down', label: `was beaten unconscious by ${aName} and swore to grow stronger`, delta: 22, day });
  }
  return st;
}

/**
 * Step unconsciousness, bleedout, and wake-up timers (O(N) over tracked fighters, zero alloc when idle).
 * @param {number} dt
 * @param {number} [day]
 * @returns {{ woke: readonly string[], died: readonly string[] }}
 */
export function stepKenshiStates(dt, day = 0) {
  if (!(dt > 0) || _npcs.size === 0) return EMPTY_STEP;
  /** @type {string[]|null} */
  let woke = null;
  /** @type {string[]|null} */
  let died = null;
  for (const st of _npcs.values()) {
    if (st.conscious === 'dead') continue;
    // Release stale carriedBy if the carrier itself is dead or unconscious
    if (st.carriedBy) {
      const carrier = _npcs.get(st.carriedBy);
      if (carrier && carrier.conscious !== 'awake') st.carriedBy = null;
    }
    if (st.conscious !== 'unconscious') continue;
    // Compute combined bleed rate (base trauma + untreated limb bleeding); being carried stabilizes bleeding
    let limbBleed = 0;
    for (let i = 0; i < LIMBS.length; i++) {
      const l = st.limbs[LIMBS[i]];
      if (l && !l.treated && l.bleeding > 0) limbBleed += l.bleeding * 0.08;
    }
    const effBleed = Math.min(5.5, st.bleedRate + limbBleed);
    if (!st.carriedBy && effBleed > 0 && !st.essential) {
      st.blood = Math.max(0, st.blood - effBleed * dt);
      if (st.blood <= 0) {
        st.conscious = 'dead';
        st.bleedRate = 0;
        st.comaSecs = 0;
        if (!died) died = [];
        died.push(st.id);
        continue;
      }
    }
    st.comaSecs = Math.max(0, st.comaSecs - dt);
    if (st.comaSecs <= 0 && !st.carriedBy) {
      st.conscious = 'awake';
      st.bleedRate = 0;
      st.blood = Math.max(st.blood, 30);
      st.lastDay = Math.max(st.lastDay, day);
      if (!woke) woke = [];
      woke.push(st.id);
    }
  }
  if (!woke && !died) return EMPTY_STEP;
  return { woke: woke ?? EMPTY_STEP.woke, died: died ?? EMPTY_STEP.died };
}

/** Pick up an unconscious/wounded ally (stops bleeding while carried). */
export function carryWoundedNpc(/** @type {string} */ carrierId, /** @type {string} */ woundedId) {
  const st = kenshiStateOf(woundedId);
  if (!st || st.conscious === 'dead') return false;
  st.carriedBy = String(carrierId);
  st.bleedRate = 0;
  recordSkillUse(carrierId, 'athletics', 3);
  return true;
}

/** Bandage and stabilize a wounded or unconscious NPC on the spot (player or field medic). */
export function treatWoundedNpc(/** @type {string} */ woundedId, /** @type {{ healerId?: string, day?: number }} */ opts = {}) {
  const st = kenshiStateOf(woundedId);
  if (!st || st.conscious === 'dead') return { ok: false, treatedLimbs: 0, woke: false };
  const day = Math.round(Number(opts.day) || st.lastDay || 0);
  let treatedLimbs = 0;
  let hadTrauma = st.conscious === 'unconscious' || st.bleedRate > 0 || st.blood < 95;
  st.bleedRate = 0;
  st.carriedBy = null;
  st.blood = Math.min(100, Math.max(65, st.blood + 35));
  for (const limb of LIMBS) {
    const l = st.limbs[limb];
    if (l.hp < 100 || l.bleeding > 0 || !l.treated) {
      if (l.hp < 100 || l.bleeding > 0) {
        treatedLimbs++;
        hadTrauma = true;
      }
      l.bleeding = 0;
      l.treated = true;
      l.lastDay = day;
      const cap = l.permanent ? 65 : 100;
      if (l.hp < cap) l.hp = Math.min(cap, l.hp + 12);
    }
  }
  if (!hadTrauma) return { ok: false, treatedLimbs: 0, woke: false };
  const woke = st.conscious === 'unconscious';
  if (woke) {
    st.conscious = 'awake';
    st.comaSecs = 0;
  }
  if (opts.healerId) recordSkillUse(String(opts.healerId), 'medicine', 5);
  pushThought({ id: st.id, name: st.name }, { tag: 'rescued', label: 'had their wounds bound in the street', delta: -16, day });
  return { ok: true, treatedLimbs, woke };
}

/** Deliver a carried fighter to a temple/healer, treating limbs and waking them. */
export function deliverToHealer(/** @type {string} */ woundedId, day = 0) {
  const st = kenshiStateOf(woundedId);
  if (!st || st.conscious === 'dead') return false;
  const carrier = st.carriedBy;
  st.carriedBy = null;
  st.bleedRate = 0;
  st.blood = Math.min(100, Math.max(60, st.blood + 40));
  st.conscious = 'awake';
  st.comaSecs = 0;
  for (const limb of LIMBS) {
    st.limbs[limb].bleeding = 0;
    st.limbs[limb].treated = true;
    st.limbs[limb].lastDay = day;
  }
  if (carrier) recordSkillUse(carrier, 'medicine', 5);
  pushThought({ id: st.id, name: st.name }, { tag: 'rescued', label: 'was rescued and bandaged by a healer', delta: -18, day });
  return true;
}

// =========================================================================
// 2) PER-LIMB INJURIES (Legs Slow, Arms Weaken, Multi-Day Healing, Permanent Wounds)
// =========================================================================

/**
 * Inflict damage to a specific limb (or deterministically chosen limb).
 * Applies to townsfolk, guards, bandits, and companions alike.
 * @param {string} id
 * @param {{ limb?: 'head'|'torso'|'leftArm'|'rightArm'|'leftLeg'|'rightLeg', severity: number, role?: 'townsfolk'|'guard'|'bandit'|'companion', name?: string, day?: number }} opts
 */
export function applyLimbInjury(id, opts) {
  const st = ensureKenshiNpc(id, opts);
  if (!st) return null;
  const day = Math.round(Number(opts.day) || st.lastDay || 0);
  const sev = Math.max(1, Math.min(100, Math.round(Number(opts.severity) || 15)));
  const limb = opts.limb && LIMBS.includes(opts.limb)
    ? opts.limb
    : LIMBS[lwSeed(textSeed(st.id), day * 13 + sev) % LIMBS.length];
  const l = st.limbs[limb];
  l.hp = Math.max(0, l.hp - sev);
  l.bleeding = Math.min(10, l.bleeding + Math.round(sev * 0.1));
  l.treated = false;
  l.lastDay = day;
  // Severe wounds (limb drops <= 20 HP or single blow >= 80) leave a permanent impairment
  if (sev >= 80 || l.hp <= 20) l.permanent = true;
  recordSkillUse(id, 'toughness', 2);
  return { limb, state: l };
}

/** Movement speed multiplier from leg injuries (`0.45..1.0`). */
export function kenshiSpeedMultOf(/** @type {string|null|undefined} */ id) {
  if (!isKenshiNpcsOn()) return 1;
  const st = kenshiStateOf(id);
  if (!st) return 1;
  if (st.conscious === 'unconscious') return 0;
  const legAvg = (st.limbs.leftLeg.hp + st.limbs.rightLeg.hp) / 200;
  return Math.max(0.45, Math.min(1, 0.45 + legAvg * 0.55));
}

/** Melee attack damage multiplier from arm injuries (`0.45..1.0`). */
export function kenshiAttackMultOf(/** @type {string|null|undefined} */ id) {
  if (!isKenshiNpcsOn()) return 1;
  const st = kenshiStateOf(id);
  if (!st) return 1;
  const armAvg = (st.limbs.leftArm.hp + st.limbs.rightArm.hp) / 200;
  return Math.max(0.45, Math.min(1, 0.45 + armAvg * 0.55));
}

/** Multi-day limb healing pass: permanent wounds cap recovery at 65 HP. */
export function healLimbsDaily(/** @type {number} */ day) {
  for (const st of _npcs.values()) {
    if (st.conscious === 'dead') continue;
    const dtDays = Math.max(0, day - st.lastDay);
    if (dtDays <= 0) continue;
    st.lastDay = day;
    st.blood = Math.min(100, st.blood + dtDays * 25);
    for (const limb of LIMBS) {
      const l = st.limbs[limb];
      const cap = l.permanent ? 65 : 100;
      const rate = l.treated ? 18 : 11;
      if (l.hp < cap) l.hp = Math.min(cap, l.hp + dtDays * rate);
      l.bleeding = 0;
    }
  }
}

// =========================================================================
// 3) POST-FIGHT WINNER AI (Personality & Faction) & ALLY RESCUE
// =========================================================================

/**
 * Winner chooses post-fight action by personality and faction:
 * `'loot' | 'heal' | 'capture' | 'ransom' | 'jail' | 'leave'`.
 * @param {{ id?: string, name?: string, faction?: string }} winner
 * @param {{ id: string, name?: string, faction?: string, wealthy?: boolean }} loser
 * @param {number} [day]
 */
export function resolvePostFightOutcome(winner, loser, day = 0) {
  const p = personalityOf(winner);
  const wf = String(winner?.faction || 'townsfolk').toLowerCase();
  const lf = String(loser?.faction || 'townsfolk').toLowerCase();
  const st = ensureKenshiNpc(loser.id, { name: loser.name, faction: lf, day });

  /** @type {'loot'|'heal'|'capture'|'ransom'|'jail'|'leave'} */
  let action = 'leave';
  if (wf === 'guard' || wf === 'guards' || wf === 'watch') {
    action = lf === 'bandit' || lf === 'bandits' || lf === 'outlaw' ? 'jail' : (p.empathy >= 45 ? 'heal' : 'leave');
  } else if (wf === 'bandit' || wf === 'bandits' || wf === 'gang') {
    if (loser.wealthy && p.greed >= 50) action = 'ransom';
    else if (p.greed >= 65) action = 'loot';
    else if (p.wrath >= 60) action = 'capture';
    else action = 'loot';
  } else if (wf === 'army') {
    action = lf === 'bandit' || lf === 'army' ? 'capture' : (p.empathy >= 55 ? 'heal' : 'leave');
  } else {
    if (p.empathy >= 60 || p.piety >= 65) action = 'heal';
    else if (p.greed >= 72) action = 'loot';
    else action = 'leave';
  }

  if (st) {
    if (action === 'heal') {
      st.bleedRate = 0;
      for (const limb of LIMBS) st.limbs[limb].treated = true;
      recordSkillUse(String(winner?.id || 'healer'), 'medicine', 4);
    } else if (action === 'jail') {
      st.jailedUntilDay = day + 3;
      st.bleedRate = 0;
    } else if (action === 'ransom' || action === 'capture') {
      st.ransomGold = action === 'ransom' ? 120 : 60;
      st.bleedRate = 0;
    }
  }
  return { action, winnerFaction: wf, loserId: loser.id };
}

/**
 * Select the nearest healthy ally to rescue and carry an unconscious fighter to a healer.
 * @param {string} woundedId
 * @param {Array<{ id: string, pos: number[]|Float32Array, faction?: string }>} allies
 * @param {{ x: number, z: number }} healerSpot
 * @param {number[]|Float32Array|null} [woundedPos]
 */
export function planAllyRescue(woundedId, allies, healerSpot, woundedPos = null) {
  const st = kenshiStateOf(woundedId);
  if (!st || st.conscious !== 'unconscious' || st.carriedBy) return null;
  const refX = woundedPos ? woundedPos[0] : healerSpot.x;
  const refZ = woundedPos ? woundedPos[2] : healerSpot.z;
  let rescuer = null;
  let bestDistSq = Infinity;
  for (let i = 0; i < (allies?.length ?? 0); i++) {
    const a = allies[i];
    if (!a?.id || a.id === woundedId) continue;
    const ast = kenshiStateOf(a.id);
    if (ast && ast.conscious !== 'awake') continue;
    const dSq = a.pos && a.pos.length >= 3
      ? (a.pos[0] - refX) ** 2 + (a.pos[2] - refZ) ** 2
      : bestDistSq - 1;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      rescuer = a;
    }
  }
  if (!rescuer) return null;
  carryWoundedNpc(rescuer.id, woundedId);
  return { rescuerId: rescuer.id, woundedId, destination: { x: healerSpot.x, z: healerSpot.z } };
}

// =========================================================================
// 4) AUTONOMOUS FACTION CLASHES (Nearby Full + Distant Cheap Daily)
// =========================================================================

/**
 * Run an autonomous clash between gangs, armies, caravans, guards, or towns without the player.
 * Produces lasting effects for town prices, safety, control, and population.
 * @param {{
 *   townKey: string,
 *   townName?: string,
 *   attackerFaction: 'bandits'|'army'|'caravan'|'guards'|'town',
 *   defenderFaction: 'bandits'|'army'|'caravan'|'guards'|'town',
 *   attackerPower: number,
 *   defenderPower: number,
 *   nearby?: boolean,
 *   day?: number,
 *   fighters?: Array<{ id: string, name: string, faction: string, essential?: boolean }>,
 * }} opts
 * @returns {ClashResult}
 */
export function simulateAutonomousClash(opts) {
  const day = Math.round(Number(opts.day) || 0);
  const seed = lwSeed(textSeed(`${opts.townKey}:${opts.attackerFaction}:${opts.defenderFaction}`), day * 23 + 7);
  const rollA = (opts.attackerPower || 10) * (0.8 + (seed % 41) / 100);
  const rollD = (opts.defenderPower || 10) * (0.8 + ((seed >>> 6) % 41) / 100);
  const attackerWon = rollA > rollD;
  const winner = attackerWon ? opts.attackerFaction : opts.defenderFaction;
  const nearby = !!opts.nearby;

  let knockdowns = Math.max(1, Math.min(6, Math.round(Math.min(rollA, rollD) / 8)));
  let casualties = attackerWon && (opts.attackerFaction === 'bandits' || opts.attackerFaction === 'army') ? Math.max(0, Math.floor(knockdowns / 2)) : 0;

  // Full nearby resolution: apply real limb injuries, knockdowns, skills & post-fight AI to fighters
  if (nearby && Array.isArray(opts.fighters) && opts.fighters.length >= 2) {
    knockdowns = 0;
    casualties = 0;
    const winners = opts.fighters.filter((f) => f.faction === winner);
    const losers = opts.fighters.filter((f) => f.faction !== winner);
    for (const w of winners) recordSkillUse(w.id, 'melee', 6);
    for (let i = 0; i < losers.length; i++) {
      const l = losers[i];
      const w = winners[i % Math.max(1, winners.length)] ?? { id: 'victor', name: 'Victor', faction: winner };
      applyLimbInjury(l.id, { severity: 30 + ((seed + i * 19) % 45), name: l.name, day });
      const knocked = knockdownNpc(l.id, { name: l.name, faction: l.faction, essential: l.essential, damage: 28, attackerId: w.id, attackerName: w.name, day });
      if (knocked?.conscious === 'dead') casualties++;
      else knockdowns++;
      resolvePostFightOutcome(w, l, day);
    }
  }

  // Lasting economic/political effects
  const raided = attackerWon && (opts.attackerFaction === 'bandits' || opts.attackerFaction === 'army');
  const priceDelta = raided ? 0.08 : (opts.defenderFaction === 'caravan' && attackerWon ? 0.06 : -0.02);
  const safetyDelta = raided ? -12 : 5;
  const controlDelta = raided ? -8 : 3;
  const populationDelta = raided ? -casualties : 0;

  /** @type {ClashResult} */
  const res = {
    day,
    townKey: opts.townKey,
    townName: opts.townName || opts.townKey,
    attackerFaction: opts.attackerFaction,
    defenderFaction: opts.defenderFaction,
    winner,
    nearby,
    casualties,
    knockdowns,
    priceDelta,
    safetyDelta,
    controlDelta,
    populationDelta,
  };
  _clashes.unshift(res);
  if (_clashes.length > MAX_CLASH_HISTORY) _clashes.length = MAX_CLASH_HISTORY;
  return res;
}

/** Cheap O(1) daily distant-town clash resolver (called inside autonomyDay time slices). */
export function tickDistantClashesDay(/** @type {Array<any>} */ towns, /** @type {number} */ day) {
  if (!isKenshiNpcsOn() || !Array.isArray(towns) || !towns.length) return [];
  /** @type {ClashResult[]} */
  const results = [];
  for (let i = 0; i < towns.length; i++) {
    const t = towns[i];
    if (!t?.key) continue;
    const roll = lwSeed(textSeed(t.key), day * 37 + 11) % 100;
    const danger = t.underSiege ? 35 : (String(t.crisisType || '').toUpperCase() === 'WAR' ? 24 : 8);
    if (roll >= danger) continue;
    const attackerFaction = roll % 3 === 0 ? 'army' : 'bandits';
    const defenderFaction = roll % 2 === 0 ? 'guards' : 'caravan';
    const res = simulateAutonomousClash({
      townKey: t.key,
      townName: t.name,
      attackerFaction,
      defenderFaction,
      attackerPower: 14 + (roll % 12),
      defenderPower: 15 + ((t.guards ?? 4) * 2),
      nearby: false,
      day,
    });
    results.push(res);
  }
  return results;
}

export function recentClashes() {
  return _clashes.slice();
}

// =========================================================================
// 5) SKILL-BY-DOING PROGRESSION & NEMESIS MEMORY
// =========================================================================

/** Improve an NPC's skill by doing (melee, toughness, athletics, medicine, stealth). */
export function recordSkillUse(/** @type {string} */ id, /** @type {'melee'|'toughness'|'athletics'|'medicine'|'stealth'} */ skill, amount = 2) {
  const st = ensureKenshiNpc(id);
  if (!st || !(skill in st.skills)) return 0;
  const cur = st.skills[skill];
  const gain = Math.max(0.5, amount * (1 - cur / 120));
  st.skills[skill] = Math.min(100, Math.round((cur + gain) * 10) / 10);
  return st.skills[skill];
}

/** Combat power & HP bonuses for a battle-hardened survivor (and nemesis hatred check). */
export function combatBonusOf(/** @type {string} */ id, /** @type {string|null} */ opponentId = null) {
  if (!isKenshiNpcsOn()) return { damageMult: 1, hpBonus: 0, nemesis: false };
  const st = kenshiStateOf(id);
  if (!st) return { damageMult: 1, hpBonus: 0, nemesis: false };
  const nemesis = !!(opponentId && st.nemeses.some((n) => n.attackerId === String(opponentId)));
  const skillMult = 1 + (st.skills.melee - 10) * 0.006 + (nemesis ? 0.15 : 0);
  const armMult = kenshiAttackMultOf(id);
  return {
    damageMult: Math.max(0.45, Math.round(skillMult * armMult * 100) / 100),
    hpBonus: Math.round((st.skills.toughness - 10) * 0.8),
    nemesis,
  };
}

// =========================================================================
// 6) RECRUIT BEATEN OR DESPERATE NPCS INTO EXISTING SQUAD
// =========================================================================

/**
 * Check whether an NPC is beaten or desperate enough to be recruited into the player's squad.
 * @param {string} id
 * @param {{ day?: number, gold?: number, personality?: number }} [ctx]
 */
export function canRecruitDesperateNpc(id, ctx = {}) {
  if (!isKenshiNpcsOn()) return { ok: false, cost: 0, reason: 'disabled' };
  const day = ctx.day ?? 0;
  const st = kenshiStateOf(id);
  const m = mindOf(id);
  if (st?.conscious === 'dead') return { ok: false, cost: 0, reason: 'dead' };
  if (st && (st.role === 'companion' || st.faction === 'player')) {
    return { ok: false, cost: 0, reason: 'already_companion' };
  }
  const beatenWindow = st && st.beatenDay >= 0 && day >= st.beatenDay && (day - st.beatenDay) <= 3;
  const beatenRecently = !!(st && (st.conscious === 'unconscious' || beatenWindow || st.ransomGold > 0));
  const desperateMind = !!(m && m.stress >= 55);
  if (!beatenRecently && !desperateMind) {
    return { ok: false, cost: 0, reason: 'not_desperate' };
  }
  const baseCost = beatenRecently ? 40 : 75;
  const discount = Math.min(0.35, Math.max(0, ((ctx.personality ?? 50) - 40) * 0.005));
  const cost = Math.max(15, Math.round(baseCost * (1 - discount)));
  if ((ctx.gold ?? 0) < cost) return { ok: false, cost, reason: 'insufficient_gold' };
  return { ok: true, cost, reason: beatenRecently ? 'beaten' : 'desperate' };
}

/**
 * Recruit a beaten or desperate NPC directly into the existing squad (`squadDesk`).
 * @param {{ id: string, name: string, role?: string }} npc
 * @param {{ squadDesk?: { recruit?: (entry: any) => boolean, add?: (entry: any) => boolean } | null, gold?: number, personality?: number, day?: number }} ctx
 */
export function recruitDesperateIntoSquad(npc, ctx = {}) {
  const check = canRecruitDesperateNpc(npc.id, ctx);
  if (!check.ok) return { ok: false, cost: check.cost, reason: check.reason };
  const st = ensureKenshiNpc(npc.id, { name: npc.name, role: 'companion', faction: 'player', day: ctx.day ?? 0 });
  if (st) {
    st.role = 'companion';
    st.faction = 'player';
    st.conscious = 'awake';
    st.bleedRate = 0;
    st.carriedBy = null;
    st.ransomGold = 0;
  }
  const entry = {
    id: npc.id,
    name: npc.name,
    role: 'companion',
    skills: st?.skills ? { ...st.skills } : { melee: 10, toughness: 10 },
  };
  if (ctx.squadDesk?.recruit) ctx.squadDesk.recruit(entry);
  else if (ctx.squadDesk?.add) ctx.squadDesk.add(entry);
  pushThought(npc, { tag: 'recruited', label: 'swore loyalty to a new band after hard times', delta: -24, day: ctx.day ?? 0 });
  return { ok: true, cost: check.cost, reason: check.reason, member: entry };
}

// =========================================================================
// SAVE / RESTORE CONTRACT
// =========================================================================

export function snapshotKenshiNpcs() {
  return {
    v: 1,
    npcs: [..._npcs.values()],
    clashes: _clashes.slice(0, MAX_CLASH_HISTORY),
  };
}

export function restoreKenshiNpcs(/** @type {any} */ data) {
  resetKenshiNpcs();
  if (Array.isArray(data?.npcs)) {
    for (const row of data.npcs.slice(-MAX_KENSHI_NPCS)) {
      if (!row?.id) continue;
      const day = Math.round(Number(row.lastDay) || 0);
      const limbs = freshLimbs(day);
      if (row.limbs && typeof row.limbs === 'object') {
        for (const limb of LIMBS) {
          const src = row.limbs[limb];
          if (src && typeof src === 'object') {
            limbs[limb] = {
              hp: Math.max(0, Math.min(100, Number(src.hp ?? 100))),
              permanent: !!src.permanent,
              bleeding: Math.max(0, Math.min(10, Number(src.bleeding ?? 0))),
              treated: !!src.treated,
              lastDay: Math.round(Number(src.lastDay ?? day)),
            };
          }
        }
      }
      const sk = row.skills && typeof row.skills === 'object' ? row.skills : {};
      _npcs.set(String(row.id), {
        ...row,
        id: String(row.id),
        carriedBy: row.carriedBy ? String(row.carriedBy) : null,
        limbs,
        skills: {
          melee: Math.max(0, Math.min(100, Number(sk.melee ?? 10))),
          toughness: Math.max(0, Math.min(100, Number(sk.toughness ?? 10))),
          athletics: Math.max(0, Math.min(100, Number(sk.athletics ?? 10))),
          medicine: Math.max(0, Math.min(100, Number(sk.medicine ?? 8))),
          stealth: Math.max(0, Math.min(100, Number(sk.stealth ?? 8))),
        },
        nemeses: Array.isArray(row.nemeses) ? row.nemeses.slice(-4).map((/** @type {any} */ n) => ({ ...n })) : [],
      });
    }
    // Clear any orphaned carriedBy pointing to a missing/dead carrier
    for (const st of _npcs.values()) {
      if (st.carriedBy) {
        const carrier = _npcs.get(st.carriedBy);
        if (!carrier || carrier.conscious !== 'awake') st.carriedBy = null;
      }
    }
  }
  if (Array.isArray(data?.clashes)) {
    for (const c of data.clashes.slice(0, MAX_CLASH_HISTORY)) _clashes.push({ ...c });
  }
}

registerModSaveData(KENSHI_VENDOR, {
  newSaveData: () => { resetKenshiNpcs(); return null; },
  getSaveData: snapshotKenshiNpcs,
  restoreSaveData: (d) => { restoreKenshiNpcs(d); },
});
