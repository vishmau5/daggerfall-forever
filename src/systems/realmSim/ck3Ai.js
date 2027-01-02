// @ts-check
// CK3-STYLE PERSONALITY & STRATEGIC AI (Daggerfall Ultimate):
// 1. Derives 5 continuous personality axes (Boldness, Greed, Honor, Vengefulness, Rationality)
//    directly from each character's existing traits[] and stress.
// 2. Enemy Strategic Brain: Opportunistic Vultures (dogpile weakened neighbors),
//    Schemers (intrigue/embargoes when outmatched), and Smart War Aims / White Peace.
// 3. Ally AI: Call-to-Arms acceptance (opinion + honor - debt - busy - dragged + dread),
//    token vs full troop commitment, Ally War Stances (attach / siege / defend),
//    and War Contribution + "Dragged into wars" fatigue.

import { alive } from './characters.js';
import { opinion, remember } from './opinions.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot */

const clamp = (/** @type {number} */ v, /** @type {number} */ lo, /** @type {number} */ hi) => Math.max(lo, Math.min(hi, v));

/**
 * Derive 5 continuous CK3 personality axes (-100..+100) and a strategic archetype
 * directly from existing `char.traits[]`, `char.stress`, and `char.skills`.
 * @param {any} char
 */
export function derivePersonality(char) {
  const tr = Array.isArray(char?.traits) ? char.traits : [];
  const has = (/** @type {number} */ id) => tr.includes(id);
  const stress = Number(char?.stress ?? 0);
  const intrigue = Number(char?.skills?.intrigue ?? 8);

  // Canonical TRAITS indices (politics/courtLaw.js):
  // 0 brave, 1 craven, 2 generous, 3 greedy, 4 honest, 5 deceitful, 6 just, 7 arbitrary,
  // 8 calm, 9 wrathful, 10 ambitious, 11 content, 12 trusting, 13 paranoid, 14 kind, 15 cruel
  const boldness = clamp(
    (has(0) ? 35 : 0) + (has(10) ? 35 : 0) + (has(9) ? 15 : 0)
    - (has(1) ? 45 : 0) - (has(11) ? 30 : 0) - (has(13) ? 15 : 0),
    -100, 100,
  );
  const greed = clamp(
    (has(3) ? 55 : 0) + (has(10) ? 20 : 0) - (has(2) ? 45 : 0) - (has(11) ? 20 : 0),
    -100, 100,
  );
  const honor = clamp(
    (has(4) ? 45 : 0) + (has(6) ? 45 : 0) + (has(0) ? 20 : 0) + (has(2) ? 15 : 0) + (has(14) ? 10 : 0)
    - (has(5) ? 50 : 0) - (has(7) ? 30 : 0) - (has(15) ? 25 : 0) - (has(3) ? 20 : 0),
    -100, 100,
  );
  const vengefulness = clamp(
    (has(9) ? 55 : 0) + (has(15) ? 25 : 0) + (has(5) ? 20 : 0) + (has(13) ? 15 : 0)
    - (has(8) ? 35 : 0) - (has(14) ? 25 : 0) - (has(2) ? 15 : 0) - (has(12) ? 15 : 0),
    -100, 100,
  );
  const rationality = clamp(
    (has(8) ? 35 : 0) + (has(11) ? 25 : 0) + (has(6) ? 15 : 0)
    - (has(9) ? 30 : 0) - (has(7) ? 20 : 0) - Math.round(stress * 0.25),
    -100, 100,
  );

  let archetype = /** @type {'vulture'|'schemer'|'conqueror'|'honorable'|'cautious'} */ ('cautious');
  if (greed >= 25 && honor <= 0) archetype = 'vulture';
  else if ((intrigue >= 12 || honor <= -25) && vengefulness >= 15) archetype = 'schemer';
  else if (boldness >= 30) archetype = 'conqueror';
  else if (honor >= 30) archetype = 'honorable';

  return { boldness, greed, honor, vengefulness, rationality, archetype };
}

/**
 * Enemy Strategic Brain: decide whether to dogpile a weakened target, launch an intrigue scheme
 * instead of suiciding head-on, or march normally.
 * @param {{
 *   attacker: any,
 *   ratio: number,
 *   targetExhaustion?: number,
 *   targetLevyRatio?: number,
 *   opinionScore?: number,
 * }} ctx
 */
export function chooseEnemyStrategy({ attacker, ratio, targetExhaustion = 0, targetLevyRatio = 1, opinionScore = 0 }) {
  const p = derivePersonality(attacker);
  const targetWeakened = targetExhaustion > 30 || targetLevyRatio < 0.6;

  // Opportunistic Vulture: waits until target is busy/weakened, then dogpiles
  if (p.archetype === 'vulture' && targetWeakened && ratio >= 0.92) {
    return { action: 'dogpile', minRatio: 0.92, desireBonus: 26, personality: p };
  }

  // Schemer: when outmatched, prefers Murder/Hook/Embargo over suiciding into a stronger army
  if (p.archetype === 'schemer' && ratio < 1.05) {
    const schemeKind = p.vengefulness >= 35 || opinionScore < -40 ? 'murder' : p.greed >= 15 ? 'embargo' : 'hook';
    return { action: 'scheme', schemeKind, minRatio: 1.25, desireBonus: -15, personality: p };
  }

  // Rational rulers avoid suiciding into superior stacks
  const minRatio = p.boldness >= 35 ? 1.02 : p.rationality >= 20 ? 1.2 : 1.12;
  return { action: 'march', minRatio, desireBonus: Math.round(p.boldness * 0.35), personality: p };
}

