// @ts-check
// THE RED MOON (Daggerfall Ultimate): A DAY WITH NO SUN, ONE RED MOON, AND THE DEAD RISING.
//
// This host keeps the day (redMoonLaw.js), the weight the sky takes it by, its words, and the dead: waves of the undead horde's own
// roster (systems/living/undeadHorde.js) stood by the wanderers' door, inside the wanderers' limit, round a player outdoors. Enough
// of them put down and their necromancer comes, with the horde's boss and spoils; its fall crumbles half of them and lays the rest of
// the day's dead. In co-op one player's game of a group raises them (the wanderers' election) and the fall is told to the others.
import { t } from '../textManager.js';
import { coopOnWord, coopSendNow } from '../online/coopBus.js';
import { buildUndeadHordeRoster, buildNecromancerBossSpec, buildNecromancerBossLoot, selectUndeadToCrumble } from '../living/undeadHorde.js';
import { getLivingEncounterScale } from '../living/livingConfig.js';
import { MINUTES_PER_DAY } from '../gameDate.js';
import { RED_MOON_FIRST_WAVE_S, RED_MOON_KILLS_FOR_LORD, RED_MOON_WAVE_S, redMoonMinionLevel, redMoonMinute, redMoonPhase, redMoonSalt, redMoonWave } from './redMoonLaw.js';

/** Real seconds the sky takes to turn under a player's eyes. */
export const RED_MOON_FADE_S = 12;
export const RED_MOON_WEATHER = 'sunny';
const KEEP = 'dff.redMoon';
const WORDS = Object.freeze({
  eve: () => t('dff.redMoon.eve', 'Masser rises red tonight. Tomorrow the sun will not, and the dead will walk. Be indoors by midnight.'),
  red: () => t('dff.redMoon.red', 'There is no sun today. A red moon stands alone in the sky, and the graves are opening.'),
  lord: (/** @type {string} */ name) => t('dff.redMoon.lord', '{name} has come for you. Slay the necromancer and the dead will rest.', { name }),
  slain: () => t('dff.redMoon.slain', 'The necromancer is dead. The graves near you are quiet for the rest of this day.'),
  over: () => t('dff.redMoon.over', 'The red moon sets, and its dead fall with it. The sun will rise again.'),
});

/**
 * `solo` single player (else private co-op); `on()` the setting; `minutes()` the sky's clock; `who()` the character; `raises()` whether
 * the dead may rise here now, by this game; `stand(hit)` the wanderers' door; `inPool(f)`, `remove(f)` the foes'; `player` the character's
 * entity; `level()`, `place()` ({regionIndex, climateIndex}); `say(text)`; `store` the browser's.
 * @param {any} o
 */
