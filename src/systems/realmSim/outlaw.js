// @ts-check
// THE REALM SIMULATION — LAWLESS / OUTLAW CAMP GAMEPLAY PATH (Daggerfall Ultimate):
// 1) Going Lawless (start landless, renounce feudal titles, or exiled via high Tyranny/Bounty)
// 2) Mobile Hidden Camp (relocate across any of Tamriel's 71 regions + 6 upgrades)
// 3) Raiding Trade Routes & Low-Control Provinces + Underworld Contracts (Thieves Guild / DB / Rival Rulers)
// 4) Per-Kingdom Bounty, Infamy, AI Bounty Hunter Manhunts & 3D Guard Hostility (Disguise/Bribe)
// 5) Outlaw Endgame: Seize a weak holding to found a Bandit Realm, or negotiate a Royal Pardon
// Pure & headless: zero DOM, zero window, zero Math.random.
import outlawJson from '../../../data/grand-strategy/outlaw.json' with { type: 'json' };
import { ensureMilitary } from './armies.js';
import { alive, dice, isPlayer } from './characters.js';
import { tyrannyOf } from './contracts.js';
import { shiftControl } from './control.js';
import { remember } from './opinions.js';
import { pass } from './state.js';
import { dId, heldBy, index } from './titles.js';
import { ensureTrade } from './trade.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

export const OUTLAW_DATA = Object.freeze(outlawJson);
export const OUTLAW_UPGRADES = Object.freeze(Object.fromEntries(OUTLAW_DATA.upgrades.map((u) => [u.id, Object.freeze(u)])));
export const OUTLAW_CONTRACTS = Object.freeze(Object.fromEntries(OUTLAW_DATA.contracts.map((c) => [c.id, Object.freeze(c)])));

/** Returns `actorId`'s Outlaw Camp state if lawless, else null. */
export function outlawOf(/** @type {RealmState} */ s, /** @type {string} */ actorId) {
  return s.outlaws?.[actorId] ?? null;
}

/** Computes passive modifiers from all built Hidden Camp upgrades. */
export function outlawCampModifiers(/** @type {RealmState} */ s, /** @type {string} */ actorId) {
  const oc = outlawOf(s, actorId);
  const out = { lootMult: 1, stealth: 0, maaMult: 1, prowess: 0, infamyMult: 1, costMult: 1 };
  if (!oc) return out;
  for (const [uid, lvl] of Object.entries(oc.upgrades ?? {})) {
    const def = /** @type {any} */ (OUTLAW_UPGRADES)[uid];
    if (!def || !lvl) continue;
    const m = def.mods ?? {};
    if (m.lootMult) out.lootMult += m.lootMult * lvl;
    if (m.stealth) out.stealth += m.stealth * lvl;
    if (m.maaMult) out.maaMult += m.maaMult * lvl;
    if (m.prowess) out.prowess += m.prowess * lvl;
    if (m.infamyReduction) out.infamyMult = Math.max(0.35, out.infamyMult - m.infamyReduction * lvl);
    if (m.costReduction) out.costMult = Math.max(0.5, out.costMult - m.costReduction * lvl);
  }
  return out;
}

/**
 * 1) Going Lawless: start as a Landless Outlaw, renounce feudal titles, or get exiled via Tyranny/Bounty.
 * Converts the actor into a mobile Outlaw Band with a Hidden Camp.
 */
