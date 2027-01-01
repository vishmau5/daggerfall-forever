// @ts-check
// THE REALM SIMULATION, PHASE 3 — GUILD ESTATES (Daggerfall Ultimate): Mages, Fighters, Thieves, and Temples with Loyalty & Influence (0..100)
// affecting shop prices, tax yields, and city guard strength. Pure & headless.
import { mix } from '../cityEvents/cityEventLaw.js';
import { dice } from './characters.js';
import { dId } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').EstateKind} EstateKind @typedef {import('./types.d.ts').RegionEstates} RegionEstates @typedef {import('./types.d.ts').Event} Event */

export const ESTATE_KINDS = Object.freeze(/** @type {readonly EstateKind[]} */ (['mages', 'fighters', 'thieves', 'temples']));
const clamp100 = (/** @type {number} */ n) => Math.max(0, Math.min(100, Math.round(n)));

/** Ensures a region has initialized Guild Estates (deterministic from region + seed). */
export function ensureEstates(/** @type {RealmState} */ s, /** @type {number} */ region) {
  const map = (s.estates ??= {});
  if (map[region]) return map[region];
  const base = (/** @type {number} */ salt) => 40 + (mix(mix(s.seed, region), salt) % 25);
  map[region] = {
    mages: { loyalty: base(0xe1), influence: base(0xe2) },
    fighters: { loyalty: base(0xe3), influence: base(0xe4) },
    thieves: { loyalty: base(0xe5), influence: Math.max(15, base(0xe6) - 15) },
    temples: { loyalty: base(0xe7), influence: base(0xe8) },
  };
  return map[region];
}

/** Adjusts an estate's loyalty and/or influence in `region`. */
export function shiftEstate(/** @type {RealmState} */ s, /** @type {number} */ region, /** @type {EstateKind} */ kind, loyaltyDelta = 0, influenceDelta = 0, /** @type {Event[]|null} */ out = null) {
  if (!ESTATE_KINDS.includes(kind)) return null;
  const reg = ensureEstates(s, region);
  const st = reg[kind];
  st.loyalty = clamp100(st.loyalty + loyaltyDelta);
  st.influence = clamp100(st.influence + influenceDelta);
  if (out && (Math.abs(loyaltyDelta) >= 10 || Math.abs(influenceDelta) >= 10)) {
    out.push({ t: 'estateShifted', day: s.day, region, estate: kind, loyalty: st.loyalty, influence: st.influence });
  }
  return st;
}

/**
 * Computes gameplay modifiers from a region's 4 Guild Estates:
 * - `shopPriceMult`: Mages & Thieves loyalty/influence shift prices (`0.80..1.25`; lower = cheaper for buyer).
 * - `taxYieldMult`: Temples & Thieves affect tax efficiency (`0.70..1.30`).
 * - `guardStrengthMult`: Fighters loyalty/influence vs Thieves influence shifts guard strength (`0.70..1.35`).
 */
export function estateModifiers(/** @type {RealmState} */ s, /** @type {number} */ region) {
  const reg = s.estates?.[region];
  if (!reg) return { shopPriceMult: 1, taxYieldMult: 1, guardStrengthMult: 1 };
  const weight = (/** @type {EstateKind} */ k) => ((reg[k].loyalty - 50) / 50) * (0.4 + reg[k].influence / 100);
  const shopPriceMult = Math.max(0.8, Math.min(1.25, Math.round((1 - weight('mages') * 0.08 + ((reg.thieves.influence - 50) / 100) * 0.12 - weight('temples') * 0.05) * 100) / 100));
  const taxYieldMult = Math.max(0.7, Math.min(1.3, Math.round((1 + weight('temples') * 0.12 + weight('mages') * 0.06 - (reg.thieves.influence / 100) * 0.15) * 100) / 100));
  const guardStrengthMult = Math.max(0.7, Math.min(1.35, Math.round((1 + weight('fighters') * 0.22 - ((reg.thieves.influence - 40) / 100) * 0.14) * 100) / 100));
  return { shopPriceMult, taxYieldMult, guardStrengthMult };
}

/** Monthly passive drift for initialized estates (war lowers Fighters/Temples loyalty if protracted, thieves thrive in chaos). */
export function monthlyEstates(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  if (!s.estates) return;
  for (const [rStr, reg] of Object.entries(s.estates)) {
    const r = Number(rStr);
    const atWar = s.wars.some((w) => w.a === dId(r) || w.b === dId(r));
    const ctrl = s.control?.[r] ?? 80;
    for (const k of ESTATE_KINDS) {
      const st = reg[k];
      // Gentle drift toward equilibrium 50
      if (st.loyalty > 52) st.loyalty = clamp100(st.loyalty - 1);
      else if (st.loyalty < 48) st.loyalty = clamp100(st.loyalty + 1);
      if (k === 'thieves' && ctrl < 50) st.influence = clamp100(st.influence + 2);
      if (k === 'fighters' && atWar) st.influence = clamp100(st.influence + 1);
    }
    // Estate crisis if any estate has very high influence (>=85) and very low loyalty (<=20)
    for (const k of ESTATE_KINDS) {
      if (reg[k].influence >= 85 && reg[k].loyalty <= 20 && dice(s, r * 31 + k.length, 0xe9, 12) === 0) {
        out.push({ t: 'estateUnrest', day: s.day, region: r, estate: k, loyalty: reg[k].loyalty, influence: reg[k].influence });
      }
    }
  }
}
