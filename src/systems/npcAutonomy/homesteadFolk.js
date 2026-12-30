// @ts-check
// ═══════════════════════════════════════════════════════════════════════════════
// PILLAR 4: LIVE RESIDENT FAMILIES ON PLAYER HOMESTEADS & CASTLES
//
// Lets players recruit autonomous settler families onto built Homesteads (up to 3)
// and Castles (up to 5). Each family has:
//  - Named parents + optional child (aging with the calendar)
//  - Canonical workerLaw.js traits/gifts & assignable estate roles
//    (woodcutter, quarrier, miner, farmer, smith, guard)
//  - Daily material production into `h.pile` + craft gold into `estateVault`
//  - Smooth 24h on-site waypoint schedule for live walking billboard residents
//    inside `homestead.js` (zero per-frame GC churn).
// Pure logic — zero DOM or WebGL imports.
// ═══════════════════════════════════════════════════════════════════════════════

import { mix } from '../cityEvents/cityEventLaw.js';
import * as W from '../politics/workerLaw.js';
import { AUTONOMY_LIMITS } from './npcAutonomyConfig.js';
import { ADULT_AGE } from './npcFamilies.js';
import { createFarmerState, tickFarmerDay } from './npcFarming.js';

export const ESTATE_JOBS = Object.freeze(['woodcutter', 'quarrier', 'miner', 'farmer', 'smith', 'guard']);

export const FAMILY_RECRUIT_GOLD = 350;

const FIRST_M = Object.freeze(['Alaric', 'Bram', 'Cedric', 'Dorian', 'Edric', 'Garrick', 'Hakon', 'Joran', 'Lukas', 'Torin']);
const FIRST_F = Object.freeze(['Aelwen', 'Brynna', 'Celia', 'Elara', 'Freya', 'Gwen', 'Ilona', 'Maren', 'Rowena', 'Sera']);
const SURNAMES = Object.freeze([
  'Ashford', 'Blackwood', 'Briar', 'Coldwater', 'Dunmore', 'Fairfield', 'Greenhill',
  'Hawthorne', 'Ironwood', 'Millbrook', 'Oakenshield', 'Redfern', 'Stonebridge', 'Thorn',
]);

/** Estate job daily outputs: material pile additions and craft gold. */
export const ESTATE_JOB_YIELD = Object.freeze({
  woodcutter: Object.freeze({ timber: 6, stone: 0, iron: 0, gold: 4 }),
  quarrier: Object.freeze({ timber: 0, stone: 7, iron: 0, gold: 4 }),
  miner: Object.freeze({ timber: 0, stone: 2, iron: 3, gold: 6 }),
  farmer: Object.freeze({ timber: 1, stone: 0, iron: 0, gold: 10 }),
  smith: Object.freeze({ timber: 0, stone: 0, iron: 1, gold: 14 }),
  guard: Object.freeze({ timber: 0, stone: 0, iron: 0, gold: 2 }),
});

/**
 * Local-frame waypoints for estate residents (compatible with both Homestead & Castle plans).
 * Coordinates are `[x, y, z]` relative to the homestead/castle origin.
 */
const WORK_SPOTS = Object.freeze({
  woodcutter: Object.freeze([[-7.5, 0, -6.5], [-6.0, 0, -3.5]]),
  quarrier: Object.freeze([[7.5, 0, -6.5], [6.5, 0, -3.0]]),
  miner: Object.freeze([[8.0, 0, -8.5], [5.5, 0, -7.5]]),
  farmer: Object.freeze([[-5.0, 0, 5.5], [4.5, 0, 5.5]]),
  smith: Object.freeze([[3.5, 0, -4.5], [1.5, 0, -5.5]]),
  guard: Object.freeze([[-4.0, 0, -9.0], [4.0, 0, -9.0]]),
});

