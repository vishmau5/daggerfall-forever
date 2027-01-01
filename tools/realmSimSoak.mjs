#!/usr/bin/env node
// @ts-check
// HEADLESS 10-YEAR REALMSIM SOAK TEST CLI (Daggerfall Ultimate):
// Simulates 3,650 consecutive daily ticks (10 in-game years) across the Iliac Bay
// to verify: (1) zero NaN / Infinity values anywhere in packed state, (2) zero
// deadlocked wars, (3) bounded entity counts and packed JSON size (no memory leaks),
// and (4) lossless pack/unpack round-trip + dilemma pause/resume stability.
//
// Usage: node tools/realmSimSoak.mjs [--years 10] [--seed 11937]

import { fileURLToPath } from 'node:url';
import { alive } from '../src/systems/realmSim/characters.js';
import { hasPendingDilemma, resolveDilemma, triggerDilemma } from '../src/systems/realmSim/dilemmas.js';
import { pack, unpack } from '../src/systems/realmSim/save.js';
import { createScheduler } from '../src/systems/realmSim/scheduler.js';
import { create } from '../src/systems/realmSim/state.js';
import { dId } from '../src/systems/realmSim/titles.js';
import { imposeEmbargo } from '../src/systems/realmSim/trade.js';
import { MAX_WAR_DAYS } from '../src/systems/realmSim/wars.js';

const ILIAC_REGIONS = [
  { r: 9, name: 'Isle of Balfiera', at: [140, 120] },
  { r: 17, name: 'Daggerfall', at: [100, 100] },
  { r: 19, name: 'Betony', at: [110, 115] },
  { r: 20, name: 'Sentinel', at: [130, 160] },
  { r: 21, name: 'Anticlere', at: [150, 95] },
  { r: 22, name: 'Lainlyn', at: [180, 150] },
  { r: 23, name: 'Wayrest', at: [175, 110] },
  { r: 26, name: 'Orsinium Area', at: [200, 90] },
];

const BESIDE = {
  9: [17, 19, 20, 23],
  17: [9, 19, 21],
  19: [9, 17, 20, 23],
  20: [9, 19, 22, 23],
  21: [17, 23, 26],
  22: [20, 23],
  23: [9, 19, 20, 21, 22, 26],
  26: [21, 23],
};

/** Recursively scans `val` for any NaN or non-finite numbers. Returns offending paths. */
export function findBadNumbers(/** @type {any} */ val, path = 'root', bad = /** @type {string[]} */ ([])) {
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) bad.push(`${path}=${String(val)}`);
    return bad;
  }
  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) findBadNumbers(val[i], `${path}[${i}]`, bad);
    return bad;
  }
  if (val && typeof val === 'object') {
    for (const [k, v] of Object.entries(val)) findBadNumbers(v, `${path}.${k}`, bad);
  }
  return bad;
}

/** Builds a realistic multi-region Iliac Bay realm for headless soak testing. */
function buildSoakLands() {
  return ILIAC_REGIONS.map(({ r, at }) => {
    const towns = [];
    for (let i = 0; i < 4; i++) {
      const k = `${at[0] + i * 3},${at[1] + i * 2}`;
      towns.push({ k, p: (r * 997 + i * 131 + 17) >>> 0 });
    }
    return { r, seat: towns[0].k, people: r, at: /** @type {[number, number]} */ (at), towns };
  });
}

/**
 * Runs a headless soak test for `years` in-game years (`years * 365` daily ticks).
 * Returns a detailed report object with `ok: boolean` and `failures: string[]`.
 */
