// @ts-check
// THE REALM SIMULATION — UNIFIED EVENT BUS & CROSS-SYSTEM SYNERGY ENGINE (Daggerfall Ultimate):
// Single source of truth connecting CK3 Politics, Guild Estates, Trade/Embargoes, Field Armies/Sieges,
// Domain Buildings, Cultural Innovations, Court Artifacts, Numidium Crisis, and 3D Gameplay Modifiers.
// Pure & headless: zero DOM, zero window, zero Math.random.
import { alive, isPlayer } from './characters.js';
import { controlModifiers, shiftControl } from './control.js';
import { ARTIFACT_DEFS, cultureOfRegion, ensureCultureTech, holdingModifiers, innovationModifiers, lootArtifact } from './domain.js';
import { estateModifiers, shiftEstate } from './estates.js';
import { addHouseRenown } from './legacies.js';
import { ensureNumidium, NUMIDIUM_POWERS } from './numidium.js';
import { opinion } from './opinions.js';
import { dId, heldBy } from './titles.js';
import { tradeSummaryFor } from './trade.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

/** @type {Map<string, Set<(s: RealmState, e: Event, out: Event[]) => void>>} */
const _listeners = new Map();

/** Subscribes a listener to a specific RealmSim event type (or '*' for all events). */
export function onRealmEvent(/** @type {string} */ type, /** @type {(s: RealmState, e: Event, out: Event[]) => void} */ fn) {
  let set = _listeners.get(type);
  if (!set) { set = new Set(); _listeners.set(type, set); }
  set.add(fn);
  return () => { set?.delete(fn); };
}

/**
 * Processes newly emitted simulation events through canonical Cross-System Feedback Loops
 * (bounded depth = 1 to guarantee zero infinite event loops).
 */
export function processCrossSystemCascades(/** @type {RealmState} */ s, /** @type {Event[]} */ events) {
  if (!events || !events.length) return;
  /** @type {Event[]} */
  const cascaded = [];
  for (const e of events) {
    if (e._cascaded) continue;

    // 1. Trade Embargo -> drops target Guild Estate Loyalty & Regional Control
    if (e.t === 'embargoImposed' && Number.isInteger(e.target)) {
      const target = Number(e.target);
      shiftEstate(s, target, 'mages', -10, 4, cascaded);
      shiftEstate(s, target, 'thieves', -8, 6, cascaded);
      shiftControl(s, target, -8, cascaded);
    }

    // 2. Domain Building Completed -> accelerates regional Cultural Innovation & stabilizes Control
    if (e.t === 'buildingCompleted' && Number.isInteger(e.region)) {
      const reg = Number(e.region);
      const cul = cultureOfRegion(reg);
      const tech = ensureCultureTech(s, cul);
      const activeKey = Object.keys(tech.progress)[0];
      if (activeKey) {
        const boost = (e.buildingId === 'mages_conclave' || e.buildingId === 'guild_hall') ? 10 : 5;
        tech.progress[activeKey] = Math.min(100, (tech.progress[activeKey] ?? 0) + boost);
      }
      if (e.buildingId === 'curtain_walls' || e.buildingId === 'granary') {
        shiftControl(s, reg, 4, cascaded);
      }
    }

    // 3. Siege Victory -> weakens defender's Fighters Estate & chance to loot a Court Artifact
    if (e.t === 'siegeWon' && Number.isInteger(e.region) && typeof e.attacker === 'string') {
      const reg = Number(e.region);
      shiftEstate(s, reg, 'fighters', -8, -5, cascaded);
      lootArtifact(s, e.attacker, reg, 'siege', cascaded);
    }

    // 4. Court Artifact Gained/Stolen -> boosts Dread, House Prestige & Numidium Crisis progress
    if ((e.t === 'artifactGained' || e.t === 'artifactStolen') && typeof e.artifactId === 'string') {
      const ownerId = String(e.ownerId ?? e.thiefId ?? '');
      const def = /** @type {any} */ (ARTIFACT_DEFS)[e.artifactId];
      const char = ownerId && !isPlayer(ownerId) ? s.chars[ownerId] : null;
      if (def) {
        if (char && alive(char) && def.dread) {
          char.dread = Math.min(100, char.dread + Math.round(def.dread * 0.5));
        }
        const reg = heldBy(s, ownerId)[0]?.region ?? (Number.isInteger(e.region) ? Number(e.region) : -1);
        const house = reg >= 0 ? Object.values(s.houses ?? {}).find((h) => h.region === reg) : null;
        if (house) house.prestige += 40;
        if (reg >= 0 && NUMIDIUM_POWERS.includes(reg) && ['oghma_infinium', 'volendrung', 'ebony_mail'].includes(def.id)) {
          const nm = ensureNumidium(s);
          nm.progress[reg] = Math.min(100, (nm.progress[reg] ?? 0) + 10);
          nm.tension = Math.min(100, nm.tension + 5);
        }
      }
    }

    // 5. CK3 Deep Systems Cross-System Cascades
    if (e.t === 'prisonerExecuted' && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const reg = Number(e.region);
      shiftControl(s, reg, 5, cascaded);
      shiftEstate(s, reg, 'temples', -6, 0, cascaded);
    }
    if (e.t === 'activityCompleted' && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const reg = Number(e.region);
      shiftControl(s, reg, 4, cascaded);
      shiftEstate(s, reg, 'temples', 4, 2, cascaded);
    }
    if (e.t === 'crownAuthorityChanged' && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const reg = Number(e.region);
      const delta = Number(e.to ?? 2) > Number(e.from ?? 2) ? 6 : -4;
      shiftControl(s, reg, delta, cascaded);
    }
    if (e.t === 'legacyUnlocked' && typeof e.houseId === 'string') {
      const house = s.houses?.[e.houseId];
      if (house) house.prestige += 80;
    }
    if (e.t === 'duelResolved' && e.victory && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const house = Object.values(s.houses ?? {}).find((h) => h.region === Number(e.region));
      if (house) addHouseRenown(s, house.id, 15, cascaded);
    }
    // 6. Outlaw / Lawless Camp Cross-System Cascades
    if ((e.t === 'tradeRouteRaided' || e.t === 'provinceRaided' || e.t === 'underworldContractCompleted') && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const reg = Number(e.region);
      shiftEstate(s, reg, 'thieves', 6, 8, cascaded);
      shiftEstate(s, reg, 'fighters', -5, 0, cascaded);
    }
    if (e.t === 'banditRealmFounded' && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const reg = Number(e.region);
      shiftControl(s, reg, 15, cascaded);
      shiftEstate(s, reg, 'thieves', 15, 15, cascaded);
    }
    if (e.t === 'royalPardonGranted' && Number.isInteger(e.region) && Number(e.region) >= 0) {
      const reg = Number(e.region);
      shiftControl(s, reg, 8, cascaded);
      shiftEstate(s, reg, 'fighters', 6, 0, cascaded);
    }

    // Notify external subscribers (e.g., audio cues, HUD feed)
    for (const key of [e.t, '*']) {
      const subs = _listeners.get(key);
      if (subs) for (const fn of subs) fn(s, e, cascaded);
    }
  }

  for (const ce of cascaded) {
    ce._cascaded = true;
    events.push(ce);
  }
}

