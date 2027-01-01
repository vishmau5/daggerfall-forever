// @ts-check
// GAMBITS, THE LAW (Daggerfall Ultimate): what a follower or a rank of soldiers does in a fight, as the player writes it. After Dragon Age: Origins'
// tactics, Final Fantasy XII's gambits and Unicorn Overlord's, and past them: a rule has up to THREE conditions, any of them turned round ("not"), and may wait, be left
// to chance, or be done while the reading goes on. Pure: gambitBrain.js gathers what is known and does what is decided, gambitDesk.js is the page.
//
// A rule is a line: `[!]cond&cond&cond>deed[=n][~wait][%chance][+]` - '!' off, '-' before a condition turns it round, '+' does it and reads on.
// PASSIVES (Unicorn Overlord): a line begun with `event|` is not read in turn - it answers what happens (EVENTS), at the price of passive points. Every other
// deed is paid for in action points. '?' before a condition: rather than only - those it fits come first, and the others will do.
// A condition is `who.what[=n]`. A profile is { on, s: the list in use, l: [{ n name, b behaviour, r: rules }] } - three lists, to change in a fight.
import { t } from '../textManager.js';

/** Who a condition is about, as the player is asked. */
export const WHO = Object.freeze(['foe', 'self', 'me', 'ally', 'fight']);
const share = (/** @type {any} */ u) => (u.e?.maxHealth > 0 ? u.e.health / u.e.maxHealth : 1);
export const apart = (/** @type {ArrayLike<number>} */ a, /** @type {ArrayLike<number>} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const PC = Object.freeze([10, 25, 50, 75, 90]), M = Object.freeze([3, 5, 8, 12, 20]), N = Object.freeze([2, 3, 4, 5, 8]);

/**
 * Every test. `w` whom it may be asked of; `n` the numbers it takes; `is(u, n, c)` of a body, or `whole(n, c)` of the fight; `pick(u, c)` chooses: of
 * all the foes (or friends) left by the other conditions, the one with the least.
 * @type {Record<string, { w: string[], n?: readonly number[], is?: (u: any, n: number, c: any) => boolean, whole?: (n: number, c: any) => boolean, pick?: (u: any, c: any) => number }>}
 */
export const TESTS = Object.freeze({
  // whom of many
  any: { w: ['foe', 'ally'], pick: (u) => u.d },
  farthest: { w: ['foe'], pick: (u) => -u.d },
  weakest: { w: ['foe', 'ally'], pick: (u) => share(u) },
  frailest: { w: ['foe'], pick: (u) => u.e.health },
  toughest: { w: ['foe'], pick: (u) => -u.e.health },
  highest: { w: ['foe'], pick: (u) => -(u.e.level ?? 1) },
  thickest: { w: ['foe'], pick: (u, c) => -c.foes.filter((/** @type {any} */ f) => apart(f.at, u.at) < 5).length },
  bare: { w: ['foe'], pick: (u) => -u.armor },
  // of any body
  hpunder: { w: ['foe', 'self', 'me', 'ally'], n: PC, is: (u, n) => share(u) < n / 100 },
  hpover: { w: ['foe', 'self', 'me', 'ally'], n: PC, is: (u, n) => share(u) >= n / 100 },
  mpunder: { w: ['self', 'me', 'ally'], n: PC, is: (u, n) => u.mana < n / 100 },
  tired: { w: ['self', 'me', 'ally', 'foe'], n: PC, is: (u, n) => u.stamina < n / 100 },
  within: { w: ['foe', 'me', 'ally'], n: M, is: (u, n) => u.d <= n },
  beyond: { w: ['foe', 'me', 'ally'], n: M, is: (u, n) => u.d > n },
  beset: { w: ['self', 'me', 'ally'], n: [1, 2, 3, 4], is: (u, n, c) => c.foes.filter((/** @type {any} */ f) => f.on === u).length >= n },
  hitby: { w: ['self', 'me', 'ally'], n: [1, 2, 3], is: (u, n, c) => c.foes.some((/** @type {any} */ f) => f.on === u && (n === 1 ? f.type === 'melee' : n === 2 ? f.type === 'archer' : f.type === 'caster')) },
  poisoned: { w: ['self', 'me', 'ally', 'foe'], is: (u) => u.poison },
  held: { w: ['self', 'me', 'ally', 'foe'], is: (u) => u.held },
  silenced: { w: ['self', 'me', 'ally', 'foe'], is: (u) => u.silent },
  shielded: { w: ['self', 'me', 'ally', 'foe'], is: (u) => u.ward },
  // of a foe
  type: { w: ['foe'], n: [1, 2, 3], is: (u, n) => u.type === ['melee', 'archer', 'caster'][n - 1] },
  kind: { w: ['foe'], n: [1, 2, 3, 4], is: (u, n) => u.kind === ['undead', 'daedra', 'human', 'animal'][n - 1] },
  row: { w: ['foe', 'ally'], n: [1, 2], is: (u, n) => (u.row ?? 1) === n },
  boss: { w: ['foe'], is: (u) => u.boss },
  above: { w: ['foe'], is: (u, _n, c) => (u.e.level ?? 1) > (c.self.e.level ?? 1) + 2 },
  below: { w: ['foe'], is: (u, _n, c) => (u.e.level ?? 1) < (c.self.e.level ?? 1) - 2 },
  heavy: { w: ['foe'], is: (u) => u.armor >= 5 },
  onme: { w: ['foe'], is: (u, _n, c) => u.on === c.me },
  onself: { w: ['foe'], is: (u, _n, c) => u.on === c.self },
  onally: { w: ['foe'], is: (u, _n, c) => !!u.on && u.on !== c.self && u.on !== c.me },
  mine: { w: ['foe'], is: (u, _n, c) => c.me.fights === u.id },
  marked: { w: ['foe'], is: (u, _n, c) => c.marked === u.id },
  shared: { w: ['foe'], is: (u, _n, c) => c.friends.some((/** @type {any} */ a) => a !== c.self && a !== c.me && a.fights === u.id) },
  crowd: { w: ['foe'], n: N, is: (u, n, c) => c.foes.filter((/** @type {any} */ f) => apart(f.at, u.at) < 5).length >= n },
  winding: { w: ['foe'], is: (u) => u.winding },
  open: { w: ['foe'], is: (u) => u.open },
  qi: { w: ['foe'], n: PC, is: (u, n) => u.posture >= n / 100 },
  unaware: { w: ['foe'], is: (u) => !u.on },
  // of the fight
  foes: { w: ['fight'], n: [1, 2, 3, 5, 8], whole: (n, c) => c.foes.length >= n },
  few: { w: ['fight'], n: [0, 1, 2, 3], whole: (n, c) => c.foes.length <= n },
  standing: { w: ['fight'], n: [1, 2, 3, 5], whole: (n, c) => c.friends.length - 1 >= n },
  outnumbered: { w: ['fight'], whole: (_n, c) => c.foes.length > c.friends.length },
  mostly: { w: ['fight'], n: [1, 2, 3], whole: (n, c) => c.foes.length > 0 && c.foes.filter((/** @type {any} */ f) => f.type === ['melee', 'archer', 'caster'][n - 1]).length * 2 > c.foes.length },
  leader: { w: ['fight'], whole: (_n, c) => c.foes.some((/** @type {any} */ f) => f.boss) },
  longer: { w: ['fight'], n: [5, 15, 30, 60], whole: (n, c) => c.lasted >= n },
  sneaking: { w: ['fight'], whole: (_n, c) => !!c.sneaking },
  sheathed: { w: ['fight'], whole: (_n, c) => !!c.sheathed },
  inside: { w: ['fight'], whole: (_n, c) => !!c.inside },
  night: { w: ['fight'], whole: (_n, c) => !!c.night },
  always: { w: ['fight'], whole: () => true },
});

/** Mage, Spellsword, Battlemage, Sorcerer, Healer, Nightblade: they know spells by their calling. */
export const CASTERS = Object.freeze([128, 129, 130, 131, 132, 133]);
const ARCHERS = Object.freeze([141, 142]);
/**
 * Every deed. `on` a foe, a friend, a place or nothing; `g` its shelf; `wait` seconds till it may be done again; `r` how near; `s`, `k` the skill it asks and how much; `mp` its price of
 * their own magicka, of 100; `magic` a caster's; `n` the numbers it takes; `free` it ends no turn: the reading goes on after it.
 * @type {Record<string, { on: 'foe'|'friend'|'none', g: string, wait: number, r?: number, s?: string, k?: number, mp?: number, magic?: boolean, n?: readonly number[], free?: boolean }>}
 */
export const DEEDS = Object.freeze({
  attack: { on: 'foe', g: 'fight', wait: 0 },
  call: { on: 'foe', g: 'fight', wait: 5 },
  melee: { on: 'none', g: 'fight', wait: 0, free: true },
  shoot: { on: 'none', g: 'fight', wait: 0, free: true },
  blow: { on: 'foe', g: 'fight', wait: 12, r: 3.4, s: 'fight', k: 15 },
  down: { on: 'foe', g: 'fight', wait: 16, r: 3.4, s: 'fight', k: 30 },
  sweep: { on: 'foe', g: 'fight', wait: 15, r: 3.4, s: 'fight', k: 40 },
  guardbreak: { on: 'foe', g: 'fight', wait: 14, r: 3.4, s: 'fight', k: 25 },
  backstab: { on: 'foe', g: 'fight', wait: 12, r: 20, s: 'scout', k: 18 },
  bleed: { on: 'foe', g: 'fight', wait: 14, r: 3.4, s: 'scout', k: 28 },
  aim: { on: 'foe', g: 'fight', wait: 11, r: 28, s: 'scout', k: 14 },
  pin: { on: 'foe', g: 'fight', wait: 18, r: 28, s: 'scout', k: 30 },
  taunt: { on: 'foe', g: 'fight', wait: 9, r: 18, s: 'fight', k: 10 },
  fire: { on: 'foe', g: 'spell', wait: 7, r: 24, magic: true, mp: 18 },
  frost: { on: 'foe', g: 'spell', wait: 9, r: 24, magic: true, mp: 18 },
  shock: { on: 'foe', g: 'spell', wait: 7, r: 24, magic: true, mp: 16 },
  blast: { on: 'foe', g: 'spell', wait: 16, r: 24, magic: true, mp: 34 },
  hold: { on: 'foe', g: 'spell', wait: 22, r: 20, magic: true, mp: 30 },
  hush: { on: 'foe', g: 'spell', wait: 20, r: 20, magic: true, mp: 20 },
  drain: { on: 'foe', g: 'spell', wait: 14, r: 16, magic: true, mp: 20 },
  heal: { on: 'friend', g: 'help', wait: 6, r: 14, s: 'heal', k: 10 },
  healall: { on: 'none', g: 'help', wait: 24, s: 'heal', k: 35, mp: 30 },
  cure: { on: 'friend', g: 'help', wait: 10, r: 14, s: 'heal', k: 18 },
  ward: { on: 'friend', g: 'help', wait: 20, r: 16, magic: true, mp: 24 },
  mana: { on: 'friend', g: 'help', wait: 40, r: 14, magic: true, mp: 45 },
  rally: { on: 'none', g: 'help', wait: 40, s: 'fight', k: 45 },
  potion: { on: 'none', g: 'help', wait: 60 },
  mpotion: { on: 'none', g: 'help', wait: 60 },
  guard: { on: 'friend', g: 'move', wait: 0 },
  keep: { on: 'none', g: 'move', wait: 0, n: [6, 10, 15] },
  close: { on: 'none', g: 'move', wait: 0 },
  stay: { on: 'none', g: 'move', wait: 0 },
  spread: { on: 'none', g: 'move', wait: 0 },
  run: { on: 'none', g: 'move', wait: 0 },
  nothing: { on: 'none', g: 'plan', wait: 0 },
  behave: { on: 'none', g: 'plan', wait: 0, n: [1, 2, 3, 4, 5, 6], free: true },
  list: { on: 'none', g: 'plan', wait: 0, n: [1, 2, 3], free: true },
  jump: { on: 'none', g: 'plan', wait: 0, n: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], free: true },
});
/** How one behaves when no rule speaks: how far from its leader it goes for a foe, whom it goes for, and the ground it keeps between. */
export const BEHAVE = Object.freeze(/** @type {Record<string, { leash: number, seek: number, only?: 'ours'|'none', keep?: number, flee?: number }>} */ ({
  normal: { leash: 15, seek: 22 }, bold: { leash: 32, seek: 40 }, wary: { leash: 9, seek: 14, only: 'ours', flee: 0.4 }, shield: { leash: 7, seek: 10, only: 'ours' }, range: { leash: 16, seek: 28, keep: 10 }, calm: { leash: 6, seek: 0, only: 'none' } }));
