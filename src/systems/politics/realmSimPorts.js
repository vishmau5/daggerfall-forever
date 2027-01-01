// @ts-check
// THE REALM SIMULATION, WIRED TO THE TOWNS (Daggerfall Ultimate): the only place where systems/realmSim/ and the game meet. It is lent the settlements, tells
// the simulation once a day what they say, gives it a little of each frame, and turns what comes back into lords in their seats, wars, letters and news.
// The simulation is who rules what, and what they think; the towns' own records are still who holds a town by force, and what stands in it. S().sim is kept.
// Friends in one game share one history: the lowest id lives it and says it whole once a month; the others take it, and keep their own name with everybody.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { coopLowest, coopOn, coopOnJoin, coopOnWord, coopSend } from '../online/coopBus.js';
import * as L from './townLaw.js';
import * as C from './courtLaw.js';
import { create } from '../realmSim/state.js';
import { ageOf, alive, childrenOf, isPlayer } from '../realmSim/characters.js';
import { memory, opinion, reasons, remember } from '../realmSim/opinions.js';
import { truce } from '../realmSim/wars.js';
import { COUNTIES_MOST, causeFor, cId, dId, heldBy, liegeOf, primary, vassalsOf } from '../realmSim/titles.js';
import { heirNow } from '../realmSim/succession.js';
import { createScheduler } from '../realmSim/scheduler.js';
import { pack, unpack } from '../realmSim/save.js';