export function goLawless(
  /** @type {RealmState} */ s,
  /** @type {string} */ actorId,
  /** @type {{ reason?: 'landless'|'renounce'|'exiled'|'bandit_camp', region?: number, campName?: string }} */ opts = {},
  /** @type {Event[]|null} */ out = null,
) {
  const reason = opts.reason ?? 'renounce';
  const held = heldBy(s, actorId);
  const region = opts.region ?? held[0]?.region ?? 17;

  // Renounce / strip any held feudal titles when going lawless
  let renouncedCount = 0;
  for (const title of held) {
    const fallback = Object.values(s.chars).find((c) => alive(c) && c.id !== actorId && c.region === title.region);
    if (fallback) {
      pass(s, title, fallback.id, out);
      renouncedCount += 1;
    }
  }
  if (renouncedCount > 0) index(s);

  s.outlaws ??= {};
  const existing = s.outlaws[actorId];
  const camp = existing ?? {
    actorId,
    active: true,
    campName: opts.campName || `Outlaw Camp (Region ${region})`,
    region,
    gold: 160,
    upgrades: /** @type {Record<string, number>} */ ({}),
    bountyByRegion: /** @type {Record<number, number>} */ ({}),
    infamyByRegion: /** @type {Record<number, number>} */ ({}),
    disguiseUntil: /** @type {Record<number, number>} */ ({}),
    bribedUntil: /** @type {Record<number, number>} */ ({}),
    completedContracts: 0,
    raidsCount: 0,
    foundedDay: s.day,
    reason,
  };
  camp.active = true;
  camp.region = region;
  if (opts.campName) camp.campName = opts.campName;
  s.outlaws[actorId] = camp;

  if (out) out.push({ t: 'wentLawless', day: s.day, region, actorId, reason, renouncedCount });
  return { ok: true, camp, renouncedCount };
}

/** Checks whether high Tyranny or Bounty triggers automatic feudal exile into an Outlaw Band. */
export function checkExileTrigger(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {number} */ region = 17, /** @type {Event[]|null} */ out = null) {
  const tyr = tyrannyOf(s, actorId);
  const bty = outlawOf(s, actorId)?.bountyByRegion?.[region] ?? 0;
  if (tyr >= OUTLAW_DATA.exileTyrannyThreshold || bty >= OUTLAW_DATA.exileBountyThreshold) {
    if (!outlawOf(s, actorId)?.active) {
      return goLawless(s, actorId, { reason: 'exiled', region }, out);
    }
  }
  return null;
}

/** 2a) Relocate the Mobile Hidden Camp to any region across Tamriel (0..70). */
export function relocateOutlawCamp(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {number} */ targetRegion, /** @type {Event[]|null} */ out = null) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, reason: 'Not leading an active Outlaw Camp.' };
  if (!Number.isInteger(targetRegion) || targetRegion < 0 || targetRegion >= 71) return { ok: false, reason: 'Invalid region.' };
  const from = oc.region;
  oc.region = targetRegion;
  // Moving camp cools local manhunt heat slightly
  if (oc.infamyByRegion[from]) oc.infamyByRegion[from] = Math.max(0, oc.infamyByRegion[from] - 8);
  if (out) out.push({ t: 'outlawCampRelocated', day: s.day, actorId, from, region: targetRegion });
  return { ok: true, from, to: targetRegion };
}

/** 2b) Upgrade one of the 6 Hidden Camp facilities (applies camp `costMult` discount). */
export function upgradeOutlawCamp(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {string} */ upgradeId, /** @type {Event[]|null} */ out = null) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, reason: 'Not leading an active Outlaw Camp.' };
  const def = /** @type {any} */ (OUTLAW_UPGRADES)[upgradeId];
  if (!def) return { ok: false, reason: 'Unknown camp upgrade.' };
  const cur = oc.upgrades[upgradeId] ?? 0;
  if (cur >= def.maxLevel) return { ok: false, reason: `${def.name} is already max level.` };
  const mods = outlawCampModifiers(s, actorId);
  const cost = Math.max(20, Math.round(def.cost * (1 + cur * 0.5) * mods.costMult));
  if (oc.gold < cost) return { ok: false, reason: `Need ${cost} camp gold (have ${oc.gold}).` };
  oc.gold -= cost;
  oc.upgrades[upgradeId] = cur + 1;
  if (out) out.push({ t: 'outlawCampUpgraded', day: s.day, region: oc.region, actorId, upgradeId, level: cur + 1, cost });
  return { ok: true, level: cur + 1, cost };
}