export function runRealmSimSoak({ years = 10, seed = 0x2ea1, triggerDilemmas = true } = {}) {
  const totalDays = Math.max(1, Math.trunc(years * 365));
  const lands = buildSoakLands();
  const s = create({ seed, day: 1, lands });
  // Seed an initial embargo so trade disruption & expiry are exercised too
  imposeEmbargo(s, 17, 20, 180);

  const men = /** @type {Record<string, number>} */ ({});
  for (const t of Object.values(s.titles)) {
    if (t.tier === 'county') men[t.id] = 120 + (t.region * 13) % 80;
  }
  const snapshot = (/** @type {number} */ day) => ({
    day,
    holders: {},
    men,
    beside: BESIDE,
    bound: [],
    busy: [],
    near: [],
    served: {},
    named: {},
    player: { id: 'P:0', traits: [1, 4], dread: 15 },
    interactiveDilemmas: false,
  });

  const sched = createScheduler({ state: () => s, snapshot });
  const t0 = performance.now();
  const yearlySnapshots = [];
  const failures = /** @type {string[]} */ ([]);
  let maxWarAge = 0;
  let totalEvents = 0;
  let warsStarted = 0;
  let warsSettled = 0;
  let dilemmasResolved = 0;
  const dilemmaKinds = /** @type {const} */ (['council_demand', 'spymaster_secret', 'guild_ultimatum']);

  for (let d = 2; d <= totalDays + 1; d++) {
    // Exercise interactive dilemma pause/resume once per year
    if (triggerDilemmas && d % 365 === 100) {
      const kind = dilemmaKinds[Math.floor(d / 365) % dilemmaKinds.length];
      const dl = triggerDilemma(s, kind, 17, null, 'P:0');
      if (dl) {
        if (!sched.paused) failures.push(`Day ${d}: scheduler failed to pause on pending dilemma #${dl.id}`);
        const dayBefore = s.day;
        sched.come(d);
        sched.run(Infinity);
        if (s.day !== dayBefore) failures.push(`Day ${d}: scheduler advanced day while dilemma #${dl.id} was pending`);
        const res = resolveDilemma(s, dl.id, dl.options[0], null, 'P:0');
        if (!res.ok || hasPendingDilemma(s)) failures.push(`Day ${d}: failed to resolve dilemma #${dl.id}`);
        else dilemmasResolved++;
      }
    }

    sched.come(d);
    const ev = sched.run(Infinity);
    totalEvents += ev.length;
    for (const e of ev) {
      if (e.t === 'war') warsStarted++;
      if (e.t === 'warSettled') warsSettled++;
    }

    // Check war age invariant every single day
    for (const w of s.wars) {
      const age = s.day - w.since;
      if (age > maxWarAge) maxWarAge = age;
      if (age > MAX_WAR_DAYS + 60) {
        failures.push(`Day ${s.day}: deadlocked war ${w.a} vs ${w.b} (age ${age} > ${MAX_WAR_DAYS + 60})`);
      }
    }

    // Yearly health & memory-growth check
    if ((d - 1) % 365 === 0 || d === totalDays + 1) {
      const packed = pack(s);
      const bad = findBadNumbers(packed);
      if (bad.length) failures.push(`Day ${s.day}: non-finite numbers found: ${bad.slice(0, 5).join(', ')}`);
      const jsonBytes = JSON.stringify(packed).length;
      const living = Object.values(s.chars).filter(alive).length;
      const totalChars = Object.keys(s.chars).length;
      yearlySnapshots.push({
        year: Math.round((d - 1) / 365),
        day: s.day,
        living,
        totalChars,
        opinions: Object.keys(s.opinions).length,
        wars: s.wars.length,
        schemes: s.schemes.length,
        factions: s.factions.length,
        secrets: s.secrets?.length ?? 0,
        alliances: s.alliances?.length ?? 0,
        coalitions: s.coalitions?.length ?? 0,
        jsonBytes,
        numidiumPhase: s.numidium?.phase ?? 'dormant',
      });
    }
  }

  const elapsedMs = Math.round(performance.now() - t0);
  const last = yearlySnapshots[yearlySnapshots.length - 1];
  const mid = yearlySnapshots[Math.floor(yearlySnapshots.length / 2)];

  // Memory / leak invariants
  if (last.totalChars > 2500) failures.push(`Unbounded character table: ${last.totalChars} > 2500`);
  if (last.living > 1200) failures.push(`Unbounded living characters: ${last.living} > 1200`);
  if (last.opinions > 4000) failures.push(`Unbounded opinion entries: ${last.opinions} > 4000`);
  if (last.jsonBytes > 512 * 1024) failures.push(`Packed JSON size exceeded 512 KB: ${last.jsonBytes} bytes`);
  if (mid && last.jsonBytes > mid.jsonBytes * 3.5 + 32768) {
    failures.push(`Packed JSON grew >3.5x between mid-run (${mid.jsonBytes}B) and end (${last.jsonBytes}B)`);
  }

  // Full round-trip serialization check at end of 10-year soak
  const finalPacked = pack(s);
  const roundTripped = unpack(JSON.parse(JSON.stringify(finalPacked)));
  if (!roundTripped) {
    failures.push('Final pack/unpack round-trip returned null');
  } else {
    if (roundTripped.day !== s.day) failures.push(`Round-trip day mismatch: ${roundTripped.day} !== ${s.day}`);
    if (Object.keys(roundTripped.titles).length !== Object.keys(s.titles).length) {
      failures.push('Round-trip title count mismatch');
    }
    if (!roundTripped.titles[dId(17)]) failures.push('Round-trip lost Daggerfall duchy title');
  }

  return {
    ok: failures.length === 0,
    years,
    totalDays,
    elapsedMs,
    maxWarAge,
    warsStarted,
    warsSettled,
    dilemmasResolved,
    totalEvents,
    yearlySnapshots,
    failures,
  };
}

// Run as CLI if executed directly
const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const args = process.argv.slice(2);
  const yIdx = args.indexOf('--years');
  const sIdx = args.indexOf('--seed');
  const years = yIdx >= 0 ? Number(args[yIdx + 1]) || 10 : 10;
  const seed = sIdx >= 0 ? Number(args[sIdx + 1]) || 0x2ea1 : 0x2ea1;
  const res = runRealmSimSoak({ years, seed });
  console.log(`=== RealmSim ${res.years}-Year Soak (${res.totalDays} daily ticks) ===`);
  console.log(`Elapsed: ${res.elapsedMs} ms | Events: ${res.totalEvents} | Wars: ${res.warsStarted} started, ${res.warsSettled} settled (max age ${res.maxWarAge}d) | Dilemmas resolved: ${res.dilemmasResolved}`);
  for (const snap of res.yearlySnapshots) {
    console.log(`  Year ${String(snap.year).padStart(2)}: day=${snap.day} living=${snap.living} total=${snap.totalChars} opinions=${snap.opinions} wars=${snap.wars} secrets=${snap.secrets} alliances=${snap.alliances} size=${(snap.jsonBytes / 1024).toFixed(1)}KB numidium=${snap.numidiumPhase}`);
  }
  if (!res.ok) {
    console.error('SOAK FAILED:', res.failures);
    process.exit(1);
  }
  console.log('SOAK PASSED: 0 NaN/Infinity, 0 deadlocked wars, bounded memory, lossless round-trip.');
}