/** What a deed costs, in points: the longer it takes to be ready again, the dearer. A plain blow, a potion and a step cost none. */
export const costOf = (/** @type {string} */ d) => { const w = DEEDS[d]?.wait ?? 0; return !w || d === 'potion' || d === 'mpotion' || d === 'call' ? 0 : w <= 12 ? 1 : w <= 20 ? 2 : 3; };
/** Points: the most one holds, and the seconds to the next. Action, and passive. */
export const AP = Object.freeze({ most: 4, every: 5 }), PP = Object.freeze({ most: 3, every: 8 });
/** What a passive answers to. */
export const EVENTS = Object.freeze(['start', 'me', 'ally', 'self', 'windup', 'opening', 'kill', 'fall']);
/** What the leader gives everybody, by their calling. */
export const leadOf = (/** @type {any} */ who) => ([128, 129, 130, 131, 133].includes(who.c) ? 'points' : who.c === 132 || (who.x?.heal ?? 0) >= 25 ? 'mend' : [135, 136, 138, 139, 141, 142].includes(who.c) ? 'first' : 'might');
/** VALOR: earned by foes felled, spent by the player's hand in Tactical Mode. */
export const VALOR_MOST = 10;
export const VALOR = Object.freeze(/** @type {Record<string, number>} */ ({ charge: 2, mend: 3, dread: 3, volley: 4, raise: 5 }));
export const PASSIVES_MOST = 6;
export const BEHAVIOURS = Object.freeze(Object.keys(BEHAVE));
export const RULES_MAX = 16, LISTS = 3, CONDS = 3;
/** How many rules one can keep in mind: six, one more for every ten points of the skill they are best at. */
export const slotsOf = (/** @type {Record<string, number>|null|undefined} */ x) => Math.min(RULES_MAX, 6 + Math.floor(Math.max(0, ...Object.values(x ?? {})) / 10));
/** Whether one can do a deed at all. `who` { c calling, x skills }. */
export const canDo = (/** @type {any} */ who, /** @type {string} */ d) => { const D = DEEDS[d]; return !!D && (!D.magic || CASTERS.includes(who.c)) && (!D.s || (who.x?.[D.s] ?? 0) >= (D.k ?? 0)); };

