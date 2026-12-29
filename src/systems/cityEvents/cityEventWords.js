// @ts-check
// A CITY EVENT IN WORDS: its news, its mark on the held map and its row in the Timers. The words are DFO's
// (systems/toybox/toyboxNews.js, toyboxMarks.js), read off the one event this game holds.
import { t } from '../textManager.js';
import { countdownText } from '../../net/gate/gateLaw.js';
import { CITY_INVASION, INVASION_WAVES, familyOf } from './cityEventLaw.js';

const FAMILY = Object.freeze({
  daedra: () => t('toybox.family.daedra', 'Daedra'),
  undead: () => t('toybox.family.undead', 'Undead'),
  werewolves: () => t('toybox.family.werewolves', 'Werewolves'),
  orcs: () => t('toybox.family.orcs', 'Orcs'),
  humans: () => t('toybox.family.humans', 'Humans'),
  dwemer: () => t('toybox.family.dwemer', 'Dwemer machines'),
});
const familyName = (/** @type {any} */ e) => { const f = familyOf(e); return f ? (/** @type {any} */ (FAMILY)[f.id]?.() ?? f.label) : ''; };
const isInvasion = (/** @type {any} */ e) => e.tb === CITY_INVASION;

/** "Invasion of Wayrest", "Dragon attack on Wayrest". @param {any} e */
export const cityEventTitle = (e) => (isInvasion(e) ? t('toybox.title.invasion', 'Invasion of {city}', { city: e.nm }) : t('toybox.title.dragon', 'Dragon attack on {city}', { city: e.nm }));
/** "Begins in 9:42". @param {any} e @param {number} now */
export const cityEventWhen = (e, now) => t('toybox.tip.begins', 'Begins in {time}', { time: countdownText(Math.max(0, e.go - now)) });

/** Its news at a moment: `told`, `go`, `boss`, `won`, `fled`. @param {any} e @param {string} moment @param {number} now */
export function cityEventNews(e, moment, now) {
  const city = e.nm;
  if (isInvasion(e)) switch (moment) {
    case 'told': return t('dff.city.invasion.told', '{family} march on {city}! The siege begins in {time}. The city is marked on your map', { family: familyName(e), city, time: countdownText(Math.max(0, e.go - now)) });
    case 'go': return t('dff.city.invasion.go', '{city} is under siege and calls upon the aid of all heroes!', { city });
    case 'boss': return t('toybox.invasion.boss', 'Something vast rises from the ground of {city}.', { city });
    case 'won': return t('toybox.invasion.won', 'The siege of {city} is broken. Its heroes are rewarded.', { city });
    case 'fled': return t('dff.city.invasion.fled', 'The siege of {city} is over. No hero broke it.', { city });
    default: return '';
  }
  switch (moment) {
    case 'told': return t('dff.city.dragon.told', 'A Dwarven Dragon is seen near {city}! It lands in {time}. The city is marked on your map', { city, time: countdownText(Math.max(0, e.go - now)) });
    case 'go': return t('toybox.dragon.lands', 'The Dwarven Dragon descends on {city}!', { city });
    case 'won': return t('dff.city.dragon.won', 'The Dwarven Dragon of {city} is slain.', { city });
    case 'fled': return t('dff.city.dragon.fled', 'The Dwarven Dragon has left {city}.', { city });
    default: return '';
  }
}

/** What it is doing, once begun. @param {any} e @param {any} state the invasion's last state */
function doing(e, state) {
  if (!isInvasion(e)) return t('toybox.state.dragonIn', 'The Dwarven Dragon is in the streets');
  if (state?.ph) return t('toybox.state.bossUp', 'Its master has risen. Bring it down');
  return t('toybox.state.wave', 'Wave {n} of {of}', { n: Math.max(1, state?.w ?? 0), of: INVASION_WAVES });
}
/** Its mark on the held map (ui/eventMapMarks.js's shape). @param {any} e @param {number} now @param {any} state */
export function cityEventMark(e, now, state) {
  const inv = isInvasion(e), coming = now < e.go, time = countdownText(coming ? e.go - now : Math.max(0, e.ue - now));
  const text = inv
    ? coming ? t('toybox.map.invasionIn', 'Invasion in {time}', { time }) : t('toybox.map.invasionActive', 'Invasion Active')
    : coming ? t('toybox.map.dragonIn', 'Dragon Attack in {time}', { time }) : t('toybox.map.dragonFor', 'Dragon Attacking for {time}', { time });
  const lines = [e.nm];
  if (inv) lines.push(t('toybox.tip.invading', '{family} invading', { family: familyName(e) }));
  lines.push(coming ? cityEventWhen(e, now) : doing(e, state));
  return { key: `city:${e.id}`, px: e.px, py: e.py, label: `${e.nm} - ${text}`, icon: inv ? 'invasion' : 'dragon', text, tip: { title: inv ? t('toybox.tip.invasion', 'Invasion') : t('toybox.tip.dragon', 'Dragon Attack'), lines } };
}
/** Its row in the Timers. @param {any} e @param {number} now @param {any} state */
export function cityEventRow(e, now, state) {
  const base = { id: `city:${e.id}`, kind: 'invasion', title: cityEventTitle(e), where: e.nm, px: e.px, py: e.py };
  if (now >= e.go) return { ...base, detail: doing(e, state), live: true, at: e.ue, until: e.ue, since: e.go };
  return { ...base, detail: isInvasion(e) ? t('toybox.detail.gather', '{family} gather. The siege begins when this runs out', { family: familyName(e) }) : t('toybox.detail.dragon', 'The dragon lands when this runs out'), live: false, at: e.go, until: null, since: e.at };
}
