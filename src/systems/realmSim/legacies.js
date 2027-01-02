// @ts-check
// THE REALM SIMULATION — DYNASTY RENOWN & LEGACIES (Daggerfall Ultimate):
// House-wide Renown currency earned monthly by landed dynasty members & activities,
// unlocking permanent multi-generational Dynasty Legacies across 4 tracks (Blood, Warfare, Law, Guile).
// Pure & headless: zero DOM, zero window, zero Math.random.
import legaciesJson from '../../../data/grand-strategy/legacies.json' with { type: 'json' };
import { alive } from './characters.js';
import { heldBy } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event */

export const LEGACY_DATA = Object.freeze(legaciesJson);
export const LEGACY_TRACKS = Object.freeze(LEGACY_DATA.tracks);

/** Ensures a House's Dynasty Renown & unlocked Legacy track tiers exist on `s.dynastyLegacies`. */
export function ensureDynastyLegacy(/** @type {RealmState} */ s, /** @type {string} */ houseId) {
  s.dynastyLegacies ??= {};
  if (!s.dynastyLegacies[houseId]) {
    s.dynastyLegacies[houseId] = {
      renown: 0,
      tracks: { blood: 0, warfare: 0, law: 0, guile: 0 },
    };
  }
  return s.dynastyLegacies[houseId];
}

/** Grants Renown to a Dynasty House. */
export function addHouseRenown(/** @type {RealmState} */ s, /** @type {string} */ houseId, /** @type {number} */ amount, /** @type {Event[]|null} */ out = null) {
  if (!houseId || amount <= 0) return 0;
  const dl = ensureDynastyLegacy(s, houseId);
  dl.renown = Math.min(99999, Math.round(dl.renown + amount));
  if (out) out.push({ t: 'renownGained', day: s.day, houseId, amount: Math.round(amount), total: dl.renown });
  return dl.renown;
}

/** Unlocks the next permanent Dynasty Legacy tier in `trackId` for `houseId`. */
export function unlockDynastyLegacy(/** @type {RealmState} */ s, /** @type {string} */ houseId, /** @type {string} */ trackId, /** @type {Event[]|null} */ out = null) {
  const track = LEGACY_TRACKS.find((t) => t.id === trackId);
  if (!track) return { ok: false, reason: 'Unknown legacy track.' };
  const dl = ensureDynastyLegacy(s, houseId);
  const curTier = dl.tracks[trackId] ?? 0;
  const nextSpec = track.tiers.find((t) => t.tier === curTier + 1);
  if (!nextSpec) return { ok: false, reason: `${track.name} legacy is already maxed.` };
  if (dl.renown < nextSpec.cost) {
    return { ok: false, reason: `Need ${nextSpec.cost} Renown (have ${dl.renown}).` };
  }
  dl.renown -= nextSpec.cost;
  dl.tracks[trackId] = nextSpec.tier;
  if (out) {
    out.push({
      t: 'legacyUnlocked',
      day: s.day,
      houseId,
      trackId,
      tier: nextSpec.tier,
      legacyName: nextSpec.name,
    });
  }
  return { ok: true, tier: nextSpec.tier, legacy: nextSpec };
}

/** Computes permanent house-wide bonuses from all unlocked Dynasty Legacies. */
export function dynastyLegacyBonuses(/** @type {RealmState} */ s, /** @type {string} */ houseId) {
  const out = {
    knightProwess: 0,
    stressGainMult: 1,
    opinionBonus: 0,
    maaDamageMult: 1,
    maxKnights: 0,
    levyMult: 1,
    captureBonusPct: 0,
    taxMult: 1,
    tyrannyMult: 1,
    renownMult: 1,
    dreadBonus: 0,
    schemePower: 0,
    ransomMult: 1,
  };
  const dl = s.dynastyLegacies?.[houseId];
  if (!dl) return out;
  for (const track of LEGACY_TRACKS) {
    const unlocked = dl.tracks[track.id] ?? 0;
    for (const tier of track.tiers) {
      if (tier.tier > unlocked) continue;
      const m = /** @type {Record<string, any>} */ (tier.mods ?? {});
      if (m.knightProwess) out.knightProwess += m.knightProwess;
      if (m.stressGainMult) out.stressGainMult *= m.stressGainMult;
      if (m.opinionBonus) out.opinionBonus += m.opinionBonus;
      if (m.maaDamageMult) out.maaDamageMult *= m.maaDamageMult;
      if (m.maxKnights) out.maxKnights += m.maxKnights;
      if (m.levyMult) out.levyMult *= m.levyMult;
      if (m.captureBonusPct) out.captureBonusPct += m.captureBonusPct;
      if (m.taxMult) out.taxMult *= m.taxMult;
      if (m.tyrannyMult) out.tyrannyMult *= m.tyrannyMult;
      if (m.renownMult) out.renownMult *= m.renownMult;
      if (m.dreadBonus) out.dreadBonus += m.dreadBonus;
      if (m.schemePower) out.schemePower += m.schemePower;
      if (m.ransomMult) out.ransomMult *= m.ransomMult;
    }
  }
  return out;
}

/** Monthly Dynasty Renown tick: every living house earns Renown from living members and held titles. */
export function monthlyDynastyRenown(/** @type {RealmState} */ s, /** @type {Event[]|null} */ out = null) {
  const houses = Object.values(s.houses ?? {});
  if (!houses.length) return;
  for (const h of houses) {
    const members = Object.values(s.chars).filter((c) => alive(c) && c.houseId === h.id);
    if (!members.length) continue;
    let gain = Math.min(8, members.length);
    for (const m of members) {
      for (const t of heldBy(s, m.id)) {
        gain += t.tier === 'kingdom' ? 12 : t.tier === 'duchy' ? 6 : 2;
      }
    }
    const mult = dynastyLegacyBonuses(s, h.id).renownMult;
    addHouseRenown(s, h.id, Math.max(2, Math.round(gain * mult)), out);
  }
}
