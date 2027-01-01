// @ts-check
// THE REALM SIMULATION, POLITICAL MAP MODES & GRAND STRATEGY INSPECTOR (Daggerfall Ultimate):
// Pure headless data bridge producing a fixed 71x4 RGBA8 lookup buffer for WebGL2 / UI overlays without touching DOM or WebGL.
import { mix } from '../cityEvents/cityEventLaw.js';
import { alive, isPlayer } from './characters.js';
import { aeOf } from './coalitions.js';
import { controlModifiers, controlOf } from './control.js';
import { houseOf } from './dynasties.js';
import { ensureEstates, ESTATE_KINDS, estateModifiers } from './estates.js';
import { might } from './factions.js';
import { ensureNumidium } from './numidium.js';
import { opinion } from './opinions.js';
import { dId } from './titles.js';
import { ensureTrade, tradeSummaryFor } from './trade.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Snapshot} Snapshot @typedef {import('./types.d.ts').PoliticalMapMode} PoliticalMapMode */

export const REGION_COUNT = 71;
export const POLITICAL_MAP_MODES = Object.freeze(/** @type {readonly PoliticalMapMode[]} */ (['off', 'realm', 'opinion', 'dread', 'faction']));

export function nextPoliticalMapMode(/** @type {PoliticalMapMode} */ mode) {
  const idx = POLITICAL_MAP_MODES.indexOf(mode);
  return POLITICAL_MAP_MODES[(idx + 1) % POLITICAL_MAP_MODES.length];
}

/** Deterministic vibrant RGB color from a realm seed. */
function realmColor(/** @type {number} */ seed) {
  const h = (mix(seed, 0x51a) % 360) / 60;
  const s = 0.55 + ((mix(seed, 0x51b) % 30) / 100);
  const v = 0.72 + ((mix(seed, 0x51c) % 20) / 100);
  const c = v * s, x = c * (1 - Math.abs((h % 2) - 1)), m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 1) { r = c; g = x; }
  else if (h < 2) { r = x; g = c; }
  else if (h < 3) { g = c; b = x; }
  else if (h < 4) { g = x; b = c; }
  else if (h < 5) { r = x; b = c; }
  else { r = c; b = x; }
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

/** Walks up liege chain to find the top sovereign title for a duchy. */
function sovereignOf(/** @type {RealmState} */ s, /** @type {string} */ titleId) {
  let cur = s.titles[titleId] ?? null;
  for (let i = 0; i < 4 && cur?.liege && s.titles[cur.liege]; i++) cur = s.titles[cur.liege];
  return cur;
}

/** Lightweight cache signature so renderers rebuild/upload only when state or mode changes. */
export function politicalMapSig(/** @type {RealmState|null} */ s, /** @type {PoliticalMapMode} */ mode, viewerId = '') {
  if (!s || mode === 'off') return 'off';
  return `${mode}:${s.day}:${s.next}:${s.wars.length}:${s.factions.length}:${s.risings?.length ?? 0}:${viewerId}`;
}

/**
 * Builds a flat `Uint8Array(71 * 4)` RGBA8 region lookup table + per-region summary.
 * Reuses `targetRgba` when provided for zero-GC updates.
 */