/** Whether an AI ruler should seek White Peace based on exhaustion, war score, debt, and rationality. */
export function shouldOfferWhitePeace(/** @type {any} */ char, /** @type {number} */ ownExhaustion, /** @type {number} */ warScoreForSide, /** @type {number} */ gold = 100) {
  const p = derivePersonality(char);
  const broke = gold < 0;
  const threshold = clamp(75 - Math.round(p.rationality * 0.2) - (broke ? 15 : 0) + Math.round(p.boldness * 0.15), 45, 92);
  return ownExhaustion >= threshold && warScoreForSide < 25;
}

/**
 * Evaluate whether an allied ruler accepts a Call to Arms (no more free automatic joins).
 * Evaluates: opinion + honor - warDebt - ownWarBusy - draggedIntoWars + dread.
 * @param {RealmState} s
 * @param {string} allyId
 * @param {string} callerId
 * @param {string} enemyId
 * @param {Snapshot|null} [snap]
 */
export function evaluateCallToArms(s, allyId, callerId, enemyId, snap = null) {
  const ally = s.chars?.[allyId];
  const caller = s.chars?.[callerId];
  if (!ally || !caller || !alive(ally)) {
    return { accept: false, commitment: 0, stance: /** @type {'defend'} */ ('defend'), breakAlliance: false, score: -100, reason: 'unavailable' };
  }
  const p = derivePersonality(ally);
  const op = opinion(s, allyId, callerId);
  const dread = Number(caller.dread ?? 0);
  const debtPenalty = (ally.gold ?? 0) < 0 ? Math.min(45, Math.abs(ally.gold) * 0.25 + 15) : 0;
  const ownWarBusy = (s.wars ?? []).some((w) => s.titles[w.a]?.holder === allyId || s.titles[w.b]?.holder === allyId) ? 32 : 0;
  const fatigueMap = /** @type {any} */ (s).allyFatigue ?? {};
  const draggedCalls = Number(fatigueMap[`${allyId}:${callerId}`]?.calls ?? 0);
  const draggedPenalty = Math.min(45, draggedCalls * 12);
  const enemyLike = opinion(s, allyId, enemyId);

  const score = Math.round(15 + op + p.honor * 0.45 + dread * 0.25 - debtPenalty - ownWarBusy - draggedPenalty - Math.max(0, enemyLike * 0.25));

  if (score < -10) {
    const breakAlliance = p.honor < 15 || score < -30;
    return { accept: false, commitment: 0, stance: /** @type {'defend'} */ ('defend'), breakAlliance, score, reason: debtPenalty > 0 ? 'indebted' : ownWarBusy > 0 ? 'own_war' : draggedPenalty > 0 ? 'dragged_fatigue' : 'low_opinion' };
  }

  // Partial / token commitment when reluctant or strained
  const commitment = score < 25 || debtPenalty > 0 || ownWarBusy > 0 ? 0.35 : 0.7;
  // Choose AI stance (or honor player War Coordination order if set)
  const ordered = /** @type {any} */ (s).allyOrders?.[allyId];
  const stance = ordered === 'attach' || ordered === 'siege' || ordered === 'defend'
    ? ordered
    : ownWarBusy > 0 || (snap?.busy?.includes?.(ally.region))
      ? 'defend'
      : p.boldness >= 20
        ? 'siege'
        : 'attach';

  return { accept: true, commitment, stance, breakAlliance: false, score, reason: commitment < 0.7 ? 'token_support' : 'full_support' };
}

/** Set a player War Coordination stance order for an ally ('attach' | 'siege' | 'defend'). */
export function setAllyWarOrder(/** @type {RealmState} */ s, /** @type {string} */ allyId, /** @type {'attach'|'siege'|'defend'} */ stance) {
  (/** @type {any} */ (s).allyOrders ??= {})[allyId] = stance;
}

/** Record that `callerId` called `allyId` into a war; repeated calls build "Dragged into wars" penalty. */
export function recordAllyCall(/** @type {RealmState} */ s, /** @type {string} */ allyId, /** @type {string} */ callerId) {
  const map = (/** @type {any} */ (s).allyFatigue ??= {});
  const key = `${allyId}:${callerId}`;
  const entry = (map[key] ??= { calls: 0, contribution: 0, lastDay: s.day });
  entry.calls += 1;
  entry.lastDay = s.day;
  if (entry.calls >= 2) {
    remember(s, allyId, callerId, 'dragged_into_wars', -10 * Math.min(3, entry.calls - 1));
  }
  return entry;
}

/** Track ally War Contribution (battles + sieges) so gratitude and expectations are visible. */
export function recordAllyContribution(/** @type {RealmState} */ s, /** @type {string} */ allyId, /** @type {string} */ callerId, /** @type {number} */ points) {
  const map = (/** @type {any} */ (s).allyFatigue ??= {});
  const key = `${allyId}:${callerId}`;
  const entry = (map[key] ??= { calls: 0, contribution: 0, lastDay: s.day });
  entry.contribution += Math.max(0, points);
  return entry.contribution;
}
