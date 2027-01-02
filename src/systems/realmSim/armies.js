// @ts-check
// THE REALM SIMULATION — STRATEGIC FIELD ARMIES, SIEGES, BATTLES & PRISONERS (Daggerfall Ultimate):
// Headless army raising (Levies & Mercenary Companies), monthly upkeep, supply/attrition,
// Iliac Bay node pathfinding, daily field battle & siege ticks driving War Score and draining
// Regional Control, noble capture & ransom, and First-Person 3D Skirmish outcome integration.
// Pure & deterministic: zero DOM, zero window, zero Math.random.
import { alive, dice, isPlayer } from './characters.js';
import { controlModifiers, shiftControl } from './control.js';
import { councilBonuses } from './council.js';
import { cultureOfRegion, holdingModifiers, innovationModifiers } from './domain.js';
import { dynastyLegacyBonuses } from './legacies.js';
import { lifestyleModifiers } from './lifestyles.js';
import { MAA_DEFS, computeCounterMultiplier, resolveBattleMaaAndKnights } from './maaKnights.js';
import { remember } from './opinions.js';
import { dId, heldBy, primary } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Army} Army @typedef {import('./types.d.ts').Siege} Siege @typedef {import('./types.d.ts').Prisoner} Prisoner */

export const MARCH_DAYS_PER_HOP = 5;
export const MAX_ARMIES_PER_OWNER = 3;
export const MAX_TOTAL_ARMIES = 32;
export const MAX_PRISONERS = 24;

export const MERCENARY_COMPANIES = Object.freeze({
  iron_band: Object.freeze({ id: 'iron_band', name: 'The Iron Band', men: 320, hireCost: 240, upkeep: 28, martialBonus: 3 }),
  redguard_corsairs: Object.freeze({ id: 'redguard_corsairs', name: 'Abecean Corsairs', men: 420, hireCost: 340, upkeep: 38, martialBonus: 4 }),
  breton_free_lances: Object.freeze({ id: 'breton_free_lances', name: 'High Rock Free Lances', men: 380, hireCost: 300, upkeep: 34, martialBonus: 4 }),
  orsinium_breakers: Object.freeze({ id: 'orsinium_breakers', name: 'Wrothgar Siegebreakers', men: 500, hireCost: 420, upkeep: 46, martialBonus: 5 }),
});

/** Ensures army/siege/prisoner arrays exist on state. */
export function ensureMilitary(/** @type {RealmState} */ s) {
  if (!Array.isArray(s.armies)) s.armies = [];
  if (!Array.isArray(s.sieges)) s.sieges = [];
  if (!Array.isArray(s.prisoners)) s.prisoners = [];
  return { armies: s.armies, sieges: s.sieges, prisoners: s.prisoners };
}

