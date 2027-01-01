// @ts-check
// THE AGES (Daggerfall Ultimate): the long years before the last hundred, lived through a year at a time over the whole of the maps - peoples settle, grow,
// worship, fight, starve and fall; what their smiths made is carried, stolen and lost, and some of it lies somewhere yet. Worked out of one number and the
// player's own settings, the same whenever it is asked, and never kept. Pure. annalsLaw.js's hundred years begin where this ends.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';

export const AGES_END = 305;   // 3E 305: the years of annalsLaw.js begin
/** The player's own to set: how long, how warlike, how many beasts, gods and great works. */
export const SETTINGS = Object.freeze({ years: 1, war: 1, beasts: 1, gods: 1, works: 1 });
export const YEARS = Object.freeze([150, 400, 800, 1200]);
export function cleanSettings(/** @type {any} */ v) { const out = /** @type {any} */ ({ ...SETTINGS }); for (const k of Object.keys(SETTINGS)) if (Number.isInteger(v?.[k])) out[k] = Math.max(0, Math.min(k === 'years' ? 3 : 2, v[k])); if (Number.isInteger(v?.seed) && v.seed > 0) out.seed = v.seed % 1e9; return out; }
/** A year as the player's calendar says it. The second era ended in its 896th year. */
export const yearWord = (/** @type {number} */ y) => (y > 0 ? `3E ${y}` : y > -896 ? `2E ${896 + y}` : `1E ${2920 + 896 + y}`);

const PRE = ['Ar', 'Bel', 'Cor', 'Dra', 'Esh', 'Fen', 'Gal', 'Hest', 'Ith', 'Jor', 'Kel', 'Lor', 'Mar', 'Neth', 'Ost', 'Per', 'Quor', 'Ras', 'Sel', 'Tarn', 'Ul', 'Var', 'Wen', 'Yst', 'Zan'], MID = ['a', 'e', 'i', 'o', 'u', 'ae', 'ou'], END = ['ric', 'dan', 'moth', 'lis', 'nar', 'vek', 'thos', 'mir', 'gard', 'sha', 'ren', 'bul', 'tir'];
const wordOf = (/** @type {number} */ s) => PRE[mix(s, 1) % PRE.length] + MID[mix(s, 2) % MID.length] + END[mix(s, 3) % END.length];
export const INKS = Object.freeze(['#b5483a', '#3f7fb0', '#c79a34', '#5f9a4c', '#8a58a8', '#c0703a', '#3f9a93', '#a83f6e', '#8f8f42', '#5a62b8', '#b88a6a', '#6d6d6d', '#7ab86a', '#b85a9a']);
const SPHERE = () => [t('dff.ag.sHarvest', 'the harvest'), t('dff.ag.sStorm', 'storms'), t('dff.ag.sGrave', 'the grave'), t('dff.ag.sForge', 'the forge'), t('dff.ag.sSea', 'the sea'), t('dff.ag.sWar', 'war'), t('dff.ag.sMoon', 'the moons'), t('dff.ag.sHearth', 'the hearth'), t('dff.ag.sHunt', 'the hunt'), t('dff.ag.sLaw', 'oaths and law'), t('dff.ag.sThief', 'thieves'), t('dff.ag.sDream', 'dreams')];
const BEAST = () => [t('dff.ag.bWyrm', 'the wyrm'), t('dff.ag.bGiant', 'the giant'), t('dff.ag.bWolf', 'the werewolf'), t('dff.ag.bSpider', 'the great spider'), t('dff.ag.bLich', 'the lich'), t('dff.ag.bDaedroth', 'the daedroth')];
const EPITHET = () => [t('dff.ag.e1', 'the Red'), t('dff.ag.e2', 'the Hungry'), t('dff.ag.e3', 'Bonebreaker'), t('dff.ag.e4', 'the Patient'), t('dff.ag.e5', 'Stormborn'), t('dff.ag.e6', 'the Blind'), t('dff.ag.e7', 'Nightfall'), t('dff.ag.e8', 'the Old')];
/** What a great smith makes: its kind, the game's own template, and names it may bear. */
export const WORKS_OF = Object.freeze([{ k: 'sword', tpl: 118 }, { k: 'claymore', tpl: 121 }, { k: 'axe', tpl: 128 }, { k: 'mace', tpl: 123 }, { k: 'dagger', tpl: 113 }, { k: 'bow', tpl: 130 }, { k: 'hammer', tpl: 125 }, { k: 'katana', tpl: 120 }]);
export const workWord = (/** @type {string} */ k) => /** @type {any} */ ({ sword: t('dff.ag.kSword', 'longsword'), claymore: t('dff.ag.kClaymore', 'claymore'), axe: t('dff.ag.kAxe', 'war axe'), mace: t('dff.ag.kMace', 'mace'), dagger: t('dff.ag.kDagger', 'dagger'), bow: t('dff.ag.kBow', 'long bow'), hammer: t('dff.ag.kHammer', 'war hammer'), katana: t('dff.ag.kKatana', 'katana') })[k] ?? k;
const FIRST = ['Ash', 'Winter', 'Grief', 'Oath', 'Raven', 'Salt', 'Ember', 'Moon', 'Thorn', 'Widow', 'King', 'Silence', 'Tide', 'Dawn', 'Iron', 'Hollow'], LAST = /** @type {Record<string, string[]>} */ ({ sword: ['keeper', 'song', 'light'], claymore: ['reach', 'wake', 'measure'], axe: ['fell', 'bite', 'harvest'], mace: ['bell', 'crown', 'fall'], dagger: ['whisper', 'tooth', 'kiss'], bow: ['string', 'flight', 'eye'], hammer: ['toll', 'anvil', 'answer'], katana: ['edge', 'breath', 'ribbon'] });
/** What is in it, by who first used it: the game's own enchantments by number (type, param), and the words of it. */
export const POWERS = Object.freeze([{ e: [6, 1], w: () => t('dff.ag.p1', 'It drinks the life it takes.') }, { e: [4, 0], w: () => t('dff.ag.p2', 'The dead fear it.') }, { e: [4, 1], w: () => t('dff.ag.p3', 'It was made against the Daedra.') }, { e: [4, 3], w: () => t('dff.ag.p4', 'No beast stands before it.') }, { e: [5, 0], w: () => t('dff.ag.p5', 'Whoever holds it heals.') }, { e: [4, 2], w: () => t('dff.ag.p6', 'It was made to kill men.') }]);

