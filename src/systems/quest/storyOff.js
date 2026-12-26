// @ts-check
// THE MAIN STORY PUT AWAY (Daggerfall Ultimate): alone and among friends the main quest never starts - its opener, the commission that hands
// it over, the curse beside it and every step after - and one under way in an older save is let go as it loads. The conquest quests stand in
// its place (systems/politics/conquestQuests.js). The player's own row brings it back (`mainStory`); a public server is never touched.
import { getPref } from '../uiPrefs.js';
import { isStartQuestName } from '../starts/starts.js';

let _here = false;
/** Told once, as the world mounts: whether this game is the player's own or a friend's. */
export const setStoryOffHere = (/** @type {boolean} */ on) => { _here = !!on; };
export const storyOff = () => _here && getPref('mainStory') !== true;
/** The story's own files: S and seven figures (never the guilds' own and the aftermath filed there, quest/machine.js isMainStoryQuest), its opener, a start's commission. */
export const isStoryName = (/** @type {any} */ name) => (/^S\d{7}$/i.test(String(name ?? '')) && !/^S0000[15]\d\d$/i.test(String(name))) || /^_BRISIEN$/i.test(String(name ?? '')) || isStartQuestName(name);
/** Let go of what an older save holds of it. Answers how many. */
export function putStoryAway(/** @type {any} */ machine) {
  if (!storyOff() || !machine?.quests) return 0;
  const live = [...machine.quests.values()].filter((q) => isStoryName(q?.questName));
  for (const q of live) { try { machine.removeQuest(q); } catch (e) { console.warn('[quest] the story did not let go', q?.questName, /** @type {any} */ (e)?.message ?? e); } }
  machine.storyEnded?.clear?.();
  machine.storyStarted?.clear?.();   // nothing of it begun: with the row on again, the next load hands the commission
  if (machine.spine) { machine.spine.opened = false; machine.spine.ran = false; }
  return live.length;
}
