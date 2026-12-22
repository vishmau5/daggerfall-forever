// @ts-check
// dff-bunnyfall kit (BF-UTIL1): Bunnyfall's eleven utility abilities (Killbow/bunnyfall src/combat/abilities/utility.js +
// utilityProfiles.js + buffDuration.js, AGPL-3.0). Each is learned when ANY weapon skill (Short Blade, Long Blade,
// Hand-to-Hand, Axe, Blunt, Archery) reaches its rank (10 to 50), and is a spell on yourself with its own cooldown:
// no fatigue, no strike. Use one from the Android Tool > Abilities tab, or the Utility key (Ability 8, Android U) for the
// one chosen there. The Wayfarer's Anchor pair uses the game's own Mark / Recall anchor (the Teleport spell's).
// Off with the Controls switch "Bunnyfall weapon abilities".
import { appStorage } from '../../../systems/appStorage.js';
import { getPref } from '../../../systems/uiPrefs.js';
import { applySpell, removeBundleNamed } from '../../../systems/effects.js';
import { playerDoor } from '../../../systems/playerDoor.js';
import { bfSelfEffectRecord } from './bfAbilities.js';

const WEAPON_SKILLS = [28, 29, 30, 31, 32, 33];
const ROUND_S = 5;
/** Bunnyfall's utilityBuffRounds: ten rounds, two more for every ten ranks above 20. */
const buffRounds = (/** @type {number} */ rank) => 10 + 2 * Math.max(0, Math.floor((rank - 20) / 10));

/** id -> { name, rank, cooldown (s), effects [{ type, subType, rounds?, pct? }] | travel | perLevel, safePace, description } */
export const BF_UTILITIES = Object.freeze({
  'utility.trailblazer': { name: 'Trailblazer', rank: 10, cooldown: 30, safePace: true, effects: [{ type: 9, subType: 6, rounds: 6, pct: 12 }],
    description: 'Gain 12% Speed for travel when no enemy is nearby (it ends when one comes within 15 m).' },
  'utility.unbound-will': { name: 'Unbound Will', rank: 20, cooldown: 60, effects: [{ type: 26, subType: 255, perLevel: true }],
    description: 'Move through paralysis and resist it, using the Free Action effect, for 2 seconds a level (10 seconds at level 5, 50 at level 25).' },
  'utility.featherstep': { name: 'Featherstep', rank: 20, cooldown: 45, effects: [{ type: 25, subType: 255, rounds: 5 }],
    description: 'Slow your descent and protect yourself from falls with Slowfall.' },
  'utility.wayfarers-anchor-mark': { name: "Wayfarer's Anchor Mark", rank: 30, cooldown: 60, travel: 'mark',
    description: 'Set your anchor where you stand (the same anchor as the Mark / Teleport spell).' },
  'utility.wayfarers-anchor-recall': { name: "Wayfarer's Anchor Recall", rank: 30, cooldown: 120, travel: 'recall',
    description: 'Return to your anchor. The anchor is used up on arrival.' },
  'utility.hunters-awareness': { name: "Hunter's Awareness", rank: 30, cooldown: 30, effects: [{ type: 39, subType: 1, rounds: 5 }],
    description: 'Track nearby hostile creatures with Detect Enemies.' },
  'utility.deepwater-training': { name: 'Deepwater Training', rank: 40, cooldown: 30, effects: [{ type: 30, subType: 255, rounds: 8 }],
    description: 'Breathe underwater with the Water Breathing effect.' },
  'utility.riverstride': { name: 'Riverstride', rank: 40, cooldown: 30, effects: [{ type: 31, subType: 255, rounds: 6 }],
    description: "Walk across the water's surface with Water Walking." },
  'utility.breakaway': { name: 'Breakaway', rank: 40, cooldown: 22, fixed: true,
    effects: [{ type: 9, subType: 6, rounds: 1, pct: 18 }, { type: 23, subType: 0, rounds: 1 }],
    description: 'Gain 18% Speed and blend into your surroundings to escape (5 seconds).' },
  'utility.field-antidote': { name: 'Field Antidote', rank: 50, cooldown: 45, effects: [{ type: 3, subType: 1, instant: true }],
    description: 'Remove active poisons with the Cure Poison effect.' },
  'utility.lockbreaker': { name: 'Lockbreaker', rank: 50, cooldown: 30, effects: [{ type: 17, subType: 255, instant: true }],
    description: 'Arm Open for the next lock you activate. The normal lock and quest rules apply.' },
});
export const BF_UTILITY_IDS = Object.freeze(Object.keys(BF_UTILITIES));