/** 5-stop farming circuit on homesteads & castles: seed crate -> well (water) -> garden bed -> harvest plot -> market cart. */
const FARMER_ROUTE = Object.freeze([
  Object.freeze({ pos: [-2.5, 0, 2.5], step: 'buy_seed' }),
  Object.freeze({ pos: [-6.5, 0, 1.0], step: 'collect_water' }),
  Object.freeze({ pos: [-5.0, 0, 5.5], step: 'plant' }),
  Object.freeze({ pos: [4.5, 0, 5.5], step: 'harvest' }),
  Object.freeze({ pos: [3.0, 0, 2.0], step: 'sell_crop' }),
]);

const HEARTH_SPOT = Object.freeze([0.0, 0, -2.5]);
const SLEEP_SPOT = Object.freeze([-1.5, 0, -1.5]);

/**
 * Maximum families a homestead or castle can house based on built rooms.
 * @param {any} h - homestead/castle record from `homestead.js`
 */
export function maxFamiliesForHome(h) {
  if (!h) return 0;
  if (h.kind === 'castle') {
    if (!Array.isArray(h.parts) || !h.parts.includes('keep')) return 0;
    let cap = 2;
    if (h.parts.includes('barracks')) cap += 2;
    if (h.parts.includes('walls')) cap += 1;
    return Math.min(AUTONOMY_LIMITS.MAX_CASTLE_FAMILIES, cap);
  }
  if (!h.small) return 0;
  let cap = 1;
  if (h.hall) cap += 1;
  if (h.west || h.north || h.east) cap += 1;
  return Math.min(AUTONOMY_LIMITS.MAX_HOMESTEAD_FAMILIES, cap);
}

/**
 * Generates a new settler family ready to move onto a homestead or castle.
 * @param {number} homeId
 * @param {number} index
 * @param {number} day
 * @param {number} [seedSalt]
 */
export function createSettlerFamily(homeId, index, day, seedSalt = 0) {
  const s = mix(mix(homeId * 97 + index * 31 + 17, day | 0), 0x66616d + seedSalt) >>> 0;
  const surname = SURNAMES[s % SURNAMES.length];
  const mName = `${FIRST_M[mix(s, 1) % FIRST_M.length]} ${surname}`;
  const fName = `${FIRST_F[mix(s, 2) % FIRST_F.length]} ${surname}`;
  const hasChild = mix(s, 3) % 100 < 55;
  const childFirst = (mix(s, 4) % 2 === 0 ? FIRST_M : FIRST_F)[mix(s, 5) % FIRST_M.length];
  const childAge = 4 + (mix(s, 6) % 10);
  const jobA = ESTATE_JOBS[mix(s, 7) % ESTATE_JOBS.length];
  const jobB = ESTATE_JOBS[(mix(s, 8) + 2) % ESTATE_JOBS.length];

  return {
    id: `hfam:${homeId}:${s}`,
    surname,
    joinedDay: day,
    mood: 70,
    members: [
      { id: `hmem:${homeId}:${s}:a`, name: mName, seed: mix(s, 11) >>> 0, gender: 'm', job: jobA, bornDay: day - (24 + (mix(s, 12) % 16)) * AUTONOMY_LIMITS.DAYS_PER_YEAR, child: false },
      { id: `hmem:${homeId}:${s}:b`, name: fName, seed: mix(s, 13) >>> 0, gender: 'f', job: jobB, bornDay: day - (22 + (mix(s, 14) % 16)) * AUTONOMY_LIMITS.DAYS_PER_YEAR, child: false },
      ...(hasChild ? [{ id: `hmem:${homeId}:${s}:c`, name: `${childFirst} ${surname}`, seed: mix(s, 15) >>> 0, gender: mix(s, 4) % 2 === 0 ? 'm' : 'f', job: 'farmer', bornDay: day - childAge * AUTONOMY_LIMITS.DAYS_PER_YEAR, child: true }] : []),
    ],
  };
}