export function createRedMoon(o) {
  const { rand = Math.random } = o;
  let weight = -1, phase = /** @type {string|null} */ (null), forced = /** @type {boolean|null} */ (null);
  let saltOf = /** @type {string|null} */ (null), salt = 0, quietDay = -1;
  let wait = RED_MOON_FIRST_WAVE_S, look = 0, kills = 0, lordAsked = false, epoch = 0;
  /** @type {any[]} */ let dead = [];
  let lord = /** @type {any} */ (null);
  const day = () => Math.floor(o.minutes() / MINUTES_PER_DAY);

  /** The character in play: its own days, and the day it has already won. */
  function character() {
    const who = o.solo ? String(o.who()) : 'coop';
    if (who === saltOf) return;
    saltOf = who; salt = o.solo ? redMoonSalt(who) : 0; quietDay = -1; phase = null; weight = -1; forced = null;
    forget();
    try { const d = JSON.parse(o.store?.getItem?.(`${KEEP}|${who}`) ?? 'null'); if (Number.isSafeInteger(d)) quietDay = d; } catch { /* none kept */ }
  }
  function forget() { epoch++; dead = []; lord = null; lordAsked = false; kills = 0; wait = RED_MOON_FIRST_WAVE_S; }
  function quiet(/** @type {number} */ d) {
    quietDay = d;
    try { o.store?.setItem?.(`${KEEP}|${saltOf}`, JSON.stringify(d)); } catch { /* storage full: this session's alone */ }
  }
  if (!o.solo) coopOnWord('redmoon', (_from, m) => { if (m?.d === day() && quietDay !== m.d) { quiet(m.d); if (phase === 'red') o.say(WORDS.slain()); } });

  function lordFell() {
    lord = null;
    for (const f of selectUndeadToCrumble(dead.filter(o.inPool), undefined, rand)) { f._suppressLoot = true; o.remove(f); }
    quiet(day());
    o.say(WORDS.slain());
    if (!o.solo) coopSendNow('redmoon', { d: quietDay });
  }
  /** The fallen counted, the left behind let go. */
  function muster() {
    dead = dead.filter((f) => { if (f.dead) { kills++; return false; } return o.inPool(f); });
    if (lord?.dead) lordFell();
    else if (lord && !o.inPool(lord)) { lord = null; kills = Math.floor(RED_MOON_KILLS_FOR_LORD / 2); }   // walked away from: it comes again
  }
  async function raise(/** @type {any} */ hit, /** @type {(f: any) => void} */ stood) {
    const at = epoch;
    let f = null;
    try { f = await o.stand({ minDistance: 14, maxDistance: 28, lineOfSightCheck: false, ...hit }); } catch (e) { console.warn('[red moon] a foe did not stand', /** @type {any} */ (e)?.message ?? e); }
    if (!f?.ai || !f.entity) return false;
    if (at !== epoch) { o.remove(f); return false; }   // the day ended, or another character loaded, while it loaded
    stood(f);
    return true;
  }
  function callLord() {
    if (lord || lordAsked) return;
    lordAsked = true;
    const spec = buildNecromancerBossSpec({ playerLevel: o.level(), rng: rand }), at = epoch;
    raise({ mobileType: spec.mobileType, spawn: { level: spec.level, hpMult: spec.hpMult, damageMult: spec.damageMult, forcedBossTraits: spec.forcedBossTraits } }, (f) => {
      lord = f; kills = 0;
      f.entity.name = spec.name;
      f.entity.items = buildNecromancerBossLoot({ playerEntity: o.player, playerLevel: o.level(), scale: getLivingEncounterScale(), rng: rand });
      o.say(WORDS.lord(spec.name));
    }).then(() => { if (at === epoch) lordAsked = false; });
  }
  function wave() {
    const { size, most } = redMoonWave(o.level());
    const n = Math.min(size, most - dead.length);
    if (n <= 0) return;
    for (const mobileType of buildUndeadHordeRoster(n, { playerLevel: o.level(), ...o.place(), rng: rand })) raise({ mobileType, spawn: { level: redMoonMinionLevel(o.level()) } }, (f) => dead.push(f));
  }

  return {
    /** Once a frame in every mode; `dt` real seconds, 0 while the game stands. */
    frame(/** @type {number} */ dt) {
      character();
      const next = !o.on() && forced === null ? null : forced === null ? redMoonPhase(o.minutes(), salt) : forced ? 'red' : null;
      if (next !== phase) {
        const was = phase;
        phase = next;
        if (next === 'eve' || next === 'red') o.say(WORDS[next]());
        else if (was === 'red' && (o.on() || forced !== null)) o.say(WORDS.over());
        if (was === 'red') { for (const f of dead) if (!f.dead && o.inPool(f)) { f._suppressLoot = true; o.remove(f); } forget(); }
      }
      const to = phase === 'red' ? 1 : 0;
      if (weight < 0) weight = to;   // a game loaded into it: whole
      else if (dt > 0 && weight !== to) weight = weight < to ? Math.min(to, weight + dt / RED_MOON_FADE_S) : Math.max(to, weight - dt / RED_MOON_FADE_S);
      if (!to || !(dt > 0)) return;
      if ((look -= dt) <= 0) { look = 0.5; if (dead.length || lord) muster(); }
      if (quietDay === day() || !o.raises()) return;
      wait -= dt;
      if (wait > 0) return;
      wait = RED_MOON_WAVE_S;
      if (kills >= RED_MOON_KILLS_FOR_LORD) callLord();
      wave();
    },
    get on() { return phase === 'red'; },
    get weight() { return Math.max(0, weight); },
    /** The minute the sky and the land's light stand at. */
    minute: (/** @type {number} */ m) => redMoonMinute(m, weight),
    /** The console's hand (`redmoon on|off|auto|lord`). */
    force(/** @type {string} */ what) {
      if (what === 'on') { forced = true; quietDay = -1; } else if (what === 'off') forced = false; else if (what === 'auto') forced = null;
      else if (what === 'lord' && phase === 'red') { kills = RED_MOON_KILLS_FOR_LORD; wait = 0; }
      else if (what !== 'status') return 'redmoon on | off | auto | lord | status';
      let d = day(); while (redMoonPhase((d + 1) * MINUTES_PER_DAY, salt) !== 'red') d++;
      return `Red Moon: ${forced === null ? (phase ?? 'not today') : forced ? 'forced on' : 'forced off'}; the next one is in ${d + 1 - day()} day(s); undead near ${dead.length}, put down ${kills}/${RED_MOON_KILLS_FOR_LORD}${quietDay === day() ? ', quiet for today' : ''}`;
    },
  };
}