/** Helper to add regional Infamy and Bounty to an outlaw. */
export function addOutlawHeat(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {number} */ region, /** @type {number} */ infamyDelta, /** @type {number} */ bountyDelta) {
  const oc = outlawOf(s, actorId);
  if (!oc) return { infamy: 0, bounty: 0 };
  const mods = outlawCampModifiers(s, actorId);
  const infGain = Math.max(1, Math.round(infamyDelta * mods.infamyMult));
  oc.infamyByRegion[region] = Math.min(100, (oc.infamyByRegion[region] ?? 0) + infGain);
  oc.bountyByRegion[region] = Math.min(5000, (oc.bountyByRegion[region] ?? 0) + Math.max(0, Math.round(bountyDelta)));
  return { infamy: oc.infamyByRegion[region], bounty: oc.bountyByRegion[region] };
}

/** 3a) Raid an active Trade Route: steals gold, disrupts the trade route, drops Control, raises Infamy/Bounty. */
export function raidTradeRoute(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {string} */ routeId, /** @type {Event[]|null} */ out = null) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, gold: 0, reason: 'Not leading an active Outlaw Camp.' };
  const tr = ensureTrade(s);
  const route = tr.routes.find((r) => r.id === routeId) ?? tr.routes[0];
  if (!route) return { ok: false, gold: 0, reason: 'No active trade route found.' };
  const mods = outlawCampModifiers(s, actorId);
  const repeatMult = route.disrupted ? 0.35 : 1.0;
  const loot = Math.max(10, Math.round((route.value * 2 + route.volume * 0.6) * mods.lootMult * repeatMult));
  route.disrupted = true;
  route.volume = Math.max(15, route.volume - 20);
  oc.gold += loot;
  oc.raidsCount += 1;
  shiftControl(s, route.from, -10, out);
  shiftControl(s, route.to, -6, out);
  const heat = addOutlawHeat(s, actorId, route.from, 16, 110);
  if (out) out.push({ t: 'tradeRouteRaided', day: s.day, region: route.from, actorId, routeId: route.id, gold: loot, infamy: heat.infamy, bounty: heat.bounty });
  return { ok: true, gold: loot, routeId: route.id, ...heat };
}

/** 3b) Raid a province (stronger payout against low-Control provinces). */
export function raidProvince(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {number} */ region, /** @type {Event[]|null} */ out = null) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, gold: 0, reason: 'Not leading an active Outlaw Camp.' };
  const mods = outlawCampModifiers(s, actorId);
  const ctrl = s.control?.[region] ?? 80;
  const weakBonus = ctrl < 50 ? 1.45 : ctrl < 75 ? 1.15 : 0.9;
  const loot = Math.round(95 * weakBonus * mods.lootMult);
  oc.gold += loot;
  oc.raidsCount += 1;
  shiftControl(s, region, -12, out);
  const heat = addOutlawHeat(s, actorId, region, 18, 130);
  if (out) out.push({ t: 'provinceRaided', day: s.day, region, actorId, gold: loot, infamy: heat.infamy, bounty: heat.bounty });
  return { ok: true, gold: loot, ...heat };
}

/** 3c) Execute an Underworld Contract (`smuggling`|`jailbreak`|`assassination`|`sabotage`). */
export function takeUnderworldContract(
  /** @type {RealmState} */ s,
  /** @type {string} */ actorId,
  /** @type {'smuggling'|'jailbreak'|'assassination'|'sabotage'} */ kind,
  /** @type {number} */ region,
  /** @type {{ patron?: string }} */ opts = {},
  /** @type {Event[]|null} */ out = null,
) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, gold: 0, reason: 'Not leading an active Outlaw Camp.' };
  const def = /** @type {any} */ (OUTLAW_CONTRACTS)[kind];
  if (!def) return { ok: false, gold: 0, reason: 'Unknown underworld contract.' };
  const mods = outlawCampModifiers(s, actorId);
  const reward = Math.round(def.rewardGold * mods.lootMult);
  oc.gold += reward;
  oc.completedContracts += 1;
  shiftControl(s, region, -def.controlDrop, out);
  const heat = addOutlawHeat(s, actorId, region, def.infamy, def.bounty);
  const patron = opts.patron || def.patron;
  if (out) {
    out.push({
      t: 'underworldContractCompleted',
      day: s.day,
      region,
      actorId,
      kind,
      patron,
      gold: reward,
      infamy: heat.infamy,
      bounty: heat.bounty,
    });
  }
  return { ok: true, gold: reward, patron, ...heat };
}