/**
 * Cycles an estate member's assigned job cleanly.
 * @param {any} member
 * @param {string} [nextJob]
 */
export function setEstateMemberJob(member, nextJob) {
  if (!member) return null;
  if (nextJob && ESTATE_JOBS.includes(/** @type {any} */ (nextJob))) {
    member.job = nextJob;
    return member.job;
  }
  const idx = ESTATE_JOBS.indexOf(member.job);
  member.job = ESTATE_JOBS[(idx + 1) % ESTATE_JOBS.length];
  return member.job;
}

/**
 * Computes one day of production, craft gold, mood update, and child aging
 * for all families living on a homestead/castle.
 *
 * @param {any} estateState - `{ families, lastDay, craftGold }`
 * @param {any} home - canonical `homestead.js` home record (`pile`, `kind`, etc.)
 * @param {number} day
 * @param {number} pileMax
 * @returns {{ days: number, timber: number, stone: number, iron: number, gold: number, grown: number }}
 */
export function tickHomesteadFamilies(estateState, home, day, pileMax = 200) {
  const families = estateState?.families ?? [];
  if (!families.length) return { days: 0, timber: 0, stone: 0, iron: 0, gold: 0, grown: 0 };
  if (estateState.lastDay == null || day < estateState.lastDay) {
    estateState.lastDay = day;
    return { days: 0, timber: 0, stone: 0, iron: 0, gold: 0, grown: 0 };
  }
  const days = Math.min(30, day - estateState.lastDay);
  if (days < 1) return { days: 0, timber: 0, stone: 0, iron: 0, gold: 0, grown: 0 };
  estateState.lastDay = day;

  let timber = 0;
  let stone = 0;
  let iron = 0;
  let gold = 0;
  let grown = 0;

  for (const fam of families) {
    const moodMult = 0.75 + Math.max(0, Math.min(100, fam.mood ?? 70)) / 200;
    for (const m of fam.members ?? []) {
      const age = Math.floor((day - (m.bornDay ?? day)) / AUTONOMY_LIMITS.DAYS_PER_YEAR);
      if (m.child && age >= ADULT_AGE) {
        m.child = false;
        grown++;
      }
      if (m.child) continue;
      const y = /** @type {any} */ (ESTATE_JOB_YIELD)[m.job] ?? ESTATE_JOB_YIELD.farmer;
      const workerJob = m.job === 'quarrier' ? 'miner' : m.job === 'guard' ? 'soldier' : m.job;
      const able = W.ableAt({ id: m.id, seed: m.seed, name: m.name, job: workerJob }, workerJob, Math.max(0, day - (fam.joinedDay ?? 0)));
      const scale = able * moodMult * days;
      timber += y.timber * scale;
      stone += y.stone * scale;
      iron += y.iron * scale;
      gold += y.gold * scale;
      if (m.job === 'farmer') {
        m.farm ??= createFarmerState(m.seed, day - days);
        for (let stepDay = day - days + 1; stepDay <= day; stepDay++) {
          const fr = tickFarmerDay(m.farm, {
            seed: m.seed,
            day: stepDay,
            able,
            orchardLevel: home.garden ? 2 : 0,
          });
          if (fr.earnedGold > 0) gold += fr.earnedGold;
        }
      }
    }
    fam.mood = Math.max(40, Math.min(100, (fam.mood ?? 70) + (home.garden ? 1 : 0)));
  }

  const addT = Math.round(timber);
  const addS = Math.round(stone);
  const addI = Math.round(iron);
  const addG = Math.round(gold);
  if (home.pile) {
    home.pile.timber = Math.min(pileMax, (home.pile.timber ?? 0) + addT);
    home.pile.stone = Math.min(pileMax, (home.pile.stone ?? 0) + addS);
    home.pile.iron = Math.min(pileMax, (home.pile.iron ?? 0) + addI);
  }
  estateState.craftGold = Math.min(25000, (estateState.craftGold ?? 0) + addG);

  return { days, timber: addT, stone: addS, iron: addI, gold: addG, grown };
}