const on = () => getPref('bfAbilities') !== false;
const nowS = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000;
const rawSkill = (/** @type {any} */ e, /** @type {number} */ id) => (Array.isArray(e?.skills) ? (e.skills[id] ?? 0) : (e?.skills?.[id] ?? 0));
const bestSkill = (/** @type {any} */ e) => Math.max(0, ...WEAPON_SKILLS.map((id) => Number(rawSkill(e, id)) || 0));
export const bfUtilityLearned = (/** @type {any} */ e, /** @type {string} */ id) => !!BF_UTILITIES[/** @type {keyof typeof BF_UTILITIES} */ (id)] && bestSkill(e) >= BF_UTILITIES[/** @type {keyof typeof BF_UTILITIES} */ (id)].rank;

/** @type {Map<string, number>} id -> the time it is ready again */
const _ready = new Map();
export const bfUtilityWait = (/** @type {string} */ id) => Math.max(0, (_ready.get(id) ?? 0) - nowS());

let _say = (/** @type {string} */ _t) => {};
/** @type {any} */
let _entity = null;
const PICK_KEY = 'dff.bfUtility';
let _pick = (() => { try { return appStorage()?.getItem(PICK_KEY) ?? null; } catch { return null; } })();

function hostileNear() {
  const door = playerDoor();
  const feet = door?.feet?.();
  if (!feet) return false;
  return (door?.foes?.() ?? []).some((/** @type {any} */ f) => f && !f.dead && f.ai?.feet && !(f.entity?.health <= 0)
    && Math.hypot(f.ai.feet[0] - feet[0], f.ai.feet[1] - feet[1], f.ai.feet[2] - feet[2]) <= 15);
}

/** One of a utility's effects as a classic record, at the player's level (Bunnyfall's effectOf). */
function recordOf(/** @type {any} */ entity, /** @type {any} */ u, /** @type {any} */ e) {
  if (e.perLevel) {   // Unbound Will: 2 rounds for every 5 levels, no base
    const r = bfSelfEffectRecord(entity, { type: e.type, subType: e.subType, pct: 0 }, 0);
    return { ...r, durationBase: 0, durationMod: 2, durationPerLevel: 5 };
  }
  const rounds = e.instant ? 1 : u.fixed ? e.rounds : Math.max(e.rounds ?? 1, buffRounds(u.rank));
  return bfSelfEffectRecord(entity, { type: e.type, subType: e.subType, pct: e.pct ?? 0 }, rounds);
}