/** Computes shortest region-node path from `from` to `to` using BFS on `beside`. */
export function findRegionPath(/** @type {number} */ from, /** @type {number} */ to, /** @type {Record<number, number[]>} */ beside) {
  if (from === to) return [from];
  const visited = new Set([from]);
  /** @type {number[][]} */
  const queue = [[from]];
  while (queue.length) {
    const path = /** @type {number[]} */ (queue.shift());
    const curr = path[path.length - 1];
    for (const next of beside?.[curr] ?? []) {
      if (next === to) return [...path, next];
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return [from, to]; // direct naval/overland fallback across Iliac Bay
}

/** Finds an active war between two character/player owners. */
function warBetweenOwners(/** @type {RealmState} */ s, /** @type {string} */ ownerA, /** @type {string} */ ownerB) {
  if (ownerA === ownerB) return null;
  for (const w of s.wars) {
    const hA = s.titles[w.a]?.holder;
    const hB = s.titles[w.b]?.holder;
    const sideA = [hA, ...(w.alliesA ?? [])];
    const sideB = [hB, ...(w.alliesB ?? [])];
    if ((sideA.includes(ownerA) && sideB.includes(ownerB)) || (sideA.includes(ownerB) && sideB.includes(ownerA))) {
      return w;
    }
  }
  return null;
}

/** Raises a regional Levy army for `ownerId` at `region`. */
export function raiseLevy(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {number} */ region, menCount = 260, /** @type {Event[]|null} */ out = null) {
  const { armies } = ensureMilitary(s);
  if (armies.length >= MAX_TOTAL_ARMIES) return null;
  const owned = armies.filter((a) => a.owner === ownerId);
  if (owned.length >= MAX_ARMIES_PER_OWNER) return null;
  const hMods = holdingModifiers(s, region);
  const cMods = controlModifiers(s, region);
  const iMods = innovationModifiers(s, cultureOfRegion(region));
  const lfMods = lifestyleModifiers(s, ownerId);
  const houseId = (!isPlayer(ownerId) ? s.chars[ownerId]?.houseId : null) ?? Object.values(s.houses ?? {}).find((h) => h.region === region)?.id ?? null;
  const legMods = houseId ? dynastyLegacyBonuses(s, houseId) : { levyMult: 1 };
  const scaledMen = menCount * hMods.levyMult * iMods.levyMult * lfMods.levyMult * legMods.levyMult * (0.65 + 0.35 * (cMods.control / 100));
  const men = Math.max(50, Math.min(2500, Math.round(scaledMen)));
  const upkeep = Math.max(4, Math.round(men * 0.06));
  const army = /** @type {Army} */ ({
    id: s.next++,
    owner: ownerId,
    kind: 'levy',
    name: `Levies of Region ${region}`,
    region,
    men,
    maxMen: men,
    morale: 100,
    supply: 100,
    upkeep,
    martialBonus: 0,
    path: [],
    marchProgress: 0,
  });
  armies.push(army);
  if (out) out.push({ t: 'armyRaised', day: s.day, region, armyId: army.id, owner: ownerId, kind: 'levy', men });
  return army;
}

/** Hires a Mercenary Company for `ownerId` at `region`. */
export function hireMercenaries(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {number} */ region, /** @type {keyof typeof MERCENARY_COMPANIES} */ companyId = 'iron_band', /** @type {Event[]|null} */ out = null) {
  const { armies } = ensureMilitary(s);
  const spec = MERCENARY_COMPANIES[companyId] ?? MERCENARY_COMPANIES.iron_band;
  if (armies.length >= MAX_TOTAL_ARMIES) return null;
  const owned = armies.filter((a) => a.owner === ownerId);
  if (owned.length >= MAX_ARMIES_PER_OWNER) return null;
  const char = !isPlayer(ownerId) ? s.chars[ownerId] : null;
  const mercMult = innovationModifiers(s, cultureOfRegion(region)).mercCostMult;
  const effHireCost = Math.max(40, Math.round(spec.hireCost * mercMult));
  const effUpkeep = Math.max(6, Math.round(spec.upkeep * mercMult));
  if (char && char.gold < effHireCost) return null;
  if (char) char.gold = Math.max(0, char.gold - effHireCost);
  const army = /** @type {Army} */ ({
    id: s.next++,
    owner: ownerId,
    kind: 'mercenary',
    companyId: spec.id,
    name: spec.name,
    region,
    men: spec.men,
    maxMen: spec.men,
    morale: 100,
    supply: 100,
    upkeep: effUpkeep,
    martialBonus: spec.martialBonus,
    path: [],
    marchProgress: 0,
  });
  armies.push(army);
  if (out) out.push({ t: 'armyRaised', day: s.day, region, armyId: army.id, owner: ownerId, kind: 'mercenary', men: spec.men, company: spec.id });
  return army;
}

/** Disbands an army by ID. */
export function disbandArmy(/** @type {RealmState} */ s, /** @type {number} */ armyId, /** @type {Event[]|null} */ out = null) {
  const { armies, sieges } = ensureMilitary(s);
  const idx = armies.findIndex((a) => a.id === armyId);
  if (idx < 0) return false;
  const [removed] = armies.splice(idx, 1);
  s.sieges = sieges.filter((sg) => sg.armyId !== armyId);
  if (out) out.push({ t: 'armyDisbanded', day: s.day, region: removed.region, armyId, owner: removed.owner });
  return true;
}

/** Orders an army to march to `targetRegion` along Iliac Bay nodes. */
export function marchArmy(/** @type {RealmState} */ s, /** @type {number} */ armyId, /** @type {number} */ targetRegion, /** @type {Record<number, number[]>} */ beside = {}, /** @type {Event[]|null} */ out = null) {
  const { armies } = ensureMilitary(s);
  const army = armies.find((a) => a.id === armyId);
  if (!army) return false;
  const path = findRegionPath(army.region, targetRegion, beside);
  army.path = path.slice(1);
  army.marchProgress = 0;
  // Moving breaks any active siege this army was running
  if (s.sieges) s.sieges = s.sieges.filter((sg) => sg.armyId !== army.id);
  if (out) out.push({ t: 'armyMarched', day: s.day, region: army.region, armyId: army.id, to: targetRegion, hops: army.path.length });
  return true;
}

/** Captures a noble character as a prisoner of `captorId`. */
export function captureNoble(/** @type {RealmState} */ s, /** @type {string} */ prisonerId, /** @type {string} */ captorId, /** @type {number} */ region, /** @type {Event[]|null} */ out = null) {
  const { prisoners } = ensureMilitary(s);
  if (prisoners.length >= MAX_PRISONERS) return null;
  if (isPlayer(prisonerId) || !alive(s.chars[prisonerId])) return null;
  if (prisoners.some((p) => p.charId === prisonerId)) return null;
  const top = primary(s, prisonerId);
  const ransom = top?.tier === 'kingdom' ? 500 : top?.tier === 'duchy' ? 300 : 150;
  const entry = /** @type {Prisoner} */ ({ charId: prisonerId, captorId, since: s.day, region, ransom });
  prisoners.push(entry);
  if (out) out.push({ t: 'nobleCaptured', day: s.day, region, prisoner: prisonerId, captor: captorId, ransom });
  return entry;
}

/** Ransoms a captured noble back to freedom, transferring gold and improving opinion. */
export function ransomPrisoner(/** @type {RealmState} */ s, /** @type {string} */ prisonerId, /** @type {Event[]|null} */ out = null) {
  const { prisoners } = ensureMilitary(s);
  const idx = prisoners.findIndex((p) => p.charId === prisonerId);
  if (idx < 0) return false;
  const p = prisoners[idx];
  const captive = s.chars[p.charId];
  const captor = !isPlayer(p.captorId) ? s.chars[p.captorId] : null;
  if (captive && captive.gold < p.ransom) return false;
  if (captive) captive.gold = Math.max(0, captive.gold - p.ransom);
  if (captor) captor.gold = Math.min(20000, captor.gold + p.ransom);
  prisoners.splice(idx, 1);
  if (captive) remember(s, captive.id, p.captorId, 'ransomed', 10, 360);
  if (out) out.push({ t: 'nobleRansomed', day: s.day, region: p.region, prisoner: p.charId, captor: p.captorId, ransom: p.ransom });
  return true;
}

/** Daily tick for field armies: movement, supply/attrition, opposing-army battles, and holding sieges. */
export function dailyArmiesAndSieges(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Event[]} */ out) {
  const { armies, sieges, prisoners } = ensureMilitary(s);

  // Prune dead prisoners or dead captors (preserve captured knights who are not in s.chars)
  s.prisoners = prisoners.filter((p) => (p.isKnight || alive(s.chars[p.charId])) && (isPlayer(p.captorId) || alive(s.chars[p.captorId])));

  // 1. Movement & Supply/Attrition
  for (const a of armies) {
    if (a.men <= 0) continue;
    const holder = s.titles[dId(a.region)]?.holder;
    const friendly = holder === a.owner || !warBetweenOwners(s, a.owner, holder ?? '');
    if (friendly) {
      a.supply = Math.min(100, a.supply + 8);
      a.morale = Math.min(100, a.morale + 3);
    } else {
      a.supply = Math.max(0, a.supply - 4);
      if (a.supply < 20) {
        const loss = Math.max(2, Math.round(a.men * 0.02));
        a.men = Math.max(0, a.men - loss);
        a.morale = Math.max(15, a.morale - 2);
      }
    }
    if (a.path && a.path.length > 0) {
      a.marchProgress = (a.marchProgress ?? 0) + 1;
      if (a.marchProgress >= MARCH_DAYS_PER_HOP) {
        a.region = /** @type {number} */ (a.path.shift());
        a.marchProgress = 0;
        out.push({ t: 'armyArrived', day: s.day, region: a.region, armyId: a.id, owner: a.owner });
      }
    }
  }

  // 2. Opposing Armies Field Battles (same region + active war)
  const foughtRegions = new Set();
  for (let i = 0; i < armies.length; i++) {
    const a = armies[i];
    if (a.men <= 0) continue;
    for (let j = i + 1; j < armies.length; j++) {
      const b = armies[j];
      if (b.men <= 0 || a.region !== b.region) continue;
      const w = warBetweenOwners(s, a.owner, b.owner);
      if (!w) continue;
      foughtRegions.add(a.region);
      const mA = (!isPlayer(a.owner) ? (s.chars[a.owner]?.skills.martial ?? 8) : 12) + (a.martialBonus ?? 0);
      const mB = (!isPlayer(b.owner) ? (s.chars[b.owner]?.skills.martial ?? 8) : 12) + (b.martialBonus ?? 0);
      const regsA = s.maa?.[a.owner] ?? [];
      const regsB = s.maa?.[b.owner] ?? [];
      const ctrA = computeCounterMultiplier(regsA, regsB);
      const ctrB = computeCounterMultiplier(regsB, regsA);
      const houseA = (!isPlayer(a.owner) ? s.chars[a.owner]?.houseId : null) ?? Object.values(s.houses ?? {}).find((h) => h.region === a.region)?.id ?? null;
      const houseB = (!isPlayer(b.owner) ? s.chars[b.owner]?.houseId : null) ?? Object.values(s.houses ?? {}).find((h) => h.region === b.region)?.id ?? null;
      const maaMultA = ctrA.damageMult * lifestyleModifiers(s, a.owner).maaDamageMult * (houseA ? dynastyLegacyBonuses(s, houseA).maaDamageMult : 1);
      const maaMultB = ctrB.damageMult * lifestyleModifiers(s, b.owner).maaDamageMult * (houseB ? dynastyLegacyBonuses(s, houseB).maaDamageMult : 1);
      const pA = a.men * (0.5 + a.morale / 200) * (1 + mA * 0.03) * maaMultA;
      const pB = b.men * (0.5 + b.morale / 200) * (1 + mB * 0.03) * maaMultB;
      const lossA = Math.max(4, Math.round(a.men * 0.08 * (pB / Math.max(1, pA))));
      const lossB = Math.max(4, Math.round(b.men * 0.08 * (pA / Math.max(1, pB))));
      a.men = Math.max(0, a.men - lossA);
      b.men = Math.max(0, b.men - lossB);
      a.morale = Math.max(0, a.morale - Math.round(lossA / Math.max(10, a.maxMen) * 40));
      b.morale = Math.max(0, b.morale - Math.round(lossB / Math.max(10, b.maxMen) * 40));

      const aIsAttacker = s.titles[w.a]?.holder === a.owner || (w.alliesA ?? []).includes(a.owner);
      const swing = pA >= pB ? 6 : -6;
      w.score = Math.max(-100, Math.min(100, (w.score ?? 0) + (aIsAttacker ? swing : -swing)));
      w.battles = (w.battles ?? 0) + 1;

      if (a.men === 0 || a.morale <= 10 || b.men === 0 || b.morale <= 10) {
        const winner = pA >= pB ? a : b;
        const loser = pA >= pB ? b : a;
        const majorSwing = (pA >= pB ? 18 : -18) * (aIsAttacker ? 1 : -1);
        w.score = Math.max(-100, Math.min(100, (w.score ?? 0) + majorSwing));
        resolveBattleMaaAndKnights(s, winner.owner, loser.owner, a.region, out);
        out.push({ t: 'fieldBattleOver', day: s.day, region: a.region, winner: winner.owner, loser: loser.owner, warA: w.a, warB: w.b });
        // 25% deterministic chance to capture losing commander if noble
        if (!isPlayer(loser.owner) && dice(s, winner.id + loser.id, 0xca9, 4) === 0) {
          captureNoble(s, loser.owner, winner.owner, a.region, out);
        }
        loser.men = 0;
      }
    }
  }

  // 3. Holding Sieges (army camped in enemy region with no opposing battle)
  for (const a of armies) {
    if (a.men <= 0 || (a.path && a.path.length > 0) || foughtRegions.has(a.region)) continue;
    const holder = s.titles[dId(a.region)]?.holder;
    if (!holder || holder === a.owner) continue;
    const w = warBetweenOwners(s, a.owner, holder);
    if (!w) continue;
    let sg = sieges.find((x) => x.armyId === a.id && x.region === a.region);
    if (!sg) {
      sg = { id: s.next++, armyId: a.id, attacker: a.owner, defender: holder, region: a.region, progress: 0, since: s.day, garrison: 150 };
      sieges.push(sg);
      out.push({ t: 'siegeStarted', day: s.day, region: a.region, attacker: a.owner, defender: holder });
    }
    const fort = holdingModifiers(s, a.region).fortLevel;
    const siegeTech = 1 + innovationModifiers(s, cultureOfRegion(a.region)).siegeBonus;
    const siegeMaa = computeCounterMultiplier(s.maa?.[a.owner] ?? [], []).siegeBonus;
    const rate = Math.max(4, Math.min(28, Math.round((7 + siegeMaa * 0.2 + (a.men / Math.max(100, sg.garrison)) * 4) * siegeTech / (1 + (fort - 1) * 0.12))));
    sg.progress = Math.min(100, sg.progress + rate);
    shiftControl(s, a.region, -1, null);
    if (sg.progress >= 100) {
      const aIsAttacker = s.titles[w.a]?.holder === a.owner || (w.alliesA ?? []).includes(a.owner);
      w.score = Math.max(-100, Math.min(100, (w.score ?? 0) + (aIsAttacker ? 28 : -28)));
      w.sieges = (w.sieges ?? 0) + 1;
      shiftControl(s, a.region, -15, out);
      if (!isPlayer(holder) && dice(s, sg.id, 0x51e, 3) === 0) {
        captureNoble(s, holder, a.owner, a.region, out);
      }
      out.push({ t: 'siegeWon', day: s.day, region: a.region, attacker: a.owner, defender: holder });
      s.sieges = s.sieges.filter((x) => x.id !== sg.id);
    }
  }

  // Prune dead armies & orphaned sieges
  s.armies = armies.filter((a) => a.men > 0);
  const liveIds = new Set(s.armies.map((a) => a.id));
  s.sieges = (s.sieges ?? []).filter((sg) => liveIds.has(sg.armyId));
}

/** Monthly upkeep deduction, AI war mobilization, and automatic AI prisoner ransoms. */
export function monthlyArmies(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Event[]} */ out) {
  const { armies, prisoners } = ensureMilitary(s);
  for (const a of [...armies]) {
    if (isPlayer(a.owner)) continue;
    const c = s.chars[a.owner];
    if (!c || !alive(c)) { disbandArmy(s, a.id, out); continue; }
    if (c.gold >= a.upkeep) {
      c.gold -= a.upkeep;
    } else {
      c.gold = 0;
      if (a.kind === 'mercenary') {
        disbandArmy(s, a.id, out);
      } else {
        a.morale = Math.max(10, a.morale - 25);
        a.men = Math.max(0, Math.round(a.men * 0.85));
      }
    }
    // Disband idle AI levies when at peace
    const atWar = s.wars.some((w) => s.titles[w.a]?.holder === a.owner || s.titles[w.b]?.holder === a.owner || (w.alliesA ?? []).includes(a.owner) || (w.alliesB ?? []).includes(a.owner));
    if (!atWar && a.kind === 'levy') disbandArmy(s, a.id, out);
  }

  // Monthly Men-at-Arms regiment upkeep for AI rulers
  for (const [ownerId, regs] of Object.entries(s.maa ?? {})) {
    if (!Array.isArray(regs) || !regs.length || isPlayer(ownerId)) continue;
    const c = s.chars[ownerId];
    if (!c || !alive(c)) { delete s.maa[ownerId]; continue; }
    let upkeep = 0;
    for (const r of regs) upkeep += Number(/** @type {any} */ (MAA_DEFS)[r.kind]?.upkeep ?? 10);
    if (c.gold >= upkeep) {
      c.gold -= upkeep;
    } else {
      c.gold = 0;
      regs.pop();
    }
  }

  // AI raises a levy and marches on war targets
  for (const w of s.wars) {
    const tA = s.titles[w.a], tB = s.titles[w.b];
    if (!tA?.holder || !tB?.holder) continue;
    const sides = /** @type {Array<[string, number, number]>} */ ([[tA.holder, tA.region, tB.region], [tB.holder, tB.region, tA.region]]);
    for (const [owner, homeR, enemyR] of sides) {
      if (isPlayer(owner) || !alive(s.chars[owner])) continue;
      let army = s.armies.find((a) => a.owner === owner);
      if (!army && s.chars[owner].gold >= 60) {
        const levyMult = councilBonuses(s, owner).marshalLevyMult;
        army = raiseLevy(s, owner, homeR, Math.round(240 * levyMult), out);
      }
      if (army && army.region !== enemyR && (!army.path || army.path.length === 0)) {
        marchArmy(s, army.id, enemyR, snap.beside ?? {}, out);
      }
    }
  }

  // Auto-ransom AI prisoners if affordable
  for (const p of [...prisoners]) {
    if (!isPlayer(p.charId) && !isPlayer(p.captorId) && (s.chars[p.charId]?.gold ?? 0) >= p.ransom) {
      ransomPrisoner(s, p.charId, out);
    }
  }
}