/** 4a) Check whether 3D town guards in `region` are hostile to the outlaw (unless disguised or bribed). */
export function outlawGuardHostility(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {number} */ region) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { hostile: false, infamy: 0, bounty: 0, masked: false };
  const infamy = oc.infamyByRegion[region] ?? 0;
  const bounty = oc.bountyByRegion[region] ?? 0;
  const masked = (oc.disguiseUntil[region] ?? -1) >= s.day || (oc.bribedUntil[region] ?? -1) >= s.day;
  const hostile = !masked && (infamy >= 40 || bounty >= 200);
  return { hostile, infamy, bounty, masked };
}

/** 4b) Apply a Disguise or Bribe local guards in `region` to suppress 3D guard hostility temporarily. */
export function applyDisguiseOrBribe(
  /** @type {RealmState} */ s,
  /** @type {string} */ actorId,
  /** @type {number} */ region,
  /** @type {'disguise'|'bribe'} */ mode = 'disguise',
  /** @type {Event[]|null} */ out = null,
) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, reason: 'Not leading an active Outlaw Camp.' };
  if (!Number.isInteger(region) || region < 0 || region >= 71) return { ok: false, reason: 'Invalid region.' };
  const mods = outlawCampModifiers(s, actorId);
  const baseCost = mode === 'bribe' ? OUTLAW_DATA.bribeBaseGold : 30;
  const cost = Math.max(15, Math.round(baseCost * mods.costMult));
  if (oc.gold < cost) return { ok: false, reason: `Need ${cost} camp gold.` };
  oc.gold -= cost;
  const until = s.day + OUTLAW_DATA.disguiseDurationDays;
  if (mode === 'bribe') oc.bribedUntil[region] = until;
  else oc.disguiseUntil[region] = until;
  if (out) out.push({ t: 'outlawMasked', day: s.day, region, actorId, mode, until });
  return { ok: true, until, cost };
}

/** 4c) Monthly Manhunt & Infamy Decay tick: cools infamy in vacated regions, retires stale hunters, and spawns Bounty Hunters at high Infamy. */
export function monthlyOutlawTick(/** @type {RealmState} */ s, /** @type {Event[]|null} */ out = null) {
  if (!s.outlaws) return;
  const { armies } = ensureMilitary(s);
  const activeRegions = new Set();
  for (const oc of Object.values(s.outlaws)) {
    if (!oc.active) continue;
    activeRegions.add(oc.region);
    // Cool infamy slowly in regions the camp has left behind
    for (const [rKey, val] of Object.entries(oc.infamyByRegion ?? {})) {
      const rNum = Number(rKey);
      if (rNum !== oc.region && val > 0) {
        oc.infamyByRegion[rNum] = Math.max(0, val - 4);
      }
    }
    const mods = outlawCampModifiers(s, oc.actorId);
    const infamy = oc.infamyByRegion[oc.region] ?? 0;
    if (infamy >= OUTLAW_DATA.manhuntInfamyThreshold) {
      const chance = Math.max(15, infamy - mods.stealth);
      const alreadyHunting = armies.some((a) => a.kind === 'mercenary' && a.companyId === 'bounty_hunters' && a.region === oc.region);
      if (!alreadyHunting && dice(s, s.day + oc.region, 0xba7, 100) < chance) {
        const hunterMen = Math.min(450, 140 + Math.round(infamy * 2.5));
        const duchyHolder = s.titles[dId(oc.region)]?.holder ?? 'bounty_crown';
        const hunter = /** @type {any} */ ({
          id: s.next++,
          owner: duchyHolder,
          kind: 'mercenary',
          companyId: 'bounty_hunters',
          name: `Bounty Hunters of Region ${oc.region}`,
          region: oc.region,
          men: hunterMen,
          maxMen: hunterMen,
          morale: 100,
          supply: 100,
          upkeep: 0,
          martialBonus: 3,
          path: [],
          marchProgress: 0,
        });
        armies.push(hunter);
        if (out) out.push({ t: 'manhuntSpawned', day: s.day, region: oc.region, actorId: oc.actorId, armyId: hunter.id, men: hunterMen, infamy });
      }
    }
  }
  // Stand down stale bounty hunter detachments whose outlaw quarry already fled the region
  for (let i = armies.length - 1; i >= 0; i--) {
    const a = armies[i];
    if (a.kind === 'mercenary' && a.companyId === 'bounty_hunters' && !activeRegions.has(a.region)) {
      armies.splice(i, 1);
    }
  }
}