// ---- the line
const COND = /^([-?]?)(foe|self|me|ally|fight)\.([a-z]+)(?:=(\d{1,3}))?$/;
export function cond(/** @type {string} */ s) {
  const m = COND.exec(s), T = m && TESTS[m[3]];
  if (!m || !T || !T.w.includes(m[2])) return null;
  const n = T.n ? Number(m[4] ?? T.n[0]) : 0;
  if (T.n && !T.n.includes(n)) return null;
  return { not: m[1] === '-' && !T.pick, rather: m[1] === '?' && !T.pick && (m[2] === 'foe' || m[2] === 'ally'), who: m[2], q: m[3], n };
}
/** @typedef {{ on: boolean, ev: string, w: NonNullable<ReturnType<typeof cond>>[], d: string, n: number, wait: number, odds: number, more: boolean }} Rule */
export function parse(/** @type {any} */ s) {
  const m = typeof s === 'string' && s.length < 160 ? /^(!?)(?:([a-z]+)\|)?([^>|]+)>([a-z]+)(?:=(\d{1,2}))?(?:~(\d{1,3}))?(?:%(\d{1,2}))?(\+?)$/.exec(s) : null, D = m && DEEDS[m[4]];
  if (!m || !D || (m[2] && (!EVENTS.includes(m[2]) || D.g === 'plan'))) return null;
  const w = m[3].split('&').map(cond);
  if (!w.length || w.length > CONDS || w.some((x) => !x)) return null;
  const n = D.n ? Number(m[5] ?? D.n[0]) : 0;
  if (D.n && !D.n.includes(n)) return null;
  return /** @type {Rule} */ ({ on: !m[1], ev: m[2] ?? '', w, d: m[4], n, wait: Number(m[6] ?? 0), odds: Number(m[7] ?? 100) || 100, more: !!m[8] });
}
const say = (/** @type {any} */ c) => `${c.not ? '-' : c.rather ? '?' : ''}${c.who}.${c.q}${TESTS[c.q].n ? `=${c.n}` : ''}`;
export const write = (/** @type {Rule} */ r) => `${r.on ? '' : '!'}${r.ev ? `${r.ev}|` : ''}${r.w.map(say).join('&')}>${r.d}${DEEDS[r.d].n ? `=${r.n}` : ''}${r.wait > 0 ? `~${r.wait}` : ''}${r.odds < 100 ? `%${r.odds}` : ''}${r.more ? '+' : ''}`;