/**
 * Evaluates a resident's current local-frame `[x, y, z]` position and activity
 * on the homestead/castle grounds for `minuteOfDay` (0..1440), smoothly
 * interpolating walks between workstations during work hours, gathering by the
 * hearth in the evening, and resting indoors at night.
 *
 * Writes directly into `outPos` (3-element array) when supplied to stay zero-GC.
 *
 * @param {any} member
 * @param {number} slotIndex
 * @param {number} minuteOfDay
 * @param {boolean} isCastle
 * @param {number[]} [outPos]
 * @returns {{ pos: number[], activity: 'sleep'|'work'|'hearth'|'patrol', indoors: boolean }}
 */
export function evaluateEstateResidentPos(member, slotIndex, minuteOfDay, isCastle = false, outPos = [0, 0, 0]) {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  const h = m / 60;
  const spreadX = ((slotIndex % 3) - 1) * 1.4;
  const spreadZ = Math.floor(slotIndex / 3) * 1.3;
  const scale = isCastle ? 1.55 : 1.0;

  // Guards patrol round the clock; others sleep 22:00..06:00
  if (member.job !== 'guard' && (h < 6 || h >= 22)) {
    outPos[0] = (SLEEP_SPOT[0] + spreadX * 0.6) * scale;
    outPos[1] = 0;
    outPos[2] = (SLEEP_SPOT[2] + spreadZ * 0.5) * scale;
    return { pos: outPos, activity: 'sleep', indoors: true };
  }

  // Evening gathering near the hearth (18:00..22:00)
  if (member.job !== 'guard' && h >= 18) {
    outPos[0] = (HEARTH_SPOT[0] + spreadX) * scale;
    outPos[1] = 0;
    outPos[2] = (HEARTH_SPOT[2] - 1.2 + spreadZ * 0.7) * scale;
    return { pos: outPos, activity: 'hearth', indoors: false };
  }

  // Farmers walk their 5-stage estate loop (seeds -> well/water -> plant -> water/harvest -> market cart)
  if (member.job === 'farmer') {
    const cycleMin = (m - 360 + slotIndex * 29 + 1440) % 150;
    const legLen = 30;
    const leg = Math.floor(cycleMin / legLen) % FARMER_ROUTE.length;
    const nextLeg = (leg + 1) % FARMER_ROUTE.length;
    const frac = (cycleMin % legLen) / legLen;
    const smooth = frac * frac * (3 - 2 * frac);
    const a = FARMER_ROUTE[leg].pos;
    const b = FARMER_ROUTE[nextLeg].pos;
    outPos[0] = (a[0] + (b[0] - a[0]) * smooth + spreadX * 0.4) * scale;
    outPos[1] = 0;
    outPos[2] = (a[2] + (b[2] - a[2]) * smooth + spreadZ * 0.4) * scale;
    return {
      pos: outPos,
      activity: /** @type {any} */ (FARMER_ROUTE[leg].step),
      indoors: false,
    };
  }

  // Workday (06:00..18:00, or 24h for guards): smoothly oscillate between two work spots
  const pair = /** @type {any} */ (WORK_SPOTS)[member.job] ?? WORK_SPOTS.farmer;
  const a = pair[0];
  const b = pair[1];
  const phase = ((m + slotIndex * 23) % 90) / 90;
  const t = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
  const smooth = t * t * (3 - 2 * t);
  outPos[0] = (a[0] + (b[0] - a[0]) * smooth + spreadX * 0.45) * scale;
  outPos[1] = 0;
  outPos[2] = (a[2] + (b[2] - a[2]) * smooth + spreadZ * 0.45) * scale;
  return {
    pos: outPos,
    activity: member.job === 'guard' ? 'patrol' : 'work',
    indoors: false,
  };
}
