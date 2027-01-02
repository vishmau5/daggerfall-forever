// @ts-check
// THE REALM SIMULATION — DOMAIN BUILDINGS, CULTURAL INNOVATIONS & COURT ARTIFACTS (Daggerfall Ultimate):
// Pure headless simulation for:
//   1) Holding Upgrades & Buildings (Castle/City/Temple, 6 slots, gold cost, build timers, passive bonuses, AI building)
//   2) Cultural Innovations (Breton, Redguard, Orcish, Imperial era-gated tech tree driven by control/dev & Stewardship)
//   3) Court Artifacts & Relics (equippable passive bonuses, dungeon/siege looting, and 'Steal Artifact' Intrigue scheme)
// Zero DOM, zero window, zero Math.random.
import { alive, dice, isPlayer } from './characters.js';
import { councilSkill } from './council.js';
import { lifestyleModifiers } from './lifestyles.js';
import { remember } from './opinions.js';
import { dId, heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').CultureId} CultureId @typedef {import('./types.d.ts').HoldingType} HoldingType */

export const BUILDING_DEFS = Object.freeze({
  curtain_walls: Object.freeze({ id: 'curtain_walls', name: 'Curtain Walls', maxLevel: 3, cost: 180, buildDays: 45, fortLevel: 2, controlGain: 0.5, taxMult: 0, levyMult: 0, supplyBonus: 0 }),
  trade_port: Object.freeze({ id: 'trade_port', name: 'Trade Port', maxLevel: 3, cost: 220, buildDays: 60, fortLevel: 0, controlGain: 0, taxMult: 0.15, levyMult: 0, supplyBonus: 10 }),
  granary: Object.freeze({ id: 'granary', name: 'Granary', maxLevel: 3, cost: 140, buildDays: 35, fortLevel: 0, controlGain: 0.4, taxMult: 0, levyMult: 0, supplyBonus: 20 }),
  mages_conclave: Object.freeze({ id: 'mages_conclave', name: 'Mages Conclave', maxLevel: 3, cost: 260, buildDays: 70, fortLevel: 0, controlGain: 0.6, taxMult: 0.1, levyMult: 0, supplyBonus: 0 }),
  barracks: Object.freeze({ id: 'barracks', name: 'Barracks', maxLevel: 3, cost: 200, buildDays: 50, fortLevel: 1, controlGain: 0, taxMult: 0, levyMult: 0.18, supplyBonus: 0 }),
  guild_hall: Object.freeze({ id: 'guild_hall', name: 'Guild Hall', maxLevel: 3, cost: 210, buildDays: 55, fortLevel: 0, controlGain: 0, taxMult: 0.14, levyMult: 0.08, supplyBonus: 0 }),
});

export const INNOVATION_DEFS = Object.freeze([
  Object.freeze({ id: 'siege_engines', name: 'Trebuchet & Siege Engines', era: 1, cultures: ['breton', 'redguard', 'orcish', 'imperial'], siegeBonus: 0.35 }),
  Object.freeze({ id: 'iliac_navigation', name: 'Iliac Naval Charts', era: 1, cultures: ['breton', 'redguard', 'imperial'], tradeMult: 0.25 }),
  Object.freeze({ id: 'mercenary_charters', name: 'Free Company Charters', era: 1, cultures: ['breton', 'redguard', 'orcish', 'imperial'], mercCostMult: -0.25 }),
  Object.freeze({ id: 'wrothgar_forges', name: 'Orichalcum Forges', era: 1, cultures: ['orcish'], levyMult: 0.2, siegeBonus: 0.2 }),
  Object.freeze({ id: 'primogeniture_law', name: 'Primogeniture Charter', era: 2, cultures: ['breton', 'redguard', 'imperial'], primogenitureUnlocked: true }),
  Object.freeze({ id: 'imperial_roads', name: 'Imperial Highway Network', era: 2, cultures: ['imperial', 'breton', 'redguard', 'orcish'], taxMult: 0.15, supplyBonus: 15 }),
]);

export const ARTIFACT_DEFS = Object.freeze({
  chrysamere: Object.freeze({ id: 'chrysamere', name: "Chrysamere, Paladin's Blade", slot: 'weapon', martial: 4, intrigue: 0, stewardship: 0, dread: 6, prestige: 1.2 }),
  volendrung: Object.freeze({ id: 'volendrung', name: 'Volendrung, Hammer of Might', slot: 'weapon', martial: 5, intrigue: 0, stewardship: 0, dread: 18, prestige: 1.5 }),
  ebony_mail: Object.freeze({ id: 'ebony_mail', name: 'Ebony Mail of Boethiah', slot: 'armor', martial: 3, intrigue: 3, stewardship: 0, dread: 12, prestige: 0.8 }),
  skeleton_key: Object.freeze({ id: 'skeleton_key', name: 'Skeleton Key of Nocturnal', slot: 'trinket', martial: 0, intrigue: 6, stewardship: 2, dread: 4, prestige: 0.6 }),
  oghma_infinium: Object.freeze({ id: 'oghma_infinium', name: 'Oghma Infinium', slot: 'tome', martial: 0, intrigue: 3, stewardship: 4, dread: 6, prestige: 1.4 }),
  signet_of_lysandus: Object.freeze({ id: 'signet_of_lysandus', name: 'Ancestral Signet of Lysandus', slot: 'regalia', martial: 1, intrigue: 0, stewardship: 2, dread: 0, prestige: 1.0 }),
});

/** Maps Iliac Bay region indices to canonical cultures. */
export function cultureOfRegion(/** @type {number} */ region) {
  if (region === 26) return /** @type {CultureId} */ ('orcish');
  if (region === 20 || region === 22) return /** @type {CultureId} */ ('redguard');
  if (region === 9) return /** @type {CultureId} */ ('imperial');
  return /** @type {CultureId} */ ('breton');
}

/** Ensures holding record exists for `region`. */
export function ensureHolding(/** @type {RealmState} */ s, /** @type {number} */ region, /** @type {HoldingType} */ type = 'castle') {
  s.holdings ??= {};
  if (!s.holdings[region]) {
    s.holdings[region] = {
      region,
      type,
      development: 15,
      slots: { curtain_walls: 0, trade_port: 0, granary: 0, mages_conclave: 0, barracks: 0, guild_hall: 0 },
      building: null,
    };
  }
  return s.holdings[region];
}

/** Starts constructing or upgrading `buildingId` in `region`. */
export function startBuilding(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {number} */ region, /** @type {keyof typeof BUILDING_DEFS} */ buildingId, /** @type {Event[]|null} */ out = null) {
  const def = BUILDING_DEFS[buildingId];
  if (!def) return { ok: false, reason: 'unknown_building' };
  const h = ensureHolding(s, region);
  if (h.building) return { ok: false, reason: 'queue_busy' };
  const currLv = h.slots[buildingId] ?? 0;
  if (currLv >= def.maxLevel) return { ok: false, reason: 'max_level' };
  const cost = Math.round(def.cost * (1 + currLv * 0.5));
  const char = !isPlayer(ownerId) ? s.chars[ownerId] : null;
  if (char && char.gold < cost) return { ok: false, reason: 'insufficient_gold' };
  if (char) char.gold = Math.max(0, char.gold - cost);
  const days = Math.round(def.buildDays * (1 + currLv * 0.35));
  h.building = { id: buildingId, targetLevel: currLv + 1, startedDay: s.day, finishDay: s.day + days, ownerId };
  if (out) out.push({ t: 'buildingStarted', day: s.day, region, buildingId, targetLevel: currLv + 1, finishDay: h.building.finishDay });
  return { ok: true, cost, finishDay: h.building.finishDay };
}

/** Aggregates passive bonuses from all completed buildings in `region`. */
export function holdingModifiers(/** @type {RealmState} */ s, /** @type {number} */ region) {
  const h = s.holdings?.[region];
  if (!h) return { taxMult: 1, levyMult: 1, fortLevel: 1, supplyBonus: 0, controlGain: 0 };
  let tax = 0, levy = 0, fort = 1, supply = 0, control = 0;
  for (const [id, lv] of Object.entries(h.slots ?? {})) {
    const def = /** @type {any} */ (BUILDING_DEFS)[id];
    if (!def || !(lv > 0)) continue;
    tax += def.taxMult * lv;
    levy += def.levyMult * lv;
    fort += def.fortLevel * lv;
    supply += def.supplyBonus * lv;
    control += def.controlGain * lv;
  }
  return {
    taxMult: Math.round((1 + tax) * 100) / 100,
    levyMult: Math.round((1 + levy) * 100) / 100,
    fortLevel: fort,
    supplyBonus: supply,
    controlGain: Math.round(control * 10) / 10,
  };
}

/** Ensures cultural innovation tracker exists for `culture`. */
export function ensureCultureTech(/** @type {RealmState} */ s, /** @type {CultureId} */ culture) {
  s.innovations ??= {};
  if (!s.innovations[culture]) {
    s.innovations[culture] = { era: 1, unlocked: [], progress: {} };
  }
  return s.innovations[culture];
}

/** Whether `culture` has unlocked `innovationId`. */
export function hasInnovation(/** @type {RealmState} */ s, /** @type {CultureId} */ culture, /** @type {string} */ innovationId) {
  return !!s.innovations?.[culture]?.unlocked?.includes(innovationId);
}

/** Aggregates passive modifiers from unlocked innovations for `culture`. */
export function innovationModifiers(/** @type {RealmState} */ s, /** @type {CultureId} */ culture) {
  const tech = s.innovations?.[culture];
  let siegeBonus = 0, tradeMult = 1, mercCostMult = 1, levyMult = 1, taxMult = 1, supplyBonus = 0, primogenitureUnlocked = false;
  for (const id of tech?.unlocked ?? []) {
    const def = /** @type {any} */ (INNOVATION_DEFS.find((x) => x.id === id));
    if (!def) continue;
    if (def.siegeBonus) siegeBonus += def.siegeBonus;
    if (def.tradeMult) tradeMult += def.tradeMult;
    if (def.mercCostMult) mercCostMult += def.mercCostMult;
    if (def.levyMult) levyMult += def.levyMult;
    if (def.taxMult) taxMult += def.taxMult;
    if (def.supplyBonus) supplyBonus += def.supplyBonus;
    if (def.primogenitureUnlocked) primogenitureUnlocked = true;
  }
  return { siegeBonus, tradeMult, mercCostMult: Math.max(0.4, mercCostMult), levyMult, taxMult, supplyBonus, primogenitureUnlocked };
}

/** Grants an artifact to `ownerId` (equips automatically if slot is empty). */
export function grantArtifact(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {keyof typeof ARTIFACT_DEFS} */ artifactId, source = 'loot', /** @type {Event[]|null} */ out = null) {
  const def = ARTIFACT_DEFS[artifactId];
  if (!def) return null;
  s.artifacts ??= [];
  const existing = s.artifacts.find((a) => a.id === artifactId);
  if (existing) {
    existing.ownerId = ownerId;
    existing.equipped = true;
    return existing;
  }
  const slotTaken = s.artifacts.some((a) => a.ownerId === ownerId && a.equipped && a.slot === def.slot);
  const item = { id: def.id, name: def.name, slot: def.slot, ownerId, equipped: !slotTaken, obtainedDay: s.day, source };
  s.artifacts.push(item);
  if (out) out.push({ t: 'artifactGained', day: s.day, ownerId, artifactId: def.id, source });
  return item;
}

/** Equips an owned artifact (unequipping any other artifact in the same slot). */
export function equipArtifact(/** @type {RealmState} */ s, /** @type {string} */ ownerId, /** @type {string} */ artifactId) {
  const art = (s.artifacts ?? []).find((a) => a.id === artifactId && a.ownerId === ownerId);
  if (!art) return false;
  for (const other of s.artifacts ?? []) {
    if (other.ownerId === ownerId && other.slot === art.slot) other.equipped = false;
  }
  art.equipped = true;
  return true;
}

/** Computes total passive bonuses from all equipped Court Artifacts for `ownerId`. */
export function artifactBonuses(/** @type {RealmState} */ s, /** @type {string} */ ownerId) {
  let martial = 0, intrigue = 0, stewardship = 0, dread = 0, prestige = 0;
  for (const art of s.artifacts ?? []) {
    if (art.ownerId !== ownerId || !art.equipped) continue;
    const def = /** @type {any} */ (ARTIFACT_DEFS)[art.id];
    if (!def) continue;
    martial += def.martial ?? 0;
    intrigue += def.intrigue ?? 0;
    stewardship += def.stewardship ?? 0;
    dread += def.dread ?? 0;
    prestige += def.prestige ?? 0;
  }
  return { martial, intrigue, stewardship, dread, prestige: Math.round(prestige * 10) / 10 };
}

/** Deterministically loots an unowned relic from a dungeon clear or siege victory. */
export function lootArtifact(/** @type {RealmState} */ s, /** @type {string} */ winnerId, /** @type {number} */ region, source = 'dungeon', /** @type {Event[]|null} */ out = null) {
  const ownedIds = new Set((s.artifacts ?? []).map((a) => a.id));
  const pool = /** @type {(keyof typeof ARTIFACT_DEFS)[]} */ (Object.keys(ARTIFACT_DEFS).filter((id) => !ownedIds.has(id)));
  if (!pool.length) return null;
  const pick = pool[dice(s, region + 11, 0xa71f, pool.length)];
  return grantArtifact(s, winnerId, pick, source, out);
}

/** Starts a 'Steal Artifact' Intrigue scheme against a target ruler holding `artifactId`. */
export function beginStealArtifactScheme(/** @type {RealmState} */ s, /** @type {string} */ thiefId, /** @type {string} */ targetId, /** @type {string} */ artifactId, /** @type {Event[]|null} */ out = null) {
  const art = (s.artifacts ?? []).find((a) => a.id === artifactId && a.ownerId === targetId);
  if (!art || thiefId === targetId) return null;
  s.artifactSchemes ??= [];
  if (s.artifactSchemes.some((sc) => sc.thiefId === thiefId && sc.artifactId === artifactId)) return null;
  const scheme = { id: s.next++, thiefId, targetId, artifactId, progress: 0, since: s.day };
  s.artifactSchemes.push(scheme);
  if (out) out.push({ t: 'stealArtifactStarted', day: s.day, thiefId, targetId, artifactId });
  return scheme;
}

/** Daily tick: finishes building timers and advances 'Steal Artifact' schemes. */
export function dailyDomainTick(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  // 1. Building timers
  for (const h of Object.values(s.holdings ?? {})) {
    if (h.building && s.day >= h.building.finishDay) {
      const b = h.building;
      h.slots[b.id] = b.targetLevel;
      h.development = Math.min(100, (h.development ?? 15) + 3);
      h.building = null;
      out.push({ t: 'buildingCompleted', day: s.day, region: h.region, buildingId: b.id, level: b.targetLevel });
    }
  }

  // 2. 'Steal Artifact' Intrigue schemes
  if (s.artifactSchemes && s.artifactSchemes.length) {
    const surviving = [];
    for (const sc of s.artifactSchemes) {
      const art = (s.artifacts ?? []).find((a) => a.id === sc.artifactId && a.ownerId === sc.targetId);
      const thief = !isPlayer(sc.thiefId) ? s.chars[sc.thiefId] : null;
      const target = !isPlayer(sc.targetId) ? s.chars[sc.targetId] : null;
      if (!art || (thief && !alive(thief)) || (target && !alive(target))) continue;

      const atk = (thief ? thief.skills.intrigue : 12) + artifactBonuses(s, sc.thiefId).intrigue + (thief ? councilSkill(s, thief.id, 'spymaster') * 0.4 : 4);
      const def = (target ? target.skills.intrigue : 10) + artifactBonuses(s, sc.targetId).intrigue + (target ? councilSkill(s, target.id, 'spymaster') * 0.5 : 4);
      sc.progress += Math.max(2, Math.min(12, Math.round(4 + (atk - def) * 0.5)));
      if (sc.progress >= 100) {
        const successChance = Math.max(25, Math.min(90, Math.round(55 + (atk - def) * 3)));
        const succeeded = dice(s, sc.id + s.day, 0x57ea, 100) < successChance;
        if (succeeded) {
          art.ownerId = sc.thiefId;
          art.equipped = false;
          equipArtifact(s, sc.thiefId, art.id);
          if (target) remember(s, target.id, sc.thiefId, 'artifact_stolen', -45, 1440);
          out.push({ t: 'artifactStolen', day: s.day, thiefId: sc.thiefId, targetId: sc.targetId, artifactId: art.id });
        } else {
          if (target) remember(s, target.id, sc.thiefId, 'theft_attempt', -30, 720);
          out.push({ t: 'artifactTheftFailed', day: s.day, thiefId: sc.thiefId, targetId: sc.targetId, artifactId: art.id });
        }
      } else {
        surviving.push(sc);
      }
    }
    s.artifactSchemes = surviving;
  }
}

/** Monthly tick: AI rulers construct domain upgrades & cultures passively unlock era-gated innovations. */
export function monthlyDomainAndTech(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  // 1. AI construction decisions
  const buildOrder = /** @type {(keyof typeof BUILDING_DEFS)[]} */ (['granary', 'barracks', 'curtain_walls', 'trade_port', 'guild_hall', 'mages_conclave']);
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'duchy' || !t.holder || isPlayer(t.holder)) continue;
    const c = s.chars[t.holder];
    if (!c || !alive(c) || c.gold < 320) continue;
    const h = ensureHolding(s, t.region);
    if (h.building) continue;
    const pick = buildOrder.find((id) => (h.slots[id] ?? 0) < BUILDING_DEFS[id].maxLevel);
    if (pick) startBuilding(s, c.id, t.region, pick, out);
  }

  // 2. Cultural Innovations passive progress (regional development + ruler Stewardship)
  /** @type {Record<CultureId, { devSum: number, stewSum: number, techMultSum: number, count: number }>} */
  const buckets = {
    breton: { devSum: 0, stewSum: 0, techMultSum: 0, count: 0 },
    redguard: { devSum: 0, stewSum: 0, techMultSum: 0, count: 0 },
    orcish: { devSum: 0, stewSum: 0, techMultSum: 0, count: 0 },
    imperial: { devSum: 0, stewSum: 0, techMultSum: 0, count: 0 },
  };
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'duchy') continue;
    const cul = cultureOfRegion(t.region);
    const h = ensureHolding(s, t.region);
    const ruler = t.holder && !isPlayer(t.holder) ? s.chars[t.holder] : null;
    buckets[cul].devSum += (h.development ?? 15) + ((s.control?.[t.region] ?? 80) * 0.2);
    buckets[cul].stewSum += ruler ? ruler.skills.stewardship : 10;
    buckets[cul].techMultSum += t.holder ? lifestyleModifiers(s, t.holder).innovationMult : 1;
    buckets[cul].count++;
  }

  for (const cul of /** @type {CultureId[]} */ (['breton', 'redguard', 'orcish', 'imperial'])) {
    const b = buckets[cul];
    if (!b.count) continue;
    const tech = ensureCultureTech(s, cul);
    const eligible = INNOVATION_DEFS.filter((iv) => iv.cultures.includes(cul) && iv.era <= tech.era && !tech.unlocked.includes(iv.id));
    if (!eligible.length) {
      if (tech.era < 2) tech.era = 2;
      continue;
    }
    const target = eligible[0];
    const avgDev = b.devSum / b.count;
    const avgStew = b.stewSum / b.count;
    const avgMult = b.techMultSum / b.count;
    const gain = Math.max(2, Math.round((2 + avgDev * 0.12 + avgStew * 0.35) * avgMult));
    tech.progress[target.id] = Math.min(100, (tech.progress[target.id] ?? 0) + gain);
    if (tech.progress[target.id] >= 100) {
      tech.unlocked.push(target.id);
      delete tech.progress[target.id];
      const era1Left = INNOVATION_DEFS.some((iv) => iv.cultures.includes(cul) && iv.era === 1 && !tech.unlocked.includes(iv.id));
      if (!era1Left && tech.era < 2) tech.era = 2;
      out.push({ t: 'innovationUnlocked', day: s.day, culture: cul, innovationId: target.id, name: target.name });
    }
  }

  // 3. Apply passive Prestige from equipped Court Artifacts
  for (const art of s.artifacts ?? []) {
    if (!art.equipped) continue;
    const def = /** @type {any} */ (ARTIFACT_DEFS)[art.id];
    if (!def?.prestige) continue;
    const reg = heldBy(s, art.ownerId)[0]?.region;
    const house = reg != null ? Object.values(s.houses ?? {}).find((h) => h.region === reg) : null;
    if (house) house.prestige += def.prestige;
  }
}