// ---- a profile
const word = (/** @type {any} */ v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 24) : '');
const rulesOf = (/** @type {any} */ l, /** @type {boolean} */ passive) => (Array.isArray(l) ? l : []).map(parse).filter((/** @type {any} */ r) => r && !!r.ev === passive).map((/** @type {any} */ r) => write(r));
const cleanList = (/** @type {any} */ l) => ({ n: word(l?.n), b: BEHAVE[l?.b] ? l.b : 'normal', r: rulesOf(l?.r, false).slice(0, RULES_MAX), q: rulesOf(l?.q, true).slice(0, PASSIVES_MOST) });
export function cleanProfile(/** @type {any} */ p) {
  if (!p || typeof p !== 'object' || !Array.isArray(p.l) || !p.l.length) return null;
  const l = p.l.slice(0, LISTS).map(cleanList);
  return { on: p.on === 0 || p.on === false ? 0 : 1, ...(p.row === 1 || p.row === 2 ? { row: p.row } : {}), s: Number.isInteger(p.s) && p.s >= 0 && p.s < l.length ? p.s : 0, l, ...planOf(p.w) };
}
/** Where they stand and the orders of the first rounds (battlePlan.js, which reads this file: its cleaner is told). */
let _plan = /** @type {(w: any) => any} */ (() => null);
export const setPlanCleaner = (/** @type {(w: any) => any} */ fn) => { _plan = fn; };
const planOf = (/** @type {any} */ w) => { const x = w == null ? null : _plan(w); return x ? { w: x } : {}; };
/** A list as a word to hand to a friend, and back: letters any chat keeps. */
export const toCode = (/** @type {any} */ l) => `DU1.${btoa(encodeURIComponent(JSON.stringify([l.n, l.b, ...l.r, ...(l.q ?? [])])))}`;
export function fromCode(/** @type {string} */ s) {
  try { const m = /DU1\.([A-Za-z0-9+/=]{4,6000})/.exec(String(s)), a = m && JSON.parse(decodeURIComponent(atob(m[1]))); if (!Array.isArray(a)) return null; const l = cleanList({ n: a[0], b: a[1], r: a.slice(2), q: a.slice(2) }); return l.r.length || l.q.length ? l : null; } catch { return null; }
}

// ---- lists to begin from
const PRE = Object.freeze(/** @type {Record<string, { b: string, r: string[] }>} */ ({
  fighter: { b: 'normal', r: ['fight.sneaking>stay', 'self.hpunder=25>potion', 'foe.held&foe.within=3>blow', 'foe.marked>attack', 'foe.mine>blow', 'foe.mine>attack', 'foe.winding&foe.within=5>down', 'foe.any>attack'] },
  tank: { b: 'normal', r: ['fight.sneaking>stay', 'self.hpunder=25>potion', 'foe.onme&foe.within=20>taunt', 'foe.onally&foe.within=20>taunt', 'foe.crowd=3&foe.within=3>sweep', 'foe.heavy&foe.within=3>guardbreak', 'foe.onme>attack', 'foe.boss>attack', 'foe.any>attack'] },
  healer: { b: 'range', r: ['ally.hpunder=50>heal', 'me.hpunder=75>heal', 'fight.foes=1&ally.beset=2>healall', 'ally.poisoned>cure', 'me.held>cure', 'self.mpunder=25>mpotion', 'self.hpunder=50>potion', 'me.mpunder=25>mana', 'me.beset=2>ward', 'foe.onself&foe.within=5>run', 'ally.hpunder=75>heal'] },
  mage: { b: 'range', r: ['fight.sneaking>stay', 'self.mpunder=25>mpotion', 'self.hpunder=50&foe.onself&foe.within=5>run', 'foe.crowd=3>blast', 'foe.type=3&-foe.silenced>hush', 'foe.boss&-foe.held>hold', 'foe.within=5>frost', 'foe.marked>shock', 'foe.weakest>fire', 'foe.any>shock'] },
  archer: { b: 'range', r: ['fight.sneaking>stay', 'self.hpunder=25>potion', 'foe.type=3>aim', 'foe.mine>aim', 'foe.winding>pin', 'foe.type=3>attack', 'foe.type=2>attack', 'foe.weakest>attack'] },
  rogue: { b: 'normal', r: ['fight.sneaking>stay', 'self.hpunder=50&self.beset=2>run', 'foe.unaware>backstab', 'foe.onme>backstab', 'foe.onally>backstab', 'foe.held&foe.within=3>bleed', 'foe.type=3>attack', 'foe.weakest>attack'] },
  bodyguard: { b: 'shield', r: ['self.hpunder=25>potion', 'foe.onme&foe.within=20>taunt', 'foe.onme&foe.within=3>down', 'foe.onme>attack', 'foe.within=3>attack', 'fight.always>guard'] },
  control: { b: 'range', r: ['self.mpunder=25>mpotion', 'foe.boss&-foe.held>hold', 'foe.type=3&-foe.silenced>hush', 'foe.onme&-foe.held>frost', 'foe.crowd=3>blast', 'foe.toughest>drain', 'foe.any>shock'] },
  careful: { b: 'wary', r: ['fight.sneaking>stay', 'fight.sheathed>stay', 'self.hpunder=50>potion', 'self.hpunder=50>close', 'foe.onme>attack', 'foe.onself>attack', 'foe.mine>attack'] },
  line: { b: 'normal', r: ['foe.onme>taunt', 'foe.held&foe.within=3>blow', 'foe.marked>attack', 'foe.any>attack'] },
}));
export const PRESETS = Object.freeze(Object.keys(PRE));
/** The passives each begins with. */
const PASSIVE = Object.freeze(/** @type {Record<string, string[]>} */ ({ fighter: ['opening|foe.within=3>blow', 'me|foe.within=8>down'], tank: ['start|foe.any>taunt', 'me|foe.any>taunt', 'ally|foe.any>taunt'], healer: ['me|me.hpunder=75>heal', 'ally|ally.weakest>heal', 'fall|fight.always>healall'], mage: ['start|foe.any>frost', 'self|foe.within=5>frost', 'windup|foe.type=3>hush'],
  archer: ['start|?foe.type=3>aim', 'windup|foe.any>pin'], rogue: ['start|foe.unaware>backstab', 'opening|foe.within=3>bleed'], bodyguard: ['me|foe.any>taunt', 'windup|foe.onme>down'], control: ['windup|foe.any>pin', 'windup|?foe.boss>hold', 'start|?foe.type=3>hush'], careful: ['self|self.hpunder=50>potion'], line: ['me|foe.any>taunt', 'opening|foe.within=3>blow'] }));
