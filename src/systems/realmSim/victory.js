// @ts-check
// THE REALM SIMULATION — CAMPAIGN VICTORY & WARP IN THE WEST EPILOGUE (Daggerfall Ultimate):
// 4 Victory triggers: Hegemony, Diplomatic Dominance, Economic Monopoly, and Numidium Activation.
// Generates a structured Chronicle Epilogue for the end-of-campaign screen. Pure & headless.
import { alliesOf } from './alliances.js';
import { alive, isPlayer } from './characters.js';
import { ensureEstates } from './estates.js';
import { opinion } from './opinions.js';
import { dId, heldBy } from './titles.js';
import { ensureTrade, tradeSummaryFor } from './trade.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').CampaignVictory} CampaignVictory @typedef {import('./types.d.ts').VictoryKind} VictoryKind */

export const HEGEMONY_DUCHIES = 5;
export const DIPLOMATIC_ALLIANCES = 4;
export const ECONOMIC_GOLD = 8000;

/** Counts duchies directly held or vassalized by `rulerId`. */
function controlledDuchies(/** @type {RealmState} */ s, /** @type {string} */ rulerId) {
  let n = 0;
  for (const t of Object.values(s.titles)) {
    if (t.tier !== 'duchy') continue;
    if (t.holder === rulerId) { n++; continue; }
    if (t.liege && s.titles[t.liege]?.holder === rulerId) n++;
  }
  return n;
}

/** Evaluates all 4 victory triggers and latches `s.victory` when one is met. */
export function checkVictory(/** @type {RealmState} */ s, /** @type {Event[]|null} */ out = null) {
  if (s.victory) return s.victory;

  // 1. Numidium Activation (Warp in the West)
  if (s.numidium && (s.numidium.phase === 'activated' || s.numidium.phase === 'resolved') && s.numidium.winner != null) {
    const winnerRegion = s.numidium.winner;
    const holder = s.titles[dId(winnerRegion)]?.holder ?? `R:${winnerRegion}`;
    return latchVictory(s, 'numidium', holder, winnerRegion, out);
  }

  // Evaluate candidate sovereigns (duchy/kingdom holders)
  const candidates = new Set();
  for (const t of Object.values(s.titles)) {
    if ((t.tier === 'duchy' || t.tier === 'kingdom') && t.holder) candidates.add(t.holder);
  }

  for (const id of candidates) {
    if (!isPlayer(id) && !alive(s.chars[id])) continue;
    const primaryTitle = heldBy(s, id).find((t) => t.tier === 'duchy' || t.tier === 'kingdom');
    const reg = primaryTitle?.region ?? 17;

    // 2. Hegemony
    if (controlledDuchies(s, id) >= HEGEMONY_DUCHIES) {
      return latchVictory(s, 'hegemony', id, reg, out);
    }

    // 3. Diplomatic Dominance
    const allies = alliesOf(s, id);
    if (allies.length >= DIPLOMATIC_ALLIANCES) {
      let sumOp = 0;
      for (const al of allies) sumOp += opinion(s, al, id);
      if (sumOp / allies.length >= 25) {
        return latchVictory(s, 'diplomatic', id, reg, out);
      }
    }

    // 4. Economic Monopoly
    const gold = isPlayer(id) ? 0 : (s.chars[id]?.gold ?? 0);
    if (gold >= ECONOMIC_GOLD) {
      ensureTrade(s);
      const tr = tradeSummaryFor(s, reg);
      const est = ensureEstates(s, reg);
      const avgLoyalty = (est.mages.loyalty + est.fighters.loyalty + est.thieves.loyalty + est.temples.loyalty) / 4;
      if (tr.activeRoutes >= 3 && tr.disruptedRoutes === 0 && avgLoyalty >= 65) {
        return latchVictory(s, 'economic', id, reg, out);
      }
    }
  }
  return null;
}

/** Latches a victory onto `s.victory` and emits `campaignVictory`. */
export function latchVictory(/** @type {RealmState} */ s, /** @type {VictoryKind} */ kind, /** @type {string} */ winnerId, /** @type {number} */ region, /** @type {Event[]|null} */ out = null) {
  const titles = {
    hegemony: 'Hegemony of the Iliac Bay',
    diplomatic: 'The Grand Concordat of High Rock & Hammerfell',
    economic: 'Sovereign of the Abecean Trade Monopoly',
    numidium: 'The Warp in the West',
  };
  const v = /** @type {CampaignVictory} */ ({
    kind,
    winnerId,
    region,
    day: s.day,
    yearsElapsed: Math.max(1, Math.round((s.day - s.day0) / 365)),
    title: titles[kind],
    chronicle: buildChronicleEpilogue(s, kind, winnerId, region),
  });
  s.victory = v;
  if (out) out.push({ t: 'campaignVictory', day: s.day, region, kind, winnerId, title: v.title });
  return v;
}

/** Generates structured Chronicle Epilogue chapters summarizing the campaign's history. */
export function buildChronicleEpilogue(/** @type {RealmState} */ s, /** @type {VictoryKind} */ kind, /** @type {string} */ winnerId, /** @type {number} */ region) {
  const winnerChar = !isPlayer(winnerId) ? s.chars[winnerId] : null;
  const winnerName = winnerChar?.name ?? (isPlayer(winnerId) ? 'The Imperial Agent' : `Sovereign of Region ${region}`);
  const livingCount = Object.values(s.chars).filter(alive).length;
  const houseCount = Object.keys(s.houses ?? {}).length;
  const years = Math.max(1, Math.round((s.day - s.day0) / 365));

  const climax =
    kind === 'numidium'
      ? `The Brass God walked once more. As the Totem and Mantella aligned under ${winnerName}, time fractured across the Iliac Bay in the miracle known forever as the Warp in the West.`
      : kind === 'hegemony'
        ? `Through steel, siegecraft, and dynastic might, ${winnerName} united the fractured crowns of the Iliac Bay beneath a single uncontested banner.`
        : kind === 'diplomatic'
          ? `Where blades failed, marriages, oaths, and shrewd councilcraft prevailed. ${winnerName} bound the great houses of High Rock and Hammerfell into a lasting concordat.`
          : `Every guildhall, harbor, and ledger from Betony to Wayrest answered to ${winnerName}. Coin accomplished what legions never could.`;

  return [
    { heading: 'I. The Turning of the Era', body: `After ${years} years of intrigue, succession, and war across ${houseCount} noble houses and ${livingCount} living nobles, the balance of the Iliac Bay settled.` },
    { heading: 'II. The Climax', body: climax },
    { heading: 'III. Legacy of the Bay', body: `Active trade routes: ${(s.trade?.routes ?? []).filter((r) => !r.disrupted).length}. Surviving alliances: ${(s.alliances ?? []).length}. Regional control in the capital stands at ${Math.round(s.control?.[region] ?? 80)}/100.` },
  ];
}