export function buildPoliticalMapData(/** @type {RealmState} */ s, /** @type {Snapshot|null} */ snap, /** @type {PoliticalMapMode} */ mode, viewerId = 'P:me', targetRgba = /** @type {Uint8Array|null} */ (null)) {
  const rgba = targetRgba && targetRgba.length >= REGION_COUNT * 4 ? targetRgba : new Uint8Array(REGION_COUNT * 4);
  rgba.fill(0);
  const sig = politicalMapSig(s, mode, viewerId);
  const regions = new Array(REGION_COUNT);
  if (mode === 'off') return { mode, sig, rgba, regions };

  for (let r = 0; r < REGION_COUNT; r++) {
    const d = s.titles[dId(r)];
    const holderId = d?.holder ?? null;
    const holder = holderId && !isPlayer(holderId) ? s.chars[holderId] : null;
    const off = r * 4;
    if (!d || !holderId || (!isPlayer(holderId) && !alive(holder))) {
      regions[r] = null;
      continue;
    }

    const sov = sovereignOf(s, d.id);
    const sovHolder = sov?.holder && !isPlayer(sov.holder) ? s.chars[sov.holder] : null;
    const house = houseOf(s, sovHolder ?? holder);

    if (mode === 'realm') {
      const seed = sovHolder?.seed ?? (sov ? mix(sov.region, 0x101) : r);
      const [cr, cg, cb] = isPlayer(sov?.holder) ? [232, 185, 58] : realmColor(seed);
      rgba[off] = cr; rgba[off + 1] = cg; rgba[off + 2] = cb; rgba[off + 3] = 155;
      regions[r] = { region: r, sovereign: sov?.id ?? d.id, house: house?.name ?? null, holder: holderId };
    } else if (mode === 'opinion') {
      const val = isPlayer(holderId) ? 100 : opinion(s, holderId, viewerId);
      const t = (val + 100) / 200; // 0 (red) .. 0.5 (neutral) .. 1 (green)
      const cr = t < 0.5 ? 210 : Math.round(210 * (1 - (t - 0.5) * 2) + 46 * ((t - 0.5) * 2));
      const cg = t < 0.5 ? Math.round(52 + 148 * (t * 2)) : Math.round(200 - 15 * ((t - 0.5) * 2));
      const cb = 64;
      rgba[off] = cr; rgba[off + 1] = cg; rgba[off + 2] = cb; rgba[off + 3] = Math.round(70 + Math.abs(val) * 1.1);
      regions[r] = { region: r, opinion: val, holder: holderId };
    } else if (mode === 'dread') {
      const dread = holder?.dread ?? 0;
      const k = Math.max(0, Math.min(1, dread / 100));
      rgba[off] = Math.round(110 + 115 * k);
      rgba[off + 1] = Math.round(90 * (1 - k) + 28 * k);
      rgba[off + 2] = Math.round(120 * (1 - k) + 96 * k);
      rgba[off + 3] = Math.round(35 + 175 * k);
      regions[r] = { region: r, dread: Math.round(dread), holder: holderId };
    } else if (mode === 'faction') {
      const rising = (s.risings ?? []).find((ri) => ri.liege === holderId);
      const facs = s.factions.filter((f) => f.against === holderId);
      let strength = rising ? Math.max(1, rising.n) : 0;
      if (!rising && facs.length) {
        for (const f of facs) {
          const m = snap ? might(s, snap, f) : Math.min(1.5, f.members.length * 0.3);
          if (m > strength) strength = m;
        }
      }
      const k = Math.max(0, Math.min(1, strength));
      rgba[off] = Math.round(220 * k + 60 * (1 - k));
      rgba[off + 1] = Math.round(165 * (1 - k * 0.75));
      rgba[off + 2] = Math.round(50 * (1 - k));
      rgba[off + 3] = strength > 0.05 ? Math.round(65 + 165 * k) : 20;
      regions[r] = { region: r, factionStrength: Math.round(strength * 100), rising: !!rising, holder: holderId };
    }
  }
  return { mode, sig, rgba, regions };
}

/**
 * Pure headless Grand Strategy (Phase 3) diagnostic summary for console debugging.
 * Covers all 5 Phase 3 systems: Guild Estates, Iliac Bay Trade/Embargoes, AE/Coalitions, Regional Control, and Numidium Crisis.
 */
export function inspectGrandStrategy(/** @type {RealmState} */ s, region = 17) {
  const est = ensureEstates(s, region);
  const estMod = estateModifiers(s, region);
  const tr = ensureTrade(s);
  const trSum = tradeSummaryFor(s, region);
  const ctrl = controlModifiers(s, region);
  const num = ensureNumidium(s);
  const topAE = Object.entries(s.ae ?? {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([id, val]) => `${s.chars[id]?.name ?? id}:${Math.round(val)}`);
  const estateStr = ESTATE_KINDS.map((k) => `${k}(L${est[k].loyalty}/I${est[k].influence})`).join(' ');
  const progressStr = Object.entries(num.progress).map(([r, v]) => `r${r}:${v}%`).join(' ');
  return [
    `[GrandStrategy Day ${s.day} | Region ${region}]`,
    `1) Estates: ${estateStr} | shop x${estMod.shopPriceMult} tax x${estMod.taxYieldMult} guards x${estMod.guardStrengthMult}`,
    `2) Trade: ${tr.routes.length} routes (${tr.routes.filter((x) => !x.disrupted).length} active, ${tr.embargoes.length} embargoes) | r${region}: ${trSum.activeRoutes} active / ${trSum.disruptedRoutes} disrupted (+${trSum.monthlyIncome}g/mo)`,
    `3) AE & Coalitions: ${(s.coalitions ?? []).length} active coalitions | top AE: ${topAE.length ? topAE.join(', ') : 'none'} (r${region} ruler AE ${Math.round(aeOf(s, s.titles[dId(region)]?.holder ?? ''))})`,
    `4) Control: ${controlOf(s, region)}/100 | tax x${ctrl.taxMult} bandits x${ctrl.banditSpawnMult} dungeons x${ctrl.dungeonThreatMult}`,
    `5) Numidium Crisis: phase=${num.phase} tension=${num.tension} totem=${num.totemHolder ?? 'none'} mantella=${num.mantellaHolder ?? 'none'} winner=${num.winner ?? 'none'} | ${progressStr}`,
  ].join('\n');
}
