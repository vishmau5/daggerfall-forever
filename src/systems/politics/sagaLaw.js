// @ts-check
// THE SAGAS, THE LAW (Daggerfall Ultimate): people whom something that happened has set on a road - the son of a man you killed, a child of a sacked
// town, a lord put out of his seat, someone you fed. Pure: townSagas.js plays them, townAnnals.js writes them down.
//
// One of them is { id, a the arc, st its stage, at the day of the next step, p the seed (name, sex), n a name of their own, r region, k town,
// m 1 where the player is whom they seek, of whom they lost, rel what they were to them, foe the settlement it is about, e their last event,
// lv how much stronger, tr how often they have tried, d the day it began }.
import { t } from '../textManager.js';

export const CAST_MOST = 22, FRIENDS_MOST = 4, DEEDS_MOST = 60;
export const ARCS = Object.freeze(['avenger', 'outlaw', 'hero', 'claimant', 'grateful', 'friend']);
/** What an event may set going: [arc, chance in 100]. The first that comes up. */
export const BORN_OF = Object.freeze(/** @type {Record<string, [string, number][]>} */ ({
  sack: [['outlaw', 40], ['hero', 35]], hunger: [['outlaw', 22]], chief: [['hero', 65]], fell: [['claimant', 45]], youtook: [['claimant', 65]], executed: [['avenger', 90]],
  fed: [['grateful', 100]], freed: [['grateful', 100]], yousettled: [['grateful', 100]], empty: [['outlaw', 30]],
}));
/** Days until the next step, by arc and stage: [least, more]. */
const PACE = Object.freeze(/** @type {Record<string, [number, number][]>} */ ({ avenger: [[2, 3], [6, 8], [2, 3]], outlaw: [[5, 8], [10, 14]], hero: [[4, 6], [7, 9]], claimant: [[5, 6], [10, 12]], grateful: [[3, 5]], friend: [[60, 60]] }));
export const wait = (/** @type {string} */ a, /** @type {number} */ st, /** @type {number} */ dice) => { const p = PACE[a]?.[st] ?? [5, 5]; return p[0] + (dice % (p[1] + 1)); };
/** What a death is worth to those left, in gold. */
export const bloodPrice = (/** @type {number} */ level, tries = 0) => 150 + level * 60 + tries * 100;
/** The chance in 100 that words are enough. */
export const mercyChance = (/** @type {number} */ speech, /** @type {number} */ rep, tries = 0) => Math.max(5, Math.min(80, Math.round(speech * 0.5 + rep * 0.3 + 10 - tries * 8)));

const RELS = () => ({ son: t('dff.sg.son', 'son'), daughter: t('dff.sg.daughter', 'daughter'), brother: t('dff.sg.brother', 'brother'), sister: t('dff.sg.sister', 'sister') });
const REL = Object.freeze(['son', 'brother', 'daughter', 'sister']);
/** What they were to the dead: a woman is a daughter or a sister. */
export const relOf = (/** @type {boolean} */ female, /** @type {number} */ dice) => REL[(female ? 2 : 0) + (dice & 1)];
export const relWord = (/** @type {string} */ r) => /** @type {any} */ (RELS())[r] ?? r;

const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v), str = (/** @type {any} */ v, n = 60) => (typeof v === 'string' ? v.slice(0, n) : undefined);
export const freshSaga = () => ({ c: /** @type {any[]} */ ([]), m: /** @type {any[]} */ ([]), i: 0 });
export function cleanSaga(/** @type {any} */ v) {
  const s = freshSaga();
  if (!isObj(v)) return s;
  s.i = Number.isInteger(v.i) ? v.i : 0;
  for (const c of Array.isArray(v.c) ? v.c : []) {
    if (!isObj(c) || !ARCS.includes(c.a) || !Number.isInteger(c.id) || !Number.isInteger(c.at) || !Number.isInteger(c.p) || !Number.isInteger(c.r) || typeof c.k !== 'string') continue;
    const o = /** @type {any} */ ({ id: c.id, a: c.a, st: Math.max(0, c.st | 0), at: c.at, p: c.p, r: c.r, k: c.k, d: Number.isInteger(c.d) ? c.d : c.at });
    for (const f of ['n', 'of', 'rel', 'foe', 'e']) if (str(c[f])) o[f] = str(c[f]);
    if (c.m) o.m = 1; if (c.lv > 0) o.lv = Math.min(8, c.lv | 0); if (c.tr > 0) o.tr = Math.min(9, c.tr | 0);
    s.c.push(o);
  }
  s.c = s.c.slice(-CAST_MOST);
  for (const m of Array.isArray(v.m) ? v.m : []) if (isObj(m) && m.t in LINES() && typeof m.k === 'string' && Number.isInteger(m.d)) s.m.push({ t: m.t, k: m.k, d: m.d, ...(str(m.of) ? { of: str(m.of) } : {}), ...(str(m.h) ? { h: str(m.h) } : {}), ...(m.n > 1 ? { n: Math.min(99, m.n | 0) } : {}) });
  s.m = s.m.slice(-DEEDS_MOST);
  return s;
}

/** What a townsman says to the one who did it, before anything else. @returns {Record<string, string[]>} */
export function LINES() {
  return {
    fed: [t('dff.sg.mFed1', 'You brought us bread when there was none. My children are alive.'), t('dff.sg.mFed2', 'I know you. I ate your food that winter.'), t('dff.sg.mFed3', 'Nobody in {town} has forgotten who fed us, {name}.')],
    freed: [t('dff.sg.mFreed1', 'You threw out the outlaws. I can walk home at night again.'), t('dff.sg.mFreed2', 'They took my cart and my boots before you came. Thank you.'), t('dff.sg.mFreed3', '{name}! The one who freed {town}!')],
    yousettled: [t('dff.sg.mSettled1', 'We came here because you paid the way. It is a good place.'), t('dff.sg.mSettled2', 'This house stood empty before you, {name}.')],
    youtook: [t('dff.sg.mTook1', 'I remember the day your soldiers came through that gate.'), t('dff.sg.mTook2', 'So you are the one who rules by the sword.'), t('dff.sg.mTook3', 'My neighbor stood on the wall against you. He is not here any more.')],
    executed: [t('dff.sg.mExec1', 'I was in the square when you had {of} killed. I still hear it.'), t('dff.sg.mExec2', 'You are the headsman of {town}. What do you want?')],
    killed: [t('dff.sg.mKilled1', 'You killed {of}. We buried {of} without a priest.'), t('dff.sg.mKilled2', 'Keep your hands where I can see them. I know what you did to {of}.'), t('dff.sg.mKilled3', 'I used to buy eggs from {of}. Then you came.')],
    kin: [t('dff.sg.mKin1', '{of} was my family. I have nothing to say to you, and I will never forget your face.'), t('dff.sg.mKin2', 'You sit there and talk to me, after {of}?')],
    spared: [t('dff.sg.mSpared1', 'They say you let {of} live, when you could have ended it. That was well done.')],
    paid: [t('dff.sg.mPaid1', 'You paid for {of}. Gold is not much, but some would have paid nothing.')],
  };
}
/** How long a town talks of it, in days. */
export const KEEPS = Object.freeze(/** @type {Record<string, number>} */ ({ fed: 360, freed: 360, yousettled: 720, youtook: 240, executed: 360, killed: 180, kin: 3600, spared: 180, paid: 180 }));