/** Returns any active strategic battle or siege in `region` for the First-Person Skirmish Bridge. */
export function activeSkirmishAt(/** @type {RealmState|null|undefined} */ s, /** @type {number} */ region) {
  if (!s || !Number.isInteger(region) || region < 0) return null;
  const armiesHere = (s.armies ?? []).filter((a) => a.region === region && a.men > 0);
  for (let i = 0; i < armiesHere.length; i++) {
    for (let j = i + 1; j < armiesHere.length; j++) {
      const w = warBetweenOwners(s, armiesHere[i].owner, armiesHere[j].owner);
      if (w) {
        return {
          kind: /** @type {const} */ ('battle'),
          region,
          war: w,
          attacker: armiesHere[i],
          defender: armiesHere[j],
          totalMen: armiesHere[i].men + armiesHere[j].men,
        };
      }
    }
  }
  const siege = (s.sieges ?? []).find((sg) => sg.region === region);
  if (siege) {
    const army = armiesHere.find((a) => a.id === siege.armyId) ?? null;
    const w = warBetweenOwners(s, siege.attacker, siege.defender);
    return {
      kind: /** @type {const} */ ('siege'),
      region,
      war: w,
      siege,
      attacker: army,
      defender: null,
      totalMen: (army?.men ?? 200) + siege.garrison,
    };
  }
  return null;
}

