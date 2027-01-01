// @ts-check
// THE REALM SIMULATION, ITS PEOPLE (Daggerfall Ultimate): a noble is a seed - the one the towns' records already know a lord by - and what has happened to
// them since. Nature and skills are read off the seed, so a save keeps little. Pure.
import { mix } from '../cityEvents/cityEventLaw.js';
import { heirOf, does, traitsOf } from '../politics/courtLaw.js';

/** @typedef {import('./types.d.ts').Character} Character @typedef {import('./types.d.ts').RealmState} RealmState */
export const YEAR = 360, MONTH = 30, ADULT = 16, KIDS_MOST = 4;
export const isPlayer = (/** @type {string|null|undefined} */ id) => typeof id === 'string' && id.startsWith('P:');
/** A number below `n` from who, when and what for: the same in every game. */
export const dice = (/** @type {RealmState} */ s, /** @type {number} */ seed, /** @type {number} */ salt, /** @type {number} */ n) => mix(mix(mix(s.seed, s.day), seed), salt) % n;

const skill = (/** @type {number} */ seed, /** @type {number} */ salt, /** @type {number} */ lean) => Math.max(1, Math.min(20, 4 + (mix(seed, salt) % 11) + Math.round(lean / 3)));
export function skillsOf(/** @type {number} */ seed, tr = traitsOf(seed)) {
  return {
    diplomacy: skill(seed, 0xd1, does(tr, 'ally')),
    martial: skill(seed, 0xd2, does(tr, 'war')),
    stewardship: skill(seed, 0xd3, does(tr, 'tax')),
    intrigue: skill(seed, 0xd4, does(tr, 'scheme')),
    learning: skill(seed, 0xd5, does(tr, 'guard')),
  };
}
/** Somebody new. @param {RealmState} s @param {number} seed @param {number} age @param {Partial<Character>} [more] @returns {Character} */
export function make(s, seed, age, more = {}) {
  const id = `c${s.next++}`, traits = traitsOf(seed), cruel = traits.includes(15) ? 25 : 0;
  const c = /** @type {Character} */ ({ id, seed, sex: seed & 1 ? 'f' : 'm', born: s.day - Math.round(age * YEAR) - (mix(seed, 0xb0) % YEAR), traits, skills: skillsOf(seed, traits), dread: cruel, gold: 100 + (mix(seed, 0x90) % 400), region: -1, ...more });
  return (s.chars[id] = c);
}
export const ageOf = (/** @type {RealmState} */ s, /** @type {Character} */ c) => Math.floor((s.day - c.born) / YEAR);
export const alive = (/** @type {Character|null|undefined} */ c) => !!c && !c.died;
export const holdsAny = (/** @type {RealmState} */ s, /** @type {string} */ id) => Object.values(s.titles).some((t) => t.holder === id);
/** Living children, the eldest first. */
export const childrenOf = (/** @type {RealmState} */ s, /** @type {string} */ id) => Object.values(s.chars).filter((c) => alive(c) && (c.father === id || c.mother === id)).sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1));
export const siblingsOf = (/** @type {RealmState} */ s, /** @type {Character} */ c) => Object.values(s.chars).filter((x) => x !== c && alive(x) && ((c.father && x.father === c.father) || (c.mother && x.mother === c.mother))).sort((a, b) => a.born - b.born || (a.id < b.id ? -1 : 1));
/** In a thousand, for a month of their life. */
export const deathOdds = (/** @type {number} */ age, infirm = false) => (age < 16 ? 0.3 : age < 50 ? 0.5 : age < 60 ? 2 : age < 70 ? 7 : age < 80 ? 20 : age < 90 ? 55 : 160) * (infirm ? 1.35 : 1);
/** A seed of the sex asked for. */
export const seedOfSex = (/** @type {number} */ seed, /** @type {'m'|'f'} */ sex) => (((seed & ~1) | (sex === 'f' ? 1 : 0)) >>> 0) & 0x7fffffff;
/** A child of two. */
export function bear(/** @type {RealmState} */ s, /** @type {Character} */ a, /** @type {Character|null} */ b, age = 0) {
  const n = Object.keys(s.chars).length, man = a.sex === 'm' ? a : b, woman = a.sex === 'f' ? a : b;
  const houseId = a.houseId ?? b?.houseId;
  return make(s, mix(mix(a.seed, s.next), n) & 0x7fffffff, age, { region: a.region, gold: 0, house: a.house ?? a.seed, ...(houseId ? { houseId } : {}), ...(man ? { father: man.id } : {}), ...(woman ? { mother: woman.id } : {}) });
}
export function wed(/** @type {Character} */ a, /** @type {Character} */ b) { a.spouse = b.id; b.spouse = a.id; }
/** Who takes the seat where nobody of the blood is left: the one the towns' own law names. */
export const strangerAfter = (/** @type {RealmState} */ s, /** @type {Character} */ c) => make(s, heirOf(c.seed) & 0x7fffffff, 20 + (mix(c.seed, 0x21) % 20), { region: c.region });
/** Those nobody needs any more: the dead of five years who hold nothing and are no living person's parent, and the landless past counting. */
export function forget(/** @type {RealmState} */ s) {
  const need = new Set(Object.values(s.titles).map((t) => t.holder));
  for (const c of Object.values(s.chars)) if (alive(c)) for (const q of [c.father, c.mother, c.spouse]) if (q) need.add(q);
  const gone = new Set();
  for (const c of Object.values(s.chars)) if (c.died && s.day - c.died.day > 5 * YEAR && !need.has(c.id)) gone.add(c.id);
  if (!gone.size) return 0;
  for (const id of gone) delete s.chars[id];
  for (const c of Object.values(s.chars)) { if (c.father && !s.chars[c.father]) delete c.father; if (c.mother && !s.chars[c.mother]) delete c.mother; if (c.spouse && !s.chars[c.spouse]) delete c.spouse; }
  for (const k of Object.keys(s.opinions)) { const [a, b] = k.split('>'); if (gone.has(a) || gone.has(b)) delete s.opinions[k]; }
  s.hooks = s.hooks.filter((h) => !gone.has(h.on) && !gone.has(h.by));
  if (s.secrets) s.secrets = s.secrets.filter((sc) => !gone.has(sc.owner));
  if (s.alliances) s.alliances = s.alliances.filter((al) => !gone.has(al.a) && !gone.has(al.b));
  if (s.ae) for (const id of gone) delete s.ae[id];
  if (s.councils) for (const id of gone) delete s.councils[id];
  for (const t of Object.values(s.titles)) if (t.claims.length) t.claims = t.claims.filter((c) => !gone.has(c.by));
  return gone.size;
}