/** The row one stands in: 1 the front, 2 the back. */
export const rowOf = (/** @type {any} */ p, /** @type {any} */ who) => p?.row ?? ([128, 131, 132, 141].includes(who.c) || (who.x?.heal ?? 0) >= 25 ? 2 : 1);
/** A list to begin from, without what `who` cannot do. */
export const preset = (/** @type {string} */ id, /** @type {any} */ who) => ({ n: presetWord(id), b: PRE[id].b, q: (PASSIVE[id] ?? []).filter((r) => canDo(who, /** @type {any} */ (parse(r)).d)), r: PRE[id].r.filter((r) => canDo(who, /** @type {any} */ (parse(r)).d)).slice(0, slotsOf(who.x)) });
/** The one that suits a calling. */
export const suits = (/** @type {any} */ who) => ([128, 131].includes(who.c) ? 'mage' : who.c === 132 || (who.x?.heal ?? 0) >= 25 ? 'healer' : ARCHERS.includes(who.c) ? 'archer' : [133, 135, 136, 138, 139].includes(who.c) ? 'rogue' : who.c === 145 ? 'tank' : 'fighter');
export const freshProfile = (/** @type {any} */ who) => ({ on: 1, s: 0, l: [preset(suits(who), who), preset('careful', who), preset('bodyguard', who)] });