/** The kinds of event of the ages: a title and what is told of it. */
export const AGE_KINDS = Object.freeze({
  afound: ['{a} settle {land}', '{a} came to {land} and built {town}. {who} led them.'], aspread: ['{a} in {land}', '{a} spread into {land}, where nobody was strong enough to stop them.'], awar: ['{a} against {b}', '{a} went to war with {b} over {why}.'], atake: ['{land} falls', '{a} took {land} from {b}. {who} died in the fighting.'], arepel: ['{b} hold {land}', '{b} threw {a} back from {land}.'], apeace: ['Peace of {a} and {b}', '{a} and {b} were too tired to go on, and swore peace at {town}.'],
  acrown: ['{who} leads {a}', '{who} came to lead {a}.'], agold: ['Great days of {a}', 'Under {who}, {a} were the richest people of the Bay. They built {town} anew in stone.'], ahunger: ['The dry years', 'The rains failed over {land} for three years. {a} buried a third of their children.'], aplague: ['The grey fever', 'A fever went from {land} to every land beside it. {a} burned their dead in heaps.'], asplit: ['{b} leave {a}', '{who} would not kneel, and led {land} away from {a}. They called themselves {b}.'],
  afall: ['End of {a}', '{a} were broken. The last of them, under {who}, were scattered at {land}.'], afade: ['{a} are forgotten', 'The {n} years of {a} came to an end. Their children took other names, and today\'s towns stand on their stones.'], araze: ['Burning of {town}', '{a} burned {town} and sowed its fields with salt.'],
  agod: ['{god} is worshipped', '{a} began to pray to {god}, who watches over {of}. The first shrine stood at {town}.'], aheresy: ['The quarrel over {god}', 'Those of {a} who prayed to {god} were driven out by the rest. {who} was stoned at {town}.'], amiracle: ['Wonder at {town}', 'The shrine of {god} at {town} burned for nine nights and was not harmed. Pilgrims came from every land.'], agodend: ['Last prayer to {god}', 'With {a} gone, nobody prayed to {god} any more.'],
  abeast: ['{beast} comes', '{beast} made its lair in {land} and ate whoever used the road.'], aslain: ['Death of {beast}', '{who} killed {beast} with {work}.'], aslainbare: ['Death of {beast}', '{who} killed {beast} in {land}, and never spoke of how.'], aeaten: ['{who} does not return', '{who} went to kill {beast}. The horse came back alone.'],
  amade: ['The making of {work}', '{who}, a smith of {a}, made {work}, a {kind}, at {town}. It took {n} winters.'], agift: ['{work} given', '{work} was given to {who}, who led {a}.'], astolen: ['Theft of {work}', '{who} of {b} stole {work} from {a} in one night, and was hunted for years.'], aspoil: ['{work} taken', '{work} was taken from a dead hand when {land} fell to {a}.'], alost: ['{work} is lost', '{who} carried {work} into {town}, and neither was seen again.'], aburied: ['Burial of {who}', '{who} was laid in {town} with {work} in hand.'], akept: ['{work} in {town}', 'The last of {a} hid {work} in {town}. The lords there have kept it since.'],
  // in play
  rfound: ['{by} finds {work}', '{by} took {work} from its guardian in {town}. It had not seen the sun for {n} years.'], rbought: ['{by} has {work}', '{by} was given {work} by the lord of {town}.'], rstolen: ['{work} is stolen', 'Thieves took {work} from {town} in the night. It is said to be in {to} now.'],
});

