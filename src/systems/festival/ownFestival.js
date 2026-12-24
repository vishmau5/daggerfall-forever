// @ts-check
// OWN-FESTIVAL (Daggerfall Ultimate): THE WITCHES' FESTIVAL ON THE GAME'S OWN CALENDAR. On the public servers it ran on real days in 2026, from
// the account service. In a world of the player's own it comes round every year where Daggerfall keeps it: the week that ends on the 13th of
// Frostfall. The towns are dressed and a Wyrd Sister stands at each tavern's door (world/witchesDecor.js); the Soul Cakes and her wares are an
// account's, and are not here.
import { FESTIVALS } from '../../net/festivalLaw.js';
import { HOLIDAYS, holidayDayOfYear } from '../holidayTables.js';
import { dayOfYearFromMinutes } from '../gameDate.js';
import { ownWorld } from '../online/ownWorld.js';

const NIGHT = holidayDayOfYear(HOLIDAYS.Witches_Festival);
export const OWN_FESTIVAL_DAYS = 7;
/** Whether the game's day is one of the festival's. @param {number} minutes the game's clock */
export const ownFestivalOn = (minutes) => {
  const d = dayOfYearFromMinutes(Math.floor(minutes));
  return d > NIGHT - OWN_FESTIVAL_DAYS && d <= NIGHT;
};
/** An instant inside the festival's days for the dressing to ask of, or undefined: no festival. @param {number} minutes */
export const ownFestivalMs = (minutes) => (ownWorld() && ownFestivalOn(minutes) ? FESTIVALS[0].fromMs + 86_400_000 : undefined);