// ---- THE READING
/** Whom one condition list finds: { foe, friend } or a reason it does not (the index of the condition that failed). */
export function find(/** @type {Rule} */ r, /** @type {any} */ c) {
  let foes = c.foes, allies = c.friends.filter((/** @type {any} */ u) => u !== c.self), foePick = /** @type {any} */ (null), allyPick = /** @type {any} */ (null), foeAsked = false, allyAsked = false, who = /** @type {any} */ (null);
  for (let i = 0; i < r.w.length; i++) {
    const q = r.w[i], T = TESTS[q.q];
    if (q.who === 'fight') { if (!!T.whole?.(q.n, c) === q.not) return { fail: i }; continue; }
    if (q.rather) { const l = q.who === 'foe' ? foes : allies, some = l.filter((/** @type {any} */ u) => !!T.is?.(u, q.n, c)); if (q.who === 'foe') { foeAsked = true; if (some.length) foes = some; if (!foes.length) return { fail: i }; } else { allyAsked = true; if (some.length) allies = some; if (!allies.length) return { fail: i }; } continue; }
    if (q.who === 'foe') { foeAsked = true; if (T.pick) foePick = T.pick; else foes = foes.filter((/** @type {any} */ u) => !!T.is?.(u, q.n, c) !== q.not); if (!foes.length) return { fail: i }; continue; }
    if (q.who === 'ally') { allyAsked = true; if (T.pick) allyPick = T.pick; else allies = allies.filter((/** @type {any} */ u) => !!T.is?.(u, q.n, c) !== q.not); if (!allies.length) return { fail: i }; continue; }
    const u = q.who === 'me' ? c.me : c.self;
    if (!u || !!T.is?.(u, q.n, c) === q.not) return { fail: i };
    who ??= u;
  }
  const least = (/** @type {any[]} */ l, /** @type {(u: any, c: any) => number} */ f) => l.reduce((a, b) => (a && f(a, c) <= f(b, c) ? a : b), null);
  return { foe: foeAsked ? (!foePick && c.event?.foe && foes.includes(c.event.foe) ? c.event.foe : least(foes, foePick ?? TESTS.any.pick)) : c.event?.foe ?? null, friend: allyAsked ? (!allyPick && c.event?.who && allies.includes(c.event.who) ? c.event.who : least(allies, allyPick ?? TESTS.weakest.pick)) : who ?? c.event?.who ?? null };
}
/** Whom a deed is done to, once its conditions have found somebody; null: there is no use in it now. */
export function aimOf(/** @type {string} */ d, /** @type {any} */ got, /** @type {any} */ c) {
  const D = DEEDS[d];
  if (D.on === 'none') return d === 'potion' && share(c.self) >= 0.95 ? null : d === 'mpotion' && c.self.mana >= 0.9 ? null : d === 'healall' && !c.friends.some((/** @type {any} */ u) => share(u) < 0.9) ? null : (d === 'run' || d === 'keep') && !c.foes.length ? null : c.self;
  if (D.on === 'foe') {
    let u = got.foe;
    if (!u) { const on = got.friend ? c.foes.filter((/** @type {any} */ f) => f.on === got.friend) : []; u = (on.length ? on : c.foes).reduce((/** @type {any} */ a, /** @type {any} */ b) => (a && a.d <= b.d ? a : b), null); }   // "me: health low > taunt": whoever strikes me
    if (!u || (d === 'taunt' && u.on === c.self) || (d === 'hold' && u.held) || (d === 'hush' && u.silent) || (d === 'call' && c.marked === u.id)) return null;
    return D.r != null && !['blow', 'down', 'sweep', 'guardbreak', 'bleed'].includes(d) && u.d > D.r ? null : u;
  }
  const u = got.friend ?? (d === 'guard' || d === 'ward' || d === 'mana' ? c.me : d === 'heal' ? c.friends.reduce((/** @type {any} */ a, /** @type {any} */ b) => (a && share(a) <= share(b) ? a : b), null) : c.self);
  if (!u || (d === 'heal' && share(u) >= 0.97) || (d === 'cure' && !u.poison && !u.held && !u.silent) || (d === 'mana' && !(u.mana < 0.95)) || (d === 'ward' && u.ward) || (d === 'guard' && u === c.self)) return null;
  return D.r != null && apart(u.at, c.self.at) > D.r ? null : u;
}
/**
 * One reading of a list from the top. `c` { self, me, friends, foes, marked, lasted, sneaking, sheathed, inside, night }; `o` { who, ready(d, i) a deed's and a rule's own wait are over,
 * roll() 0..1 }. Answers the deeds in the order they are done - the free ones, then at most one that ends it - and what became of each rule, for the page's trial.
 * @returns {{ acts: { i: number, d: string, n: number, to: any }[], why: string[] }}
 */
export function decide(/** @type {string[]} */ rules, /** @type {any} */ c, /** @type {any} */ o) {
  const acts = [], why = /** @type {string[]} */ (rules.map(() => 'unread'));
  for (let i = 0; i < rules.length; i++) {
    const r = parse(rules[i]);
    if (!r) { why[i] = 'bad'; continue; }
    if (!r.on) { why[i] = 'off'; continue; }
    if (!canDo(o.who, r.d)) { why[i] = 'cannot'; continue; }
    const got = /** @type {any} */ (find(r, c));
    if (got.fail != null) { why[i] = `if${got.fail}`; continue; }
    if ((DEEDS[r.d].mp ?? 0) > c.self.mana * 100) { why[i] = 'magicka'; continue; }
    if (o.afford && !o.afford(r.d)) { why[i] = 'points'; continue; }
    if (!o.ready(r.d, i, r.wait)) { why[i] = 'wait'; continue; }
    const to = aimOf(r.d, got, c);
    if (!to) { why[i] = 'nobody'; continue; }
    if (r.odds < 100 && o.roll() * 100 >= r.odds) { why[i] = 'chance'; continue; }
    why[i] = 'done';
    if (r.d === 'jump') { if (r.n - 1 > i) i = r.n - 2; continue; }   // on alone: a list never runs in a ring
    acts.push({ i, d: r.d, n: r.n, to });
    if (!DEEDS[r.d].free && !r.more) break;
  }
  return { acts, why };
}

