// @ts-check
// THE REALM SIMULATION — MEN-AT-ARMS COUNTERS, NAMED KNIGHTS & DUELS (Daggerfall Ultimate):
// Rock-paper-scissors Men-at-Arms regiments (Pikemen > Heavy Cav > Archers > Pikemen, + Siege),
// Prowess-scaled named Knights who fight in battles, risk capture, and can be challenged to
// headless or First-Person 3D Duels. Pure & headless.
import maaJson from '../../../data/grand-strategy/maaAndKnights.json' with { type: 'json' };
import { mix } from '../cityEvents/cityEventLaw.js';
import { alive, dice, isPlayer } from './characters.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { remember } from './opinions.js';
import { heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

export const MAA_DATA = Object.freeze(maaJson);
export const MAA_DEFS = Object.freeze(Object.fromEntries(MAA_DATA.regiments.map((r) => [r.id, Object.freeze(r)])));
export const MAX_REGIMENTS = Number(MAA_DATA.maxRegiments ?? 5);
export const COUNTER_PENALTY = Number(MAA_DATA.counterPenalty ?? 0.45);
export const COUNTER_BONUS = Number(MAA_DATA.counterBonus ?? 0.35);

const KNIGHT_NAMES = Object.freeze([
  'Sir Alaric', 'Dame Lyra', 'Sir Gareth', 'Dame Isolde',
  'Sir Halvor', 'Dame Maren', 'Sir Cedric', 'Dame Orla',
  'Sir Joren', 'Dame Daria', 'Sir Kael', 'Dame Elowen',
]);

/** Ensures a ruler's Men-at-Arms regiments array exists on `s.maa`. */
export function ensureMaa(/** @type {RealmState} */ s, /** @type {string} */ ownerId) {
  s.maa ??= {};
  if (!Array.isArray(s.maa[ownerId])) s.maa[ownerId] = [];
  return s.maa[ownerId];
}

/** Recruits a Men-at-Arms regiment (`pikemen`|`heavy_cav`|`archers`|`siege`) for `ownerId`. Supports canonical `goldPort` for players. */
export function recruitMaa(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {string} */ kind, /** @type {Event[]|null} */ out = null, /** @type {{ payGold?: (n: number) => boolean }|null} */ goldPort = null) {
  const def = /** @type {any} */ (MAA_DEFS)[kind];
  if (!def) return { ok: false, reason: 'Unknown regiment type.' };
  const list = ensureMaa(s, ownerId);
  if (list.length >= MAX_REGIMENTS) return { ok: false, reason: `Maximum ${MAX_REGIMENTS} Men-at-Arms regiments reached.` };
  const char = !isPlayer(ownerId) ? s.chars[ownerId] : null;
  if (isPlayer(ownerId) && goldPort?.payGold) {
    if (!goldPort.payGold(def.hireCost)) return { ok: false, reason: `Need ${def.hireCost} gold.` };
  } else if (char) {
    if (char.gold < def.hireCost) return { ok: false, reason: `Need ${def.hireCost} gold.` };
    char.gold = Math.max(0, char.gold - def.hireCost);
  }
  const reg = { id: s.next++, kind: def.id, name: def.name, size: def.size, maxSize: def.size };
  list.push(reg);
  if (out) out.push({ t: 'maaRecruited', day: s.day, ownerId, kind: def.id, regimentId: reg.id, size: reg.size });
  return { ok: true, regiment: reg };
}

/** Disbands a Men-at-Arms regiment by ID. */
export function disbandMaa(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {number} */ regimentId) {
  const list = ensureMaa(s, ownerId);
  const before = list.length;
  s.maa[ownerId] = list.filter((r) => r.id !== regimentId);
  return s.maa[ownerId].length < before;
}

/**
 * Computes rock-paper-scissors Men-at-Arms counter multiplier for `attackerRegs` vs `defenderRegs`.
 * Pikemen counter Heavy Cav, Heavy Cav counters Archers, Archers counter Pikemen.
 */
export function computeCounterMultiplier(/** @type {Array<{ kind: string, size: number }>} */ attackerRegs, /** @type {Array<{ kind: string, size: number }>} */ defenderRegs) {
  if (!attackerRegs.length) return { damageMult: 1, siegeBonus: 0, counteredBy: /** @type {string[]} */ ([]), countersApplied: /** @type {string[]} */ ([]) };
  const defKinds = new Set(defenderRegs.filter((r) => r.size > 0).map((r) => r.kind));
  const atkKinds = new Set(attackerRegs.filter((r) => r.size > 0).map((r) => r.kind));
  /** @type {string[]} */
  const countersApplied = [];
  /** @type {string[]} */
  const counteredBy = [];
  let totalPower = 0;
  let adjustedPower = 0;
  let siegeBonus = 0;

  for (const reg of attackerRegs) {
    if (reg.size <= 0) continue;
    const def = /** @type {any} */ (MAA_DEFS)[reg.kind];
    if (!def) continue;
    const base = def.damage * (reg.size / Math.max(1, def.size));
    siegeBonus += (def.siege ?? 0) * (reg.size / Math.max(1, def.size));
    let mult = 1;
    // Does this regiment counter any enemy regiment?
    for (const c of def.counters ?? []) {
      if (defKinds.has(c)) {
        mult += COUNTER_BONUS;
        if (!countersApplied.includes(`${reg.kind}>${c}`)) countersApplied.push(`${reg.kind}>${c}`);
      }
    }
    // Is this regiment countered by any enemy regiment?
    for (const dk of defKinds) {
      const edef = /** @type {any} */ (MAA_DEFS)[dk];
      if ((edef?.counters ?? []).includes(reg.kind)) {
        mult *= (1 - COUNTER_PENALTY);
        if (!counteredBy.includes(`${dk}>${reg.kind}`)) counteredBy.push(`${dk}>${reg.kind}`);
      }
    }
    totalPower += base;
    adjustedPower += base * mult;
  }

  // Ensure atkKinds referenced cleanly (suppresses unused)
  if (!atkKinds.size || totalPower <= 0) return { damageMult: 1, siegeBonus, counteredBy, countersApplied };
  return {
    damageMult: Math.max(0.4, Math.min(1.85, Math.round((adjustedPower / totalPower) * 100) / 100)),
    siegeBonus: Math.round(siegeBonus),
    counteredBy,
    countersApplied,
  };
}

/** Effective maximum Knight cap for `ownerId` including Dynasty Warfare Legacy bonus. */
export function maxKnightsFor(/** @type {RealmState} */ s, /** @type {string} */ ownerId) {
  const base = Number(MAA_DATA.knights?.maxPerRuler ?? 6);
  const char = !isPlayer(ownerId) ? s.chars[ownerId] : null;
  const houseId = char?.houseId ?? Object.values(s.houses ?? {}).find((h) => h.region === heldBy(s, ownerId)[0]?.region)?.id ?? null;
  const leg = houseId ? dynastyLegacyBonuses(s, houseId) : { maxKnights: 0 };
  return base + (leg.maxKnights ?? 0);
}

/** Ensures named Knights exist for `ownerId` (scaled by Prowess and Dynasty knight cap). */
export function ensureKnights(/** @type {RealmState} */ s, /** @type {string} */ ownerId) {
  s.knights ??= {};
  const cap = maxKnightsFor(s, ownerId);
  if (!Array.isArray(s.knights[ownerId]) || !s.knights[ownerId].length) {
    const seed = mix(s.seed, ownerId.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    const list = [];
    const initial = Math.min(cap, 4);
    for (let i = 0; i < initial; i++) {
      const kSeed = mix(seed, 0x700 + i);
      list.push({
        id: `kn:${ownerId}:${i + 1}`,
        name: KNIGHT_NAMES[kSeed % KNIGHT_NAMES.length],
        prowess: 10 + (kSeed % 15),
        kills: 0,
        capturedBy: /** @type {string|null} */ (null),
        alive: true,
      });
    }
    s.knights[ownerId] = list;
  }
  return s.knights[ownerId];
}

/** Effective Prowess of a knight including Lifestyle and Dynasty Legacy bonuses. */
export function knightProwess(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {{ prowess: number }} */ knight) {
  const lf = lifestyleModifiers(s, ownerId);
  const char = !isPlayer(ownerId) ? s.chars[ownerId] : null;
  const houseId = char?.houseId ?? Object.values(s.houses ?? {}).find((h) => h.region === heldBy(s, ownerId)[0]?.region)?.id ?? null;
  const leg = houseId ? dynastyLegacyBonuses(s, houseId) : { knightProwess: 0 };
  return Math.max(1, Math.round(knight.prowess + lf.knightProwess + leg.knightProwess));
}

/** Resolves Men-at-Arms counter impact, Knight kills, and possible Knight capture during a battle. */
export function resolveBattleMaaAndKnights(
  /** @type {RealmState} */ s,
  /** @type {string} */ winnerId,
  /** @type {string} */ loserId,
  /** @type {number} */ region,
  /** @type {Event[]|null} */ out = null,
) {
  const wRegs = ensureMaa(s, winnerId);
  const lRegs = ensureMaa(s, loserId);
  const counter = computeCounterMultiplier(wRegs, lRegs);
  const wKnights = ensureKnights(s, winnerId).filter((k) => k.alive && !k.capturedBy);
  const lKnights = ensureKnights(s, loserId).filter((k) => k.alive && !k.capturedBy);

  let knightKills = 0;
  for (const k of wKnights) {
    const p = knightProwess(s, winnerId, k);
    const kills = Math.max(1, Math.round(p * 0.4));
    k.kills += kills;
    knightKills += kills;
  }

  let capturedKnight = null;
  const baseCap = Number(MAA_DATA.knights?.baseCaptureChancePct ?? 18);
  const wHouse = (!isPlayer(winnerId) ? s.chars[winnerId]?.houseId : null) ?? Object.values(s.houses ?? {}).find((h) => h.region === region)?.id ?? null;
  const capBonus = wHouse ? (dynastyLegacyBonuses(s, wHouse).captureBonusPct ?? 0) : 0;
  if (lKnights.length && dice(s, s.day + region, 0xcab, 100) < baseCap + 12 + capBonus) {
    const pick = lKnights[dice(s, s.day, 0xcac, lKnights.length)];
    pick.capturedBy = winnerId;
    capturedKnight = pick;
    s.prisoners ??= [];
    s.prisoners.push({ charId: pick.id, captorId: winnerId, since: s.day, region, ransom: 45 + pick.prowess * 4, name: pick.name, isKnight: true });
    if (out) out.push({ t: 'knightCaptured', day: s.day, region, knightId: pick.id, knightName: pick.name, captorId: winnerId, ownerId: loserId });
  }

  if (out && (counter.countersApplied.length || knightKills > 0)) {
    out.push({ t: 'maaBattleImpact', day: s.day, region, winnerId, loserId, damageMult: counter.damageMult, countersApplied: counter.countersApplied, knightKills });
  }
  return { counter, knightKills, capturedKnight };
}

/**
 * Challenges a Knight (or noble) to a Duel.
 * Supports both instant headless resolution (`headless: true`) and First-Person 3D Duel handoff (`applyFirstPersonDuelResult`).
 */
export function challengeKnightDuel(
  /** @type {RealmState} */ s,
  /** @type {string} */ challengerId,
  /** @type {string} */ targetOwnerId,
  /** @type {string} */ knightId,
  /** @type {{ challengerProwess?: number, headless?: boolean, region?: number }} */ opts = {},
  /** @type {Event[]|null} */ out = null,
) {
  const targetKnights = ensureKnights(s, targetOwnerId);
  const knight = targetKnights.find((k) => k.id === knightId && k.alive);
  if (!knight) return { ok: false, reason: 'Knight not available for a duel.' };
  const myProwess = (opts.challengerProwess ?? 16) + lifestyleModifiers(s, challengerId).knightProwess;
  const foeProwess = knightProwess(s, targetOwnerId, knight);
  const region = opts.region ?? heldBy(s, challengerId)[0]?.region ?? -1;

  if (!opts.headless) {
    // Queue a 3D first-person duel encounter for the host
    s.pendingDuel = { challengerId, targetOwnerId, knightId: knight.id, knightName: knight.name, knightProwess: foeProwess, region, day: s.day };
    if (out) out.push({ t: 'duelChallenged', day: s.day, region, challengerId, knightId: knight.id, knightName: knight.name, foeProwess });
    return { ok: true, mode: '3d', duel: s.pendingDuel };
  }

  const roll = dice(s, s.day + knight.prowess, 0xd0e, 100);
  const winOdds = Math.max(15, Math.min(90, 50 + (myProwess - foeProwess) * 3));
  const won = roll < winOdds;
  return applyFirstPersonDuelResult(s, { challengerId, targetOwnerId, knightId: knight.id, victory: won, region }, out);
}

/** Applies the result of a First-Person 3D (or headless) Knight Duel back into RealmState. */
export function applyFirstPersonDuelResult(
  /** @type {RealmState} */ s,
  /** @type {{ challengerId: string, targetOwnerId: string, knightId: string, victory: boolean, region?: number }} */ res,
  /** @type {Event[]|null} */ out = null,
) {
  const knight = ensureKnights(s, res.targetOwnerId).find((k) => k.id === res.knightId);
  const region = res.region ?? s.pendingDuel?.region ?? -1;
  delete s.pendingDuel;
  if (!knight) return { ok: false, victory: false, reason: 'Duel opponent not found.' };

  if (res.victory) {
    knight.capturedBy = res.challengerId;
    s.prisoners ??= [];
    if (!s.prisoners.some((p) => p.charId === knight.id)) {
      s.prisoners.push({ charId: knight.id, captorId: res.challengerId, since: s.day, region, ransom: 60 + knight.prowess * 5, name: knight.name, isKnight: true });
    }
    const house = Object.values(s.houses ?? {}).find((h) => h.region === region);
    if (house) house.prestige += 75;
    if (!isPlayer(res.targetOwnerId) && alive(s.chars[res.targetOwnerId])) {
      remember(s, res.targetOwnerId, res.challengerId, 'duel_defeat', -10);
    }
  } else {
    knight.kills += 1;
  }

  if (out) {
    out.push({
      t: 'duelResolved',
      day: s.day,
      region,
      challengerId: res.challengerId,
      knightId: knight.id,
      knightName: knight.name,
      victory: !!res.victory,
    });
  }
  return { ok: true, victory: !!res.victory, knight };
}