/** Use a utility now: true when it went, else false (and the reason said). */
export function bfUseUtility(/** @type {string} */ id, /** @type {any} */ entity = _entity) {
  const u = BF_UTILITIES[/** @type {keyof typeof BF_UTILITIES} */ (id)];
  const say = (/** @type {string} */ t) => { try { _say(t); } catch { /* a line */ } };
  if (!u || !entity) return false;
  if (!on()) { say('Bunnyfall abilities are turned off (Settings > Controls).'); return false; }
  if (!bfUtilityLearned(entity, id)) { say(`${u.name} needs a weapon skill at ${u.rank}.`); return false; }
  const left = bfUtilityWait(id);
  if (left > 0) { say(`${u.name} is not ready (${Math.ceil(left)}s).`); return false; }
  if (u.travel) {
    const way = globalThis.__dffBfRecall;
    if (!way) { say(`${u.name} does not work here.`); return false; }
    if (u.travel === 'mark') {
      const was = entity.anchorPosition;
      try { way.mark(); } catch (e) { console.warn('[bf-utility] the anchor did not take', e); }
      if (!entity.anchorPosition || entity.anchorPosition === was) return false;   // the place refused it (and said why)
      _ready.set(id, nowS() + u.cooldown);
      say("Wayfarer's Anchor set.");
      return true;
    }
    if (!entity.anchorPosition) { say('Set your anchor first (Wayfarer\'s Anchor Mark).'); return false; }
    _ready.set(id, nowS() + u.cooldown);
    Promise.resolve().then(() => way.recall()).then(() => {
      if (entity.anchorPosition) _ready.delete(id);   // still there: the Recall was refused, so no wait
    }).catch(() => { _ready.delete(id); say('The way to your anchor could not be opened.'); });
    return true;
  }
  if (u.safePace && hostileNear()) { say(`${u.name}: not with an enemy near.`); return false; }
  const bundle = { name: u.name, rangeType: 0, element: 4, effects: (u.effects ?? []).map((e) => recordOf(entity, u, e)) };
  try {
    const door = playerDoor();
    if (door?.castOnPlayer && door.player?.() === entity) door.castOnPlayer(bundle);
    else applySpell(bundle, entity.level ?? 1, entity, {}, Math.random, { entity, bypassChance: true });
  } catch (e) { console.warn('[bf-utility] the spell did not take', e); return false; }
  _ready.set(id, nowS() + u.cooldown);
  if (id !== 'utility.lockbreaker') say(u.name);
  return true;
}

/** Choose the utility the Utility key uses. */
export function bfPickUtility(/** @type {string} */ id) {
  if (!BF_UTILITIES[/** @type {keyof typeof BF_UTILITIES} */ (id)]) return false;
  _pick = id;
  try { appStorage()?.setItem(PICK_KEY, id); } catch { /* the pick holds for the session */ }
  return true;
}
/** The utility the key uses: the pick if learned, else the highest-ranked learned one (Trailblazer first at 10). */
export function bfPickedUtility(/** @type {any} */ entity = _entity) {
  if (_pick && bfUtilityLearned(entity, _pick)) return _pick;
  return BF_UTILITY_IDS.find((id) => bfUtilityLearned(entity, id)) ?? null;
}

let _held = false;
/** Every frame from the weapon rig: the Utility key's press, and Trailblazer's end when an enemy comes near. */
export function stepBfUtility(/** @type {any} */ entity, /** @type {boolean} */ held, /** @type {(t: string) => void} */ say) {
  _entity = entity;
  if (typeof say === 'function') _say = say;
  if (held && !_held) {
    const id = bfPickedUtility(entity);
    if (id) bfUseUtility(id, entity);
    else try { _say('No utility ability yet: one opens at weapon skill 10.'); } catch { /* a line */ }
  }
  _held = !!held;
  if (entity?.activeEffects?.some((/** @type {any} */ x) => !x.ended && x.bundleName === 'Trailblazer') && hostileNear()) {
    try { removeBundleNamed(entity, 'Trailblazer'); _say('Trailblazer ends: an enemy is near.'); } catch { /* the buff runs out */ }
  }
}

// the Android Tool > Abilities tab
globalThis.__dffUtilities = () => {
  const e = _entity, pick = bfPickedUtility(e);
  return BF_UTILITY_IDS.map((id) => {
    const u = BF_UTILITIES[/** @type {keyof typeof BF_UTILITIES} */ (id)];
    return { id, name: u.name, rank: u.rank, learned: bfUtilityLearned(e, id), wait: Math.ceil(bfUtilityWait(id)), cooldown: u.cooldown,
      description: u.description, picked: id === pick, anchor: u.travel ? !!e?.anchorPosition : null };
  });
};
globalThis.__dffUseUtility = (/** @type {string} */ id) => bfUseUtility(id);
globalThis.__dffPickUtility = (/** @type {string} */ id) => bfPickUtility(id);
export { ROUND_S as BF_UTILITY_ROUND_S };