// ---- words
export const whoWord = (/** @type {string} */ w) => ({ foe: t('dff.gb.foe', 'Enemy'), self: t('dff.gb.self', 'Self'), me: t('dff.gb.me', 'Me'), ally: t('dff.gb.ally', 'Ally'), fight: t('dff.gb.fight', 'The fight') }[w] ?? w);
const TYPE = () => [t('dff.gb.tMelee', 'fights hand to hand'), t('dff.gb.tArcher', 'shoots'), t('dff.gb.tCaster', 'casts spells')];
/** A test in words, with its number (or `n` as "..." when it is still to be chosen). */
export function testWord(/** @type {string} */ q, /** @type {number|null} */ num = null) {
  const n = num ?? '\u2026';
  const W = /** @type {Record<string, () => string>} */ ({
    any: () => t('dff.gb.any', 'nearest'), farthest: () => t('dff.gb.farthest', 'farthest'), weakest: () => t('dff.gb.weakest', 'most wounded'), frailest: () => t('dff.gb.frailest', 'least health'), toughest: () => t('dff.gb.toughest', 'most health'),
    highest: () => t('dff.gb.highest', 'highest level'), thickest: () => t('dff.gb.thickest', 'most crowded'), bare: () => t('dff.gb.bare', 'lightest armour'),
    hpunder: () => t('dff.gb.hpunder', 'health under {n}%', { n }), hpover: () => t('dff.gb.hpover', 'health {n}% or more', { n }), mpunder: () => t('dff.gb.mpunder', 'magicka under {n}%', { n }), tired: () => t('dff.gb.tired', 'fatigue under {n}%', { n }),
    within: () => t('dff.gb.within', 'within {n} m', { n }), beyond: () => t('dff.gb.beyond', 'more than {n} m away', { n }), beset: () => t('dff.gb.beset', 'attacked by {n} or more', { n }),
    hitby: () => t('dff.gb.hitby', 'attacked by one who {what}', { what: num ? TYPE()[num - 1] : n }), poisoned: () => t('dff.gb.poisoned', 'poisoned or diseased'), held: () => t('dff.gb.held', 'held or stunned'), silenced: () => t('dff.gb.silenced', 'silenced'), shielded: () => t('dff.gb.shielded', 'under a ward'),
    type: () => (num ? TYPE()[num - 1] : t('dff.gb.type', 'way of fighting\u2026')), kind: () => (num ? [t('dff.gb.kUndead', 'undead'), t('dff.gb.kDaedra', 'daedra'), t('dff.gb.kHuman', 'humanoid'), t('dff.gb.kAnimal', 'animal')][num - 1] : t('dff.gb.kind', 'kind\u2026')),
    row: () => (num ? [t('dff.gb.rowFront', 'in the front row'), t('dff.gb.rowBack', 'in the back row')][num - 1] : t('dff.gb.row', 'row\u2026')),
    boss: () => t('dff.gb.boss', 'a leader or elite'), above: () => t('dff.gb.above', 'stronger than them'), below: () => t('dff.gb.below', 'weaker than them'), heavy: () => t('dff.gb.heavy', 'in heavy armour'),
    onme: () => t('dff.gb.onme', 'attacking me'), onself: () => t('dff.gb.onself', 'attacking them'), onally: () => t('dff.gb.onally', 'attacking an ally'), mine: () => t('dff.gb.mine', 'the one I fight'), marked: () => t('dff.gb.marked', 'the marked one'), shared: () => t('dff.gb.shared', 'an ally fights it'),
    crowd: () => t('dff.gb.crowd', '{n} or more together', { n }), winding: () => t('dff.gb.winding', 'about to strike'), open: () => t('dff.gb.open', 'guard broken'), qi: () => t('dff.gb.qi', 'guard {n}% worn', { n }), unaware: () => t('dff.gb.unaware', 'not fighting anyone'),
    foes: () => t('dff.gb.foes', '{n} or more enemies', { n }), few: () => t('dff.gb.few', '{n} enemies or fewer', { n }), standing: () => t('dff.gb.standing', '{n} or more allies stand', { n }), outnumbered: () => t('dff.gb.outnumbered', 'we are outnumbered'),
    mostly: () => t('dff.gb.mostly', 'most of them: {what}', { what: num ? TYPE()[num - 1] : n }), leader: () => t('dff.gb.leader', 'a leader is there'), longer: () => t('dff.gb.longer', 'longer than {n} s', { n }),
    sneaking: () => t('dff.gb.sneaking', 'I am crouching'), sheathed: () => t('dff.gb.sheathed', 'my weapon is put away'), inside: () => t('dff.gb.inside', 'we are indoors'), night: () => t('dff.gb.night', 'it is night'), always: () => t('dff.gb.always', 'always') });
  return W[q]?.() ?? q;
}
export const condWord = (/** @type {any} */ c) => `${whoWord(c.who)}: ${c.not ? `${t('dff.gb.not', 'not')} ` : c.rather ? `${t('dff.gb.rather', 'first')} ` : ''}${testWord(c.q, c.n)}`;
export const behaveWord = (/** @type {string} */ b) => ({ normal: t('dff.gb.bNormal', 'Normal'), bold: t('dff.gb.bBold', 'Aggressive'), wary: t('dff.gb.bWary', 'Cautious'), shield: t('dff.gb.bShield', 'Defensive'), range: t('dff.gb.bRange', 'Ranged'), calm: t('dff.gb.bCalm', 'Passive') }[b] ?? b);
export const behaveHelp = (/** @type {string} */ b) => ({ normal: t('dff.gb.hNormal', 'Fights near you.'), bold: t('dff.gb.hBold', 'Goes after every enemy in sight.'), wary: t('dff.gb.hWary', 'Fights only who attacks us, and falls back when hurt.'), shield: t('dff.gb.hShield', 'Stays close and fights only who attacks us.'), range: t('dff.gb.hRange', 'Keeps 10 m from the enemy.'), calm: t('dff.gb.hCalm', 'Attacks nobody unless a rule says so.') }[b] ?? '');
export function deedWord(/** @type {string} */ d, /** @type {number|null} */ num = null) {
  const n = num ?? '\u2026';
  return /** @type {Record<string, string>} */ ({ attack: t('dff.gb.attack', 'Attack'), call: t('dff.gb.call', 'Mark it for everyone'), melee: t('dff.gb.melee', 'Fight hand to hand'), shoot: t('dff.gb.shoot', 'Use the bow'), blow: t('dff.gb.blow', 'Heavy blow'), down: t('dff.gb.down', 'Knock down'), sweep: t('dff.gb.sweep', 'Sweep all near'), guardbreak: t('dff.gb.guardbreak', 'Break its guard'), backstab: t('dff.gb.backstab', 'Go behind and stab'),
    bleed: t('dff.gb.bleed', 'Bleeding cut'), aim: t('dff.gb.aim', 'Aimed shot'), pin: t('dff.gb.pin', 'Pinning shot'), taunt: t('dff.gb.taunt', 'Draw its attacks'), fire: t('dff.gb.fire', 'Fire'), frost: t('dff.gb.frost', 'Frost'), shock: t('dff.gb.shock', 'Shock'), blast: t('dff.gb.blast', 'Fire on a crowd'),
    hold: t('dff.gb.hold', 'Paralyze'), hush: t('dff.gb.hush', 'Silence'), drain: t('dff.gb.drain', 'Drain life'), heal: t('dff.gb.heal', 'Heal'), healall: t('dff.gb.healall', 'Heal everyone'), cure: t('dff.gb.cure', 'Cure'), ward: t('dff.gb.ward', 'Ward'), mana: t('dff.gb.mana', 'Give magicka'), rally: t('dff.gb.rally', 'Rally everyone'),
    potion: t('dff.gb.potion', 'Drink a healing potion'), mpotion: t('dff.gb.mpotion', 'Drink a magicka potion'), guard: t('dff.gb.guard', 'Stand guard over them'), keep: t('dff.gb.keep', 'Keep {n} m away', { n }), close: t('dff.gb.close', 'Come to me'), stay: t('dff.gb.stay', 'Stand still'), spread: t('dff.gb.spread', 'Spread out'), run: t('dff.gb.run', 'Run from them'),
    nothing: t('dff.gb.nothing', 'Do nothing'), behave: num ? t('dff.gb.behave', 'Behaviour: {b}', { b: behaveWord(BEHAVIOURS[num - 1]) }) : t('dff.gb.behaveAsk', 'Change behaviour\u2026'), list: t('dff.gb.list', 'Change to list {n}', { n }), jump: t('dff.gb.jump', 'Go to rule {n}', { n }) })[d] ?? d;
}
export const shelfWord = (/** @type {string} */ g) => ({ fight: t('dff.gb.gFight', 'Weapons'), spell: t('dff.gb.gSpell', 'Spells'), help: t('dff.gb.gHelp', 'Healing and help'), move: t('dff.gb.gMove', 'Where to stand'), plan: t('dff.gb.gPlan', 'The list itself') }[g] ?? g);
export const SHELVES = Object.freeze(['fight', 'spell', 'help', 'move', 'plan']);
export const eventWord = (/** @type {string} */ e) => ({ start: t('dff.gb.eStart', 'When a fight begins'), me: t('dff.gb.eMe', 'When I am hit'), ally: t('dff.gb.eAlly', 'When an ally is hit'), self: t('dff.gb.eSelf', 'When they are hit'), windup: t('dff.gb.eWindup', 'When an enemy is about to strike'), opening: t('dff.gb.eOpening', "When an enemy's guard breaks"), kill: t('dff.gb.eKill', 'When an enemy falls'), fall: t('dff.gb.eFall', 'When an ally falls') }[e] ?? e);
export const leadWord = (/** @type {string} */ k) => ({ points: t('dff.gb.lPoints', 'everyone gains action points a third faster'), mend: t('dff.gb.lMend', 'everyone mends slowly in a fight'), first: t('dff.gb.lFirst', 'everyone begins a fight with full points'), might: t('dff.gb.lMight', 'everyone strikes 12% harder') }[k] ?? k);
export const valorWord = (/** @type {string} */ k) => ({ charge: t('dff.gb.vCharge', 'Battle cry'), mend: t('dff.gb.vMend', 'Second wind'), dread: t('dff.gb.vDread', 'Dread'), volley: t('dff.gb.vVolley', 'Arrow rain'), raise: t('dff.gb.vRaise', 'Raise the fallen') }[k] ?? k);
export const ruleWord = (/** @type {Rule} */ r) => `${r.ev ? `${eventWord(r.ev)}: ` : ''}${r.w.map(condWord).join(` ${t('dff.gb.and', 'and')} `)} \u2192 ${deedWord(r.d, r.n)}`;
export const presetWord = (/** @type {string} */ p) => ({ fighter: t('dff.gb.pFighter', 'Fighter'), tank: t('dff.gb.pTank', 'Tank'), healer: t('dff.gb.pHealer', 'Healer'), mage: t('dff.gb.pMage', 'Mage'), archer: t('dff.gb.pArcher', 'Archer'), rogue: t('dff.gb.pRogue', 'Rogue'), bodyguard: t('dff.gb.pGuard', 'Bodyguard'), control: t('dff.gb.pControl', 'Controller'), careful: t('dff.gb.pCareful', 'Careful'), line: t('dff.gb.pLine', 'Line soldier') }[p] ?? p);
/** Why a rule was not done, for the page's trial. */
export function whyWord(/** @type {string} */ w, /** @type {Rule} */ r) {
  const m = /^if(\d)$/.exec(w);
  if (m) return t('dff.gb.wIf', 'no: {c}', { c: condWord(r.w[Number(m[1])]) });
  return ({ done: t('dff.gb.wDone', 'done now'), off: t('dff.gb.wOff', 'turned off'), cannot: t('dff.gb.wCannot', 'they cannot do this'), wait: t('dff.gb.wWait', 'not ready yet'), magicka: t('dff.gb.wMana', 'not enough magicka'), points: t('dff.gb.wPoints', 'not enough points'), nobody: t('dff.gb.wNobody', 'no need, or out of reach'), chance: t('dff.gb.wChance', 'chance said no'), unread: t('dff.gb.wUnread', 'a rule above came first') }[w] ?? w);
}
