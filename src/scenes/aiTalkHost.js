// @ts-check
// What a townsperson knows when the player talks in their own words (systems/aiTalk/): read off the living town as it stands, nothing kept here.
import { aiTalkOn, createAiTalk } from '../systems/aiTalk/aiTalk.js';
import { getPurse, saidJob } from '../systems/npcAutonomy/npcAutonomyStore.js';

// A deed the town talks of (livingTown.js deedNews), as the AI is told it. English: it is read by the AI alone, never shown.
/** @param {{ kind: string, who: string, seen: boolean, watch?: boolean }} d */
const deedWords = (d) => ({
  slain: `${d.who} was killed${d.seen ? ' by the one speaking to you, and people saw it' : '; nobody knows by whom'}.`,
  died: `${d.who} died fighting beside the one speaking to you.`,
  killed: `${d.who}${d.watch ? ' of the town watch' : ''} was cut down in the street.`,
  home: `A keepsake of ${d.who}, lost below, was carried home by the one speaking to you.`,
  routed: `The bandits of ${d.who} were routed by the one speaking to you.`,
  held: `${d.who} was robbed on the road by the one speaking to you.`,
}[d.kind] ?? '');

/** @param {{ player: () => any, memory: (person: any) => string|null, taken: (person: any, taste: number) => void }} o */
export const createAiTalkHost = ({ player, memory, taken }) =>
  /** The conversation with this body, or null for one who does not talk so: with the switch off, nobody; else a town's people, but never its watch.
   *  @param {any} person @param {() => number} tone @returns {ReturnType<typeof createAiTalk>|null} */
  (person, tone) => {
    const res = person?.living?.res, town = person?.living?.town;
    if (!aiTalkOn() || !res?.id || !town || res.guard) return null;
    const day = () => town.dayOf(town._liveMinute());
    return createAiTalk({
      id: res.id, name: res.name, day, taken: (taste) => taken(person, taste),
      facts: () => {
        const me = player(), at = town.o.town, key = `${at?.px},${at?.py}`, purse = getPurse(key, res.id), card = town.regardCard(person), minute = town._liveMinute();
        const deeds = (town.deedNews(minute) ?? []).slice(0, 4).map((/** @type {any} */ d) => deedWords(d)).filter(Boolean);
        return {
          name: res.name, sex: res.sex, race: res.race, job: saidJob(key, res, null) ?? res.job, town: town.o.townName ?? at?.name, region: town.o.regionName,
          regard: card ? `${card.standing}, ${Math.trunc(card.regard)} on a scale from -100 (hatred) to 100 (devotion)` : undefined,
          kin: town.kinOf(res).map((/** @type {any} */ k) => k.name), purse: purse ? (purse.coin < 5 ? 'nearly empty' : `about ${Math.round(purse.coin)} gold`) : undefined, hungry: (purse?.hunger ?? 0) > 0,
          hour: Math.floor((((minute % 1440) + 1440) % 1440) / 60), weather: town.o.weather?.() ?? null, deeds, memory: memory(person), player: me?.name, playerRace: me?.race, tone: tone(),
        };
      },
    });
  };
