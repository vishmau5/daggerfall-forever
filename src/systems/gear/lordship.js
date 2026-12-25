// Daggerfall Ultimate - LORDSHIP: the crown of a region makes the player its lord, and a lord may raise a castle there
// (systems/gear/homestead.js stands it beside the homesteads; world/castleModel.js is its shape).
//
// Everything asked of a lord is the game's own: legal standing in the region (court.js legalRepOf), standing with the nobility
// (sGroupReputations) or with the region's ruler (factionRep), and the region's troubles (region/regionConditions.js), which
// cut its taxes. What is kept here is the title alone; the castle's own state (its taxes' rate, its treasury, its court's
// last day) is on the castle's record. Pure but for that one record.
import { registerModSaveData } from '../modSaveData.js';
import { legalRepOf, changeLegalRep } from '../court.js';
import { crownRulerFactionId } from '../crownHall.js';
import { getReputation } from '../faction/factionRep.js';
import { isBanished } from '../standing.js';
import { REGION_FLAGS } from '../region/regionConditions.js';
import { SOCIAL_GROUPS } from '../../formats/factionFile.js';

export const LORDSHIP_VENDOR = 'dff-lordship';
/** What the crown asks of a petitioner, and what its favour is worth with the nobility. */
export const LORD_NEEDS = Object.freeze({ level: 10, legal: 25, noble: 10, gold: 50000 });
export const LORD_HONOUR = 10;
/** Taxes: gold a day at each rate, the most a treasury holds, and what a week of each rate does to the lord's name. */
export const TAX_DAY = Object.freeze([150, 300, 500]);
export const TAX_NAME_WEEK = Object.freeze([1, 0, -3]);
export const VAULT_MAX = 25000;
const LOVED = 60;   // light taxes raise no one's name past this
export const COURT_DAYS = 7;
export const COURT_CASES = 3;
const DAY = 1440;

/** @type {{ region: number } | null} */
let title = null;
const cleanTitle = (v) => (Number.isInteger(v?.region) && v.region >= 0 ? { region: v.region } : null);
registerModSaveData(LORDSHIP_VENDOR, {
  newSaveData: () => ({ v: 1, title: null }),
  getSaveData: () => ({ v: 1, title: cleanTitle(title) }),
  restoreSaveData: (data) => { title = cleanTitle(data?.title); },
});
/** The region the player is lord of, or null. */
export const lordOf = () => title?.region ?? null;

/** The better of the player's name with the nobility and with the region's own ruler. */
export function nobleStanding(entity, region) {
  const noble = Number(entity?.sGroupReputations?.[SOCIAL_GROUPS.Nobility]) || 0, store = entity?.factionRep;
  const ruler = store?.dict ? crownRulerFactionId(store.dict, region) : null;
  return Math.max(noble, ruler == null ? -Infinity : getReputation(store, ruler));
}
/** What a petitioner has of each thing the crown asks, and whether it is enough. */
export function petitionStanding(entity, region) {
  const has = { level: entity?.level ?? 1, legal: legalRepOf(entity, region), noble: nobleStanding(entity, region) };
  return { ...has, ok: has.level >= LORD_NEEDS.level && has.legal >= LORD_NEEDS.legal && has.noble >= LORD_NEEDS.noble };
}
/** The title laid on the player; a first title is an honour among the nobility. */
export function makeLord(entity, region) {
  const first = title == null;
  title = cleanTitle({ region });
  if (first && title && Array.isArray(entity?.sGroupReputations)) {
    const n = SOCIAL_GROUPS.Nobility;
    entity.sGroupReputations[n] = Math.min(100, (Number(entity.sGroupReputations[n]) || 0) + LORD_HONOUR);
  }
  return title != null;
}

const TROUBLES = Object.freeze([
  ['WarBeginning', 'WarOngoing', 'WarLost'], ['PlagueBeginning', 'PlagueOngoing', 'PlagueEnding'], ['FamineBeginning', 'FamineOngoing', 'FamineEnding'], ['BadHarvest'], ['CrimeWave'],
].map((g) => Object.freeze(g.map((f) => REGION_FLAGS[f]))));
/** Whether a region pays its lord at all: not one it has banished, nor one its law holds in contempt. */
export const regionPays = (entity, region, now) => legalRepOf(entity, region) >= 0 && !isBanished(entity, region, now);
/** The gold a castle's region pays in a day: its rate, a quarter more with a garrison to carry it, a third less for each trouble. */
export function taxPerDay(castle, entity) {
  const flags = entity?.regionConditions?.[castle.region]?.flags, troubles = flags ? TROUBLES.filter((g) => g.some((f) => flags[f])).length : 0;
  const garrison = castle.fur.includes('barracks') ? 1.25 : 1;
  return Math.round((TAX_DAY[castle.tax] ?? TAX_DAY[1]) * garrison * (2 / 3) ** troubles);
}
/** The days since the last count, paid into the treasury; each whole week of a rate tells on the lord's name. */
export function gatherTaxes(castle, entity, now) {
  if (!castle.parts.includes('keep') || !Number.isFinite(now)) return 0;
  if (castle.taxed == null || now < castle.taxed) { castle.taxed = now; return 0; }
  const days = Math.floor((now - castle.taxed) / DAY);
  if (days < 1) return 0;
  castle.taxed += days * DAY;
  if (!regionPays(entity, castle.region, now)) return 0;
  const paid = Math.max(0, Math.min(VAULT_MAX - castle.vault, days * taxPerDay(castle, entity)));
  castle.vault += paid;
  const total = castle.week + days, weeks = Math.floor(total / 7), step = TAX_NAME_WEEK[castle.tax] ?? 0;
  castle.week = total % 7;
  const rep = legalRepOf(entity, castle.region);
  const change = step > 0 ? Math.min(weeks * step, Math.max(0, LOVED - rep)) : Math.max(weeks * step, -100 - rep);
  if (change) changeLegalRep(entity, castle.region, change);
  return paid;
}
/** The petitioner waiting at court - { id, gold } - or null until a week after the last. */
export function courtCase(castle, entity, now) {
  if (!castle.fur.includes('keep') || !Number.isFinite(now)) return null;
  if (castle.court != null && now >= castle.court && now - castle.court < COURT_DAYS * DAY) return null;
  return { id: castle.cases % COURT_CASES, gold: 200 + 50 * Math.max(1, Math.min(30, entity?.level ?? 1)) };
}
/** A case judged: granted, the lord is loved the more for it; refused, a little less. The gold is the caller's to take. */
export function judge(castle, entity, granted, now) {
  castle.court = now;
  castle.cases = (castle.cases + 1) % 1000;
  const rep = legalRepOf(entity, castle.region), d = Math.max(-100, Math.min(100, rep + (granted ? 3 : -1))) - rep;
  if (d) changeLegalRep(entity, castle.region, d);
  const folk = entity?.sGroupReputations, c = SOCIAL_GROUPS.Commoners;
  if (Array.isArray(folk)) folk[c] = Math.max(-100, Math.min(100, (Number(folk[c]) || 0) + (granted ? 1 : -1)));
}