/** 5a) Endgame Action: Seize a weak holding (Control <= 55) by force to found a Bandit Realm. */
export function seizeHoldingBanditRealm(/** @type {RealmState} */ s, /** @type {string} */ actorId, /** @type {number} */ region, /** @type {Event[]|null} */ out = null) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, reason: 'Not leading an active Outlaw Camp.' };
  const ctrl = s.control?.[region] ?? 80;
  if (ctrl > 55) return { ok: false, reason: `Region Control is too high (${ctrl}/100). Raid it down to 55 or below first.` };
  const duchy = s.titles[dId(region)];
  if (!duchy) return { ok: false, reason: 'No holding title exists in this region.' };
  const prevHolder = duchy.holder;
  pass(s, duchy, actorId, out);
  index(s);
  oc.active = false;
  oc.foundedBanditRealmRegion = region;
  if (prevHolder && !isPlayer(prevHolder) && alive(s.chars[prevHolder])) {
    remember(s, prevHolder, actorId, 'bandit_usurper', -80);
  }
  if (out) out.push({ t: 'banditRealmFounded', day: s.day, region, actorId, titleId: duchy.id, prevHolder });
  return { ok: true, titleId: duchy.id, region };
}

/** 5b) Endgame Action: Negotiate a Royal Pardon in `region` using Gold or a Strong Hook on its ruler. */
export function negotiateRoyalPardon(
  /** @type {RealmState} */ s,
  /** @type {string} */ actorId,
  /** @type {number} */ region,
  /** @type {{ useHook?: boolean }} */ opts = {},
  /** @type {Event[]|null} */ out = null,
) {
  const oc = outlawOf(s, actorId);
  if (!oc || !oc.active) return { ok: false, reason: 'Not leading an active Outlaw Camp.' };
  const rulerId = s.titles[dId(region)]?.holder ?? null;
  let method = 'gold';
  let paid = 0;

  if (opts.useHook) {
    const idx = (s.hooks ?? []).findIndex((h) => h.by === actorId && (!rulerId || h.on === rulerId) && h.strong);
    if (idx < 0) return { ok: false, reason: 'Need a Strong Hook on the regional ruler.' };
    s.hooks.splice(idx, 1);
    method = 'hook';
  } else {
    const bty = oc.bountyByRegion[region] ?? 0;
    const mods = outlawCampModifiers(s, actorId);
    paid = Math.max(50, Math.round((OUTLAW_DATA.pardonBaseGold + Math.round(bty * 0.5)) * mods.costMult));
    if (oc.gold < paid) return { ok: false, reason: `Need ${paid} camp gold for a Royal Pardon (have ${oc.gold}).` };
    oc.gold -= paid;
  }

  oc.bountyByRegion[region] = 0;
  oc.infamyByRegion[region] = 0;
  oc.active = false;
  if (out) out.push({ t: 'royalPardonGranted', day: s.day, region, actorId, method, gold: paid });
  return { ok: true, method, gold: paid };
}
