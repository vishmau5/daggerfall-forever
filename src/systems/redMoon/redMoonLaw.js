// @ts-check
// THE RED MOON (Daggerfall Ultimate): ON WHICH DAY IT COMES, AND HOW MANY DEAD RISE.
//
// WHEN: one game day in every RED_MOON_BLOCK_DAYS, midnight to midnight, drawn from the calendar and the character - so no save holds
// it, a reload never moves it, and two games in co-op (one salt) agree. Pure: the host is redMoon.js, the sky world/redMoonSky.js.
import { MINUTES_PER_DAY, CLASSIC_GAME_START_TIME } from '../gameDate.js';
import { mix } from '../cityEvents/cityEventLaw.js';

export const RED_MOON_KEY = 'redMoon';
export const RED_MOON_BLOCK_DAYS = 14;
/** The least days from one red day to the next. */
export const RED_MOON_GAP_DAYS = 4;
/** A new character's first days, never red. */
export const RED_MOON_GRACE_DAYS = 3;
/** The hour the evening before it is foretold. */
export const RED_MOON_EVE_HOUR = 18;

/** A character's salt. @param {string|null|undefined} id */
export function redMoonSalt(id) {
  let h = 0x811c9dc5;
  for (const c of String(id ?? '')) h = Math.imul(h ^ (c.codePointAt(0) ?? 0), 0x01000193);
  return h >>> 0;
}
/** The red day of a block of days. @param {number} block @param {number} salt */
export const redDayOfBlock = (block, salt) =>
  block * RED_MOON_BLOCK_DAYS + (RED_MOON_GAP_DAYS - 1) + (mix(block, salt) % (RED_MOON_BLOCK_DAYS - RED_MOON_GAP_DAYS + 1));
/** @param {number} day @param {number} salt */
export function isRedMoonDay(day, salt) {
  if (!Number.isFinite(day) || day < Math.floor(CLASSIC_GAME_START_TIME / MINUTES_PER_DAY) + RED_MOON_GRACE_DAYS) return false;
  return redDayOfBlock(Math.floor(day / RED_MOON_BLOCK_DAYS), salt) === day;
}
/** `red` through its day, `eve` from the evening before, else null. @param {number} minutes the sky's clock @param {number} salt */
export function redMoonPhase(minutes, salt) {
  const day = Math.floor(minutes / MINUTES_PER_DAY);
  if (isRedMoonDay(day, salt)) return 'red';
  return minutes - day * MINUTES_PER_DAY >= RED_MOON_EVE_HOUR * 60 && isRedMoonDay(day + 1, salt) ? 'eve' : null;
}
/** The minute the sky is drawn at: the clock's, walked to the nearest midnight by the weight. @param {number} minute @param {number} w */
export function redMoonMinute(minute, w) {
  if (!(w > 0)) return minute;
  const to = minute >= MINUTES_PER_DAY / 2 ? MINUTES_PER_DAY : 0;
  return (minute + (to - minute) * Math.min(1, w)) % MINUTES_PER_DAY;
}

/** Real seconds from stepping outdoors to the first dead, and between the waves. */
export const RED_MOON_FIRST_WAVE_S = 15;
export const RED_MOON_WAVE_S = 25;
/** The dead put down before their necromancer comes. */
export const RED_MOON_KILLS_FOR_LORD = 12;
/** How many rise at once, and how many stand at most. @param {number} level */
export const redMoonWave = (level) => (level < 4 ? { size: 1, most: 3 } : level < 10 ? { size: 2, most: 5 } : { size: 3, most: 8 });
/** The dead's level, as a horde's minions'. @param {number} level */
export const redMoonMinionLevel = (level) => Math.max(1, Math.floor(level * 0.6));
