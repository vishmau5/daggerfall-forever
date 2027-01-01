// @ts-check
// THE BATTLE PLAN (Daggerfall Ultimate): where each of the player's fighters stands before a fight, the orders of its first rounds, and the main order
// that holds from then on. It lies under the gambits (gambitLaw.js): passives and orders by hand are heard first, then the opening rounds, then the
// list, and the main order speaks where the list says no more than "attack". Pure; gambitBrain.js plays it, gambitDesk.js draws it.
import { DEEDS, canDo, deedWord, setPlanCleaner } from './gambitLaw.js';
import { t } from '../textManager.js';

/** The field, in metres from the player: `x` to the right, `z` toward the enemy. */
export const FIELD = Object.freeze({ x: 15, back: 14, front: 14, foes: 14 });
export const ROUND_S = 4, OPENING_MOST = 5;
/** What an opening round may be besides a gambit's own deed. */
export const OPENERS = Object.freeze(['hold', 'advance', 'attack', 'cast', 'guardme']);
export const MAINS = Object.freeze(['none', 'attack', 'behind', 'cast', 'castadv', 'shoot', 'hold', 'guardme', 'retreat']);
export const AIMS = Object.freeze(['closest', 'rearmost', 'archers', 'casters', 'fliers', 'strongest', 'weakest', 'mine']);
export const GROUP_FORMS = Object.freeze(['line', 'double', 'box', 'wall', 'wedge', 'loose', 'skirmish', 'square']);
/** The deeds that may be a round of an opening: what is done once to somebody, and no plan or step. */
export const openingDeeds = (/** @type {any} */ who) => Object.keys(DEEDS).filter((d) => ['fight', 'spell', 'help'].includes(DEEDS[d].g) && !['attack', 'melee', 'shoot'].includes(d) && canDo(who, d));
const isOpening = (/** @type {any} */ d) => typeof d === 'string' && (OPENERS.includes(d) || (/^do:/.test(d) && Object.hasOwn(DEEDS, d.slice(3)) && ['fight', 'spell', 'help'].includes(DEEDS[d.slice(3)].g)));
const within = (/** @type {any} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.round(Math.max(a, Math.min(b, Number(v) || 0)) * 2) / 2;

/** @typedef {{ x: number, z: number, f: string, o: string[], m: string, a: string, g: number }} Plan */
/** A saved plan, whatever it holds; null for none. @returns {Plan|null} */
export function cleanPlan(/** @type {any} */ w) {
  if (!w || typeof w !== 'object' || Array.isArray(w)) return null;
  return { x: within(w.x, -FIELD.x, FIELD.x), z: within(w.z, -FIELD.back, FIELD.front), f: GROUP_FORMS.includes(w.f) ? w.f : 'line', o: (Array.isArray(w.o) ? w.o : []).filter(isOpening).slice(0, OPENING_MOST), m: MAINS.includes(w.m) ? w.m : 'none', a: AIMS.includes(w.a) ? w.a : 'closest', g: w.g ? 1 : 0 };
}
setPlanCleaner(cleanPlan);
/** Where one stands who was given no place: the front row before the player, the back row behind, side by side. */
export function firstPlace(/** @type {number} */ i, /** @type {number} */ n, /** @type {number} */ row) { const mid = i - (n - 1) / 2; return cleanPlan({ x: mid * 3, z: row === 2 ? -4 : 4 }); }
const RANK_AT = /** @type {Record<string, [number, number, string]>} */ ({ foot: [4, 10, 'line'], knight: [-4, 10, 'line'], shock: [-11, 8, 'wedge'], elite: [11, 8, 'line'], archer: [0, -10, 'loose'], horse: [13, 0, 'wedge'], rogue: [-13, 0, 'skirmish'] });
export const firstRankPlace = (/** @type {string} */ r) => { const [x, z, f] = RANK_AT[r] ?? [0, 5, 'line']; return /** @type {Plan} */ (cleanPlan({ x, z, f })); };

/** The place of the `i`th of `n` in a group's formation, [right, ahead] of its middle. */
export function groupSlot(/** @type {string} */ form, /** @type {number} */ i, /** @type {number} */ n) {
  const flat = (/** @type {number} */ wide, /** @type {number} */ gap, /** @type {number} */ deep) => { const row = Math.floor(i / wide), of = Math.min(wide, n - row * wide), rows = Math.ceil(n / wide); return [((i % wide) - (of - 1) / 2) * gap, ((rows - 1) / 2 - row) * deep]; };
  if (form === 'double') return flat(Math.max(1, Math.ceil(n / 2)), 2.2, 2.2);
  if (form === 'box') return flat(Math.max(1, Math.ceil(Math.sqrt(n))), 1.8, 1.8);
  if (form === 'wall') return flat(n, 1.4, 1);
  if (form === 'wedge') { const row = Math.ceil(i / 2), side = i === 0 ? 0 : i % 2 ? 1 : -1; return [side * row * 1.8, (Math.ceil((n - 1) / 2) / 2 - row) * 1.8]; }
  if (form === 'loose') return [(i - (n - 1) / 2) * 3.6, i % 2 ? 1.5 : -1.5];
  if (form === 'skirmish') { const a = i * 2.399963, r = 2 + 2.1 * Math.sqrt(i); return i ? [Math.cos(a) * r, Math.sin(a) * r] : [0, 0]; }
  if (form === 'square') { const a = (i / Math.max(1, n)) * Math.PI * 2, r = Math.max(2, n * 0.45); return n < 2 ? [0, 0] : [Math.sin(a) * r, Math.cos(a) * r]; }
  return flat(n, 2.4, 2);
}
/** A place on the field in the world: `at` where the player stands, `face` [x, z] toward the enemy. */
export const inWorld = (/** @type {ArrayLike<number>} */ at, /** @type {number[]} */ face, /** @type {number} */ x, /** @type {number} */ z) => [at[0] + face[0] * z + face[1] * x, at[1], at[2] + face[1] * z - face[0] * x];
/** And back: a thing in the world as { x, z } on the field. */
export const onField = (/** @type {ArrayLike<number>} */ at, /** @type {number[]} */ face, /** @type {ArrayLike<number>} */ p) => { const dx = p[0] - at[0], dz = p[2] - at[2]; return { x: dx * face[1] - dz * face[0], z: dx * face[0] + dz * face[1] }; };

/** Whom a main order is after; the nearest where there is none of that kind. `d` of each foe already told. */
export function aimed(/** @type {any[]} */ foes, /** @type {string} */ a) {
  if (!foes.length) return null;
  const near = (/** @type {any[]} */ l) => l.reduce((x, y) => (x && x.d <= y.d ? x : y), /** @type {any} */ (null)), of = (/** @type {(f: any) => boolean} */ fn) => near(foes.filter(fn)) ?? near(foes);
  if (a === 'rearmost') return foes.reduce((x, y) => (x.d >= y.d ? x : y));
  if (a === 'archers') return of((f) => f.type === 'archer');
  if (a === 'casters') return of((f) => f.type === 'caster');
  if (a === 'flying things') return of((f) => !!f.flies);
  if (a === 'mine') return of((f) => !!f.mine);
  if (a === 'strongest') return foes.reduce((x, y) => ((x.boss ? 1e6 : 0) + x.e.maxHealth >= (y.boss ? 1e6 : 0) + y.e.maxHealth ? x : y));
  if (a === 'weakest') return foes.reduce((x, y) => (x.e.health <= y.e.health ? x : y));
  return near(foes);
}
/** The spells a main order may cast, the best first. */
export const WAR_SPELLS = Object.freeze(['blast', 'shock', 'fire', 'frost', 'drain', 'hold', 'hush']);
/** Magicka kept back by one told to be sparing: a spell only while this much stands after it, but for a foe worth it. */
export const SPARE = 0.5;
/** A rule that says no more than "attack anybody": where there is a main order, it is that order's to say. */
export const isPlainAttack = (/** @type {string} */ r) => /^(?:foe\.any|fight\.always|fight\.any)>attack(?:~\d+)?(?:%\d+)?$/.test(r);

// ---- the words
export const openWord = (/** @type {string} */ d) => (d.startsWith('do:') ? deedWord(d.slice(3)) : /** @type {any} */ ({ hold: t('dff.bp.oHold', 'Hold the place'), advance: t('dff.bp.oAdvance', 'Move up'), attack: t('dff.bp.oAttack', 'Attack'), cast: t('dff.bp.oCast', 'Cast the best spell'), guardme: t('dff.bp.oGuard', 'Guard me') })[d] ?? d);
export const mainWord = (/** @type {string} */ m) => /** @type {any} */ ({ none: t('dff.bp.mNone', 'By the gambits alone'), attack: t('dff.bp.mAttack', 'Attack'), behind: t('dff.bp.mBehind', 'Stay behind the others'), cast: t('dff.bp.mCast', 'Cast spells from the place'), castadv: t('dff.bp.mCastAdv', 'Move up and cast spells'), shoot: t('dff.bp.mShoot', 'Shoot from the place'), hold: t('dff.bp.mHold', 'Hold the place'), guardme: t('dff.bp.mGuard', 'Guard me'), retreat: t('dff.bp.mRetreat', 'Retreat') })[m] ?? m;
export const mainHelp = (/** @type {string} */ m) => /** @type {any} */ ({ none: t('dff.bp.hNone', 'the list and the behaviour say everything'), attack: t('dff.bp.hAttack', 'goes for the target, however far'), behind: t('dff.bp.hBehind', 'keeps the others between itself and the enemy'), cast: t('dff.bp.hCast', 'does not leave its place'), castadv: t('dff.bp.hCastAdv', 'comes within 12 metres of the target'), shoot: t('dff.bp.hShoot', 'bow or thrown, and the sword when they come close'), hold: t('dff.bp.hHold', 'fights only what comes within 6 metres'), guardme: t('dff.bp.hGuard', 'stands between you and the nearest enemy'), retreat: t('dff.bp.hRetreat', 'gets away and does not fight') })[m] ?? '';
export const aimWord = (/** @type {string} */ a) => /** @type {any} */ ({ closest: t('dff.bp.aClosest', 'the closest'), rearmost: t('dff.bp.aRear', 'the farthest back'), archers: t('dff.bp.aArchers', 'archers'), casters: t('dff.bp.aCasters', 'spellcasters'), fliers: t('dff.bp.aFliers', 'flying things'), strongest: t('dff.bp.aStrong', 'the strongest'), weakest: t('dff.bp.aWeak', 'the weakest'), mine: t('dff.bp.aMine', 'whoever I fight') })[a] ?? a;
export const groupFormWord = (/** @type {string} */ f) => /** @type {any} */ ({ line: t('dff.bp.fLine', 'Line'), double: t('dff.bp.fDouble', 'Double line'), box: t('dff.bp.fBox', 'Box'), wall: t('dff.bp.fWall', 'Shield wall'), wedge: t('dff.bp.fWedge', 'Wedge'), loose: t('dff.bp.fLoose', 'Sparse line'), skirmish: t('dff.bp.fSkirmish', 'Skirmish'), square: t('dff.bp.fRing', 'Ring') })[f] ?? f;
/** The whole plan in a line, as an army list shows it. */
export function planWord(/** @type {Plan} */ w) {
  const open = w.o.map(openWord), after = w.m === 'none' ? mainWord('none') : ['attack', 'cast', 'castadv', 'shoot'].includes(w.m) ? t('dff.bp.mainAt', '{m}: {a}', { m: mainWord(w.m), a: aimWord(w.a) }) : mainWord(w.m);
  return [...open, after].join(' \u203a ');
}
/** Whole armies laid out at a touch: `people` [{ key, row }], `ranks` [{ key }]; the plans by key, orders kept as they were. */
export const LAYOUTS = Object.freeze(['line', 'wall', 'arrow', 'horns', 'ring']);
export const layoutWord = (/** @type {string} */ k) => /** @type {any} */ ({ line: t('dff.bp.lLine', 'Two lines'), wall: t('dff.bp.lWall', 'Close wall'), arrow: t('dff.bp.lArrow', 'Arrowhead'), horns: t('dff.bp.lHorns', 'Two wings'), ring: t('dff.bp.lRing', 'Ring round me') })[k] ?? k;
export function layOut(/** @type {string} */ k, /** @type {any[]} */ people) {
  const front = people.filter((p) => p.row !== 2), back = people.filter((p) => p.row === 2), out = /** @type {Record<string, { x: number, z: number }>} */ ({}), mid = (/** @type {number} */ i, /** @type {any[]} */ l) => i - (l.length - 1) / 2;
  if (k === 'ring') people.forEach((p, i) => { const a = (i / Math.max(1, people.length)) * Math.PI * 2; out[p.key] = { x: Math.sin(a) * 4.5, z: Math.cos(a) * 4.5 }; });
  else {
    front.forEach((p, i) => { const m = mid(i, front), row = Math.ceil(i / 2), side = i === 0 ? 0 : i % 2 ? 1 : -1; out[p.key] = k === 'wall' ? { x: m * 1.6, z: 3.5 } : k === 'arrow' ? { x: side * row * 2.4, z: 8 - row * 2.2 } : k === 'horns' ? { x: (i % 2 ? 1 : -1) * (7 + Math.floor(i / 2) * 2.4), z: 6 } : { x: m * 3, z: 4 }; });
    back.forEach((p, i) => { out[p.key] = { x: mid(i, back) * (k === 'wall' ? 1.8 : 3), z: k === 'wall' ? -2 : -4 }; });
  }
  return out;
}