/**
 * Applies the outcome of a First-Person 3D Skirmish/Siege encounter back to the strategic simulation,
 * swinging War Score decisively and granting House Prestige + Dread.
 */
export function applyFirstPersonBattleResult(
  /** @type {RealmState} */ s,
  /** @type {number} */ region,
  /** @type {{ victory: boolean, kills?: number, side?: 'attacker'|'defender', playerId?: string }} */ result,
  /** @type {Event[]|null} */ out = null,
) {
  const sk = activeSkirmishAt(s, region);
  if (!sk) return { ok: false, warScoreDelta: 0, prestigeGain: 0, dreadGain: 0 };
  const side = result.side ?? 'attacker';
  const won = !!result.victory;
  const kills = Math.max(0, Math.round(result.kills ?? 0));
  const rawDelta = won ? Math.min(45, 25 + kills * 2) : -Math.min(30, 15 + kills);
  const warScoreDelta = side === 'attacker' ? rawDelta : -rawDelta;

  if (sk.war) {
    sk.war.score = Math.max(-100, Math.min(100, (sk.war.score ?? 0) + warScoreDelta));
    sk.war.battles = (sk.war.battles ?? 0) + 1;
  }
  if (sk.kind === 'battle' && sk.attacker && sk.defender) {
    const target = (side === 'attacker') === won ? sk.defender : sk.attacker;
    target.men = Math.max(0, Math.round(target.men * (won ? 0.35 : 0.7)));
    target.morale = Math.max(0, target.morale - (won ? 45 : 20));
  } else if (sk.kind === 'siege' && sk.siege) {
    if (side === 'attacker' && won) {
      sk.siege.progress = 100;
      shiftControl(s, region, -12, out);
    } else if (side === 'defender' && won) {
      if (sk.attacker) sk.attacker.men = Math.max(0, Math.round(sk.attacker.men * 0.4));
      s.sieges = (s.sieges ?? []).filter((x) => x.id !== sk.siege.id);
      shiftControl(s, region, 10, out);
    }
  }

  const prestigeGain = won ? 100 + kills * 10 : 15;
  const dreadGain = won ? Math.min(20, 8 + Math.floor(kills / 2)) : 0;
  // Credit house prestige to player's held house or regional house
  const playerId = result.playerId ?? 'P:0';
  const held = heldBy(s, playerId)[0];
  const regHouse = Object.values(s.houses ?? {}).find((h) => h.region === (held?.region ?? region));
  if (regHouse) regHouse.prestige += prestigeGain;

  if (out) {
    out.push({
      t: 'firstPersonBattleResolved',
      day: s.day,
      region,
      kind: sk.kind,
      victory: won,
      warScoreDelta,
      prestigeGain,
      dreadGain,
    });
  }
  return { ok: true, warScoreDelta, prestigeGain, dreadGain };
}