export const BAY = 62, SLICE_MS = 1.5, WORD = 'realmsim', MEN_EVERY = 5;
/** @typedef {import('../realmSim/types.d.ts').RealmState} RealmState @typedef {import('../realmSim/types.d.ts').Event} Event */
/** @param {any} c what townPolitics.js lends */
export function createRealm(c) {
  const { o, S, place, nameOf, today, rec, men, mine, myTowns, lordName, news, inRegion, regions, tell, me, list, addWar, spend } = c;
  const crown = () => c.crown(), house = () => c.house(), courts = () => c.courts(), annals = () => c.annals();
  const on = () => o.realm?.() === true, pid = () => `P:${me()}`, region = o.regionName;
  const lead = () => o.solo || !coopOn() || coopLowest();   // whose game lives the days
  let sim = /** @type {RealmState|null} */ (null), of = /** @type {any} */ (null), menAt = -99, menOf = /** @type {Record<string, number>} */ ({}), bySeed = /** @type {Map<number, string>|null} */ (null), seedDay = -1, noneOn = -1;

  // ---- made once, and kept
  function lands() {
    const out = [];
    for (const r of regions()) {
      const seat = r < BAY ? crown().seat(r) : null, at = seat ? place(seat) : null; if (!seat || !at) continue;
      const great = inRegion(r).filter((/** @type {any} */ p) => !p.wild && p.type <= 1 && L.keyOf(p) !== seat).sort((/** @type {any} */ a, /** @type {any} */ b) => a.type - b.type || L.menOf(b) - L.menOf(a) || a.px - b.px || a.py - b.py).slice(0, COUNTIES_MOST - 1).map(L.keyOf);
      out.push({ r, seat, people: o.people?.(r) ?? null, at: /** @type {[number, number]} */ ([at.px, at.py]), towns: [seat, ...great].map((k) => ({ k, p: rec(k)?.l?.p ?? (k === seat ? mix(L.seedOf(at), 0x619) : L.bornLord(L.seedOf(place(k)), L.termOf(L.seedOf(place(k)), today()))) })) });
    }
    return out;
  }
  function state() {
    if (sim && of === S()) return sim;
    const s = S(), had = unpack(s.sim);
    if (!(today() >= 0)) return null;
    if (had) sim = had; else { if (noneOn === today()) return null; const l = lands(); if (!l.length) { noneOn = today(); return null; } sim = create({ seed: 0x2ea1, day: today(), lands: l }); }
    of = s; bySeed = null; housesOf = -1; menAt = -99; sched.clear(); return sim;
  }
  const keep = () => { if (sim && of === S()) S().sim = pack(sim); };

  // ---- what the game says of a day
  function snapshot(/** @type {number} */ day) {
    const s = /** @type {RealmState} */ (sim), holders = /** @type {any} */ ({}), served = /** @type {any} */ ({}), named = /** @type {any} */ ({}), beside = /** @type {any} */ ({}), fresh = menAt < 0 || Math.abs(day - menAt) > MEN_EVERY; let i = 0;   // the soldiers of a fifth of the towns are counted again each day
    if (fresh) menOf = {}; menAt = day;
    for (const x of Object.values(s.titles)) {
      if (x.tier === 'duchy') { beside[x.region] = crown().beside(x.region).filter((/** @type {number} */ q) => s.titles[dId(q)]); const n = o.ruler?.(x.region); if (n) named[x.region] = n; continue; }
      const k = x.place; if (x.tier !== 'county' || !k || !place(k)) continue;
      const l = rec(k)?.l; if (l?.me) holders[x.id] = { player: String(l.me) }; else if (l?.p != null) holders[x.id] = { p: l.p, ...(l.n ? { name: l.n } : {}) };
      if (S().ties[k]?.v) served[x.id] = me();
      if (fresh || ++i % MEN_EVERY === day % MEN_EVERY) menOf[x.id] = men(k);
    }
    const all = Object.keys(beside).map(Number), bound = /** @type {string[]} */ ([]); for (const r of all) for (const q of beside[r]) if (r < q && courts()?.bound(r, q, day)) bound.push(`${r}-${q}`);
    return { day, holders, men: menOf, beside, bound, busy: S().cr.kw.flatMap((/** @type {any} */ w) => [w.a, w.b]), near: near(), served, named, player: { id: pid(), traits: S().court.tr, dread: S().rs?.dr ?? 0 } };
  }
  const near = () => { const h = o.region(), own = myTowns().map((/** @type {string} */ k) => place(k).region); return [...new Set([h, ...(h >= 0 ? crown().beside(h) : []), ...own])].filter((r) => r >= 0); };
  const sched = createScheduler({ state: () => /** @type {RealmState} */ (sim), snapshot });

  // ---- a person by the seed the towns know
  function idOf(/** @type {number|null|undefined} */ p) {
    const s = on() ? state() : null; if (!s || p == null) return null;
    if (!bySeed || seedDay !== s.day) { bySeed = new Map(); seedDay = s.day; for (const x of Object.values(s.chars)) if (alive(x)) bySeed.set(x.seed, x.id); }
    return bySeed.get(p) ?? null;
  }
  let houses = /** @type {Map<number, number>} */ (new Map()), housesOf = -1;
  /** A child of a ruling house by its family's name; null: anybody else. `plain` the towns' own names. */
  function family(/** @type {number} */ p, /** @type {number} */ r) {
    if (!on() || !sim || of !== S()) return null;
    if (housesOf !== sim.next) { housesOf = sim.next; houses = new Map(); for (const x of Object.values(sim.chars)) if (x.house != null) houses.set(x.seed, x.house); }
    const h = houses.get(p); if (h == null) return null;
    const own = String(c.plain(p, r)).split(' '), last = String(c.plain(h, r)).split(' '); return own.length > 1 && last.length > 1 ? `${own[0]} ${last.slice(1).join(' ')}` : null;
  }
  const you = () => ({ traits: S().court.tr, dread: S().rs?.dr ?? 0 });
  /** What one lord thinks of another: as they have lived it, or as their natures have it where neither is known. */
  function think(/** @type {number} */ p, /** @type {number} */ q) { const a = idOf(p), b = idOf(q); return sim && a && b ? opinion(sim, a, b) : C.lordsThink(p, q); }
  /** What a lord remembers of the player, over and above what the towns' laws work out. */
  const recall = (/** @type {number|null} */ p) => { const a = idOf(p); return sim && a ? Math.round(memory(sim, a, pid())) : 0; };
  /** townLaw.js asks who sits in a settlement nobody has a record of. */
  function source(/** @type {L.Place} */ p) { if (!on() || !sim || of !== S()) return null; const h = sim.titles[cId(L.keyOf(p))]?.holder, x = h && !isPlayer(h) ? sim.chars[h] : null; return x ? { p: x.seed, ...(x.name ? { n: x.name, nt: 1 } : {}) } : null; }

  // ---- what the player does
  const say = (/** @type {any} */ w) => { if (on() && state()) sched.say(w); };
  const told = (/** @type {number|null} */ p, /** @type {string} */ why, /** @type {number} */ n) => { const a = idOf(p); if (a) say({ t: 'opinion', on: a, of: pid(), why, value: n }); };
  /** Work done for, or harm done to, one of the game's own factions: whoever rules there hears of it. `f` { region, type } */
  function repute(/** @type {any} */ f, /** @type {number} */ n) {
    if (!on() || !f || !n || !(f.region >= 0) || !state()) return;
    const great = [4, 7, 13, 14].includes(f.type);   // a ruler, a province, its court, its people's nobles
    say({ t: 'region', region: f.region, of: pid(), why: 'quest', value: Math.max(-20, Math.min(20, n * (great ? 1.5 : 0.6))), lords: great });
    const d = sim?.titles[dId(f.region)], x = d?.holder && !isPlayer(d.holder) ? sim?.chars[d.holder] : null;
    if (great && n >= 5 && x && !S().court.hooks[x.seed]) { S().court.hooks[x.seed] = { s: 0 }; news(t('dff.sm.owes', '{who} of {land} owes you a favour for what you did.', { who: who(x.seed, x.name), land: region(f.region) }), true); }
  }
  function crime(/** @type {number} */ r, /** @type {number} */ loss) { if (loss < 0) say({ t: 'region', region: r, of: pid(), why: 'crime', value: Math.max(-15, loss), lords: loss <= -4 }); }
  /** A word with the people of a town, well or badly taken: a little of it reaches the lord. */
  function talked(/** @type {string|null} */ k, /** @type {number} */ n) { if (!k || !on() || S().did[`talked ${k}`] === today()) return; S().did[`talked ${k}`] = today(); told(c.lord(k).p ?? null, 'talk', n > 0 ? 2 : -3); }

  // ---- what comes back
  const who = (/** @type {number} */ p, /** @type {string|undefined} */ n) => n ?? lordName({ p }, 17);
  const title = (/** @type {number} */ p, /** @type {string|undefined} */ n, /** @type {number} */ r) => n ?? t(p & 1 ? 'dff.town.kgQueen' : 'dff.town.kgKing', p & 1 ? 'Queen {name}' : 'King {name}', { name: o.person(p, r) });
  const HOW = (/** @type {string} */ x) => (x === 'murder' ? t('dff.an.how3', 'a knife in the dark') : x === 'executed' ? t('dff.sm.howAxe', 'the axe') : t('dff.an.how4', 'old age'));
  function hear(/** @type {Event} */ e) {
    const x = /** @type {any} */ (e), d = e.day, close = near().includes(x.region), here = x.region === o.region();
    if (x.t === 'holder') { const r = rec(x.k); if (r?.l && !r.l.me && !r.l.ch && r.l.p !== x.p) { r.l = { p: x.p, ...(x.name ? { n: x.name, nt: 1 } : {}) }; delete r.w; tell(x.k); } }
    else if (x.t === 'succession') {
      if (x.tier === 'county') { if (here) news(t('dff.sm.lordDied', '{was} of {town} is dead: {how}. {now} takes the seat.', { was: who(x.was, x.wasName), town: nameOf(x.k), how: HOW(x.cause), now: who(x.heir, undefined) }), false, d); return; }
      annals()?.kingDies(x.region, title(x.was, x.wasName, x.region), HOW(x.cause), d);
      if (close && x.green) news(t('dff.sm.child', 'A child sits on the throne of {land}. Every lord there is suddenly very helpful.', { land: region(x.region) }), here, d);
    } else if (x.t === 'murder') { if (close) news(x.by != null ? t('dff.sm.murderBy', '{on} of {land} was murdered, and all fingers point at {by}.', { on: who(x.on, x.onName), by: who(x.by, x.byName), land: region(x.region) }) : t('dff.sm.murder', '{on} of {land} did not wake up this morning. Nobody can say why.', { on: who(x.on, x.onName), land: region(x.region) }), here, d); }
    else if (x.t === 'plotFound') { if (close) news(t('dff.sm.plot', '{on} has found out that {by} was plotting against them.', { on: who(x.on, x.onName), by: who(x.by, x.byName) }), false, d); }
    else if (x.t === 'plotPlayer') { const own = myTowns(); if (x.who === pid() && own.length && x.k && place(x.k) && house().person(x.k) === x.by) house().plotAgainst(own[mix(d, x.by) % own.length], x.k); }
    else if (x.t === 'war') {
      if (!x.near) { annals()?.write('kwar', { a: region(x.a), b: region(x.b) }, { r: x.a, d }); return; }
      if (!crown().begin({ id: `${x.a}-${x.b}@${d}`, a: x.a, b: x.b, d, n: 0, cb: x.cause === 'free' ? 'betrayal' : x.cause === 'claim' ? 'claim' : 'border', nx: d + 2 })) sched.say({ t: 'warOver', a: x.a, b: x.b, won: null });
    } else if (x.t === 'warSettled') {
      const s = sim, b = s?.titles[dId(x.b)];
      if (x.won === 'a' && x.cause === 'dejure' && b?.liege) news(t('dff.sm.kneels', '{land} kneels: it serves the crown of {king} now.', { land: region(x.b), king: region(x.a) }), close, d);
      else if (x.won === 'a' && x.cause === 'free') news(t('dff.sm.broke', '{land} has fought its way free, and serves nobody.', { land: region(x.a) }), close, d);
      else if (x.paid) { if (close) news(t('dff.sm.paid', '{land} keeps its ruler, and pays {from} half its treasury for it.', { land: region(x.b), from: region(x.a) }), here, d); }
      else if (x.won === 'a' && close) news(t('dff.sm.took', '{land} is ruled from {from} now.', { land: region(x.b), from: region(x.a) }), here, d);
    } else if (x.t === 'rising') {
      if (!close) return;
      annals()?.write('civil', { by: title(x.liege, x.liegeName, x.region), who: who(x.lead, x.leadName) }, { k: x.seat, d });
      news(x.aim === 'claim' ? t('dff.sm.riseClaim', '{n} lords of {land} have risen: they want {lead} in place of {liege}.', { n: x.n, land: region(x.region), lead: who(x.lead, x.leadName), liege: title(x.liege, x.liegeName, x.region) }) : t('dff.sm.riseFree', '{n} lords of {land} have risen under {lead}. They will serve {liege} no longer.', { n: x.n, land: region(x.region), lead: who(x.lead, x.leadName), liege: title(x.liege, x.liegeName, x.region) }), here, d);
      const a = x.leadAt, b = x.seat, n = a && place(a) ? Math.floor(men(a) * 0.6) : 0;
      if (n > 2 && a !== b && !mine(b) && !rec(a)?.l?.me && !rec(b)?.l?.me && addWar({ a, b, day: d + L.MARCH_DAYS + 1, n })) { spend(a, n); tell(a); }
    } else if (x.t === 'risingOver') { if (close) news(x.won ? (x.aim === 'claim' ? t('dff.sm.overClaim', '{lead} rules {land} now. {liege} was let go with one horse.', { lead: who(x.lead, x.leadName), land: region(x.region), liege: title(x.liege, x.liegeName, x.region) }) : t('dff.sm.overFree', 'The lords of {land} who rose have won. They serve nobody.', { land: region(x.region) })) : t('dff.sm.overLost', 'The rising in {land} is broken. {liege} is not in a forgiving mood.', { land: region(x.region), liege: title(x.liege, x.liegeName, x.region) }), here, d); }
    else if (x.t === 'duesCut' && here) news(t('dff.sm.dues', 'The lords of {land} have made {liege} halve their dues.', { land: region(x.region), liege: title(x.liege, x.liegeName, x.region) }), false, d);
  }

  // ---- each frame
  let saidAt = -1, heardAt = -1;
  /** `ms` how long it may take; no number: until it is done. */
  function run(/** @type {number} */ ms = Infinity) {
    if (!on() || !state()) return;
    const s = /** @type {RealmState} */ (sim), d = today();
    if (!lead()) { if (d !== s.day && heardAt < 0) s.day = Math.max(s.day, d); return; }   // the other game lives it
    if (d !== s.day) sched.come(d);
    const ev = sched.run(ms); if (ev.length || !sched.owed) bySeed = null;
    for (const e of ev) { try { hear(e); } catch (x) { console.error('[realm]', x); } }
    if (!o.solo && coopOn() && !sched.owed && Math.floor(s.day / 30) !== saidAt) { saidAt = Math.floor(s.day / 30); whole(); }
  }
  /** All of it, to the others: but not what anybody thinks of a player, which is between the two of them. */
  const whole = () => { if (!sim) return; const p = pack(sim); coopSend(WORD, { ...p, o: p.o.filter(([k]) => !String(k).includes('>P:')) }); };
  if (!o.solo) {
    coopOnJoin(() => { if (on() && sim && lead()) whole(); });
    coopOnWord(WORD, (/** @type {any} */ m) => {
      if (!on() || lead()) return; const was = state(), s = unpack(m); if (!s) return;
      if (was) for (const [k, l] of Object.entries(was.opinions)) if (k.endsWith(`>${pid()}`) && s.chars[k.split('>')[0]]) s.opinions[k] = l;
      sim = s; of = S(); bySeed = null; housesOf = -1; heardAt = s.day; sched.clear();
    });
  }
  /** Another of the line comes after: what was thought of the last is half remembered of the next. */
  function follow(/** @type {string} */ was) { const s = state(); if (!s) return; for (const k of Object.keys(s.opinions)) if (k.endsWith(`>P:${was}`)) { const a = k.split('>')[0], n = memory(s, a, `P:${was}`); delete s.opinions[k]; if (Math.abs(n) >= 4) remember(s, a, pid(), 'kin', Math.round(n / 2)); } }

  // ---- who stands together
  /** Regions bound to one by oath of service: its liege's, and those that serve it. */
  const sworn = (/** @type {number} */ r) => { const s = on() ? state() : null, d = s?.titles[dId(r)]; if (!s || !d) return []; const top = d.liege ? s.titles[d.liege]?.region : null; return [...new Set([...(top != null && top !== r ? [top] : []), ...Object.values(s.titles).filter((x) => x.tier === 'duchy' && x.liege && s.titles[x.liege]?.region === r && x.region !== r).map((x) => x.region)])]; };

  /** Whether one crown has a right, or a grudge, to march on another for, and no truce stands between them. */
  const mayMarch = (/** @type {number} */ a, /** @type {number} */ b, broken = false) => { const s = on() ? state() : null, A = s?.titles[dId(a)]?.holder, B = s?.titles[dId(b)]?.holder; return !s || !A || !B || (!truce(s, a, b) && (broken || !!causeFor(s, A, B))); };
  const warBegan = (/** @type {number} */ a, /** @type {number} */ b, /** @type {string} */ cause) => say({ t: 'warBegan', a, b, cause });

  // ---- the page
  const WHY = () => /** @type {Record<string, string>} */ ({ nature: t('dff.town.whyNature', 'Your natures').replace(/^Your/, 'Their'), chance: t('dff.sm.wChance', 'How they took to each other'), spouse: t('dff.sm.wSpouse', 'Married'), blood: t('dff.sm.wBlood', 'Blood'), dread: t('dff.sm.wDread', 'Fear'), liege: t('dff.sm.wLiege', 'The oath'), gift: t('dff.sm.wGift', 'A gift'), sway: t('dff.sm.wSway', 'Kind words'), plotted: t('dff.sm.wPlot', 'A plot found out'), murder: t('dff.sm.wMurder', 'Murder'), seized: t('dff.sm.wSeized', 'A seat taken'), war: t('dff.sm.wWar', 'War'), wed: t('dff.sm.wWed', 'Joined houses'), heir: t('dff.sm.wHeir', 'The succession'), freed: t('dff.sm.wFreed', 'Won back their rights'), quest: t('dff.sm.wQuest', 'What you did for their land'), crime: t('dff.sm.wCrime', 'Your crimes'), talk: t('dff.sm.wTalk', 'How you speak to their people'), kin: t('dff.sm.wKin', 'The one before you') });
  const nameOfId = (/** @type {string|null|undefined} */ id) => (!id ? '' : isPlayer(id) ? (id === pid() ? o.name() : t('dff.sm.friend', 'a friend of yours')) : styled(/** @type {any} */ (sim).chars[id]));
  const styled = (/** @type {any} */ x) => { const p = /** @type {RealmState} */ (sim) && primary(/** @type {RealmState} */ (sim), x.id); return p && p.tier !== 'county' ? title(x.seed, x.name, p.region) : who(x.seed, x.name); };
  const tone = (/** @type {number} */ n) => (n >= 20 ? 'ally' : n <= -20 ? 'enemy' : 'neutral'), pm = (/** @type {number} */ n) => `${n > 0 ? '+' : ''}${n}`;
  function view(/** @type {string|null} */ picked) {
    const s = state(), r = o.region(), d = s?.titles[dId(r)]; if (!s || !d) return { picked: null, blocks: [{ type: 'text', wide: true, lines: [t('dff.sm.none', 'No lords are known here.')] }] };
    const top = d.liege ? s.titles[d.liege] : null, right = d.deJure ? s.titles[d.deJure] : null, serve = vassalsOf(s, d.holder ?? '').filter((x) => !isPlayer(x) || x !== pid()), ids = [...new Set([...(top && top.holder !== d.holder ? [top.holder] : []), d.holder, ...serve, ...crown().beside(r).map((/** @type {number} */ q) => s.titles[dId(q)]?.holder)])].filter((x) => x && !isPlayer(x)).map(String);
    const row = (/** @type {string} */ id) => { const p = primary(s, id), x = s.chars[id], n = opinion(s, id, pid(), you()) ; return { key: `sm${id}`, on: id === sel, stance: tone(n), name: nameOfId(id), meta: p ? (p.tier === 'county' ? nameOf(p.place) : `${region(p.region)}${p.tier === 'kingdom' ? `, ${t('dff.sm.crownWord', 'crown')}` : ''}`) : `${ageOf(s, x)}` }; };
    const sel = ids.find((x) => `sm${x}` === picked) ?? (picked?.startsWith('sm') && s.chars[picked.slice(2)] && alive(s.chars[picked.slice(2)]) ? picked.slice(2) : ids[0]), c_ = sel ? s.chars[sel] : null;
    const blocks = /** @type {any[]} */ ([{ type: 'group', items: [{ type: 'text', h: t('dff.sm.hTree', 'Who {land} belongs to', { land: region(r) }), lines: [t('dff.sm.ruled', '{who} rules it{under}.', { who: nameOfId(d.holder), under: top && top.holder !== d.holder ? t('dff.sm.under', ', and serves {king}', { king: nameOfId(top.holder) }) : t('dff.sm.free', ' and serves nobody') }), ...(right && !top ? [t('dff.sm.right', 'By right it is of the crown of {king}, who may come for it.', { king: region(right.region) })] : []), ...(d.claims.length ? [t('dff.sm.claims', 'Claims on it: {who}.', { who: d.claims.map((x) => nameOfId(x.by)).join(', ') })] : [])] }, { type: 'rows', h: t('dff.sm.hWho', 'The nobles of the land and its neighbours'), items: ids.slice(0, 40).map(row) }] }]);
    if (c_ && sel) {
      const why = reasons(s, sel, pid(), you()), them = [...new Set([liegeOf(s, sel), ...vassalsOf(s, sel), ...crown().beside(c_.region).map((/** @type {number} */ q) => s.titles[dId(q)]?.holder)])].filter((x) => x && x !== sel && !isPlayer(x)).map((x) => ({ x: String(x), n: opinion(s, sel, String(x)) })).sort((a, b) => b.n - a.n), heir = heirNow(s, c_), kids = childrenOf(s, sel), held = heldBy(s, sel), k = primary(s, sel)?.place;
      const BAR = (/** @type {string} */ label, /** @type {number} */ n, max = 20) => ({ label, value: Math.round(n), max, ink: '#5c86b0' });
      blocks.push({ type: 'stick', items: [{ type: 'text', h: nameOfId(sel), lines: [`${t('dff.sm.age', '{n} years', { n: ageOf(s, c_) })}. ${house().traitWords(c_.traits)}.`, ...(held.length ? [t('dff.sm.holds', 'Holds {what}.', { what: held.filter((x, i) => i === 0 || x.place !== held[0].place).slice(0, 5).map((x) => (x.tier === 'county' ? nameOf(x.place) : region(x.region))).join(', ') })] : []), ...(c_.spouse ? [t('dff.ws.wedTo', 'Married to {who}.', { who: nameOfId(c_.spouse) })] : []), ...(kids.length ? [t('dff.sm.kids', 'Children: {who}.', { who: kids.map((x) => `${nameOfId(x.id).split(' ').slice(1, 2).join('')} (${ageOf(s, x)})`).join(', ') })] : []), ...(heir ? [t('dff.sm.heir', 'Heir: {who}.', { who: nameOfId(heir.id) })] : [])] },
        { type: 'stats', items: [BAR(t('dff.sm.sDip', 'Diplomacy'), c_.skills.diplomacy), BAR(t('dff.sm.sMar', 'Martial'), c_.skills.martial), BAR(t('dff.sm.sSte', 'Stewardship'), c_.skills.stewardship), BAR(t('dff.sm.sInt', 'Intrigue'), c_.skills.intrigue), BAR(t('dff.rs.dread', 'Dread'), c_.dread, 100)] },
        { type: 'text', h: t('dff.sm.hYou', 'What they remember of you: {n}', { n: pm(recall(c_.seed)) }), lines: [why.length ? why.map(([w, n]) => `${WHY()[w] ?? w} ${pm(n)}`).join(', ') : t('dff.sm.nothing', 'Nothing yet.')] },
        { type: 'rows', h: t('dff.sm.hThink', 'What they think of others'), items: them.length ? [...them.slice(0, 4), ...them.slice(4).slice(-4)].map(({ x, n }) => ({ key: `sm${x}`, stance: tone(n), name: nameOfId(x), meta: pm(n) })) : [{ name: t('dff.town.noneWord', 'None') }] },
        ...(k && house().person(k) === c_.seed ? [{ type: 'acts', items: [{ label: t('dff.sm.deal', 'Deal with them'), kind: 'main', act: () => list([c.lordName(c.lord(k), c_.region)], house().rowsFor(k)) }] }] : [])] });
    }
    return { picked: sel ? `sm${sel}` : null, blocks };
  }
  /** The console's hand: `town nobles [status|who <name>|months <n>|war|rise]`. */
  function force(/** @type {string} */ what = 'status', /** @type {any} */ arg = null) {
    const s = state(); if (!on() || !s) return 'The nobles are off, or no land is known yet.';
    const living = Object.values(s.chars).filter(alive);
    if (what === 'who') { const q = String(arg ?? '').toLowerCase(), x = living.filter((c_) => nameOfId(c_.id).toLowerCase().includes(q) && heldBy(s, c_.id).length).slice(0, 5); return x.map((c_) => `${nameOfId(c_.id)} ${ageOf(s, c_)} [${c_.traits.join()}] D${c_.skills.diplomacy} M${c_.skills.martial} S${c_.skills.stewardship} I${c_.skills.intrigue} dread ${Math.round(c_.dread)} you ${recall(c_.seed)} holds ${heldBy(s, c_.id).map((z) => z.id).join()}`).join(' | ') || 'Nobody.'; }
    if (what === 'months') { const n = Math.max(1, Math.min(13, Number(arg) || 1)), t0 = performance.now(); s.day -= n * 30; menAt = -99; run(); return `${n} months in ${Math.round(performance.now() - t0)} ms.`; }
    return `${living.length} nobles, ${Object.keys(s.titles).length} titles, ${s.schemes.length} schemes, ${s.factions.length} factions, ${s.wars.length} wars, ${s.risings?.length ?? 0} risings, ${Object.keys(s.opinions).length} memories; ${sched.stats.days} days lived, worst piece ${sched.stats.worst.toFixed(1)} ms.`;
  }
  return { on, run, keep, source, family, think, recall, told, repute, crime, talked, sworn, mayMarch, warBegan, follow, view, hear, force, say, near, idOf, lead,
    /** A king's war the game has fought out. */
    warOver: (/** @type {number} */ a, /** @type {number} */ b, /** @type {'a'|'b'|null} */ won) => say({ t: 'warOver', a, b, won }), died: (/** @type {number} */ p, /** @type {string} */ cause) => say({ t: 'died', seed: p, cause }),
    get state() { return on() ? state() : null; }, get owed() { return on() && (!sim || of !== S() ? noneOn !== today() : lead() && (sched.owed || today() !== sim.day)); }, clear: () => { sim = null; of = null; housesOf = -1; bySeed = null; sched.clear(); } };
}
