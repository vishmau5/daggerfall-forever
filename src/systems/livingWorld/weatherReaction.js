// @ts-check
// LIVING WORLD — DYNAMIC WEATHER REACTIONS & SCHEDULE SHIFTS (Daggerfall Ultimate):
// Pure, deterministic rules that let town residents react naturally to rain, thunderstorms, snow, and fog:
//  - Civilians hurry faster when caught outdoors in rain/snow/storms, while on-duty guards keep steady pace.
//  - Outdoor leisure (market, square, stalls) shifts indoors to taverns, temples, or home during wet/severe weather.
//  - Atmospheric Elder Scrolls remarks when passing the player during notable weather.

/** @typedef {'fair'|'fog'|'wet'|'severe'} WeatherBand */

export const WEATHER_HURRY_PACE = 1.45;
export const WEATHER_BRISK_PACE = 1.25;
export const WEATHER_FOG_PACE = 0.92;

/**
 * Normalize a DFU/DFF weather string into a coarse behavioral band so minor sky changes
 * (sunny <-> cloudy <-> overcast) never trigger unnecessary schedule replans.
 * @param {string|null|undefined} weather
 * @returns {WeatherBand}
 */
export function weatherBand(weather) {
  if (!weather) return 'fair';
  const w = String(weather).toLowerCase();
  if (w === 'thunder' || w === 'storm' || w === 'blizzard' || w === 'sandstorm') return 'severe';
  if (w === 'rain' || w === 'snow' || w === 'sleet') return 'wet';
  if (w === 'fog' || w === 'mist') return 'fog';
  return 'fair';
}

/**
 * Whether a resident should seek indoor shelter instead of loitering outdoors in `band`.
 * Guards on duty and soldiers stay out; in severe storms all civilians shelter; in rain/snow
 * ~70% of civilians shelter deterministically by resident slot/seed so streets thin naturally.
 * @param {{ job?: string, guard?: boolean, slot?: number, roll?: string }} res
 * @param {WeatherBand} band
 * @param {boolean} [onDuty]
 * @returns {boolean}
 */
export function shouldShelterInWeather(res, band, onDuty = false) {
  if (band === 'fair' || band === 'fog') return false;
  if (onDuty || res?.guard || res?.job === 'guard' || res?.job === 'soldier') return false;
  if (band === 'severe') return true;
  // 'wet' (rain / snow): deterministic ~70% shelter rate so hardy folk still brave light rain
  const hash = ((res?.slot ?? 0) * 2654435761 + (res?.roll?.charCodeAt(0) ?? 0) * 31) >>> 0;
  return (hash % 10) < 7;
}

/**
 * Choose the preferred indoor shelter spot for a resident seeking cover from bad weather:
 * social drinkers flock to the tavern, pious folk to the temple, everyone else heads home.
 * @param {{ drink?: number, pious?: number }} res
 * @param {{ tavern?: any, temple?: any }} fav
 * @param {any} home
 * @returns {{ kind: 'tavern'|'temple'|'home', spot: any } | null}
 */
export function weatherShelterSpot(res, fav, home) {
  if ((res?.drink ?? 0) >= 0.45 && fav?.tavern) return { kind: 'tavern', spot: fav.tavern };
  if ((res?.pious ?? 0) >= 0.55 && fav?.temple) return { kind: 'temple', spot: fav.temple };
  if (home) return { kind: 'home', spot: home };
  if (fav?.tavern) return { kind: 'tavern', spot: fav.tavern };
  if (fav?.temple) return { kind: 'temple', spot: fav.temple };
  return null;
}

/**
 * Walking speed multiplier for a resident currently moving outdoors in `weather`.
 * Civilians hustle out of rain/snow/thunder; guards on duty maintain disciplined patrol pace.
 * @param {string|null|undefined} weather
 * @param {{ job?: string, guard?: boolean }} res
 * @param {{ kind?: string, duty?: boolean } | null | undefined} entry
 * @returns {number}
 */
export function weatherPaceMult(weather, res, entry) {
  const band = weatherBand(weather);
  if (band === 'fair') return 1;
  if (entry?.duty || res?.guard || res?.job === 'guard') return 1;
  if (band === 'severe') return WEATHER_HURRY_PACE;
  if (band === 'wet') return WEATHER_BRISK_PACE;
  if (band === 'fog') return WEATHER_FOG_PACE;
  return 1;
}

const WEATHER_LINES = Object.freeze({
  thunder: Object.freeze([
    'By the Eight, get inside before that lightning strikes!',
    'This tempest will flood the cobbles — to the tavern!',
    'A cursed storm... even the watch are drenched to the bone.',
    'Keep clear of the tall spires till this thunder passes.',
  ]),
  thunderGuard: Object.freeze([
    'Storm or shine, the watch holds the gate.',
    'Best get indoors, citizen — leave the streets to the watch tonight.',
  ]),
  rain: Object.freeze([
    'Rain again... my boots are already soaked through.',
    'Best duck into the inn till this downpour eases.',
    'Good weather for the crops, misery for the streets.',
    'My cloak is heavy as lead in this rain.',
  ]),
  snow: Object.freeze([
    'Bitter frost today — I can barely feel my fingers.',
    'A warm hearth and spiced wine sound mighty fine right now.',
    'Mind the ice on the flagstones, traveller.',
    'The wind bites straight through wool in this snow.',
  ]),
  fog: Object.freeze([
    'Can hardly see a spear\'s length in this mist.',
    'Keep a hand on your purse in fog like this.',
    'The harbour fog creeps right up into the square.',
  ]),
});

/**
 * Pick an atmospheric weather-reactive line when a resident passes the player in notable weather.
 * Returns `null` in fair weather.
 * @param {string|null|undefined} weather
 * @param {{ guard?: boolean, job?: string, slot?: number }} res
 * @param {number} minuteNow
 * @returns {string|null}
 */
export function weatherRemark(weather, res, minuteNow) {
  if (!weather) return null;
  const w = String(weather).toLowerCase();
  const isGuard = !!(res?.guard || res?.job === 'guard');
  let bank = null;
  if (w === 'thunder' || w === 'storm') bank = isGuard ? WEATHER_LINES.thunderGuard : WEATHER_LINES.thunder;
  else if (w === 'rain') bank = isGuard ? null : WEATHER_LINES.rain;
  else if (w === 'snow' || w === 'blizzard') bank = isGuard ? null : WEATHER_LINES.snow;
  else if (w === 'fog' || w === 'mist') bank = WEATHER_LINES.fog;
  if (!bank || !bank.length) return null;
  const idx = Math.abs(((res?.slot ?? 0) * 17 + Math.floor(minuteNow / 15)) | 0) % bank.length;
  return bank[idx];
}