/**
 * `lands` [{ r, name, beside: [r], towns: [{ k, name, type }], wilds: [{ k, name }], rain mm, ore }]; `person(seed)` a full name.
 * @param {{ seed: number, settings?: any, lands: any[], person: (seed: number) => string }} o
 */
export function agesOf(o) {
  const set = cleanSettings(o.settings), base = mix(set.seed ?? o.seed, 0xa6e5), lands = o.lands.filter((l) => l.towns.length), by = new Map(lands.map((l) => [l.r, l])), span = YEARS[set.years], from = AGES_END - span;
  let dice = 0; const roll = (/** @type {number} */ n) => mix(mix(base, ++dice), 0x77) % Math.max(1, n), odds = (/** @type {number} */ per1000) => roll(1000) < per1000, pick = (/** @type {any[]} */ l) => l[roll(l.length)];
  const events = /** @type {any[]} */ ([]), peoples = /** @type {any[]} */ ([]), gods = /** @type {any[]} */ ([]), beasts = /** @type {any[]} */ ([]), works = /** @type {any[]} */ ([]), wars = /** @type {any[]} */ ([]), names = new Set(), snaps = /** @type {{ y: number, own: Record<number, number> }[]} */ ([]);
  if (lands.length < 2) return { from, events, peoples, gods, beasts, works, snaps, settings: set };
  const owner = /** @type {Map<number, any>} */ (new Map()), OLD = SPHERE(), BE = BEAST(), EP = EPITHET(), why = [t('dff.ag.w1', 'a mine'), t('dff.ag.w2', 'a well'), t('dff.ag.w3', 'the body of a dead king'), t('dff.ag.w4', 'a stolen bride'), t('dff.ag.w5', 'the name of a god'), t('dff.ag.w6', 'grazing land'), t('dff.ag.w7', 'a word at a feast'), t('dff.ag.w8', 'nothing anyone remembers')];
  const one = (/** @type {() => string} */ f) => { let s = f(), i = 0; while (names.has(s) && i++ < 30) s = f(); names.add(s); return s; }, person = () => one(() => o.person(mix(base, 40000 + roll(1e6))));
  const add = (/** @type {number} */ y, /** @type {string} */ kind, /** @type {any} */ x, /** @type {any} */ a = {}) => { const e = { id: `a${events.length}`, y, t: kind, x, ...(a.r != null ? { r: a.r } : {}), ...(a.k ? { k: a.k } : {}), ...(a.c ? { c: a.c.id ?? a.c } : {}) }; events.push(e); return e; };
  const mine = (/** @type {any} */ p) => lands.filter((l) => owner.get(l.r) === p), alive = () => peoples.filter((p) => p.end == null), town = (/** @type {any} */ l) => pick(l.towns), wilds = lands.flatMap((l) => l.wilds.map((/** @type {any} */ w) => ({ ...w, r: l.r }))), used = new Set();
  function found(/** @type {number} */ y, /** @type {any} */ l, /** @type {any} */ of = null) {
    const name = one(() => wordOf(mix(base, 9000 + roll(1e6)))), p = { id: peoples.length, name: t('dff.ag.people', 'the {name}', { name }), ink: INKS[peoples.length % INKS.length], born: y, end: /** @type {number|null} */ (null), home: l.r, might: 30 + roll(30), rich: 10 + roll(20), head: person(), headAt: y, god: /** @type {any} */ (null), fierce: roll(100), most: 1, ev: /** @type {any} */ (null) };
    peoples.push(p); owner.set(l.r, p); const q = town(l);
    p.ev = of ? add(y, 'asplit', { a: of.name, b: p.name, who: p.head, land: l.name }, { r: l.r, k: q.k, c: of.ev }) : add(y, 'afound', { a: p.name, land: l.name, town: q.name, who: p.head }, { r: l.r, k: q.k });
    return p;
  }
  function crown(/** @type {any} */ p, /** @type {number} */ y, /** @type {any} */ c = null) { p.head = person(); p.headAt = y; const e = add(y, 'acrown', { a: p.name, who: p.head }, { r: p.home, c: c ?? p.ev }); for (const w of works) if (w.at === p && !w.done) w.hand = p.head; return e; }
  /** A great work goes into the ground, or into a lord's keeping. */
  function lay(/** @type {any} */ w, /** @type {number} */ y, /** @type {any} */ p, /** @type {string} */ how, /** @type {any} */ c) {
    const near = wilds.filter((x) => !used.has(x.k) && (mine(p).some((l) => l.r === x.r) || x.r === p.home)), any_ = wilds.filter((x) => !used.has(x.k)), spot = how !== 'akept' ? pick(near.length ? near : any_.length ? any_ : [null]) : null;
    if (spot) { used.add(spot.k); w.place = { k: spot.k, name: spot.name, r: spot.r }; w.state = 'lost'; w.ev = add(y, how, { work: w.name, who: w.hand ?? p.head, town: spot.name, a: p.name }, { r: spot.r, k: spot.k, c: c ?? w.ev }); } else { const l = by.get(p.home), q = town(l); w.place = { k: q.k, name: q.name, r: l.r }; w.state = 'kept'; w.ev = add(y, 'akept', { work: w.name, a: p.name, town: q.name }, { r: l.r, k: q.k, c: c ?? w.ev }); }
    w.done = y; w.story.push(w.ev.id); w.at = null;
  }
  function fall(/** @type {any} */ p, /** @type {number} */ y, /** @type {any} */ c, last = p.home) {
    p.end = y; const e = add(y, 'afall', { a: p.name, who: p.head, land: by.get(last)?.name ?? '' }, { r: last, c }); for (const l of mine(p)) owner.delete(l.r);
    for (const w of works) if (w.at === p) lay(w, y, p, odds(500) ? 'alost' : 'akept', e);
    for (const g of gods) if (g.of.has(p.id)) { g.of.delete(p.id); if (!g.of.size && !g.end) { g.end = y; add(y, 'agodend', { god: g.name, a: p.name }, { r: last, c: e }); } }
    for (const w of wars) if (w.a === p || w.b === p) w.over = true;
    return e;
  }
  // the first peoples, far apart
  const start = 3 + roll(3); for (let i = 0; i < start; i++) { const free = lands.filter((l) => !owner.has(l.r) && !l.beside.some((/** @type {number} */ b) => owner.has(b))), l = pick(free.length ? free : lands.filter((x) => !owner.has(x.r))); if (l) found(from + roll(20), l); }
  for (let y = from + 20; y < AGES_END; y++) {
    if ((y - from) % 25 === 0) snaps.push({ y, own: Object.fromEntries([...owner].map(([r, p]) => [r, p.id])) });
    for (const p of alive()) {
      const l = mine(p), n = l.length; if (!n) { fall(p, y, p.ev); continue; }
      p.most = Math.max(p.most, n); p.might = Math.min(30 + n * 22, p.might + 1 + l.reduce((a, x) => a + Math.min(1.4, x.rain / 800), 0) * 0.5); p.rich = Math.min(200, p.rich + l.reduce((a, x) => a + x.ore, 0) * 0.35);
      if (y - p.headAt > 14 + roll(26)) crown(p, y);
      // into empty lands
      const beside = l.flatMap((x) => x.beside).filter((r) => by.has(r)), empty = beside.filter((r) => !owner.has(r)); if (empty.length && odds(60) && p.might > 25) { const r = pick(empty), x = by.get(r); owner.set(r, p); p.might -= 8; add(y, 'aspread', { a: p.name, land: x.name }, { r, c: p.ev }); }
      // to war
      const foes = [...new Set(beside.map((r) => owner.get(r)).filter((q) => q && q !== p))]; if (foes.length && !wars.some((w) => !w.over && (w.a === p || w.b === p)) && odds([5, 14, 32][set.war] + p.fierce / 10)) { const q = pick(foes), e = add(y, 'awar', { a: p.name, b: q.name, why: pick(why) }, { r: q.home, c: p.ev }); wars.push({ a: p, b: q, y, ev: e, over: false, n: 0 }); }
      // the good days and the bad
      if (n > 1 && p.rich > 120 && odds(20)) { const x = pick(l), q = town(x); p.rich -= 60; p.might += 10; p.ev = add(y, 'agold', { a: p.name, who: p.head, town: q.name }, { r: x.r, k: q.k, c: p.ev }); }
      const thirsty = l.find((x) => x.rain < 350); if (odds(thirsty ? 7 : 2)) { const x = thirsty ?? pick(l); p.might *= 0.7; const e = add(y, 'ahunger', { a: p.name, land: x.name }, { r: x.r }); if (odds(300)) crown(p, y + 1, e); }
      if (odds(1)) { const x = pick(l), e = add(y, 'aplague', { a: p.name, land: x.name }, { r: x.r }); p.might *= 0.55; for (const q of foes) q.might *= 0.7; if (p.might < 14 && n < 3) { fall(p, y + 2, e); continue; } }
      if (n >= 5 && odds(12)) { const x = pick(l.filter((z) => z.r !== p.home)); if (x) { p.might *= 0.75; found(y, x, p); } }
      // gods
      if (!p.god && odds(40)) { const alt = gods.filter((g) => !g.end && [...g.of].some((id) => foes.some((f) => f.id === id))); if (alt.length && odds(450)) { p.god = pick(alt); p.god.of.add(p.id); } else if (gods.length < [4, 9, 16][set.gods]) { const s = OLD[gods.length % OLD.length], g = { id: gods.length, name: one(() => wordOf(mix(base, 70000 + roll(1e6)))), of: new Set([p.id]), sphere: s, born: y, end: /** @type {number|null} */ (null), shrine: town(pick(l)) }; gods.push(g); p.god = g; add(y, 'agod', { a: p.name, god: g.name, of: s, town: g.shrine.name }, { r: p.home, k: g.shrine.k }); } }
      if (p.god && odds(3)) add(y, 'amiracle', { god: p.god.name, town: p.god.shrine.name }, { k: p.god.shrine.k, r: p.home }); if (p.god && odds(2)) { const e = add(y, 'aheresy', { a: p.name, god: p.god.name, who: person(), town: town(pick(l)).name }, { r: p.home }); p.god.of.delete(p.id); p.god = null; p.might *= 0.85; p.ev = e; }
      // great works
      const most = [4, 10, 18][set.works]; if (works.length < most && works.filter((w) => w.maker === p.id).length < 3 && p.rich > 50 && odds(9 * (span < 300 ? 3 : 1))) {
        const w0 = WORKS_OF[roll(WORKS_OF.length)], q = town(pick(l)), name = one(() => `${pick(FIRST)}${pick(LAST[w0.k])}`), smith = person(), w = { id: works.length, name, kind: w0.k, tpl: w0.tpl, power: roll(POWERS.length), maker: p.id, smith, y, at: p, hand: p.head, place: /** @type {any} */ (null), state: 'held', done: 0, story: /** @type {string[]} */ ([]), ev: /** @type {any} */ (null) };
        p.rich -= 40; works.push(w); w.ev = add(y, 'amade', { work: name, kind: workWord(w0.k), who: smith, a: p.name, town: q.name, n: 2 + roll(7) }, { r: p.home, k: q.k }); const g = add(y + 1, 'agift', { work: name, who: p.head, a: p.name }, { r: p.home, c: w.ev }); w.story.push(w.ev.id, g.id); w.ev = g;
      }
      for (const w of works) if (w.at === p && odds(span < 300 ? 14 : 9)) { if (foes.length && odds(500)) { const q = pick(foes), e = add(y, 'astolen', { work: w.name, who: person(), a: p.name, b: q.name }, { r: p.home, c: w.ev }); w.at = q; w.hand = q.head; w.ev = e; w.story.push(e.id); } else lay(w, y, p, 'aburied', null); }
    }
    // beasts
    if (beasts.filter((b) => !b.end).length < 1 + set.beasts && odds([3, 9, 20][set.beasts])) { const l = pick(lands), b = { id: beasts.length, name: `${one(() => wordOf(mix(base, 90000 + roll(1e6))))} ${pick(EP)}, ${BE[roll(BE.length)]}`, r: l.r, born: y, end: /** @type {number|null} */ (null), by: '', ate: 0, ev: /** @type {any} */ (null) }; b.ev = add(y, 'abeast', { beast: b.name, land: l.name }, { r: l.r }); beasts.push(b); }
    for (const b of beasts) if (!b.end && y > b.born + 1) { const p = owner.get(b.r); if (p) p.might = Math.max(8, p.might - 0.6); if (odds(35)) { const who = person(), w = p ? works.find((x) => x.at === p) : null, won = roll(100) < (w ? 65 : 25) + b.ate * 4; if (won) { b.end = y; b.by = who; const e = w ? add(y, 'aslain', { beast: b.name, who, work: w.name }, { r: b.r, c: b.ev }) : add(y, 'aslainbare', { beast: b.name, who, land: by.get(b.r).name }, { r: b.r, c: b.ev }); if (w) { w.story.push(e.id); w.hand = who; } } else { b.ate++; b.ev = add(y, 'aeaten', { beast: b.name, who }, { r: b.r, c: b.ev }); } } }
    // the wars go on
    for (const w of wars) if (!w.over && odds(320)) {
      const edge = w.a.might * (0.6 + roll(80) / 100) - w.b.might * (0.7 + roll(80) / 100), front = mine(w.b).filter((l) => l.beside.some((/** @type {number} */ r) => owner.get(r) === w.a)), l = pick(front.length ? front : [null]); w.n++;
      if (!l) { w.over = true; continue; }
      if (edge > 0) {
        const last = mine(w.b).length === 1, dead = w.b.head, e = add(y, 'atake', { a: w.a.name, b: w.b.name, land: l.name, who: dead }, { r: l.r, c: w.ev }); w.ev = e; w.a.might -= 6; w.b.might -= 12;
        if (odds(250)) { const q = town(l); add(y, 'araze', { a: w.a.name, town: q.name }, { r: l.r, k: q.k, c: e }); }
        for (const x of works) if (x.at === w.b && (last || odds(300))) { const s = add(y, 'aspoil', { work: x.name, a: w.a.name, land: l.name }, { r: l.r, c: e }); x.at = w.a; x.hand = w.a.head; x.ev = s; x.story.push(s.id); }
        if (last) { fall(w.b, y, e, l.r); owner.set(l.r, w.a); w.over = true; continue; } owner.set(l.r, w.a); if (l.r === w.b.home) w.b.home = mine(w.b)[0]?.r ?? w.b.home; crown(w.b, y, e);
      } else { if (odds(350)) w.ev = add(y, 'arepel', { a: w.a.name, b: w.b.name, land: l.name }, { r: l.r, c: w.ev }); w.a.might -= 9; w.b.might -= 3; }
      if (!w.over && w.n > 3 + roll(5)) { w.over = true; add(y, 'apeace', { a: w.a.name, b: w.b.name, town: town(l).name }, { r: l.r, c: w.ev }); }
    }
    if (alive().length < 3 && odds(60)) { const free = lands.filter((l) => !owner.has(l.r)); if (free.length) found(y, pick(free)); }
  }
  snaps.push({ y: AGES_END, own: Object.fromEntries([...owner].map(([r, p]) => [r, p.id])) });
  // the crowns of today stand on their stones
  for (const p of alive()) { const e = add(AGES_END - roll(6), 'afade', { a: p.name, n: AGES_END - p.born }, { r: p.home, c: p.ev }); p.end = e.y; for (const w of works) if (w.at === p) lay(w, e.y, p, odds(600) ? 'aburied' : 'akept', e); }
  events.sort((a, b) => a.y - b.y || Number(a.id.slice(1)) - Number(b.id.slice(1)));
  return { from, events, peoples: peoples.map((p) => ({ id: p.id, name: p.name, ink: p.ink, born: p.born, end: p.end, home: p.home, most: p.most, god: p.god?.name ?? null })), gods: gods.map((g) => ({ id: g.id, name: g.name, sphere: g.sphere, born: g.born, end: g.end, town: g.shrine.name })), beasts: beasts.map((b) => ({ id: b.id, name: b.name, r: b.r, born: b.born, end: b.end, by: b.by, ate: b.ate })),
    works: works.filter((w) => w.place).map((w) => ({ id: w.id, name: w.name, kind: w.kind, tpl: w.tpl, power: w.power, smith: w.smith, y: w.y, place: w.place, state: w.state, lost: w.done, story: w.story, hand: w.hand })), snaps, settings: set };
}
/** What a great work is worth to the lord who keeps it. */
export const workPrice = (/** @type {any} */ w, /** @type {number} */ level) => Math.round((4000 + (AGES_END - w.y) * 6 + w.story.length * 500) * (1 + Math.min(30, level) / 15) / 100) * 100;