/**
 * Single source of truth for cause-and-effect breakdowns shown in tooltips, console inspector,
 * and Chronicle views (e.g., "Shop Price +25%: 1 Embargo + Low Mages Loyalty").
 */
export function explainRegionModifiers(/** @type {RealmState} */ s, /** @type {number} */ r, /** @type {string} */ playerId = 'P:0', /** @type {any} */ playerProfile = null) {
  const est = estateModifiers(s, r);
  const ctrl = controlModifiers(s, r);
  const tr = tradeSummaryFor(s, r);
  const hold = holdingModifiers(s, r);
  const cul = cultureOfRegion(r);
  const tech = innovationModifiers(s, cul);
  const duchy = s.titles[dId(r)];
  const holder = duchy?.holder && !isPlayer(duchy.holder) ? s.chars[duchy.holder] : null;
  const rulerOpinion = holder ? Math.round(opinion(s, holder.id, playerId, playerProfile)) : 0;
  const rulerDread = holder ? Math.round(holder.dread) : 0;
  const atWar = s.wars.some((w) => w.a === dId(r) || w.b === dId(r));

  const embargoPriceAdd = Math.min(0.35, tr.embargoes * 0.12 + tr.disruptedRoutes * 0.04);
  const shopPriceMult = Math.round(est.shopPriceMult * (1 + embargoPriceAdd) * 100) / 100;
  const levyMult = Math.round(hold.levyMult * tech.levyMult * (0.65 + 0.35 * (ctrl.control / 100)) * 100) / 100;

  /** @type {string[]} */
  const reasons = [];
  if (shopPriceMult !== 1) {
    const pct = Math.round((shopPriceMult - 1) * 100);
    const causes = [];
    if (tr.embargoes > 0) causes.push(`${tr.embargoes} Trade Embargo${tr.embargoes > 1 ? 's' : ''}`);
    if (est.shopPriceMult > 1.02) causes.push('Low Guild Loyalty');
    else if (est.shopPriceMult < 0.98) causes.push('Loyal Guilds');
    reasons.push(`Shop Price ${pct > 0 ? '+' : ''}${pct}%: ${causes.join(' + ') || 'Market drift'}`);
  }
  if (ctrl.banditSpawnMult > 1.15) {
    reasons.push(`Bandit Spawns x${ctrl.banditSpawnMult}: Low Control (${ctrl.control}/100)`);
  }
  if (levyMult !== 1) {
    const pct = Math.round((levyMult - 1) * 100);
    const causes = [];
    if (hold.levyMult > 1) causes.push('Barracks/Buildings');
    if (tech.levyMult > 1) causes.push(`${cul} Innovations`);
    if (ctrl.control < 70) causes.push(`Low Control (${ctrl.control})`);
    reasons.push(`Levies ${pct > 0 ? '+' : ''}${pct}%: ${causes.join(' + ') || 'Baseline'}`);
  }
  if (atWar || rulerDread >= 50 || rulerOpinion <= -20) {
    const causes = [];
    if (atWar) causes.push('Active War');
    if (rulerDread >= 50) causes.push(`High Dread (${rulerDread})`);
    if (rulerOpinion <= -20) causes.push(`Hostile Ruler (${rulerOpinion})`);
    reasons.push(`Harsh Watch & Bounties: ${causes.join(' + ')}`);
  }
  return {
    shopPriceMult,
    levyMult,
    fortLevel: hold.fortLevel,
    supplyBonus: hold.supplyBonus + tech.supplyBonus,
    siegeBonus: tech.siegeBonus,
    explanations: reasons,
  };
}
