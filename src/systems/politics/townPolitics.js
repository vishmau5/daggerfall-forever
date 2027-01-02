// @ts-check
// TOWN POLITICS (Daggerfall Ultimate): EVERY CITY, TOWN AND VILLAGE HAS A LORD, LAWS, SOLDIERS, AN OPINION AND A VOTE.
//
// townLaw.js works a settlement out of its place on the map; this host keeps what was changed (the records, saved with the
// character), turns the days, asks the player through choice windows, and hands a battle in the street to townBattle.js.
// Single player and private co-op only. In co-op the records, the wars and the battles are one history: townShare.js says who keeps what.
import { t } from '../textManager.js';
import { mix } from '../cityEvents/cityEventLaw.js';
import { registerModSaveData } from '../modSaveData.js';
import { createTownShare, joinParts } from './townShare.js';
import { createTownBattle } from './townBattle.js';
import { createDiplomacy } from './townDiplomacy.js';
import { cleanCourt, cleanHouse, createHouse, freshCourt } from './townHouse.js';
import { cleanQuests, createConquestQuests, freshQuests } from './conquestQuests.js';
import * as C from './courtLaw.js';
import { SCORE, cleanCrown, freshCrown } from './crownLaw.js';
import { createCrown } from './townCrown.js';
import { createStrife } from './realmStrife.js';   // THE REALM IN DANGER
import { cleanStrife } from './strifeLaw.js';
import { createRealm, SLICE_MS } from './realmSimPorts.js';   // THE REALM SIMULATION
import { addOutlawHeat, goLawless } from '../realmSim/outlaw.js';
import { createGrowth } from './townGrowth.js';
import { createWorkers } from './townWorkers.js';
import { createTownHome } from './townHome.js';
import { createTownHall } from './townHall.js';
import * as SG from './siegeLaw.js';
import * as L from './townLaw.js';
import { createAnnals } from './townAnnals.js';
import { createSagas } from './townSagas.js';
import { createCourts } from './kingCourts.js';
import { cleanSaga, freshSaga } from './sagaLaw.js';
import { cleanAnnals, freshAnnals } from './annalsLaw.js';
import { createTownFigures } from './worldSimPorts.js';
import { cleanFigures, freshFigures } from '../worldSim/figureLaw.js';
import * as R from './realmLaw.js';
import * as B from './townWorks.js';
import * as V from './villageLaw.js';
import * as U from './cultureLaw.js';
import { MOBILE_TYPES } from '../../characters/mobile/mobileTypes.js';
import { getRegionState } from '../living/regionState.js';
import { regionRiskTierOf } from '../regionRisk.js';
import { isNpcAutonomyOn } from '../npcAutonomy/npcAutonomyConfig.js';
import { almsTo, isKnownThief, getPurse, getTownCoin,
  autonomyDay,
  getResidentAutonomyPlan,
  getTownSupplyPriceFactor,
  noteResidentDeathForAutonomy,
  evaluateTownSupply,
  getActiveCaravans,
  getTownFarmSummary,
} from '../npcAutonomy/npcAutonomyStore.js';

/** What the watch writes down for a town's own law broken: the least Daggerfall has. */
export const TOWN_LAW_CRIME = 'Vagrancy';
export const POLITICS_VENDOR = 'dff-town-politics';
/** Soldiers who walk with the player outside a battle: the most, and what another lord asks for each. */
export const ESCORT_MOST = 6, HIRE_PRICE = 50;
const NEWS = 14, CATCH_UP = 60, HIT_REST = 8, MEN_PRICE = 25;
const CURFEW_FROM = 23 * 60, CURFEW_TO = 5 * 60, CURFEW_GRACE_S = 60, ARMS_GRACE_S = 10, WARN_REST_S = 240;

const fresh = () => ({ day: -1, rec: /** @type {Record<string, any>} */ ({}), rep: /** @type {Record<string, number>} */ ({}), did: /** @type {Record<string, number>} */ ({}),
  wars: /** @type {any[]} */ ([]), over: /** @type {string[]} */ ([]), news: /** @type {any[]} */ ([]), hit: -99,
  ties: /** @type {Record<string, any>} */ ({}), coal: /** @type {string[]} */ ([]), band: { n: 0 },
  house: /** @type {any} */ (null), court: freshCourt(), army: /** @type {any} */ ({ ...C.ARMY }), form: 'line', order: 'follow', esc: /** @type {{ k: string|null, n: number }|null} */ (null), born: 0, cq: freshQuests(), cr: freshCrown(), an: freshAnnals(), sg: freshSaga(), fg: freshFigures() });
const KEY = /^-?\d+,-?\d+$/;
const cleanParts = (/** @type {any} */ v) => (Array.isArray(v) ? v.filter((x) => isObj(x) && typeof x.k === 'string' && (KEY.test(x.k) || x.k.startsWith('bandit@')) && Number.isInteger(x.n) && x.n > 0).slice(0, 24).map((x) => ({ k: x.k, n: Math.min(x.n, 500) })) : []);
/** A war as it may be kept: who marches, on whom, and who goes with either side. */
const cleanWar = (/** @type {any} */ w) => { const h = cleanParts(w.h), g = cleanParts(w.g), out = { ...w }; delete out.h; delete out.g; if (out.kw != null && typeof out.kw !== 'string') delete out.kw; if (out.m != null) out.m = L.clamp(Number(out.m) || 1, 0.6, 1.6); if (h.length) out.h = h; if (g.length) out.g = g; return out; };
const isObj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
function clean(/** @type {any} */ v) {
  const s = fresh();
  if (!isObj(v)) return s;
  if (Number.isInteger(v.day)) s.day = v.day;
  if (Number.isInteger(v.hit)) s.hit = v.hit;
  for (const [k, r] of Object.entries(v.rec ?? {})) if (KEY.test(k) && isObj(r)) s.rec[k] = V.cleanTown(r);
  for (const [k, n] of Object.entries(v.rep ?? {})) if (Number.isFinite(n)) s.rep[k] = L.clamp(Number(n), -100, 100);
  if (Array.isArray(v.wars)) s.wars = v.wars.filter((/** @type {any} */ w) => isObj(w) && typeof w.a === 'string' && typeof w.b === 'string' && Number.isInteger(w.day) && w.n > 0).map(cleanWar);
  for (const [k, x] of Object.entries(v.ties ?? {})) if (KEY.test(k) && isObj(x)) {
    const y = /** @type {any} */ ({});
    if (x.a) y.a = 1;
    if (x.v) y.v = x.v === 2 || x.v === 3 ? x.v : 1;
    if (Number.isInteger(x.e)) y.e = x.e;
    if (Number.isInteger(x.u)) y.u = x.u;
    if (isObj(x.tr) && KEY.test(String(x.tr.from))) y.tr = { from: x.tr.from, x: Number(x.tr.x) || 0 };
    if (Object.keys(y).length) s.ties[k] = y;
  }
  if (Array.isArray(v.coal)) s.coal = [...new Set(v.coal.filter((/** @type {any} */ k) => s.ties[k]?.a))].slice(0, L.COALITION_MOST);
  if (Number.isInteger(v.band?.n)) s.band.n = L.clamp(v.band.n, 0, 30);
  s.house = cleanHouse(v.house); s.court = cleanCourt(v.court); s.army = cleanArmy(v.army);
  if (C.FORMATIONS.includes(v.form)) s.form = v.form;
  if (C.ORDERS.includes(v.order)) s.order = v.order;
  if (isObj(v.esc) && Number.isInteger(v.esc.n) && v.esc.n > 0 && (v.esc.k === null || KEY.test(String(v.esc.k)))) s.esc = { k: v.esc.k, n: Math.min(v.esc.n, ESCORT_MOST) };
  if (v.born) s.born = 1;
  if (isObj(v.sim)) /** @type {any} */ (s).sim = v.sim;   // read by realmSim/save.js, whole or not at all
  if (typeof v.wl === 'string') /** @type {any} */ (s).wl = v.wl.slice(0, 80);
  if (isObj(v.rs)) /** @type {any} */ (s).rs = cleanStrife(v.rs);
  s.cq = cleanQuests(v.cq); s.cr = cleanCrown(v.cr); s.an = cleanAnnals(v.an); if (v.sr) s.sr = SG.cleanRules(v.sr); s.sg = cleanSaga(v.sg); s.fg = cleanFigures(v.fg);
  if (Array.isArray(v.news)) s.news = v.news.filter(isObj).slice(-NEWS);
  for (const [k, n] of Object.entries(v.did ?? {})) if (Number.isInteger(n)) s.did[k] = Number(n);
  if (Array.isArray(v.over)) s.over = v.over.filter((/** @type {any} */ x) => typeof x === 'string').slice(-40);
  return s;
}
/** The world alone, and the world shared with friends: two histories, one save. @type {{ solo: ReturnType<typeof fresh>, coop: ReturnType<typeof fresh> }} */
let kept = { solo: fresh(), coop: fresh() };
let loads = 0, flush = /** @type {(() => void)|null} */ (null);   // what is half lived is lived out before it is written down
registerModSaveData(POLITICS_VENDOR, {
  newSaveData: () => ({ v: 1, solo: fresh(), coop: fresh() }),
  getSaveData: () => { try { flush?.(); } catch (e) { console.error('[town politics]', e); } return JSON.parse(JSON.stringify({ v: 1, ...kept })); },
  restoreSaveData: (/** @type {any} */ d) => { kept = JSON.parse(JSON.stringify({ solo: clean(d?.solo), coop: clean(d?.coop) })); loads++; },
  newGame: () => { kept = { solo: { ...fresh(), born: 1 }, coop: { ...fresh(), born: 1 } }; loads++; },   // a new character is born to a house (townHouse.js found)
});
const cleanArmy = C.cleanArmy;
export const _politicsForTests = () => kept;

const warId = (/** @type {any} */ w) => `${w.a}>${w.b}@${w.day}`;

/**
 * `solo`; `on()` the setting; `day()`, `minute()` (of the day) the calendar's; `places()` every settlement of the maps; `here()` the one
 * the player is in ({px, py}) or null; `outdoors()` in the street and on foot, `busy()` a window open; `region()` the player's; `who()`, `name()`, `level()`,
 * `personality()`, `speech()` (0..100) the character; `gold()`, `pay(n)`, `give(n)`; `say(text)` the HUD's; `choose(lines, options)`
 * a choice window; `person(seed, region)` a full name; `regionName(i)`; `rulesRegion(i)` the player is that region's lord; `drawn()` weapon in
 * hand, `danger()` a foe near; `offence(kind)` the watch called; `disgrace(region, n)` the region's law; `roll()`; and townBattle.js's own.
 * @param {any} o
 */
export function createTownPolitics(o) {
  const host = o;
  let realm = /** @type {any} */ (null);   // THE REALM SIMULATION (realmSimPorts.js)
  let hall = /** @type {any} */ (null), catching = /** @type {any} */ (null);   // the town hall's window while it stands; a menu read for it instead of shown
  o = { ...host, person: (/** @type {number} */ p, /** @type {number} */ r, /** @type {any[]} */ ...more) => realm?.family(p, r) ?? host.person(p, r, ...more),   // the children of a ruling house bear its name
   
    say: (/** @type {string} */ text) => (catching ? undefined : hall ? hall.say(text) : host.say(text)),
  };
  const roll = o.roll ?? Math.random;
  const S = () => (o.solo ? kept.solo : kept.coop);
  let at = /** @type {string|null} */ (null), look = 0, seen = loads, lastCrime = 0;
  /** @type {any} */ let battle = null;
  let willSeen = '';   // the load a realm left to this character was last looked for at
  let warned = '', fieldIn = 0;   // co-op: when the battle here is next told
  let asked = '', curfew = 0, arms = 0, rest = 0;

  // ---- the settlements
  /** @type {Map<string, L.Place>} */ let byKey = new Map();
  /** @type {Map<number, L.Place[]>} */ let byRegion = new Map();
  /** @type {Map<number, L.Place[]>} */ let wildByRegion = new Map();
  let from = /** @type {any} */ (null);
  function atlas() {
    const all = o.places();
    if (all === from) return;
    from = all; byKey = new Map(); byRegion = new Map(); wildByRegion = new Map(); grounds.clear();
    for (const p of all) {
      const k = L.keyOf(p);
      if (byKey.has(k)) continue;
      byKey.set(k, p);
      const into = p.wild ? wildByRegion : byRegion, r = into.get(p.region);
      if (r) r.push(p); else into.set(p.region, [p]);
    }
    for (const r of byRegion.values()) r.sort((a, b) => a.px - b.px || a.py - b.py);
  }
  const place = (/** @type {string} */ k) => { atlas(); return byKey.get(k) ?? null; };
  const inRegion = (/** @type {number} */ r) => { atlas(); return byRegion.get(r) ?? []; };
  const wildsIn = (/** @type {number} */ r) => { atlas(); return wildByRegion.get(r) ?? []; };
  const rec = (/** @type {string} */ k) => S().rec[k] ?? null;
  /** Land no lord holds: bandits' or worse. */
  const isWild = (/** @type {string} */ k) => !!place(k)?.wild && !rec(k)?.l;
  const open_ = (/** @type {string} */ k) => (S().rec[k] ??= { r: 0 });
  const nameOf = (/** @type {string} */ k) => place(k)?.name ?? '?';
  const today = () => o.day();
  const street = () => o.outdoors() && !o.busy();
  const rep = (/** @type {string} */ k) => S().rep[k] ?? 0;
  const setRep = (/** @type {string} */ k, /** @type {number} */ n) => { if (isWild(k)) return; const v = L.clamp(n, -100, 100); if (Math.abs(v) < 0.05) delete S().rep[k]; else S().rep[k] = v; };
  const addRep = (/** @type {string} */ k, /** @type {number} */ n) => setRep(k, rep(k) + n);
  const me = () => String(o.who());
  const lord = (/** @type {string} */ k, day = today()) => { const p = place(k); return p ? L.lordOfTown(p, rec(k), day) : { p: 0 }; };
  const mine = (/** @type {string} */ k) => rec(k)?.l?.me === me();
  const myTowns = () => Object.keys(S().rec).filter(mine).filter(place);
  const men = (/** @type {string} */ k) => { const p = place(k); return p ? L.menNow(p, rec(k), today()) : 0; };
  const laws = (/** @type {string} */ k) => { const p = /** @type {L.Place} */ (place(k)); return L.lawsOf(p, rec(k), today()); };
  const WILDS = () => ({ bandits: t('dff.town.wdBandits', 'bandits'), orcs: t('dff.town.wdOrcs', 'orcs'), undead: t('dff.town.wdUndead', 'the undead'), beasts: t('dff.town.wdBeasts', 'wild beasts'), giants: t('dff.town.wdGiants', 'giants'), daedra: t('dff.town.wdDaedra', 'Daedra') });
  const wildWord = (/** @type {string} */ k) => /** @type {any} */ (WILDS())[place(k)?.wild ?? 'bandits'];
  function lordName(/** @type {any} */ l, /** @type {number} */ region) {
    if (l.ch) return t('dff.an.chief', '{name}, an outlaw chief', { name: o.person(l.p, region) });
    if (l.me) return l.me === me() ? t('dff.town.youLord', 'you, {name}', { name: o.name() }) : String(l.name ?? '?');
    if (l.nt && l.n) return l.n;   // named by the game's own files, title and all
    return t(l.p & 1 ? 'dff.town.lady' : 'dff.town.lord', l.p & 1 ? 'Lady {name}' : 'Lord {name}', { name: l.n ?? o.person(l.p, region) });
  }
  let annals = /** @type {any} */ (null), sagas = /** @type {any} */ (null), figures = /** @type {any} */ (null);   // THE ANNALS (townAnnals.js), THE SAGAS (townSagas.js), THE WORLD'S PEOPLE (worldSimPorts.js)
  function news(/** @type {string} */ text, loud = false, day = today()) {
    if (annals?.quiet) return;
    const n = S().news;
    n.push({ d: day, text });
    if (n.length > NEWS) n.splice(0, n.length - NEWS);
    tap?.push(text);
    if (loud) o.say(text);
  }

  // ---- co-op: one history (townShare.js)
  /** A town some player rules, here or away. */
  const lorded = (/** @type {string} */ k) => rec(k)?.l?.me != null;
  const share = o.solo ? null : createTownShare({ S, me, name: o.name, place, today, at: () => at, region: o.region, alive: () => !o.dead(), clock: o.clock,
    cleanWar: (/** @type {any} */ w) => clean({ wars: [w] }).wars[0] ?? null,
    onLord(/** @type {string} */ k, /** @type {string|null} */ was, /** @type {string|null} */ now, /** @type {boolean} */ tie) {
      const l = rec(k)?.l, p = place(k);
      if (!p) return;
      if (was === me()) {
        if (tie && S().house?.k === k) { S().house = null; S().born = 1; }   // two families were given one village in the same breath: the other's it is, and another is found
        else { crown.lost(k); news(t('dff.town.lostTo', 'You are lord of {town} no more. {name} rules it now.', { town: p.name, name: lordName(lord(k), p.region) }), true); }
      } else if (now === me()) quests.did(p.wild ? 'land' : 'take', k);   // my march, settled in a friend's game
      else if (now) news(t('dff.town.friendLord', '{name} is now lord of {town}.', { name: l?.name ?? '?', town: p.name }), true);
    },
    onWar(/** @type {any} */ w) {
      const have = S().wars.find((x) => warId(x) === warId(w));
      if (!have) { addWar(w, false); return; }
      for (const f of ['h', 'g']) { const all = joinParts(have[f], w[f]); if (all.length) have[f] = all; }   // help sent since, by either
      have.hm ??= w.hm; have.gm ??= w.gm;
      if (have.hm === undefined) delete have.hm;
      if (have.gm === undefined) delete have.gm;
    },
    onOver(/** @type {any} */ m, /** @type {string} */ from) {
      const w = S().wars.find((x) => warId(x) === m.over) ?? null, e = isObj(m.end) ? m.end : null;
      S().wars = S().wars.filter((x) => x !== w);
      closeWar(String(m.over));
      if (battle?.war && warId(battle.war) === m.over) drop();
      if (!e) return;
      if (w) { ended(w, !!e.win, !!e.f); const b = place(w.b); for (const x of (Array.isArray(e.text) ? e.text : []).slice(0, 3)) news(String(x).slice(0, 300), mine(w.b) || w.by === me() || w.hm === me() || w.gm === me() || dip.ally(w.b) || b?.region === o.region()); }
      if (w?.kw && e.f && e.k === at && street()) crown.deed(w, !!e.win);
      thank(e, from);
    },
    onField(/** @type {any} */ m, /** @type {string} */ from) {
      if (m.end) { for (const x of (Array.isArray(m.end.text) ? m.end.text : []).slice(0, 3)) news(String(x).slice(0, 300), mine(m.end.k) || place(m.end.k)?.region === o.region()); thank(m.end, from); return; }
      if (mine(m.k) && !m.d && warned !== `${m.k} ${today()}`) { warned = `${m.k} ${today()}`; news(t('dff.town.fieldYours', '{name} attacks your town of {town}!', { name: String(m.n ?? '?').slice(0, 40), town: nameOf(m.k) }), true); }
      if (!battle || battle.k !== m.k) return;
      if (!!m.d !== !!battle.defend ? m.d : String(from) < String(share?.idOf(me()))) drop();   // one battle, one host: the town's own defender, else the lower id
    },
    onKing(/** @type {any} */ w) { crown.heard(w); }, kings() { crown.tellAll(); },
    onBand(/** @type {string} */ k, /** @type {number} */ n) { if (k === dip.bandKey()) S().band.n = Math.min(60, S().band.n + n); },
    onVassal(/** @type {string} */ k, /** @type {string} */ name) { const x = S().ties[k]; if (x?.v) { delete x.v; news(t('dff.town.vassalTo', '{town} serves {name} now, and you no more.', { town: nameOf(k), name }), true); } },
  });
  let tap = /** @type {string[]|null} */ (null);   // the news of a war's end, told to the others with it
  function tell(/** @type {string} */ k) { const r = open_(k); if (share) share.changed(k); else r.r = (r.r ?? 0) + 1; }
  const tellWar = (/** @type {any} */ w) => { share?.war(w); };
  const cared = (/** @type {string} */ k) => mine(k) || at === k || rec(k)?.c?.me?.[me()];
  /** What a war's end is to this player alone, whoever told it. `fought` on the field, by another. */
  function ended(/** @type {any} */ w, /** @type {boolean} */ win, fought = false) {
    if (w.kw) return;   // a king's: he counts it himself
    if (strife?.on()) strife.war.fought(w, win);
    if (w.su != null && w.hm !== me() && w.gm !== me()) return;   // a crown in dispute: theirs
    if (w.by === me()) { if (!win) crown.blow(w.b, SCORE.lost); } else if (mine(w.b) && !win) crown.blow(w.a, SCORE.held);
    if (!fought && dip.ally(w.b) && w.gm !== me() && w.by !== me()) addRep(w.b, -5);   // an ally left to it
    if (w.gm === me()) { addRep(w.b, win ? 5 : 20); if (!win) quests.did('helped', w.b); }
    if (w.hm === me() && !w.by) { addRep(w.a, win ? 25 : 8); if (win) quests.did('helped', w.b); }
    if (w.by === me() && win) addRep(w.b, crown.just(w.b) ? -8 : -25);
  }
  /** A friend's battle is over, and the player stood in it. */
  function thank(/** @type {any} */ e, /** @type {string} */ from) {
    if (!e.f || e.k !== at || !street() || mine(e.k)) return;
    const us = !!e.d === !e.win && !sideThem(e);
    if (!us || !place(e.k)) return;
    if (e.d) addRep(e.k, 10);
    quests.did(e.d ? 'held' : 'won', e.k);
    o.say(t('dff.town.wonWith', 'You and {name} have won the day at {town}.', { name: share?.friends().find((f) => f.id === from)?.name ?? '?', town: nameOf(e.k) }));
  }
  /** Whether the player stands against the host of a friend's battle: their own march on a defended town, or their own town attacked. */
  const sideThem = (/** @type {any} */ f) => (f.d ? !!f.by && f.by === me() : mine(f.k));
  /** This game's battle given up to the friend who fights it: nobody dead, nobody home. */
  function drop() {
    if (!battle) return;
    const b = battle, n = L.total(b.us.filter((x) => x.k === dip.bandKey()));
    battle = null; b.run.clear(); fieldIn = 0;
    if (n) S().band.n += n;
  }

  /** How much better than their number the player's soldiers fight against a town's: ranks, formation, traits, marshal. */
  const edge = (/** @type {string} */ foe, /** @type {boolean} */ attacking, extra = 0) => { const p = place(foe); const wild = isWild(foe) ? /** @type {any} */ (R.WILD)[p?.wild ?? 'bandits'].power : 1;
    return L.clamp(C.might(S().army, p && wild === 1 ? armyAt(foe) : C.ARMY, S().form, attacking, house.warEdge() + house.eyesEdge(foe) + extra - (p && wild === 1 ? growth.edge(foe, !attacking) * 0.4 : 0)) / wild, 0.6, 1.6); };
  /** How well trained a force of the player's is, by its parts. */
  const ownMean = (/** @type {{ k: string, n: number }[]} */ parts, /** @type {(k: string) => number} */ of) => { const own = parts.filter((x) => lorded(x.k)), n = L.total(own); return n ? own.reduce((s, x) => s + of(x.k) * x.n, 0) / n : 0; };
  // ---- the people: who they are, and what they are good at together
  const crowds = /** @type {Map<string, any>} */ (new Map());
  /** Everyone of a town, its villagers or its soldiers, and their arts told up. Kept while nobody comes or goes. */
  function crowd(/** @type {string} */ k, /** @type {'folk'|'men'} */ of) {
    const p = /** @type {L.Place} */ (place(k)), r = rec(k), from = (of === 'men' ? r?.sf : r?.vf) ?? 0, n = of === 'men' ? men(k) : L.folkNow(p, r), up = r?.up, sig = `${from}|${n}|${up ? Object.values(up).join('') + Object.keys(up).length : ''}`;
    let c = crowds.get(k + of);
    if (c?.sig !== sig) { const all = V.people(L.seedOf(p), of, from, n, up); c = { sig, all, tally: V.tally(all) }; crowds.set(k + of, c); if (crowds.size > 60) crowds.delete(crowds.keys().next().value); }
    return c;
  }
  // ---- its people: Breton, of the Crowns or of the Forebears (cultureLaw.js), and what they are taught
  const cultures = /** @type {Map<string, any>} */ (new Map());
  function culture(/** @type {string} */ k) {
    if (cultures.has(k)) return cultures.get(k);
    const p = place(k);
    if (!p) return null;
    let sea = false;
    for (let dy = -2; dy <= 2 && !sea; dy++) for (let dx = -2; dx <= 2 && !sea; dx++) sea = !!o.sea?.(p.px + dx, p.py + dy);
    const c = U.cultureOf(p.region, o.people?.(p.region), sea, L.seedOf(p));
    cultures.set(k, c);
    return c;
  }
  const taughtAt = (/** @type {string} */ k) => { const r = rec(k), level = B.levelOf(r, 'training'); return U.lessonDoes(level ? U.lessonOf(r, culture(k)) : null, U.lessonForce(level, B.skillOf(r))); };
  const eliteShare = (/** @type {string} */ k) => (culture(k) ? L.clamp(Number(rec(k)?.el) || 0, 0, 0.2) : 0);
  const armyAt = (/** @type {string} */ k) => { const c = culture(k); return C.armyOfTown(L.seedOf(/** @type {L.Place} */ (place(k))), c ? U.LEANS[c] : null); };
  const horseShare = (/** @type {string} */ k) => L.clamp(Number(rec(k)?.hr) || 0, 0, 0.5);
  const horsemen = (/** @type {string} */ k) => Math.round(horseShare(k) * men(k));
  /** What a garrison of the player's is worth beside raw men on foot, of 100: its drill, its horse, its own people, its captain. */
  function worth(/** @type {string} */ k, /** @type {boolean} */ attacking, foot = 40) {
    const r = rec(k), cp = r?.cp, tg = taughtAt(k);
    return (attacking || !mine(k) ? 0 : o.guards?.() ?? 0) + growth.edge(k, attacking) + growth.gives(k).edge + tg.edge + (attacking ? 0 : tg.hold) + tg.ride * horseShare(k) + U.eliteEdge(eliteShare(k)) + B.skillEdge(B.skillOf(r)) + V.horseEdge(horseShare(k), attacking, foot) + (men(k) > 0 ? V.artsEdge(crowd(k, 'men').tally, attacking) + workers.edge(k) + workers.helps(k, attacking, horseShare(k)) : 0) + (cp ? cp.k * V.CAPTAIN_EDGE : 0);
  }
  // ---- war
  /** THE ROADS (scenes/roadBandsHost.js): the wars still walking, a soldier lost on the way, and a gang the player put an end to. */
  const roads = {
    wars: () => S().wars.filter((w) => w.day > today() && place(w.a) && place(w.b)).map((w) => ({ a: w.a, b: w.b, day: w.day, n: w.n, days: w.kw ? 5 : L.MARCH_DAYS, foe: mine(w.b) && !mine(w.a), own: mine(w.a) || w.by === me(), pa: place(w.a), pb: place(w.b), named: t('dff.town.host', '{n} soldiers of {a}', { n: w.n, a: nameOf(w.a) }), r: place(w.a).region })).concat((courts?.musters() ?? []).map((/** @type {any} */ w) => ({ ...w, pa: place(w.a), pb: place(w.b), named: t('dff.town.host', '{n} soldiers of {a}', { n: w.n, a: nameOf(w.a) }), r: place(w.a).region }))),
    /** What an army's captain says to the player, and whether they may walk with it. */
    meet(/** @type {any} */ x) {
      const w = S().wars.find((y) => y.a === x.a && y.b === x.b && y.day === x.day), a = nameOf(x.a), b = nameOf(x.b), kw = w?.kw && S().cr.kw.find((/** @type {any} */ y) => y.id === w.kw);
      if (!w) return { say: t('dff.kc.capShow', '"We march to {b} so that the neighbours may count our spears. Nobody has to die of it."', { b }), join: false };
      const with_ = kw ? kw.side && crown.rides(w) === 'h' : w.hm === me() || w.by === me();
      if (with_) return { say: t('dff.kc.capOurs', '"Good to have you with us. {b} by {day}."', { b, day: days_(Math.max(0, w.day - today())) }), join: false };
      return { say: t('dff.kc.capWar', '"{a} marches on {b}. We need every blade we can get."', { a, b }), join: !w.by && !mine(w.b) && !dip.ally(w.b) && (!kw || !kw.side) };
    },
    join(/** @type {any} */ x) {
      const w = S().wars.find((y) => y.a === x.a && y.b === x.b && y.day === x.day), kw = w?.kw && S().cr.kw.find((/** @type {any} */ y) => y.id === w.kw);
      if (!w || w.by || mine(w.b)) return false;
      if (kw) { if (kw.side) return false; crown.join(kw, place(w.a)?.region === kw.a ? 'a' : 'b'); } else { w.hm = me(); tellWar(w); dip.offend(w.b); addRep(w.b, -15); addRep(w.a, 6); news(t('dff.kc.joined', 'You march with the soldiers of {a}. Be at {b} when they arrive, and lead.', { a: nameOf(w.a), b: nameOf(w.b) }), true); }
      return true;
    },
    hit(/** @type {any} */ x, byMe = false) {
      if (byMe && !mine(x.a)) { const r = place(x.a)?.region ?? -1, day = `ambush ${r}`; addRep(x.a, -4); if (S().did[day] !== today()) { S().did[day] = today(); courts?.did('ambush', r); } }
      const show = courts?.lose(x);
      if (show != null) return show;
      const w = S().wars.find((y) => y.a === x.a && y.b === x.b && y.day === x.day);
      if (!w) return 0;
      w.n = Math.max(0, Math.round(w.n - x.each));
      if (w.n <= 0) { S().wars = S().wars.filter((y) => y !== w); closeWar(warId(w)); addRep(w.b, 12); news(t('dff.town.hostGone', 'The soldiers of {a} never reached {b}. Word of it is everywhere.', { a: nameOf(w.a), b: nameOf(w.b) }), true); } else tellWar(w);
      return w.n;
    },
    beaten(/** @type {string} */ gang, /** @type {string[]} */ towns) {
      for (const k of towns) if (place(k)) addRep(k, 6);
      const names = towns.filter((k) => place(k)).map(nameOf);
      if (names.length) news(t('dff.town.roadSafe', '{gang} no longer troubles the road between {towns}. The towns know whom to thank.', { gang: gang.charAt(0).toUpperCase() + gang.slice(1), towns: names.join(', ') }), true);
    },
  };
  const closeWar = (/** @type {string} */ id) => { const s = S(); if (!s.over.includes(id)) s.over.push(id); if (s.over.length > 40) s.over.splice(0, s.over.length - 40); };
  function addWar(/** @type {any} */ w, share = true) {
    const s = S(), id = warId(w);
    if (s.over.includes(id) || s.wars.some((x) => warId(x) === id || x.b === w.b) || !place(w.a) || !place(w.b)) return false;
    s.wars.push(w); crown.struck(w);
    const before = L.total(w.g);
    dip.rally(w);
    if (share || L.total(w.g) > before) tellWar(w);
    const mineHit = mine(w.b);
    if (w.by !== me() && w.hm !== me() && !w.kw) news(t('dff.town.march', '{n} soldiers of {a} march on {b}. They arrive in {d} days.', { n: w.n + L.total(w.h), a: nameOf(w.a), b: nameOf(w.b), d: Math.max(0, w.day - today()) })
      + (mineHit ? ` ${t('dff.town.beThere', 'Be there to lead its defence.')}` : dip.ally(w.b) ? ` ${t('dff.town.begs', 'Your ally asks for your help.')}` : ''), mineHit || dip.ally(w.b) || place(w.b)?.region === o.region());
    return true;
  }
  /** Soldiers taken off a town for a march, and what is left of them brought home. */
  function spend(/** @type {string} */ k, /** @type {number} */ n) { const have = men(k); open_(k).s = Math.max(0, have - n); }
  function home(/** @type {string} */ k, /** @type {number} */ n) {
    if (dip.isBand(k)) { if (k === dip.bandKey()) S().band.n += n; else share?.band(k, n); return; }
    const p = place(k), r = rec(k);
    if (!p || !r || r.s == null) return;
    r.s += n;
    if (r.s >= L.menMost(p, laws(k), r)) delete r.s;
  }
  /** What is left of a force, home to where each part of it came from (`not`: a part that stays where it is). Answers each part's share. */
  function homeward(/** @type {{ k: string, n: number }[]} */ parts, /** @type {number} */ n, not = '') {
    const got = L.shareOut(parts, n);
    parts.forEach((p, i) => {
      const r = !dip.isBand(p.k) && rec(p.k), lost = p.n - got[i];
      if (!r || !lorded(p.k) || lost <= 0) return;
      const back = Math.floor(lost * Math.min(0.9, growth.does(p.k, 'heal') + V.saved(V.tally(V.people(L.seedOf(/** @type {L.Place} */ (place(p.k))), 'men', r.sf ?? 0, p.n, r.up)))));   // the medics' own
      got[i] += back; r.sf = (r.sf ?? 0) + lost - back;
      if (r.cp && !battle && mix(r.cp.s, today()) % 100 < 8) fallen({ captain: true, k: p.k, name: o.person(r.cp.s, place(p.k)?.region) });
    });
    parts.forEach((p, i) => { if (p.k !== not && got[i]) { home(p.k, got[i]); if (!dip.isBand(p.k)) tell(p.k); } });
    return got;
  }
  /** A town taken: `by` a player ({me, name}) or null, `a` the settlement whose soldiers did it (null: a player alone), `n` left to hold it. */
  function fall(/** @type {string} */ k, /** @type {any} */ by, /** @type {string|null} */ a, /** @type {number} */ n) {
    if (a && !by && isWild(a)) { sack(k, a); return; }
    if (by?.me === me()) { quests.did(place(k)?.wild ? 'land' : 'take', k); if (!isWild(k) && !mine(k)) crown.took(k, crown.cause(k)); }
    if (isWild(k)) { settleLand(k, by, a, n); return; }
    const store = by?.me === me() && !mine(k) && !rec(k)?.st ? townHall.spoils(k) : null;   // what the ledger said, less what was carried off
    const r = open_(k), was = lordName(lord(k), place(k)?.region ?? 0), wasMine = mine(k);
    if (store) r.st = store;
    r.l = by ?? { p: mix(L.seedOf(/** @type {any} */ (place(a ?? k))), L.seedOf(/** @type {any} */ (place(k)))) };
    if (by) r.w = { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 0 }; else delete r.w;
    if (wasMine && by?.me !== me()) crown.lost(k);
    r.own = a ?? 'sword'; r.od = today(); r.s = Math.max(0, Math.round(n)); r.g = 0;
    if (mine(k)) workers.rescueTownGear(k);
    delete r.c; delete r.q; delete r.hr; delete r.el; delete r.cp; delete r.fm; delete r.wk; delete r.sq; delete r.pp; delete r.tr; delete r.fa; delete r.tq; delete r.nr;
    dip.forget(k); annals?.fell(k, by, a, wasMine ? o.name() : was);
    if (by?.me === me()) delete S().court.claim[k];
    const now = lordName(r.l, place(k)?.region ?? 0);
    news(by ? t('dff.town.tookBy', '{town} has fallen to {name}. {was} is lord there no more.', { town: nameOf(k), name: by.me === me() ? o.name() : by.name, was: wasMine ? o.name() : was })
      : t('dff.town.took', '{a} has conquered {b}. {now} rules it now.', { a: nameOf(a ?? k), b: nameOf(k), now }), wasMine || !!by || place(k)?.region === o.region());
  }
  /** The wild come to rob, not to rule. */
  function sack(/** @type {string} */ k, /** @type {string} */ a) {
    const r = open_(k), p = /** @type {L.Place} */ (place(k)), dead = Math.ceil(L.folkNow(p, r) * 0.15);
    r.s = 0; r.v = Math.max(0, L.folkNow(p, r) - dead); r.vf = (r.vf ?? 0) + dead; delete r.q; delete r.hr; delete r.el; delete r.cp;
    if (r.st) r.st = { wood: 0, fruit: 0, ore: 0 };
    const lost = Math.floor(r.g ?? 0);
    if (r.g) r.g = 0;
    if (mine(k)) addRep(k, -10);
    annals?.write('sack', { town: p.name, who: wildWord(a), by: nameOf(a), n: dead }, { k });
    news(t('dff.town.sackedBy', '{who} of {a} have sacked {town}. {n} villagers are dead, and {g} gold is gone.', { who: cap(wildWord(a)), a: nameOf(a), town: p.name, n: dead, g: lost }), mine(k) || p.region === o.region());
  }
  const cap = (/** @type {string} */ x) => x.charAt(0).toUpperCase() + x.slice(1);
  /** Land taken from the wild: it has a lord now, and settlers come. */
  function settleLand(/** @type {string} */ k, /** @type {any} */ by, /** @type {string|null} */ a, /** @type {number} */ n) {
    const who = cap(wildWord(k)), p = /** @type {L.Place} */ (place(k)), r = open_(k);
    r.l = by ?? { p: mix(L.seedOf(/** @type {any} */ (place(a ?? k))), L.seedOf(p)) };
    r.w = { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 0 }; r.v = 5; r.g = 0; r.s = Math.max(0, Math.round(n));
    if (by) { delete r.own; delete r.od; } else { r.own = a ?? 'sword'; r.od = today(); }
    if (by?.me === me()) for (const q of L.reachOf(p, inRegion(p.region)).slice(0, 8)) addRep(L.keyOf(q), 4);   // the neighbours sleep better
    annals?.write('land', { town: p.name, who: wildWord(k), by: by ? (by.me === me() ? o.name() : by.name) : nameOf(a ?? k) }, { k });
    news(t('dff.town.landWon', '{who} are driven out of {town}. The land has a lord again, and settlers are on their way.', { who, town: p.name }), true);
  }
  /** A war nobody was there for, by its numbers. */
  function settle(/** @type {any} */ w) {
    if (!share) { settled(w); return; }
    tap = [];
    const win = settled(w), text = tap;
    tap = null;
    share.over(warId(w), { win: !!win, text });
  }
  function settled(/** @type {any} */ w) {
    const s = S(), id = warId(w);
    s.wars = s.wars.filter((x) => x !== w);
    closeWar(id);
    const pa = place(w.a), pb = place(w.b);
    if (!pa || !pb) return false;
    const us = [{ k: w.a, n: w.n }, ...(w.h ?? [])], them = [{ k: w.b, n: men(w.b) }, ...(w.g ?? [])];
    if (w.by && rec(w.b)?.l?.me === w.by) { homeward(us, L.total(us)); homeward(w.g ?? [], L.total(w.g)); return false; }   // theirs already: nobody to fight
    const held = lorded(w.b), out = L.reckon(L.total(us), L.total(them), mix(L.seedOf(pa), mix(L.seedOf(pb), w.day)), (w.m ?? 1) / (mine(w.b) ? edge(w.a, false, worth(w.b, false)) : held ? 1 + worth(w.b, false) / 100 : 1));
    ended(w, out.win); if (w.kw) crown.fought(w, out.win);
    if (out.win) {
      const by = w.by ? { me: w.by, name: w.name } : null, stay = Math.floor(out.n / 2);
      homeward(us, out.n - stay);
      homeward(them, out.d, w.b);
      fall(w.b, by, w.a, stay);
      if (share || held || w.by === me()) tell(w.b);
    } else {
      open_(w.b).s = homeward(them, out.d, w.b)[0];
      homeward(us, out.n);
      const loud = mine(w.b) || dip.ally(w.b) || w.by === me() || w.hm === me() || w.gm === me() || pb.region === o.region();
      if (share || held) tell(w.b);
      annals?.write('held', { a: nameOf(w.a), b: nameOf(w.b) }, { k: w.b });
      news(t('dff.town.held', '{b} has beaten off the soldiers of {a}.', { a: nameOf(w.a), b: nameOf(w.b) }), loud);
    }
    return out.win;
  }
  /** Peace with a town: its soldiers on their way to the player's turn back. */
  function callOff(/** @type {string} */ k) {
    for (const w of S().wars.filter((x) => x.a === k && mine(x.b))) {
      S().wars = S().wars.filter((x) => x !== w);
      closeWar(warId(w));
      home(w.a, w.n); homeward(w.h ?? [], L.total(w.h)); homeward(w.g ?? [], L.total(w.g));
      share?.over(warId(w));
    }
  }

  // ---- the days
  function* turn(/** @type {number} */ d) {
    const s = S();
    for (const w of [...s.wars]) if (w.day < d && battle?.war !== w && (!share || (!share.fieldWar(warId(w)) && share.judges(w)))) settle(w);
    dip.day(d);
    house.day(d);
    crown.day(d, [...new Set([o.region(), ...myTowns().map((k) => /** @type {any} */ (place(k)).region)])].filter((r) => r >= 0));
    yield; strife?.day(d); yield;
    annals?.day(d, [...new Set([o.region(), ...myTowns().map((k) => /** @type {any} */ (place(k)).region)])].filter((r) => r >= 0));
    sagas?.day(d);
    figures?.tick(d);
    yield;
    const trade = dip.trade(d); let count = 0;
    share?.sweep();   // the player's own doings, before the days'
    for (const k of Object.keys(s.rec)) {
      if (++count % 6 === 0) yield;
      const p = place(k), r = s.rec[k];
      if (!r) continue;   // gone since the day began
      if (!p || (share && !share.due(k, r, d, (x) => { B.worksDay(r, x); growth.day(k, p, r, x); workDay(k, p, r, x); L.dayOver(p, r, x); }))) continue;
      if (r.ws && !annals?.dayOf(k, r, d)) continue;   // THE ANNALS: famine, outlaws, an empty town
      if (r.l?.me === me()) {
        const w = L.lawsOf(p, r, d);
        addRep(k, L.lawsName(w));
        if (rep(k) <= -50 && !w.vote && mix(L.seedOf(p), d) % 100 < 6) {
          delete r.l; delete r.w; delete r.own; delete r.g; r.s = Math.floor(men(k) / 2);
          setRep(k, -30);
          news(t('dff.town.revolt', 'The people of {town} have risen and thrown you out.', { town: p.name }), true, d);
          tell(k);
          continue;
        }
      } else if (r.own && !r.l?.me && d - (r.od ?? d) >= L.OCCUPIED_DAYS) {
        delete r.own; delete r.od; delete r.l; if (r.ws?.s === 'chief') { delete r.ws; delete r.w; annals?.write('freealone', { town: p.name }, { k, d }); }
        news(t('dff.town.free', '{town} is free again and has its own lord.', { town: p.name }), false, d);
      }
      const care = cared(k), vote = L.holdElection(p, r, d);
      if (vote && care) {
        const top = vote.list[0], name = lordName(vote.won, p.region);
        const won = vote.won.me === me();
        news(won ? t('dff.town.youWon', '{town} has voted: you are its lord, with {n} votes of every 100.', { town: p.name, n: top.votes })
          : t('dff.town.voted', '{town} has voted: {name} is its lord, with {n} votes of every 100.', { town: p.name, name, n: top.votes }), true, d);
        if (won && !vote.same) addRep(k, 5);
      }
      if (r.b || r.bq || r.q) {
        if (r.bq?.id === 'barracks' && d >= r.bq.day && r.s == null) r.s = men(k);   // the new bunks stand empty
        const done = B.worksDay(r, d);
        if (done && r.l?.me === me()) news(t('dff.town.built', '{town}: the {what} is ready (level {n}).', { town: p.name, what: WORKS_LOW(done, k), n: B.levelOf(r, done) }), true, d);
        if (done && !share) tell(k);
      }
      if (p.wild && !r.l) { L.dayOver(p, r, d); if (L.isPlain(r) && !(r.r > 0 && share)) delete s.rec[k]; continue; }
      growth.day(k, p, r, d);
      const had = r.g ?? 0;
      if (r.l?.me) workDay(k, p, r, d);
      L.dayOver(p, r, d, Math.round((trade[k] ?? 0) * (1 + growth.does(k, 'trade'))));
      if (r.l?.me === me() && r.g > had) r.g = had + (r.g - had) * house.keeps(k) * (1 + Math.min(0.25, crowd(k, 'folk').tally.of('trader') * 0.5) + taughtAt(k).trade + house.spiesTax() + growth.does(k, 'tax') + growth.gives(k).tax);   // the steward's hand, the liege's tenth, the head's half
      if (L.isPlain(r) && !(r.r > 0 && share)) delete s.rec[k];
    }
    yield; share?.daily();
    // new wars: where the player is, and round the player's own towns
    const regions = new Set([o.region(), ...myTowns().map((k) => /** @type {any} */ (place(k)).region)]);
    for (const r of regions) {
      if (share && !share.rolls(r)) continue;   // one game rolls a region's wars, and tells them
      const w = L.warOfDay(r, inRegion(r), d, rec);
      if (w && !lorded(w.b) && rec(w.b)?.ws?.s !== 'empty' && !(o.solo && dip.ally(w.a) && dip.ally(w.b)) && addWar(w)) { spend(w.a, w.n); if (share) tell(w.a); }
    }
    for (const r of regions) covertNight(r, d);
    yield;
    if (isNpcAutonomyOn({ online: !o.solo && !!share })) {
      const regionList = [...regions];
      const activeKeys = new Set([...Object.keys(s.rec).filter((k) => regions.has(place(k)?.region ?? -1)), ...myTowns()]);   // those near enough to be met: a far town is not lived soul by soul
      if (at && place(at)) activeKeys.add(at);
      for (const reg of regionList) {
        for (const p of inRegion(reg).slice(0, 6)) activeKeys.add(L.keyOf(p));
      }
      const townBatch = [];
      for (const k of activeKeys) {
        if (townBatch.length % 4 === 3) yield;
        const p = place(k);
        if (!p || isWild(k) || rec(k)?.ws?.s === 'empty') continue;   // THE ANNALS: nobody there
        const r = rec(k);
        const folk = L.folkNow(p, r);
        const caps = {
          wood: V.storeMost(goodLevel(r, 'wood'), folk),
          fruit: V.storeMost(goodLevel(r, 'fruit'), folk),
          ore: V.storeMost(goodLevel(r, 'ore'), folk),
        };
        const stock = {
          wood: Number(r?.st?.wood ?? Math.round(caps.wood * (0.25 + (mix(mix(L.seedOf(p), d), 1) % 60) / 100))),
          fruit: Number(r?.st?.fruit ?? Math.round(caps.fruit * (0.25 + (mix(mix(L.seedOf(p), d), 2) % 60) / 100))),
          ore: Number(r?.st?.ore ?? Math.round(caps.ore * (0.25 + (mix(mix(L.seedOf(p), d), 3) % 60) / 100))),
        };
        const regState = getRegionState?.(p.region);
        townBatch.push({
          key: k,
          name: p.name,
          region: p.region,
          souls: workers.soulsOf(k).slice(0, 24),
          ...(k === at || mine(k) ? { coinSouls: workers.soulsOf(k), guards: men(k) } : {}),   // THE TOWN'S COIN (npcAutonomy/npcPurse.js)
          workerMap: r?.wk ?? {},
          stock,
          caps,
          orchardLevel: B.levelOf(r, 'orchard'),
          crisisType: regState?.crisisType ?? 'PEACE',
          underSiege: s.wars.some((w) => w.b === k),
          taxRate: V.taxRate(laws(k)),
          riskTier: regionRiskTierOf(p.region) ?? 1,
          distanceTo: (/** @type {string} */ otherKey) => {
            const q = place(otherKey);
            return q ? L.apart(p, q) : 12;
          },
        });
      }
      yield;
      yield* autonomyDay({
        day: d,
        online: !o.solo && !!share,
        towns: townBatch,
        onMigrate: (fromKey, toKey) => {
          const pf = place(fromKey), pt = place(toKey);
          if (pf) { const rf = open_(fromKey); rf.v = Math.max(0, L.folkNow(pf, rf) - 1); }
          if (pt) { const rt = open_(toKey); rt.v = Math.min(L.folkOf(pt), L.folkNow(pt, rt) + 1); }
        },
        onComeOfAge: (townKey) => {
          const pt = place(townKey);
          if (pt) { const rt = open_(townKey); rt.v = Math.min(L.folkOf(pt), L.folkNow(pt, rt) + 1); }
        },
        onElderDeath: (townKey) => {
          const pt = place(townKey);
          if (pt) { const rt = open_(townKey); rt.v = Math.max(0, L.folkNow(pt, rt) - 1); }
        },
        onCaravanDispatch: (c) => {
          const rs = rec(c.from);
          if (rs?.st && Number.isFinite(rs.st[c.good])) rs.st[c.good] = Math.max(0, rs.st[c.good] - c.qty);
        },
        onCaravanDeliver: (c) => {
          const pt = place(c.to);
          if (pt) {
            const rt = open_(c.to);
            rt.st = { wood: Number(rt.st?.wood) || 0, fruit: Number(rt.st?.fruit) || 0, ore: Number(rt.st?.ore) || 0 };
            const cap = V.storeMost(goodLevel(rt, c.good), L.folkNow(pt, rt));
            rt.st[c.good] = Math.min(cap, rt.st[c.good] + c.qty);
          }
          const rf = rec(c.from);
          if (rf?.l?.me) rf.g = (rf.g ?? 0) + c.payout;
        },
        onFarmSale: (townKey, sale) => {
          const pt = place(townKey);
          if (!pt) return;
          const rt = open_(townKey);
          if (sale.food > 0) {
            rt.st = { wood: Number(rt.st?.wood) || 0, fruit: Number(rt.st?.fruit) || 0, ore: Number(rt.st?.ore) || 0 };
            const cap = V.storeMost(goodLevel(rt, 'fruit'), L.folkNow(pt, rt));
            rt.st.fruit = Math.min(Math.max(rt.st.fruit, cap), rt.st.fruit + sale.food);
          }
          if (rt.l?.me && sale.titheGold > 0) {
            rt.g = (rt.g ?? 0) + sale.titheGold;
          }
        },
        onNews: (key, fallback, params) => news(t(key, fallback, params), false, d),
        onCoin: (/** @type {string} */ k, /** @type {any} */ got) => {   // the bread came out of the store, and a lord is blamed for hunger
          const r = rec(k);
          if (!r || !mine(k)) return;
          if (got.people > 0) addRep(k, -0.4 * got.hungry / got.people);
          if (r.st && got.meals > 0) r.st = { ...r.st, fruit: Math.max(Math.min(Number(r.st.fruit) || 0, 10), (Number(r.st.fruit) || 0) - got.meals * 0.02) };   // never the last of it
          if (d % 5 === 0 && got.hungry >= 4 && got.hungry > got.people * 0.15) news(t('dff.coin.evHungry', '{n} people of {town} go hungry. Lower the tax, give work, or fill the store.', { n: got.hungry, town: nameOf(k) }), false, d);
        },
      });
    }
    // the wild lands' own raids, on the player's towns near them
    if (d - s.hit >= HIT_REST && !s.wars.some((w) => mine(w.b))) for (const k of myTowns()) {
      const p = /** @type {L.Place} */ (place(k));
      if (mix(mix(L.seedOf(p), d), 0x71d) % 100 >= 3) continue;
      const foe = L.reachOf(p, wildsIn(p.region)).slice(0, 4).map(L.keyOf).filter(isWild).sort((x, y) => men(y) - men(x))[0], n = foe ? Math.floor(men(foe) * 0.7) : 0;
      if (!foe || n < 1 || L.apart(p, /** @type {L.Place} */ (place(foe))) > 9) continue;
      s.hit = d;
      if (addWar({ a: foe, b: k, day: d + 1, n })) spend(foe, n);
      break;
    }
    if (d - s.hit >= HIT_REST && !s.wars.some((w) => mine(w.b))) {
      for (const k of myTowns()) {
        const p = /** @type {L.Place} */ (place(k)), dice = mix(mix(L.seedOf(p), d), 0x77a7);
        if (dice % 100 >= (crown.busy() ? 12 : 5)) continue;
        const foe = L.reachOf(p, inRegion(p.region)).slice(0, 6).map(L.keyOf).filter((q) => !lord(q, d).me && !dip.ally(q) && !dip.tie(q)?.tr && !crown.truced(q) && !(strife?.on() && (strife.peace.holds(q) || strife.war.rebel(q) || strife.peace.sworn(q))))
          .filter((q) => house.opinion(q) < 40).sort((x, y) => (dip.enemy(y) ? 1e4 : 0) + men(y) - house.opinion(y) - (dip.enemy(x) ? 1e4 : 0) - men(x) + house.opinion(x))[0];   // an ally or a town that trades never marches; an enemy first
        const n = foe ? Math.floor(men(foe) * 0.7) : 0;
        if (!foe || n < men(k) * 0.5) continue;
        s.hit = d;
        // a lord of many towns is feared: the neighbours who hate them march together
        const feared = crown.feared(p.region), h = strife?.on() || (myTowns().length < 4 && !feared) ? [] : L.reachOf(p, inRegion(p.region)).map(L.keyOf).filter((q) => q !== foe && !lord(q, d).me && !dip.ally(q) && !dip.tie(q)?.tr && !crown.truced(q) && !s.wars.some((w) => w.b === q)).slice(0, feared ? 4 : 2)
          .map((q) => ({ k: q, n: Math.floor(men(q) * 0.4) })).filter((x) => x.n > 0);
        if (addWar({ a: foe, b: k, day: d + L.MARCH_DAYS, n, ...(h.length ? { h } : {}) })) { spend(foe, n); dip.take(h); }
        break;
      }
    }
  }
  /** Crowns against Forebears, by night, in every land of Hammerfell the player hears of. */
  function covertNight(/** @type {number} */ region, /** @type {number} */ d) {
    if (o.people?.(region) !== 1) return;
    const hit = /** @type {any} */ (U.covert(region, d, inRegion(region).map((p) => ({ p, culture: culture(L.keyOf(p)) }))));
    if (!hit) return;
    const k = L.keyOf(hit[1].p), by = hit[0].p, name = SIDE()[/** @type {'crown'} */ (hit[0].culture)];
    if (mine(L.keyOf(by)) || (lorded(k) && !mine(k))) return;   // a friend's town is theirs to hear of
    if (mine(k)) {
      if (roll() * 100 < house.guard()) { news(t('dff.town.covertStopped', 'Your watch has caught {who} at the stores of {town}. {by} sent them.', { who: name, town: nameOf(k), by: by.name }), true, d); return; }
      const r = open_(k), n = men(k), lost = Math.ceil(n * 0.1);
      if (r.st) for (const g of V.GOODS) r.st[g] = Math.floor((r.st[g] ?? 0) / 2);
      if (n) spend(k, lost);
      tell(k);
      news(t('dff.town.covertYou', '{who} from {by} have burned the stores of {town}. {n} soldiers are dead.', { who: name, by: by.name, town: nameOf(k), n: n ? lost : 0 }), true, d);
      return;
    }
    if (o.solo && !lord(k, d).me && men(k) > 4) spend(k, Math.ceil(men(k) * 0.1));
    news(t('dff.town.covert', '{who} from {by} have burned the stores of {town}, it is said.', { who: name, by: by.name, town: nameOf(k) }), false, d);
  }
  const SIDE = () => ({ crown: t('dff.town.sdCrowns', 'Crown agents'), forebear: t('dff.town.sdFores', 'Forebear agents') });
  /** One day's work in a player's town: the stores filled, and what is used of them. */
  function workDay(/** @type {string} */ k, /** @type {L.Place} */ p, /** @type {any} */ r, /** @type {number} */ d) {
    const folk = L.folkNow(p, r), at_ = V.jobsNow(r.j, folk), tl = crowd(k, 'folk').tally, st = (r.j || r.st || r.wk) ? { wood: Number(r.st?.wood) || 0, fruit: Number(r.st?.fruit) || 0, ore: Number(r.st?.ore) || 0 } : null;
    if (st) {
      for (const g of V.GOODS) st[/** @type {'wood'} */ (g)] = Math.min(Math.max(st[/** @type {'wood'} */ (g)], V.storeMost(goodLevel(r, g), L.folkNow(/** @type {L.Place} */ (place(k)), r))), st[/** @type {'wood'} */ (g)] + (1 + growth.does(k, 'goods') + growth.gives(k).goods) * (g === 'wood' ? 1 : o.land?.(p.px, p.py)?.[g === 'ore' ? 'mine' : 'field'] ?? 1) * (g === 'fruit' ? strife?.winter.harvest() ?? 1 : 1) * V.dayOf(g, at_[g], goodLevel(r, g), L.seedOf(p), tl.by[/** @type {any} */ (V.GOOD)[g].skill] ?? [], leadOf(r, g)));
      workers.day(k, p, r, st, (g) => V.storeMost(goodLevel(r, g), L.folkNow(p, r)), d, 1 + growth.does(k, 'goods') + growth.gives(k).goods);
      const eat = men(k) * 0.05 * (1 - Math.min(0.6, tl.of('hunter') * 1.2));   // the hunters feed some of them
      if (eat > 0 && st.fruit >= eat) { st.fruit -= eat; if (r.v != null) r.v += Math.ceil(L.folkOf(p) * 0.01 * (1 + Math.min(1, tl.of('healer') * 2))); if (mine(k)) addRep(k, 0.1); }   // fed well: more settle, and nobody grumbles
      if (st.ore >= 1 && tl.count('smith') && B.skillOf(r) < B.skillMost(r)) { st.ore -= 1; r.q = Math.min(B.skillMost(r), B.skillOf(r) + 0.4); }   // better arms
      r.st = st;
    }
    if (men(k) > 0 && B.skillOf(r) < B.skillMost(r)) r.q = Math.min(B.skillMost(r), B.skillOf(r) + crowd(k, 'men').tally.of('master') * 1.5 + taughtAt(k).learn);
    if (mine(k)) addRep(k, Math.min(0.3, tl.of('singer')) + workers.grumble(k));
    if (r.tr) townHall.mendDay(k, r);
  }
  const goodLevel = (/** @type {any} */ r, /** @type {string} */ g) => B.levelOf(r, /** @type {any} */ (V.GOOD)[g].works);
  const leadOf = (/** @type {any} */ r, /** @type {string} */ g) => { const f = r?.fm?.[g]; return f ? f.k * 0.06 * (f.a === /** @type {any} */ (V.GOOD)[g].skill ? 2 : 1) : 0; };
  function days() {
    if (live) return;   // still living the last
    const s = S(), d = today();
    if (!Number.isFinite(d) || d === s.day) return;
    if (s.day < 0 || d < s.day) { s.day = d; s.wars = s.wars.filter((w) => w.day >= d && w.day <= d + 5); s.hit = Math.min(s.hit, d); figures?.tick(d); return; }   // the first day, or another calendar
    live = owed(Math.max(s.day + 1, d - CATCH_UP), d);
  }
  let live = /** @type {Generator|null} */ (null);
  function* owed(/** @type {number} */ i, /** @type {number} */ d) { const s = S(); for (; i <= d && S() === s; i++) { s.day = i; yield* turn(i); yield; } }
  /** The days owed, lived: all of them, or as many pieces as fit in `o.slice` milliseconds. */
  function pump(all = true) {
    if (!live) return;
    const from = performance.now(), ms = all ? Infinity : o.slice?.() ?? Infinity, job = live;
    while (!job.next().done) if (live !== job || performance.now() - from >= ms) return;
    if (live === job) live = null;
  }

  // ---- a battle in the street
  /** `us`, `them` the parts each side is made of; `defend` the player holds the town, `forTown` it is taken for another town. */
  function fight(/** @type {{ k: string, us: { k: string, n: number }[], them: { k: string, n: number }[], war?: any, defend?: boolean, forTown?: string }} */ b) {
    battle = { ...b };
    if (b.defend && b.k === at && rung(b.k)) o.bell?.(8, true);   // the alarm
    goal = null;
    hall?.close();
    const foes = L.total(b.them), friends = L.total(b.us);
    const foeKey = b.war && b.defend ? b.war.a : b.k;
    battle.run = createTownBattle({ foes, friends, rogues: L.total(b.us.filter((x) => dip.isBand(x.k))), stand: o.stand, inPool: o.inPool, remove: o.remove, level: o.level, dead: o.dead, feet: o.feet, ahead: o.ahead, camp: b.defend ? o.siegeCamp : null, form: () => S().form, order: () => S().order, plan: o.plan, goal: () => goal, friendsUp: () => Math.max(2, 6 - (esc?.standing().friends ?? 0)), edge: house.warEdge() + house.eyesEdge(foeKey) + ownMean(b.us, (x) => B.skillEdge(B.skillOf(rec(x))) + (rec(x)?.cp?.k ?? 0) * V.CAPTAIN_EDGE), horse: L.total(b.us) ? b.us.reduce((s, x) => s + (lorded(x.k) ? horseShare(x.k) * x.n : 0), 0) / L.total(b.us) : 0, who: b.practice ? undefined : muster(b.us), fell: b.practice ? undefined : fallen, kill: b.practice ? undefined : (/** @type {any} */ killer, /** @type {any} */ info) => { if (killer?.k && killer.id) workers.recordKill(killer.k, killer.id, info?.count ?? 1); }, foeKinds: wildKinds(b.defend && b.war ? b.war.a : b.k),
      army: () => ({ us: S().army, them: place(foeKey) ? armyAt(foeKey) : C.ARMY }),
      ...taughtOf(b.us), foeElite: foeElite(foeKey),
      foeSide: share ? (/** @type {string} */ id) => { const f = share.friends().find((x) => x.id === id); return !!f && !!battle && (battle.defend ? !!battle.war?.by && battle.war.by === f.who : rec(battle.k)?.l?.me === f.who); } : null,
      there: () => at === b.k, done: (/** @type {any} */ out) => fought(out) });
    fieldIn = 0;
    const each = battle.run.each();
    o.say(t('dff.town.battle', 'Battle for {town}: {foes} against {friends} of yours.', { town: nameOf(b.k), foes, friends })
      + (each.foes > 1 ? ` ${t('dff.town.each', 'Each fighter you see stands for {n} soldiers.', { n: each.foes })}` : ''));
  }
  // ---- COMMAND: the soldiers who walk with the player, a battle or none
  let esc = /** @type {any} */ (null), goal = /** @type {{ at: number[], n: number }|null} */ (null), goals = 0;
  /** Those kept in the save stood in the world again: after a load, a journey, a door. */
  function raise() {
    const e = /** @type {{ k: string|null, n: number }} */ (S().esc), own = e.k != null && place(e.k) != null && lorded(e.k), us = own ? [{ k: /** @type {string} */ (e.k), n: e.n }] : [];
    esc = createTownBattle({ escort: true, foes: 0, friends: e.n, stand: o.stand, inPool: o.inPool, remove: o.remove, level: o.level, dead: o.dead, feet: () => (o.outdoors() ? o.feet() : null), ahead: o.ahead,
      form: () => S().form, order: () => S().order, plan: o.plan, goal: () => goal, there: () => o.outdoors(), army: () => ({ us: S().army }), edge: own ? B.skillEdge(B.skillOf(rec(us[0].k))) : 0, horse: own ? horseShare(us[0].k) : 0,
      who: own ? muster(us) : undefined, fell: fallen, ...(own ? taughtOf(us) : {}),
      done: (/** @type {any} */ out) => { const was = S().esc; esc = null; S().esc = null; if (out.friends > 0) { if (was?.k) { home(was.k, out.friends); tell(was.k); } } else o.say(t('dff.cmd.allFell', 'All the soldiers who came with you have fallen.')); } });
  }
  function escortFrame(/** @type {number} */ dt) {
    if (!S().esc) return;
    if (!esc) { if (!(dt > 0) || !o.outdoors()) return; raise(); }
    esc.frame(dt);
    if (esc && S().esc) /** @type {any} */ (S().esc).n = Math.max(1, esc.left().friends);
  }
  /** Who could come along from here: { n, price, k } or the reason nobody does. */
  function offer() {
    const have = S().esc, most = ESCORT_MOST - (have?.n ?? 0);
    if (battle) return { why: t('dff.cmd.inBattle', 'Not in the middle of a battle.') };
    if (most <= 0) return { why: t('dff.cmd.full', 'No more than {n} can walk with you.', { n: ESCORT_MOST }) };
    if (!at || !place(at) || isWild(at)) return { why: t('dff.cmd.noTown', 'Stand in a town or a village to bring soldiers.') };
    const own = mine(at), k = own ? at : null;
    if (have && have.k !== k) return { why: t('dff.cmd.others', 'Send the soldiers you have home first.') };
    if (!own && rep(at) < 0) return { why: t('dff.cmd.disliked', '{town} will lend you nobody: you are not liked here.', { town: nameOf(at) }) };
    const n = Math.min(most, men(at));
    if (n <= 0) return { why: t('dff.cmd.noMen', '{town} has no soldiers to spare.', { town: nameOf(at) }) };
    return { n, k, price: own ? 0 : n * HIRE_PRICE };
  }
  const command = {
    /** What the command bar shows of the soldiers. */
    view() {
      const n = S().esc?.n ?? 0, left = battle?.run.left(), x = offer();
      return { on: o.on(), n, battle: left ? { friends: left.friends, foes: left.foes } : null, order: goal && S().order === 'hold' ? 'go' : S().order, orders: ORDER(), form: /** @type {any} */ (FORM())[S().form], offer: x.n ? { n: x.n, price: x.price } : null };
    },
    /** Soldiers of the player's own town, or another lord's for gold. */
    bring() {
      const x = /** @type {any} */ (offer());
      if (!x.n) { o.say(x.why); return false; }
      if (x.price && !o.pay(x.price)) { o.say(t('dff.cmd.poor', 'They ask {n} gold, and you do not have it.', { n: x.price })); return false; }
      if (x.k) { spend(x.k, x.n); tell(x.k); }
      const n = (S().esc?.n ?? 0) + x.n;
      esc?.clear(); esc = null;
      S().esc = { k: x.k, n };
      setOrder('follow');
      o.say(t('dff.cmd.come', '{n} soldiers of {town} come with you.', { n: x.n, town: nameOf(/** @type {string} */ (at)) }));
      return true;
    },
    dismiss() {
      const e = S().esc;
      if (!e) return false;
      esc?.clear(); esc = null; S().esc = null;
      if (e.k) { home(e.k, e.n); tell(e.k); }
      o.say(e.k ? t('dff.cmd.home', 'Your soldiers go home to {town}.', { town: nameOf(e.k) }) : t('dff.cmd.paid', 'The hired soldiers go home.'));
      return true;
    },
    order(/** @type {string} */ x) { if (C.ORDERS.includes(x)) setOrder(x); },
    /** Sent to hold the ground at `spot`. */
    go(/** @type {number[]|null} */ spot) { if (!spot?.every(Number.isFinite)) return false; setOrder('hold'); goal = { at: [...spot], n: ++goals }; return true; },
    form() { setForm(cycle(C.FORMATIONS, S().form)); },
  };
  /** What a battle's fighters know of their towns' schools, and the best among them. */
  function taughtOf(/** @type {{ k: string, n: number }[]} */ us) {
    const all = L.total(us), own = us.filter((x) => lorded(x.k)), lead = [...own].sort((a, b) => eliteShare(b.k) * b.n - eliteShare(a.k) * a.n)[0], c = lead ? culture(lead.k) : null;
    const taught = Object.fromEntries(['hit', 'life', 'pace', 'horse', 'bow', 'elite'].map((f) => [f, ownMean(us, (k) => /** @type {any} */ (taughtAt(k))[f])]));
    return { taught, elite: all ? own.reduce((s, x) => s + eliteShare(x.k) * x.n, 0) / all : 0, eliteDoes: c ? U.ELITE_DOES[c] : null,
      eliteType: (/** @type {number} */ i) => (c ? eliteType(c, !!lead && U.lessonOf(rec(lead.k), c) === 'ward' && i % 2 === 0) : null) };
  }
  const eliteType = (/** @type {U.Culture} */ c, wards = false) => (c === 'breton' ? (wards ? MOBILE_TYPES.Spellsword : MOBILE_TYPES.Knight) : c === 'crown' ? MOBILE_TYPES.Warrior : MOBILE_TYPES.Ranger);
  /** A city's or a town's own best: spellswords, sword-singers, marines. */
  function foeElite(/** @type {string} */ k) { const c = place(k) && !isWild(k) ? culture(k) : null, share = [0.2, 0.1, 0][place(k)?.type ?? 2] ?? 0; return c && share ? { share, type: eliteType(c, true) } : null; }
  /** The player's own soldiers by name, as they come up to fight: captains, generals, officers & equipped soldiers first. */
  function muster(/** @type {{ k: string, n: number }[]} */ us) {
    const line = /** @type {any[]} */ ([]);
    for (const x of us) if (lorded(x.k)) {
      const p = /** @type {L.Place} */ (place(x.k));
      const cp = rec(x.k)?.cp;
      const roster = workers.roster(x.k);
      if (cp) line.push({ k: x.k, seed: cp.s, art: cp.a, skill: cp.k, captain: true, name: o.person(cp.s, p.region) });
      for (const s of roster) {
        line.push({
          k: x.k,
          id: s.id,
          seed: s.seed,
          art: s.general ? 'veteran' : 'master',
          skill: s.skill,
          level: s.level,
          rank: s.rank,
          captain: false,
          general: s.general,
          squadId: s.squadId,
          eq: s.eq,
          name: s.name,
        });
      }
      const seenSeeds = new Set(line.map((w) => w.seed));
      const crowdMen = crowd(x.k, 'men').all.length ? crowd(x.k, 'men').all.slice(0, 14) : V.people(L.seedOf(p), 'men', rec(x.k)?.sf ?? 0, Math.min(14, x.n), rec(x.k)?.up);
      for (const q of crowdMen) {
        if (!seenSeeds.has(q.seed)) line.push({ k: x.k, seed: q.seed, art: q.art, skill: q.skill, captain: false, name: o.person(q.seed, p.region) });
      }
    }
    return () => line.shift() ?? null;
  }
  function fallen(/** @type {any} */ who) {
    if (who.captain) { const r = rec(who.k); if (r) delete r.cp; news(t('dff.town.capDead', 'Captain {name} of {town} has fallen.', { name: who.name, town: nameOf(who.k) }), true); return; }
    if (who.general) { news(t('dff.town.ptGenDead', 'General {name} of {town} has fallen.', { name: who.name, town: nameOf(who.k) }), true); return; }
    o.say(t('dff.town.soldierDead', '{name} has fallen.', { name: who.name }));
  }
  const wildKinds = (/** @type {string} */ k) => (rec(k)?.l?.ch ? [MOBILE_TYPES.Rogue, MOBILE_TYPES.Thief, MOBILE_TYPES.Barbarian, MOBILE_TYPES.Burglar] : isWild(k) ? /** @type {any} */ (R.WILD)[place(k)?.wild ?? 'bandits'].kinds.map((/** @type {string} */ x) => /** @type {any} */ (MOBILE_TYPES)[x]).filter((/** @type {any} */ x) => x != null) : null);
  function fought(/** @type {{ how: string, foes: number, friends: number }} */ out) {
    const b = battle;
    battle = null;
    if (b.practice) { o.say(out.how === 'won' ? t('dff.sj.drillWon', 'The practice is over. Your walls held.') : t('dff.sj.drillLost', 'The practice is over. They would have taken the town.')); return; }
    if (!share) { resolve(b, out); return; }
    const heldNow = b.defend && out.how === 'won', failed = !b.defend && out.how !== 'won';
    resolve(b, out);
    const win = b.defend ? place(b.k) != null && (b.war?.by ? rec(b.k)?.l?.me === b.war.by : rec(b.k)?.own === b.war?.a) : out.how === 'won';
    const text = b.war?.kw && !b.defend && out.how === 'won' ? [t('dff.town.took', '{a} has conquered {b}. {now} rules it now.', { a: nameOf(b.war.a), b: nameOf(b.k), now: lordName(lord(b.k), place(b.k)?.region ?? 0) })] : heldNow ? [t('dff.town.heldBy', '{name} has led the defence of {town}, and held it.', { name: o.name(), town: nameOf(b.k) })] : failed ? [t('dff.town.failedBy', 'The attack of {name} on {town} has failed.', { name: o.name(), town: nameOf(b.k) })] : [], end = { f: 1, k: b.k, d: b.defend ? 1 : 0, by: b.war?.by ?? null, win, text };
    if (b.war) share.over(warId(b.war), end); else share.tellField({ k: b.k, end });
    share.tellField({ off: 1 });
  }
  function resolve(/** @type {any} */ b, /** @type {{ how: string, foes: number, friends: number }} */ out) {
    const k = b.k;
    if (b.war) {
      const id = warId(b.war);
      S().wars = S().wars.filter((w) => w !== b.war);
      closeWar(id);
    }
    const counted = (/** @type {boolean} */ win) => { if (b.war && !b.war.kw && strife?.on()) strife.war.fought(b.war, win); };   // THE REALM IN DANGER
    if (b.defend) {
      if (out.how === 'won') {
        counted(false);
        open_(k).s = homeward(b.us, out.friends, k)[0];
        homeward(b.them, out.foes);
        for (const part of b.us) if (mine(part.k)) workers.recordMission(part.k);
        addRep(k, 20); quests.did('held', k); if (b.war?.kw) crown.fought(b.war, false, true); else if (b.war) crown.blow(b.war.a, SCORE.held);
        news(t('dff.town.saved', 'You have saved {town}. Its people will remember it.', { town: nameOf(k) }), true);
      } else {   // the player fell or fled: the soldiers fight on without them
        const r = L.reckon(out.foes, out.friends, mix(today(), L.seedOf(/** @type {any} */ (place(k)))));
        if (out.how === 'fled') addRep(k, -5);
        if (b.war?.kw) crown.fought(b.war, r.win);
        counted(r.win);
        const left = homeward(b.us, r.d, k)[0], stay = r.win ? Math.floor(r.n / 2) : 0;
        homeward(b.them, r.n - stay);
        if (r.win) fall(k, b.war?.by ? { me: b.war.by, name: b.war.name } : null, b.war?.a ?? null, stay);
        else { open_(k).s = left; news(t('dff.town.heldAlone', '{town} held without you.', { town: nameOf(k) }), true); }
      }
      tell(k);
      return;
    }
    if (b.war?.kw) crown.fought(b.war, out.how === 'won', true);
    counted(out.how === 'won');
    if (out.how !== 'won') {
      if (!b.war?.kw) crown.blow(k, SCORE.lost);
      open_(k).s = homeward(b.them, out.foes, k)[0];
      tell(k);
      homeward(b.us, out.friends);
      news(t('dff.town.repelled', 'The attack on {town} has failed.', { town: nameOf(k) }), true);
      return;
    }
    open_(k).s = 0; quests.did('won', k); if (!b.forTown) crown.blow(k, SCORE.won);
    for (const part of b.us) if (mine(part.k)) workers.recordMission(part.k);
    const p = /** @type {L.Place} */ (place(k)), prize = Math.round(L.incomeOf(p, null, today()) * 8 + L.kindOf(p).gift), stay = Math.ceil(out.friends / 2);
    if (b.forTown) {
      homeward(b.us, out.friends - stay);
      quests.did('helped', k); fall(k, null, b.forTown, stay); tell(k); addRep(b.forTown, 30);
      return;
    }
    if (isWild(k)) {
      const loot = Math.round(150 + L.total(b.them) * 25), at_ = b.us.find((/** @type {any} */ x) => mine(x.k))?.k ?? null;
      o.give(loot);
      o.choose([t('dff.town.wildFallen', '{who} are beaten, and {town} is empty. You find {g} gold.', { who: cap(wildWord(k)), town: p.name, g: loot })], [
        { code: 'Digit1', label: `1 - ${t('dff.town.claimLand', 'Claim this land')}`, action: () => { homeward(b.us, out.friends - stay); fall(k, { me: me(), name: o.name() }, at_, stay); tell(k); } },
        { code: 'Digit2', label: `2 - ${t('dff.town.leaveLand', 'Leave it')}`, action: () => { homeward(b.us, out.friends); tell(k); } },
      ]);
      return;
    }
    const first = b.us.find((/** @type {any} */ x) => mine(x.k))?.k ?? null, was_ = lord(k), wasName = lordName(was_, p.region);
    if (was_.ch) {   // THE ANNALS: its outlaws beaten
      o.choose([t('dff.an.chiefDown', '{chief} is dead and the outlaws are running. {town} looks at you.', { chief: wasName, town: p.name })], [
        { code: 'Digit1', label: `1 - ${t('dff.an.giveBack', 'Give {town} back to its people', { town: p.name })}`, action: () => {
          const r = open_(k); homeward(b.us, out.friends); delete r.l; delete r.w; delete r.own; delete r.od; delete r.ws; addRep(k, 35);
          for (const q of L.reachOf(p, inRegion(p.region)).slice(0, 8)) addRep(L.keyOf(q), 5);
          annals?.write('freed', { town: p.name, who: wasName, by: o.name() }, { k }); tell(k);
          news(t('dff.an.youFreed', 'You have freed {town}. Its people choose a lord of their own again.', { town: p.name }), true); } },
        { code: 'Digit2', label: `2 - ${t('dff.town.rule', 'Rule it as its lord')}`, action: () => { homeward(b.us, out.friends - stay); fall(k, { me: me(), name: o.name() }, first, stay); tell(k); } },
        { code: 'Digit3', label: `3 - ${t('dff.an.takeLoot', 'Take the outlaws\' gold ({gold}) and go', { gold: prize })}`, action: () => { o.give(prize); homeward(b.us, out.friends); const r = open_(k); delete r.l; delete r.w; delete r.own; delete r.od; delete r.ws; tell(k); } },
      ]);
      return;
    }
    const rule = () => { homeward(b.us, out.friends - stay); fall(k, { me: me(), name: o.name() }, first, stay); tell(k); };
    o.choose([t('dff.town.fallen', '{town} is yours to deal with. Its soldiers have thrown down their arms.', { town: p.name })], [
      { code: 'Digit1', label: `1 - ${t('dff.town.rule', 'Rule it as its lord')}`, action: rule },
      { code: 'Digit2', label: `2 - ${t('dff.town.sack', 'Take {gold} gold and leave', { gold: prize })}`, action: () => {
        o.give(prize); addRep(k, -30); homeward(b.us, out.friends); tell(k);
        if (strife?.on()) { strife.rule.did('sack'); if (p.type <= 1) strife.rule.quarrel(k, 'seat'); }
        news(t('dff.town.sacked', 'You have sacked {town}.', { town: p.name }), true);
      } },
      ...(annals?.on() && !was_.me ? [{ code: 'Digit4', label: `4 - ${t('dff.an.execute', 'Execute {lord} and leave', { lord: wasName })}`, action: () => {   // THE ANNALS: a lord's death is felt
        const king = crown.seat(p.region) === k ? crown.king(p.region) : null, e = annals.write('executed', { by: o.name(), was: wasName, town: p.name }, { k });
        homeward(b.us, out.friends); annals.heir(k); if (strife?.on()) { strife.rule.did('execute'); strife.rule.quarrel(k, 'death'); } addRep(k, -25); for (const q of L.reachOf(p, inRegion(p.region)).slice(0, 6)) addRep(L.keyOf(q), -4);
        if (king) annals.kingDies(p.region, king, t('dff.an.how6', 'put to death by {name}', { name: o.name() }), today(), e);
        news(t('dff.an.youExecuted', '{lord} is put to death in the square of {town}. The other lords will hear of it.', { lord: wasName, town: p.name }), true); } }] : []),
      { code: 'Digit3', label: `3 - ${t('dff.town.spare', 'Spare it and leave')}`, action: () => { if (strife?.on()) strife.rule.did('spare'); addRep(k, 15); homeward(b.us, out.friends); tell(k); o.say(t('dff.town.spared', 'You leave {town} its lord and its gold.', { town: p.name })); } },
    ]);
  }
  /** The battle here, for the friends who stand in it: its numbers, and which of its fighters are whose. */
  function tellField() {
    const b = battle, left = b.run.left();
    share?.tellField({ k: b.k, id: b.war ? warId(b.war) : null, d: b.defend ? 1 : 0, by: b.war?.by ?? null, n: o.name(), foes: left.foes, foesOf: L.total(b.them), us: left.friends, usOf: L.total(b.us),
      m: b.run.fighters().filter((/** @type {any} */ x) => Number.isInteger(x.f.seq)).map((/** @type {any} */ x) => [x.f.seq, (x.them ? 2 : 0) | (x.f.townMount ? 1 : 0)]) });
  }
  /** The war that has reached the town the player stands in. */
  function arrived() {
    const w = S().wars.find((x) => x.b === at && x.day <= today());
    if (!w || battle || asked === warId(w) || !at) return;
    if (share) {   // a friend fights it already, or it is theirs to begin and they stand here
      if (share.field(at) || share.fieldWar(warId(w))) return;
      const here = share.here(at).map((f) => f.who), lead = [rec(at)?.l?.me, w.by ? null : w.gm].find((x) => x === me() || here.includes(x));
      if (lead && lead !== me()) return;
    }
    const with_ = crown.rides(w);
    if (with_) {   // a king's battle, and the player rides with one side: theirs to lead, unless a friend of that side is here to
      const f = with_ === 'h' ? 'hm' : 'gm';
      if (w[f] !== me()) { if (share?.here(at).some((x) => x.who === w[f])) return; w[f] = me(); tellWar(w); }
    }
    asked = warId(w);
    if (w.by && rec(at)?.l?.me === w.by) { settle(w); return; }
    const k = at, come = () => [{ k: w.a, n: w.n }, ...(w.h ?? [])], hold = () => [{ k, n: men(k) }, ...(w.g ?? [])];
    const begin = () => {
      if (battle || !S().wars.includes(w) || share?.field(k)) return;
      const band = dip.band();
      dip.take(band);   // the bandits at the player's back
      fight({ k, us: [...hold(), ...band], them: come(), war: w, defend: true });
    };
    if (w.by === me() || (w.hm === me() && !w.by)) {   // the player's own march, or one they joined, met on the field
      const band = dip.band();
      dip.take(band);
      fight({ k, us: [...come(), ...band], them: hold(), war: w, ...(w.by ? {} : { forTown: w.a }) });
      return;
    }
    if (mine(k) || w.gm === me()) { begin(); return; }
    if (w.by) return;   // a friend's march is the friend's to fight
    o.choose([t('dff.town.arrived', 'The soldiers of {a} are at {b}, {n} of them. It has {d} to hold them.', { a: nameOf(w.a), b: nameOf(k), n: L.total(come()), d: L.total(hold()) })], [
      { code: 'Digit1', label: `1 - ${t('dff.town.defend', 'Fight for {town}', { town: nameOf(k) })}`, action: () => { w.gm = me(); begin(); } },
      { code: 'Digit0', label: `0 - ${t('dff.town.aside', 'Stand aside')}`, action: () => {} },
    ]);
  }

  // ---- the laws in the street
  function enforce(/** @type {number} */ dt) {
    if (rest > 0) rest -= dt;
    if (!at || battle || share?.field(at) || !street() || mine(at) || isWild(at) || o.rulesRegion(place(at)?.region) || S().wars.some((w) => w.b === at && w.day <= today())) { curfew = arms = 0; return; }
    const w = laws(at), m = o.minute(), night = m >= CURFEW_FROM || m < CURFEW_TO;
    const step = (/** @type {number} */ n, /** @type {boolean} */ breaks, /** @type {number} */ grace, /** @type {string} */ warn, /** @type {string} */ kind) => {
      if (!breaks || rest > 0) return 0;
      if (n === 0) o.say(warn);
      n += dt;
      if (n < grace) return n;
      rest = WARN_REST_S;
      addRep(/** @type {string} */ (at), -5);
      o.offence(kind);
      return 0;
    };
    curfew = step(curfew, !!w.curfew && night, CURFEW_GRACE_S, t('dff.town.curfewWarn', 'Curfew in {town} until five. Get indoors, or the watch will take you.', { town: nameOf(at) }), 'curfew');
    arms = step(arms, !!w.arms && o.drawn() && !o.danger(), ARMS_GRACE_S, t('dff.town.armsWarn', 'No weapon may be drawn in {town}. Put it away.', { town: nameOf(at) }), 'arms');
  }
  const lawWords = (/** @type {any} */ w) => [t('dff.town.taxOf', 'taxes of {n} in 100', { n: V.taxRate(w) }), w.curfew ? t('dff.town.curfew', 'curfew from 11 at night to 5') : '', w.arms ? t('dff.town.noArms', 'no drawn weapons') : '',
    w.levy ? t('dff.town.levy', 'every household gives a soldier') : '', w.vote ? '' : t('dff.town.noVote', 'no elections')].filter(Boolean).join(', ');
  const opinion = (/** @type {number} */ n) => (n >= 60 ? t('dff.town.loved', 'loved') : n >= 20 ? t('dff.town.liked', 'liked') : n > -20 ? t('dff.town.unknown', 'little known') : n > -60 ? t('dff.town.disliked', 'disliked') : t('dff.town.hated', 'hated'));
  /** A word on coming in: whose town it is, and only the laws a stranger can break. */
  function greet(/** @type {string} */ k) {
    const s = S(), day = today(), p = place(k);
    if (!p || s.did[`in ${k}`] === day) return;
    s.did[`in ${k}`] = day;
    if (isWild(k)) { o.say(t('dff.town.enterWild', '{town} is held by {who}, about {n} of them. Clear them out and the land is yours.', { town: p.name, who: wildWord(k), n: men(k) })); return; }
    const seen_ = figures?.enter(k);   // THE WORLD'S PEOPLE: how it stands, and who of note is there
    const w = laws(k), rules = [w.curfew ? t('dff.town.curfew', 'curfew from 11 at night to 5') : '', w.arms ? t('dff.town.noArms', 'no drawn weapons') : ''].filter(Boolean).join(', ');
    o.say(t('dff.town.enter', '{town}, under {lord}.', { town: p.name, lord: lordName(lord(k), p.region) }) + (rules ? ` ${t('dff.town.law', 'Its law: {laws}.', { laws: rules })}` : '') + (annals?.line(k) ? ` ${annals.line(k)}` : '') + (seen_ ? ` ${seen_}` : ''));
  }

  // ---- the windows
  const list = (/** @type {string[]} */ lines, /** @type {[string, () => void][]} */ rows) => {
    if (catching) { catching.lines = lines; catching.rows = rows; return; }
    return hall ? hall.ask(lines, rows) : o.choose(lines, [
      ...rows.slice(0, 9).map(([label, action], i) => ({ code: `Digit${i + 1}`, label: `${i + 1} - ${label}`, action })),
      { code: 'Digit0', label: `0 - ${t('dff.town.close', 'Close')}`, action: () => {} },
    ]);
  };
  const poor = () => o.say(t('dff.town.poor', 'You do not have the gold.'));
  const once = (/** @type {string} */ k, /** @type {string} */ what) => {
    if (S().did[`${what} ${k}`] === today()) { o.say(t('dff.town.once', 'You have done what you can here today. Come back tomorrow.')); return false; }
    return true;
  };
  const doing = (/** @type {string} */ k, /** @type {string} */ what) => { S().did[`${what} ${k}`] = today(); };

  const dip = createDiplomacy({ sent: (/** @type {string} */ k, /** @type {number} */ n) => quests.did('sent', k, n), o, S, place, nameOf, today, rep, setRep, addRep, mine, myTowns, men, rec, laws, spend, home, tell, news, list, lord, poor, once, doing, crown: () => crown, isWild, addWar, tellWar, callOff, inRegion, me, roll, at: () => at, edge: (/** @type {string} */ foe, /** @type {boolean} */ attacking, /** @type {string|null} */ own = null) => edge(foe, attacking, own ? worth(own, attacking) : 0), house: () => house });
  const acts = (/** @type {[string, () => void][]} */ rows) => rows.map(([label, act]) => ({ label, act }));
  const house = createHouse({ realm: () => realm, strife: () => strife, annals: () => annals, o, S, place, nameOf, today, rep, setRep, addRep, mine, myTowns, men, rec, open_, laws, spend, home, tell, news, list, lord, lordName, poor, once, doing, crown: () => crown, callOff, inRegion, me, roll, acts, dip: () => dip, culture, addWar, sworn: (/** @type {string} */ k) => share?.sworn(k), watch: () => growth.guard() + Math.max(0, ...myTowns().map((k) => taughtAt(k).guard)) });

  const growth = createGrowth({ o, place, nameOf, today, mine, myTowns, men, rec, open_, laws, addRep, tell, news, poor, once, doing, spend, home, days_: (/** @type {number} */ d) => days_(d), raw: (/** @type {string} */ k, /** @type {number} */ n) => raw(k, n),
    votes(/** @type {string} */ k, /** @type {number} */ n) { const p = /** @type {L.Place} */ (place(k)), r = rec(k), c = r?.c?.term === L.termOf(L.seedOf(p), today()) ? r.c.me?.[me()] : null; if (c) { c.pts += n; tell(k); } } });
  /** One of `k` who has gone hungry, as a soul; else null. */
  const needy = (/** @type {string} */ k, /** @type {string} */ id) => (isNpcAutonomyOn({ online: !o.solo && !!share }) && (getPurse(k, id)?.hunger ?? 0) > 0 ? workers.known(k, id) : null);
  /** The ringer's hours, heard in the street of a town that has one. */
  let hourWas = -1;
  const BELLS = /** @type {Record<number, number>} */ ({ 6: 3, 12: 4, 18: 3, 21: 2 });
  /** Whether a bell hangs and somebody rings it: always in a city or a town, in a village where somebody is the ringer. */
  const rung = (/** @type {string} */ k) => !isWild(k) && rec(k)?.ws?.s !== 'empty' && isNpcAutonomyOn({ online: !o.solo && !!share }) && ((place(k)?.type ?? 3) <= 1 || workers.ringer(k));
  /** THE ALARM: raiders seen from the tower, half an hour before they come. The people go indoors while it lasts. */
  let alarmAt = /** @type {string|null} */ (null), alarmOn = false;
  function alarm() {
    const x = at && !battle ? o.raid?.() ?? null : null;
    if (!x || !at) { alarmAt = null; alarmOn = false; return; }
    if (!rung(at) || !o.outdoors()) return;
    if (alarmAt !== at) { alarmAt = at; alarmOn = !!x.on; o.bell?.(8, true); o.say(x.on ? t('dff.coin.raidOn', 'The bell of {town} rings the alarm. Raiders are in the streets!', { town: nameOf(at) }) : t('dff.coin.raidSoon', 'The bell of {town} rings the alarm. Raiders are coming, half an hour away at most!', { town: nameOf(at) })); }
    else if (x.on && !alarmOn) { alarmOn = true; o.bell?.(8, true); }
  }
  function bells() {
    alarm();
    const h = Math.floor(o.minute() / 60), was = hourWas;
    hourWas = h;
    if (was < 0 || h === was || !BELLS[h] || !at || battle || alarmAt || !o.outdoors() || !rung(at)) return;
    o.bell?.(BELLS[h], false);
  }
  const workers = createWorkers({ o, list, go: (/** @type {string} */ tab) => hall?.go?.(tab), place, today, mine, men, rec, open_, laws, addRep, tell, news, poor, crowd, stars: (/** @type {number} */ n) => stars(n), goodLevel: (/** @type {any} */ r, /** @type {string} */ g) => goodLevel(r, g), here: () => spot(), raw: (/** @type {string} */ k, /** @type {number} */ n) => raw(k, n),
    spoiled: growth.spoiled, spoiledLine: growth.spoiledLine, days_: (/** @type {number} */ d) => days_(d) });
  /** The settlement whose land the player stands on: the town itself, or beside it, where its hall is. */
  let beside = /** @type {string|null} */ (null);   // the town whose hall or walls the player is still by, over its own land's edge
  const spot = () => { if (at) return at; const q = o.pixel?.(), k = q ? `${q.px},${q.py}` : null; return k && place(k) ? k : beside; };
  const lordHome = o.home ? createTownHome({ at: () => (street() ? at : null), mine: (/** @type {string} */ k) => mine(k) && !isWild(k), nameOf, o: { ...o.home, on: () => o.on() && !battle && !S().born, say: o.say } }) : null;   // THE LORD'S OWN HOME
  // SIEGES (siegePlay.js): the rules the player has set, what their enemies have learnt, and a battle for practice
  const siegeRules = () => S().sr ?? SG.RULES, setRule = (/** @type {any} */ id, /** @type {number} */ n) => { S().sr = SG.cleanRules({ ...siegeRules(), [id]: n }); };
  function learnt(/** @type {string} */ k, /** @type {any} */ x) {
    if (battle?.practice) return; const r = open_(k), l = SG.cleanLore(r.sl) ?? { t: [], w: {} };
    if (Number.isInteger(x.t) && !l.t.includes(x.t)) l.t.push(x.t);
    if (x.w) { const [n, m] = l.w[x.w[0]] ?? [0, 0]; l.w[x.w[0]] = [n + 1, m + (x.w[1] ? 1 : 0)]; }
    const y = SG.cleanLore(l); if (y) r.sl = y;
  }
  function wargame(/** @type {string} */ k, /** @type {number} */ n) {
    if (battle || at !== k || !mine(k) || S().born || S().wars.some((w) => w.b === k && w.day <= today())) { o.say(t('dff.sj.notNow', 'Stand in the streets of your town, in peace, to practise.')); return false; }
    fight({ k, us: [{ k, n: Math.max(4, Math.min(men(k), n)) }], them: [{ k, n }], defend: true, practice: true });
    return true;
  }
  const townHall = createTownHall({ rules: siegeRules, setRule, drill: wargame, practice: () => !!battle?.practice, shut: () => hall?.close?.(), home: lordHome, o, place, rec, open_, mine, men, today, tell, poor: () => poor(), workers, isWild, spot, window: (/** @type {any} */ w) => { hall = w; }, goodLevel: (/** @type {any} */ r, /** @type {string} */ g) => goodLevel(r, g), goodName: (/** @type {string} */ g) => GOOD_NAME(g),
    worksName: (/** @type {string} */ id, /** @type {string} */ k) => WORKS_NAME(id, k), lordWord: (/** @type {string} */ k) => (mine(k) ? o.name() : lordName(lord(k), /** @type {any} */ (place(k)).region)),
    coinOf: (/** @type {string} */ k) => (isNpcAutonomyOn({ online: !o.solo && !!share }) ? getTownCoin(k) : null),
    supplyOf: (/** @type {string} */ k) => {
      if (!isNpcAutonomyOn() || !place(k)) return null;
      const p = /** @type {L.Place} */ (place(k)), r = rec(k), folk = L.folkNow(p, r);
      const caps = { wood: V.storeMost(goodLevel(r, 'wood'), folk), fruit: V.storeMost(goodLevel(r, 'fruit'), folk), ore: V.storeMost(goodLevel(r, 'ore'), folk) };
      const stock = { wood: Math.floor(r?.st?.wood ?? caps.wood * 0.45), fruit: Math.floor(r?.st?.fruit ?? caps.fruit * 0.45), ore: Math.floor(r?.st?.ore ?? caps.ore * 0.45) };
      const regState = getRegionState?.(p.region);
      return {
        ...evaluateTownSupply(stock, caps, { crisisType: regState?.crisisType, underSiege: S().wars.some((w) => w.b === k) }),
        caravans: getActiveCaravans(k),
        farms: getTownFarmSummary(k),
      };
    },
    fulfillOrder: (/** @type {string} */ k, /** @type {'wood'|'fruit'|'ore'} */ good, /** @type {number} */ want, /** @type {number} */ unitGold) => {
      if (!o.goods || good === 'fruit') { o.say(t('dff.autonomy.orderNoGoods', 'Bring timber or ore in your pack or crafting stores to fulfill this order.')); return false; }
      const taken = o.goods.take(good, Math.min(want, 20));
      if (!taken) { o.say(t('dff.town.broughtNone', 'You have no logs or ore of your own in store, or there is no room here.')); return false; }
      const r = open_(k), p = /** @type {L.Place} */ (place(k));
      r.st = { wood: Number(r.st?.wood) || 0, fruit: Number(r.st?.fruit) || 0, ore: Number(r.st?.ore) || 0 };
      r.st[good] = Math.min(V.storeMost(goodLevel(r, good), L.folkNow(p, r)), r.st[good] + taken);
      const pay = taken * unitGold;
      o.give(pay);
      addRep(k, Math.min(6, Math.max(1, Math.round(taken / 5))));
      tell(k);
      o.say(t('dff.autonomy.orderFilled', 'Delivered {n} {what} to {town} for {g} gold.', { n: taken, what: GOOD_NAME(good).toLowerCase(), town: p.name, g: pay }));
      return true;
    },
    makes: (/** @type {string} */ k) => { const p = /** @type {L.Place} */ (place(k)), r = rec(k), tl = crowd(k, 'folk').tally; return Object.fromEntries(V.GOODS.map((g) => [g, V.dayOf(g, r?.l?.me ? r.j?.[g] ?? 0 : Math.round(L.folkNow(p, r) * 0.08), goodLevel(r, g), L.seedOf(p), tl.by[/** @type {any} */ (V.GOOD)[g].skill] ?? []) + workers.brings(k, g)])); } });
  let courts = /** @type {any} */ (null);   // THE KINGS' COURTS (kingCourts.js)
  let strife = /** @type {any} */ (null);   // THE REALM IN DANGER (realmStrife.js)
  const crown = createCrown({ realm: () => realm, strife: () => strife, annals: () => annals, courts: () => courts, o, S, place, nameOf, today, rep, setRep, addRep, mine, myTowns, men, rec, spend, home, tell, news, list, lord, lordName, poor, once, doing, isWild, addWar, tellWar, callOff, inRegion, me, roll, acts, days_: (/** @type {number} */ d) => days_(d), dip: () => dip, house: () => house, share: () => share,
    cede });
  courts = createCourts({ realm: () => realm, strife: () => strife, o, S, place, nameOf, today, mine, myTowns, men, news, list, lord, poor, once, doing, inRegion, tell, spend, home, addWar, tellWar, roll, me, crown: () => crown, share: () => share, house: () => house, dip: () => dip, annals: () => annals });
  /** A settlement given to the player, by a treaty or a king. `gift` no conquest. */
  function cede(/** @type {string} */ k, gift = false) {
      const r = open_(k);
      if (!gift) crown.took(k, /** @type {any} */ ('claim')); else if (strife?.on()) strife.rule.given(k, 'gift');
      r.l = { me: me(), name: o.name() }; r.w = { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 0 }; r.g = 0; delete r.own; delete r.od; delete r.c; dip.forget(k);
      if (rep(k) < 5) setRep(k, 5);
      tell(k); if (!gift) quests.did('take', k);
      news(t('dff.town.ceded', '{town} is yours now, by seal and paper.', { town: nameOf(k) }), true);
  }
  realm = createRealm({ o, plain: host.person, S, place, nameOf, today, rec, men, mine, myTowns, lord, lordName, news, inRegion, regions: () => { atlas(); return [...byRegion.keys()].filter((r) => r >= 0).sort((a, b) => a - b); }, tell, me, list, addWar, spend, crown: () => crown, house: () => house, courts: () => courts, annals: () => annals });
  L.setLordSource(o.realm ? realm.source : null);
  flush = () => { if (live) pump(); realm.run(); realm.keep(); };
  strife = createStrife({ realm: () => realm, o, S, place, nameOf, today, rep, setRep, addRep, mine, myTowns, men, rec, open_, spend, home, tell, news, list, lord, lordName, poor, once, doing, isWild, addWar, tellWar, callOff, inRegion, me, roll, cede, goodLevel: (/** @type {any} */ r, /** @type {string} */ g) => goodLevel(r, g), dip: () => dip, house: () => house, crown: () => crown, courts: () => courts, annals: () => annals, share: () => share });
  annals = createAnnals({ realm: () => realm, strife: () => strife, figures: () => figures, born: (/** @type {any} */ e) => sagas?.born(e), lives: () => [...(o.watch?.() ?? []), ...(sagas?.on() ? sagas.lives() : [])], o, S, place, nameOf, today, rep, addRep, mine, men, rec, open_, tell, news, list, lord, lordName, isWild, inRegion, wildsIn, regions: () => { atlas(); return [...byRegion.keys()].filter((r) => r >= 0).sort((a, b) => a - b); }, me, roll, fall, spend, home, addWar, acts, poor, crown: () => crown, share: () => share, cede });
  sagas = createSagas({ o, S, place, nameOf, today, rep, addRep, mine, men, rec, open_, tell, news, lord, lordName, isWild, inRegion, roll, fall, poor, street, spend, addWar, annals: () => annals, share: () => share });
  figures = createTownFigures({ o, S, place, nameOf, today, rec, inRegion, isWild, news, addWar, men, regions: () => { atlas(); return [...byRegion.keys()].filter((r) => r >= 0).sort((a, b) => a - b); }, annals: () => annals });
  const quests = createConquestQuests({ o, S, place, nameOf, today, men, mine, myTowns, rec, addRep, news, lord, lordName, isWild, inRegion, wildsIn, wildWord, rank: () => house.rank(), ally: (/** @type {string} */ k) => dip.ally(k),
    bestIn: (/** @type {string} */ k) => horsemen(k) + Math.round(eliteShare(k) * men(k)), room: (/** @type {string} */ k) => L.menMost(/** @type {L.Place} */ (place(k)), laws(k), rec(k)) - men(k) });

  function head(/** @type {string} */ k) {
    const p = /** @type {L.Place} */ (place(k)), r = rec(k), day = today(), kind = [t('dff.town.city', 'city'), t('dff.town.town', 'town'), t('dff.town.village', 'village')][p.type] ?? '';
    const w = laws(k), war = S().wars.find((x) => x.b === k);
    return [
      t('dff.town.head', '{town}, a {kind} of {region}', { town: p.name, kind, region: o.regionName(p.region) }),
      t('dff.town.lordIs', 'Lord: {lord}', { lord: lordName(lord(k), p.region) }) + (r?.own && place(r.own) ? ` ${t('dff.town.ownedBy', '(conquered by {town})', { town: nameOf(r.own) })}` : ''),
      t('dff.town.counts', 'Villagers {v} of {vm}. Soldiers {s} of {sm}.', { v: L.folkNow(p, r), vm: L.folkOf(p), s: men(k), sm: L.menMost(p, w, r) }),
      t('dff.town.lawsAre', 'Law: {laws}.', { laws: lawWords(w) }),
      t('dff.town.repIs', 'Your name here: {n}, {word}.', { n: Math.round(rep(k)), word: opinion(rep(k)) }) + (mine(k) ? '' : ` ${t('dff.town.toYou', 'To you: {s}.', { s: dip.word(k) })}`)
        + (r?.own || !w.vote ? '' : ` ${t('dff.town.electionIn', 'Election in {d} days.', { d: L.electionDay(L.seedOf(p), day) - day })}`),
      ...(war ? [t('dff.town.warIs', '{n} soldiers of {a} arrive in {d} days.', { n: war.n + L.total(war.h), a: nameOf(war.a), d: Math.max(0, war.day - day) })] : []),
    ];
  }
  function open() {
    if (!o.on()) { o.say(t('dff.town.off', 'Town politics is off in the settings.')); return true; }
    days(); pump(); realm?.run();
    if (battle) {
      if (host.window) { hall = null; hall = host.window(battle_); if (hall) return true; }
      const n = battle.run.left();
      list([t('dff.town.inBattle', 'Battle for {town}: {foes} of them left, {friends} of yours.', { town: nameOf(battle.k), ...n })], [[t('dff.town.retreat', 'Sound the retreat'), () => battle?.run.end('fled')]]);
      return true;
    }
    if (host.window) { hall = null; hall = host.window(window_); if (hall) return true; }
    if (!at || !place(at)) { lands(); return true; }
    menu(at);
    return true;
  }
  /** The settlement's page as a menu: where no window can stand. */
  function menu(/** @type {string} */ k) {
    if (isWild(k)) { list([t('dff.town.enterWild', '{town} is held by {who}, about {n} of them. Clear them out and the land is yours.', { town: nameOf(k), who: wildWord(k), n: men(k) })], [[t('dff.town.attack', 'Attack {town}', { town: nameOf(k) }), () => attack(k)], [t('dff.town.lands', 'My lands, coalition, bandits, news'), lands]]); return; }
    const p = /** @type {L.Place} */ (place(k)), vote = !rec(k)?.own && laws(k).vote === 1;
    const rows = /** @type {[string, () => void][]} */ ([]);
    if (mine(k)) {
      rows.push([t('dff.town.setLaws', 'Set the laws'), () => setLaws(k)]);
      const g = Math.floor(rec(k)?.g ?? 0), inc = L.incomeOf(p, rec(k), today());
      rows.push([t('dff.town.vault', 'Take the treasury: {g} gold ({i} a day)', { g, i: inc }), () => {
        if (!g) { o.say(t('dff.town.empty', 'The treasury is empty.')); return; }
        rec(k).g = 0; o.give(g); tell(k); o.say(t('dff.town.taken', 'You take {g} gold.', { g }));
      }]);
      rows.push([t('dff.town.hire', 'Hire soldiers'), () => hire(k)]);
      rows.push([t('dff.town.marchOn', 'March on another settlement'), () => march(k)]);
    } else {
      rows.push([t('dff.town.gift', 'Give {g} gold to the people', { g: L.kindOf(p).gift }), () => {
        if (!once(k, 'gift')) return;
        if (!o.pay(L.kindOf(p).gift)) { poor(); return; }
        doing(k, 'gift'); addRep(k, 5); o.say(t('dff.town.thanks', 'The people of {town} thank you.', { town: p.name }));
      }]);
    }
    if (mine(k)) rows.unshift([t('dff.town.colonyMode', 'Colony Mode (Manage Settlers)'), () => { window.dispatchEvent(new CustomEvent('dff-do', { cancelable: true, detail: 'gs:colony' })); }]);
    rows.push(mine(k) ? [t('dff.town.neighbours', 'Diplomacy with the neighbours'), () => dip.neighbours()] : [t('dff.town.diplomacy', 'Diplomacy: trade, alliance, help'), () => dip.talk(k)]);
    if (vote) rows.push([t('dff.town.election', 'The election'), () => election(k)]);
    rows.unshift(...(annals?.help(k) ?? []));
    if (!mine(k)) rows.push([t('dff.town.attack', 'Attack {town}', { town: p.name }), () => attack(k)]);
    rows.push([t('dff.town.lands', 'My lands, coalition, bandits, news'), lands]);
    if (mine(k)) rows.push([t('dff.town.leave', 'Give up the lordship'), () => list([t('dff.town.leaveSure', 'Give up {town}?', { town: p.name })], [[t('dff.town.yes', 'Yes'), () => {
      const r = rec(k); delete r.l; delete r.w; delete r.own; delete r.g; tell(k); news(t('dff.town.left', 'You are lord of {town} no more.', { town: p.name }), true);
    }]])]);
    list(head(k), rows);
  }
  function lands() {
    const day = today(), mineAll = myTowns();
    const lines = [
      ...(mineAll.length ? mineAll.slice(0, 5).map((k) => t('dff.town.landRow', '{town}: {s} soldiers, {g} gold, your name {n}', { town: nameOf(k), s: men(k), g: Math.floor(rec(k)?.g ?? 0), n: Math.round(rep(k)) }))
        : [t('dff.town.noLands', 'You are lord of no settlement.')]),
      ...S().wars.slice(0, 3).map((w) => t('dff.town.warRow', 'War: {n} soldiers of {a} reach {b} in {d} days', { n: w.n + L.total(w.h), a: nameOf(w.a), b: nameOf(w.b), d: Math.max(0, w.day - day) })),
      ...S().news.slice(-4).reverse().map((n) => t('dff.town.newsRow', '{d} days ago: {text}', { d: Math.max(0, day - n.d), text: n.text })),
    ];
    list(lines, [[t('dff.town.neighbours', 'Diplomacy with the neighbours'), () => dip.neighbours()], [t('dff.town.coalition', 'Coalition'), dip.coalitionPage], [t('dff.town.band', 'Bandits'), dip.bandPage]]);
  }
  function setTax(/** @type {string} */ k, /** @type {number} */ n) { const r = open_(k); r.w = { ...laws(k), tx: L.clamp(Math.round(n / V.TAX_STEP) * V.TAX_STEP, 0, V.TAX_MOST) }; tell(k); }
  function setLaws(/** @type {string} */ k) {
    const w = { ...laws(k) };
    const row = (/** @type {keyof typeof L.LAWS} */ id, /** @type {string} */ label) => /** @type {[string, () => void]} */ ([label, () => {
      const r = open_(k);
      if (id === 'levy') r.s = Math.min(men(k), L.menOf(/** @type {L.Place} */ (place(k))));   // the levied come day by day, or for gold
      r.w = { ...w, [id]: (w[id] + 1) % L.LAWS[id] };
      if (id === 'vote') { if (r.w.vote) { delete r.own; addRep(k, 10); } else addRep(k, -15); }
      tell(k);
      setLaws(k);
    }]);
    const yes = (/** @type {number} */ n) => (n ? t('dff.town.onWord', 'yes') : t('dff.town.offWord', 'no'));
    list([t('dff.town.lawsOf', 'The laws of {town}. Press one to change it.', { town: nameOf(k) }), t('dff.town.lawsHint', 'Light taxes and few rules please the people. Hated lords are thrown out.')], [
      [t('dff.town.lawTax', 'Tax: {v}', { v: `${V.taxRate(w)}%` }), () => { setTax(k, V.taxRate(w) >= V.TAX_MOST ? 0 : V.taxRate(w) + V.TAX_STEP); setLaws(k); }],
      row('curfew', t('dff.town.lawCurfew', 'Curfew at night: {v}', { v: yes(w.curfew) })),
      row('arms', t('dff.town.lawArms', 'Ban drawn weapons: {v}', { v: yes(w.arms) })),
      row('levy', t('dff.town.lawLevy', 'Levy half as many soldiers again: {v}', { v: yes(w.levy) })),
      row('vote', t('dff.town.lawVote', 'Hold elections: {v}', { v: yes(w.vote) })),
    ]);
  }
  function hire(/** @type {string} */ k) {
    if (growth.spoiled(k)) { o.say(growth.spoiledLine(k)); return; }
    const p = /** @type {L.Place} */ (place(k)), short = L.menMost(p, laws(k), rec(k)) - men(k);
    if (short <= 0) { o.say(t('dff.town.full', '{town} has all the soldiers it can keep.', { town: p.name })); return; }
    const go = (/** @type {number} */ n) => () => {
      if (!o.pay(n * MEN_PRICE)) { poor(); return; }
      raw(k, n); home(k, n); tell(k); o.say(t('dff.town.hired', '{n} soldiers join the garrison of {town}.', { n, town: p.name }));
    };
    const some = [...new Set([Math.min(5, short), Math.ceil(short / 2), short])];
    list([t('dff.town.hireAsk', '{town} is {n} soldiers short.', { town: p.name, n: short })], some.map((n) => [t('dff.town.hireRow', '{n} for {g} gold', { n, g: n * MEN_PRICE }), go(n)]));
  }
  /** New men among the trained: a garrison is as good as all of it. */
  function raw(/** @type {string} */ k, /** @type {number} */ n) { const r = open_(k); if (r.q) r.q = B.diluted(r.q, men(k), n); if (r.hr) r.hr = B.diluted(r.hr, men(k), n); if (r.el) r.el = B.diluted(r.el, men(k), n); }
  const SCHOOL = (/** @type {U.Culture} */ c, level = 0) => ({ breton: level >= 3 ? t('dff.town.scChapter', 'Knightly chapterhouse') : t('dff.town.scTilt', 'Tilt yard'), crown: t('dff.town.scHall', 'Hall of the Virtues of War'), forebear: t('dff.town.scNaval', 'Naval garrison') })[c];
  const WORKS_NAME = (/** @type {string} */ id, k = '') => (id === 'training' && k && culture(k) ? SCHOOL(culture(k), B.levelOf(rec(k), id)) : /** @type {any} */ ({ barracks: t('dff.town.wkBarracks', 'Barracks'), training: t('dff.town.wkTraining', 'Training ground'), stable: t('dff.town.wkStable', 'Stables'), lumber: t('dff.town.wkLumber', 'Woodcutters\' lodge'), orchard: t('dff.town.wkOrchard', 'Farm and orchard'), mine: t('dff.town.wkMine', 'Miners\' lodge') })[id] ?? id);
  /** The same within a sentence. */
  const WORKS_LOW = (/** @type {string} */ id, /** @type {string} */ k) => { const x = WORKS_NAME(id, k); return id === 'training' && culture(k) === 'crown' ? x : x.toLowerCase(); };
  const WORKS_IS = (/** @type {string} */ id) => /** @type {any} */ ({ barracks: t('dff.town.wkBarracksIs', 'Makes soldiers of villagers. Each level houses half as many soldiers again.'), training: t('dff.town.wkTrainingIs', 'Soldiers here grow better each day, to 40, 70 and then 100. Better soldiers win against more.'),
    stable: t('dff.town.wkStableIs', 'Trains horsemen: up to 20, 35 and then 50 of every 100 soldiers.'), lumber: t('dff.town.wkLumberIs', 'Woodcutters fell more, and the store holds more wood.'), orchard: t('dff.town.wkOrchardIs', 'Farmers bring in more food, and more of it keeps.'), mine: t('dff.town.wkMineIs', 'Miners dig more ore, and more of it is kept.') })[id];
  /** Builders in the town shorten the work by a day. */
  const buildDays = (/** @type {string} */ k, /** @type {B.WorksId} */ id, /** @type {number} */ level) => Math.max(1, B.WORKS[id].days[Math.min(2, level)] - (crowd(k, 'folk').tally.of('builder') > 0.24 ? 1 : 0) - (workers.sum(k, 'builder') >= 3 ? 1 : 0));
  const SKILL = () => [t('dff.town.sk0', 'raw'), t('dff.town.sk1', 'trained'), t('dff.town.sk2', 'seasoned'), t('dff.town.sk3', 'elite')];
  function build(/** @type {string} */ k, /** @type {B.WorksId} */ id) {
    const p = /** @type {L.Place} */ (place(k)), r = open_(k), level = B.levelOf(r, id), pay = V.payIn(B.worksGold(id, level, p), r.st), days_n = buildDays(k, id, level);
    if (r.bq) { o.say(t('dff.town.wkBusy', 'The builders are busy with the {what}.', { what: WORKS_LOW(r.bq.id, k) })); return; }
    if (at !== k || !o.outdoors()) { o.say(t('dff.town.wkThere', 'Stand in {town} to show the builders where.', { town: p.name })); return; }
    const site = r.bs?.[id] ?? o.worksLand?.(id) ?? null;
    if (!site) { o.say(t('dff.town.wkNoLand', 'No clear, level land in sight. Walk toward the edge of {town} and ask again.', { town: p.name })); return; }
    if (!o.pay(pay.gold)) { poor(); return; }
    if (r.st) { r.st.wood -= pay.wood; r.st.ore -= pay.ore; }
    r.bs = { ...(r.bs ?? {}), [id]: site };
    r.bq = { id, day: today() + days_n };
    tell(k);
    o.say(t('dff.town.wkBegun', 'Work begins on the {what}. It is ready in {d} days, on the edge of {town}.', { what: WORKS_LOW(id, k), d: days_n, town: p.name }));
  }
  function setJob(/** @type {string} */ k, /** @type {string} */ g, /** @type {number} */ n) {
    const r = open_(k), folk = L.folkNow(/** @type {L.Place} */ (place(k)), r), at_ = V.jobsNow(r.j, folk), others = at_.wood + at_.fruit + at_.ore - at_[g];
    r.j = V.cleanJobs({ ...at_, [g]: L.clamp(Math.round(n), 0, V.jobsMost(folk) - others) });
    if (!Object.keys(r.j).length) delete r.j;
    tell(k);
  }
  const GOOD_NAME = (/** @type {string} */ g) => /** @type {any} */ ({ wood: t('dff.town.gdWood', 'Wood'), fruit: t('dff.town.gdFruit', 'Food'), ore: t('dff.town.gdOre', 'Ore') })[g];
  function sell(/** @type {string} */ k, /** @type {string} */ g) {
    const r = open_(k), n = Math.floor(r.st?.[g] ?? 0), gold = n * /** @type {any} */ (V.GOOD)[g].gold;
    if (n < 1) { o.say(t('dff.town.sellNone', 'There is none in the store.')); return; }
    r.st[g] -= n; o.give(gold); tell(k);
    o.say(t('dff.town.sold', '{n} {what} sold for {g} gold.', { n, what: GOOD_NAME(g).toLowerCase(), g: gold }));
  }
  function bring(/** @type {string} */ k) {
    const r = open_(k), st = r.st ?? { wood: 0, fruit: 0, ore: 0 }, got = /** @type {string[]} */ ([]);
    for (const g of ['wood', 'ore']) { const room = Math.floor(V.storeMost(goodLevel(r, g), L.folkNow(/** @type {L.Place} */ (place(k)), r)) - (st[g] ?? 0)), n = room > 0 ? o.goods.take(g, room) : 0; if (n > 0) { st[g] = (st[g] ?? 0) + n; got.push(`${n} ${GOOD_NAME(g).toLowerCase()}`); } }
    if (got.length) { r.st = st; tell(k); }
    o.say(got.length ? t('dff.town.brought', 'You bring {what} to the store of {town}.', { what: got.join(', '), town: nameOf(k) }) : t('dff.town.broughtNone', 'You have no logs or ore of your own in store, or there is no room here.'));
  }
  /** What a horseman costs here: the grooms' help, and gold for what the store lacks. */
  const horseGold = (/** @type {string} */ k) => Math.round(V.HORSE_GOLD * (1 - Math.min(0.3, crowd(k, 'folk').tally.of('groom') * 0.6)) * (1 - workers.horseSaves(k)));
  function trainHorse(/** @type {string} */ k) {
    const r = open_(k), all = men(k), now = horsemen(k), most = Math.floor(all * V.horseMost(B.levelOf(r, 'stable'))) - now;
    if (most <= 0) { o.say(t('dff.town.horseFull', 'The stables hold no more horses for a garrison this size. Raise them, or find more soldiers.')); return; }
    list([t('dff.town.horseAsk', '{n} of {all} soldiers ride. Each new horseman takes {g} gold, {f} food and {o} ore; gold pays for what the store lacks.', { n: now, all, g: horseGold(k), f: V.HORSE_FRUIT, o: V.HORSE_ORE })],
      [...new Set([1, Math.min(5, most), most])].map((n) => {
        const fruit = Math.min(Math.floor(r.st?.fruit ?? 0), n * V.HORSE_FRUIT), ore = Math.min(Math.floor(r.st?.ore ?? 0), n * V.HORSE_ORE), gold = n * horseGold(k) + (n * V.HORSE_FRUIT - fruit) * 4 + (n * V.HORSE_ORE - ore) * 12;
        return [t('dff.town.horseRow', 'Train {n} ({g} gold)', { n, g: gold }), () => {
          if (!o.pay(gold)) { poor(); return; }
          if (r.st) { r.st.fruit -= fruit; r.st.ore -= ore; }
          r.hr = Math.min(0.5, (now + n) / Math.max(1, all)); tell(k);
          o.say(t('dff.town.horsed', '{n} soldiers of {town} ride now.', { n: now + n, town: nameOf(k) }));
        }];
      }));
  }
  // ---- one of them
  const ART = (/** @type {string} */ a) => /** @type {any} */ ({
    woodsman: t('dff.town.arWoodsman', 'woodsman'), grower: t('dff.town.arGrower', 'fruit grower'), miner: t('dff.town.arMiner', 'miner'), trader: t('dff.town.arTrader', 'trader'), healer: t('dff.town.arHealer', 'healer'), smith: t('dff.town.arSmith', 'smith'), builder: t('dff.town.arBuilder', 'builder'), groom: t('dff.town.arGroom', 'groom'), hunter: t('dff.town.arHunter', 'hunter'), singer: t('dff.town.arSinger', 'singer'),
    shield: t('dff.town.arShield', 'shield-bearer'), marksman: t('dff.town.arMarksman', 'marksman'), berserker: t('dff.town.arBerserker', 'berserker'), medic: t('dff.town.arMedic', 'medic'), scout: t('dff.town.arScout', 'scout'), master: t('dff.town.arMaster', 'sword master'), drummer: t('dff.town.arDrummer', 'drummer'), rider: t('dff.town.arRider', 'born rider'), duelist: t('dff.town.arDuelist', 'duelist'), veteran: t('dff.town.arVeteran', 'veteran') })[a] ?? a;
  const ART_IS = (/** @type {string} */ a) => /** @type {any} */ ({
    woodsman: t('dff.town.aiWoodsman', 'Fells more wood than others.'), grower: t('dff.town.aiGrower', 'Picks more fruit than others.'), miner: t('dff.town.aiMiner', 'Digs more ore than others.'), trader: t('dff.town.aiTrader', 'Brings gold into the town: more tax.'), healer: t('dff.town.aiHealer', 'More villagers live and settle here.'), smith: t('dff.town.aiSmith', 'Makes better arms of ore: soldiers improve faster.'), builder: t('dff.town.aiBuilder', 'With enough of them, buildings go up a day sooner.'), groom: t('dff.town.aiGroom', 'Horsemen cost less.'), hunter: t('dff.town.aiHunter', 'Feeds the garrison from the woods.'), singer: t('dff.town.aiSinger', 'Sings of you: your name here grows.'),
    shield: t('dff.town.aiShield', 'Hard to kill, best in defence.'), marksman: t('dff.town.aiMarksman', 'Hits harder.'), berserker: t('dff.town.aiBerserker', 'Hits hardest, falls sooner.'), medic: t('dff.town.aiMedic', 'Heals those beside them, and saves some of the fallen.'), scout: t('dff.town.aiScout', 'Sees the enemy come: better defence.'), master: t('dff.town.aiMaster', 'Teaches the others a little each day.'), drummer: t('dff.town.aiDrummer', 'All beside them hit harder.'), rider: t('dff.town.aiRider', 'Best in an attack.'), duelist: t('dff.town.aiDuelist', 'Wins man against man.'), veteran: t('dff.town.aiVeteran', 'Has seen it all: hits harder, lasts longer.') })[a] ?? '';
  const stars = (/** @type {number} */ n) => '\u2605'.repeat(n) + '\u2606'.repeat(5 - n);
  let looking = /** @type {'men'|'folk'} */ ('men');
  function personPage(/** @type {string} */ k, /** @type {'men'|'folk'} */ of, /** @type {V.Person} */ q) {
    const p = /** @type {L.Place} */ (place(k)), r = open_(k), name = o.person(q.seed, p.region), rows = /** @type {[string, () => void][]} */ ([]), learnt = Object.keys(r.up ?? {}).length;
    if (of === 'men') { if (r.cp?.s !== q.seed) rows.push([t('dff.town.mkCaptain', 'Make them captain of the garrison'), () => { r.cp = { s: q.seed, a: q.art, k: q.skill }; tell(k); o.say(t('dff.town.isCaptain', '{name} is captain of {town} now, and fights in the first rank.', { name, town: p.name })); }]); }
    else for (const g of V.GOODS) rows.push([t('dff.town.mkForeman', 'Put them over the {what} (+{n} in 100)', { what: /** @type {any} */ ({ wood: t('dff.town.ovWood', 'woodcutters'), fruit: t('dff.town.ovFruit', 'farmers'), ore: t('dff.town.ovOre', 'miners') })[g], n: Math.round(leadOf({ fm: { [g]: { k: q.skill, a: q.art } } }, g) * 100) }), () => { r.fm = { ...(r.fm ?? {}), [g]: { s: q.seed, k: q.skill, a: q.art } }; tell(k); o.say(t('dff.town.isForeman', '{name} leads the work now.', { name })); }]);
    if (q.skill < 5) rows.push([t('dff.town.teach', 'Have them taught ({g} gold)', { g: V.LEARN_GOLD * q.skill }), () => {
      if (!r.up?.[q.seed] && learnt >= V.LEARNT_MOST) { o.say(t('dff.town.teachFull', 'The teachers of {town} have all the pupils they can take.', { town: p.name })); return; }
      if (!o.pay(V.LEARN_GOLD * q.skill)) { poor(); return; }
      r.up = { ...(r.up ?? {}), [q.seed]: (r.up?.[q.seed] ?? 0) + 1 };
      if (r.cp?.s === q.seed) r.cp.k = q.skill + 1;
      for (const g of V.GOODS) if (r.fm?.[g]?.s === q.seed) r.fm[g].k = q.skill + 1;
      tell(k); o.say(t('dff.town.taught', '{name}: {art} {stars}', { name, art: ART(q.art), stars: stars(q.skill + 1) }));
    }]);
    list([`${name}, ${ART(q.art)} ${stars(q.skill)}`, ART_IS(q.art)], rows);
  }
  function draft(/** @type {string} */ k) {
    if (growth.spoiled(k)) { o.say(growth.spoiledLine(k)); return; }
    const p = /** @type {L.Place} */ (place(k)), r = open_(k), most = B.mayDraft(p, r, L.menMost(p, laws(k), r) - men(k));
    if (most <= 0) { o.say(L.menMost(p, laws(k), r) <= men(k) ? t('dff.town.wkFull', 'The barracks are full. Raise them higher to house more.') : t('dff.town.wkFew', 'Too few villagers are left to work the fields. Wait for more to come.')); return; }
    list([t('dff.town.draftAsk', '{v} villagers, {s} soldiers. Up to {n} can take up arms. Fewer villagers pay less tax.', { v: L.folkNow(p, r), s: men(k), n: most })],
      [...new Set([1, Math.min(5, most), Math.ceil(most / 2), most])].map((n) => [t('dff.town.draftRow', '{n} villagers for {g} gold', { n, g: n * B.DRAFT_GOLD }), () => {
        if (!o.pay(n * B.DRAFT_GOLD)) { poor(); return; }
        const folk = L.folkNow(p, r), had = men(k);
        raw(k, n); r.v = folk - n; r.vf = (r.vf ?? 0) + n; r.s = had + n;
        tell(k); o.say(t('dff.town.drafted', '{n} villagers of {town} are soldiers now.', { n, town: p.name }));
      }]));
  }
  // ---- the schools
  const KNIGHTS = (/** @type {string} */ x) => /** @type {any} */ ({ dragon: t('dff.town.orDragon', 'Knights of the Dragon'), flame: t('dff.town.orFlame', 'Knights of the Flame'), owl: t('dff.town.orOwl', 'Knights of the Owl'), rose: t('dff.town.orRose', 'Knights of the Rose'), raven: t('dff.town.orRaven', 'Order of the Raven'),
    candle: t('dff.town.orCandle', 'Order of the Candle'), horn: t('dff.town.orHorn', 'Host of the Horn'), hawk: t('dff.town.orHawk', 'Knights of the Hawk'), wheel: t('dff.town.orWheel', 'Knights of the Wheel'), scarab: t('dff.town.orScarab', 'Order of the Scarab') })[x];
  const orderAt = (/** @type {string} */ k) => { const x = U.orderOf(place(k)?.region ?? -1, culture(k)); return x ? KNIGHTS(x) : null; };
  const LESSON = (/** @type {string} */ x) => /** @type {any} */ ({ joust: t('dff.town.leJoust', 'Jousting'), blade: t('dff.town.leBlade', 'Swordplay'), ward: t('dff.town.leWard', 'Ward-casting'), footwork: t('dff.town.leFoot', 'Sand-pit footwork'), scimitar: t('dff.town.leScim', 'Scimitar mastery'), singing: t('dff.town.leSing', 'The way of the sword'), boarding: t('dff.town.leBoard', 'Boarding'), bows: t('dff.town.leBows', 'Ship\'s archery'), harbour: t('dff.town.leHarb', 'Harbour watch') })[x];
  const LESSON_IS = (/** @type {string} */ x) => /** @type {any} */ ({ joust: t('dff.town.liJoust', 'Horsemen hit much harder.'), blade: t('dff.town.liBlade', 'Every soldier hits harder.'), ward: t('dff.town.liWard', 'Wards turn blows: soldiers last longer, and spellswords stand among your knights.'),
    footwork: t('dff.town.liFoot', 'Soldiers move faster and are harder to kill.'), scimitar: t('dff.town.liScim', 'Every soldier hits much harder, and guards less.'), singing: t('dff.town.liSing', 'Soldiers learn faster, and sword-singers hit harder still.'),
    boarding: t('dff.town.liBoard', 'Soldiers hit harder and last longer.'), bows: t('dff.town.liBows', 'Archers hit much harder.'), harbour: t('dff.town.liHarb', 'More tax from trade, a better defence, and fewer spies get in.') })[x];
  const ELITE = (/** @type {string} */ k) => /** @type {any} */ ({ breton: orderAt(k), crown: t('dff.town.elSingers', 'Sword-singers'), forebear: t('dff.town.elMarines', 'Marines') })[culture(k)] ?? '';
  const elites = (/** @type {string} */ k) => Math.round(eliteShare(k) * men(k));
  function schoolLines(/** @type {string} */ k, /** @type {number} */ level) {
    const c = culture(k), out = /** @type {string[]} */ ([]);
    if (!c) return out;
    const order = orderAt(k);
    out.push(c === 'breton' ? t('dff.town.scBreton', 'A castle bailey with a tilt for jousting, a ring for swords and stones for casting wards. The {order} teach here.', { order }) : c === 'crown' ? t('dff.town.scCrown', 'A Crown academy of sandstone courts and a sand pit, where Frandar Hunding\'s Book of Circles is taught.') : t('dff.town.scFore', 'A Forebear garrison by the water, with a mast to climb and a deck to fight on.'));
    if (c !== 'breton' && order) out.push(t('dff.town.scOrder', 'The {order} guard this land.', { order }));
    if (level) out.push(t('dff.town.leNow', 'They learn: {what}. {is}', { what: LESSON(U.lessonOf(rec(k), c)), is: LESSON_IS(U.lessonOf(rec(k), c)) }));
    if (level >= 2) out.push(t('dff.town.elNow', '{who}: {n} of up to {m}.', { who: ELITE(k), n: elites(k), m: Math.floor(men(k) * U.eliteMost(level)) }));
    return out;
  }
  function schoolActs(/** @type {string} */ k, /** @type {number} */ level) {
    const c = culture(k);
    if (!c) return [];
    return [{ label: t('dff.town.lePick', 'Change what they learn'), act: () => lessonPage(k) }, ...(level >= 2 ? [{ label: t('dff.town.elPick', 'Raise {who}', { who: c === 'breton' ? t('dff.town.elKnights', 'knights') : ELITE(k).toLowerCase() }), act: () => raiseElite(k) }] : [])];
  }
  function lessonPage(/** @type {string} */ k) {
    const c = /** @type {U.Culture} */ (culture(k)), r = open_(k), now = U.lessonOf(r, c);
    list([t('dff.town.leAsk', 'One lesson at a time. It grows with the level of the ground and the skill of the soldiers.'), ...U.LESSONS[c].map((x) => `${LESSON(x)}: ${LESSON_IS(x)}`)],
      U.LESSONS[c].filter((x) => x !== now).map((x) => [LESSON(x), () => { r.ls = x; tell(k); o.say(t('dff.town.leSet', 'The soldiers of {town} learn {what} now.', { town: nameOf(k), what: LESSON(x).toLowerCase() })); }]));
  }
  function raiseElite(/** @type {string} */ k) {
    const r = open_(k), all = men(k), now = elites(k), most = Math.floor(all * U.eliteMost(B.levelOf(r, 'training'))) - now;
    if (B.skillOf(r) < U.ELITE_SKILL) { o.say(t('dff.town.elRaw', 'None of them is good enough yet. They must reach skill {n} first.', { n: U.ELITE_SKILL })); return; }
    if (most <= 0) { o.say(t('dff.town.elFull', 'No more of this garrison are fit for it. Raise the ground higher, or find more soldiers.')); return; }
    list([t('dff.town.elAsk', 'The best of your soldiers can be raised to the {who}, for {g} gold each. They hit harder and last longer than any other.', { who: ELITE(k), g: U.ELITE_GOLD })],
      [...new Set([1, Math.min(5, most), most])].map((n) => [t('dff.town.elRow', 'Raise {n} ({g} gold)', { n, g: n * U.ELITE_GOLD }), () => {
        if (!o.pay(n * U.ELITE_GOLD)) { poor(); return; }
        r.el = Math.min(0.2, (now + n) / Math.max(1, all)); tell(k);
        o.say(t('dff.town.elDone', '{who} of {town}: {n} now.', { who: ELITE(k), town: nameOf(k), n: now + n }));
      }]));
  }
  function drill(/** @type {string} */ k) {
    const r = open_(k), n = men(k), most = B.skillMost(r), gold = Math.max(10, n * B.DRILL_GOLD);
    if (B.skillOf(r) >= most) { o.say(t('dff.town.drillMost', 'They have learnt all this ground can teach. Raise it higher.')); return; }
    if (!once(k, 'drill')) return;
    if (!o.pay(gold)) { poor(); return; }
    doing(k, 'drill');
    r.q = Math.min(most, B.skillOf(r) + B.DRILL_GAIN); tell(k);
    o.say(t('dff.town.drilled', 'The garrison of {town} drills until dark. Skill {q} of 100, {word}.', { town: nameOf(k), q: Math.round(r.q), word: SKILL()[B.skillRank(r.q)] }));
  }
  function march(/** @type {string} */ k) {
    const p = /** @type {L.Place} */ (place(k)), n = Math.floor(men(k) * 0.7);
    const to = [...L.reachOf(p, wildsIn(p.region)).filter((q) => isWild(L.keyOf(q))).slice(0, 3), ...L.reachOf(p, inRegion(p.region))].filter((q) => !mine(L.keyOf(q)) && !S().wars.some((w) => w.b === L.keyOf(q))).slice(0, 7);
    if (n < 1 || !to.length) { o.say(t('dff.town.noMarch', '{town} has nobody to send, or nowhere to send them.', { town: p.name })); return; }
    list([t('dff.town.marchAsk', '{n} soldiers of {town} can march. They arrive in {d} days. Meet them there to lead the attack.', { n, town: p.name, d: L.MARCH_DAYS })],
      to.map((q) => [t('dff.town.marchRow', '{town}: {s} soldiers, {o} in 100 to win', { town: isWild(L.keyOf(q)) ? `${q.name} (${wildWord(L.keyOf(q))})` : q.name, s: men(L.keyOf(q)), o: L.oddsOf(n, men(L.keyOf(q)), edge(L.keyOf(q), true, worth(k, true))) }), () => dip.march(k, L.keyOf(q))]));
  }
  function attack(/** @type {string} */ k) {
    const p = /** @type {L.Place} */ (place(k));
    if (share?.field(k)) { o.say(t('dff.town.fieldOn', 'There is a battle here already. Join it.')); return; }
    if (!o.outdoors()) { o.say(t('dff.town.outside', 'Go out into the street first.')); return; }
    const go = (/** @type {{ k: string, n: number }[]} */ us) => {
      if (battle || at !== k || share?.field(k)) return;
      const claim = crown.just(k);
      const outlaws = !!rec(k)?.l?.ch;
      const help = strife?.on() && !outlaws ? strife.peace.helpers(k) : [];   // sworn against the player together
      crown.declare(k); dip.take(us); if (help.length) dip.take(help); if (!outlaws) dip.offend(k);
      addRep(k, outlaws ? 0 : claim ? -8 : -20);
      if (!claim) o.disgrace(p.region, -8);
      fight({ k, them: [{ k, n: men(k) }, ...help], us });
    };
    dip.forces([rec(k)?.l?.ch ? t('dff.an.attackChief', '{n} outlaws hold {town} for {chief}. Nobody will call it a crime.', { n: men(k), town: p.name, chief: lordName(lord(k), p.region) }) : isWild(k) ? t('dff.town.attackWild', '{n} {who} hold {town}. Nobody will weep for them.', { town: p.name, n: men(k), who: wildWord(k) }) : t('dff.town.attackAsk', '{town} has {n} soldiers. Attacking it is a crime in {region}, and its people will hate you for it.', { town: p.name, n: men(k), region: o.regionName(p.region) }), ...(strife?.on() && !isWild(k) && !rec(k)?.l?.ch ? strife.warnings(k) : [])],
      [dip.soldiersFor(k, L.MARCH_REACH), { name: t('dff.town.gBandits', 'Bandits'), parts: dip.band() }], 0, null, go, t('dff.town.alone', 'Attack alone'));
  }
  function election(/** @type {string} */ k) {
    const p = /** @type {L.Place} */ (place(k)), day = today(), kind = L.kindOf(p), term = L.termOf(L.seedOf(p), day), r = rec(k);
    const camp = r?.c?.term === term ? r.c : null, stand = camp?.me?.[me()] || mine(k), polls = L.ballot(p, r, day);
    const change = (/** @type {(c: any) => void} */ fn) => { const x = open_(k); if (x.c?.term !== term) x.c = { term, me: {}, back: [0, 0, 0] }; fn(x.c); tell(k); };
    const mineIn = (/** @type {any} */ c) => (c.me[me()] ??= { n: o.name(), pts: 0 });
    const lines = [t('dff.town.voteHead', '{town} votes in {d} days. As it stands:', { town: p.name, d: L.electionDay(L.seedOf(p), day) - day }),
      ...polls.map((c) => t('dff.town.poll', '{name}: {n} in 100', { name: lordName(c.who, p.region), n: c.votes }) + (c.sits ? ` ${t('dff.town.sits', '(lord now)')}` : ''))];
    const rows = /** @type {[string, () => void][]} */ ([]);
    if (stand) {
      rows.push([t('dff.town.speech', 'Speak in the square'), () => {
        if (!once(k, 'vote')) return;
        doing(k, 'vote');
        const good = roll() * 100 < 35 + o.personality() * 0.4 + o.speech() * 0.3, n = good ? 4 + Math.floor(roll() * 5) : 1;
        change((c) => { mineIn(c).pts += n; });
        o.say(good ? t('dff.town.speechGood', 'The square cheers. Your votes grow.') : t('dff.town.speechBad', 'Few stay to listen.'));
      }]);
      rows.push([t('dff.town.feast', 'Give a feast ({g} gold)', { g: Math.round(kind.fee / 3) }), () => {
        if (!once(k, 'vote')) return;
        if (!o.pay(Math.round(kind.fee / 3))) { poor(); return; }
        doing(k, 'vote'); addRep(k, 2); change((c) => { mineIn(c).pts += 9; }); o.say(t('dff.town.feasted', '{town} eats at your table, and will remember it.', { town: p.name }));
      }]);
      rows.push([t('dff.town.bribe', 'Buy votes ({g} gold, may be found out)', { g: Math.round(kind.fee / 2) }), () => {
        if (!once(k, 'vote')) return;
        if (!o.pay(Math.round(kind.fee / 2))) { poor(); return; }
        doing(k, 'vote');
        const caught = roll() * 100 < 30 - Math.min(20, o.speech() * 0.2);
        change((c) => { const m = mineIn(c); m.pts = Math.max(0, m.pts + (caught ? -12 : 18)); });
        if (caught) { addRep(k, -10); o.say(t('dff.town.caught', 'You are found out, and all {town} talks of it.', { town: p.name })); } else o.say(t('dff.town.bought', 'The right hands are filled.'));
      }]);
    } else {
      rows.push([t('dff.town.standFor', 'Stand for lord ({g} gold)', { g: kind.fee }), () => {
        if (o.level() < kind.level || rep(k) < 5) { o.say(t('dff.town.notYet', '{town} asks for level {l} and a good name here (5) of those who stand. Yours is {n}.', { town: p.name, l: kind.level, n: Math.round(rep(k)) })); return; }
        if (!o.pay(kind.fee)) { poor(); return; }
        change((c) => { mineIn(c).pts = L.standingVotes(rep(k), o.level()); });
        o.say(t('dff.town.standing', 'Your name is on the ballot of {town}. Speak, feast and be seen before the vote.', { town: p.name }));
      }]);
      for (const c of polls.filter((x) => x.back >= 0)) rows.push([t('dff.town.back', 'Back {name} ({g} gold)', { name: lordName(c.who, p.region), g: Math.round(kind.fee / 4) }), () => {
        if (!once(k, 'vote')) return;
        if (!o.pay(Math.round(kind.fee / 4))) { poor(); return; }
        doing(k, 'vote'); change((x) => { x.back[c.back] = (x.back[c.back] ?? 0) + 8; }); o.say(t('dff.town.backed', 'Your gold speaks for {name}.', { name: lordName(c.who, p.region) }));
      }]);
    }
    list(lines, rows);
  }

  // ---- the town hall's window (ui/enhanced/enhancedTownHall.js): what stands on each of its tabs
  /** A menu's own rows, read without showing it. @returns {{ lines: string[], rows: [string, () => void][] }} */
  function read(/** @type {() => void} */ fn) {
    const c = (catching = { lines: /** @type {string[]} */ ([]), rows: /** @type {[string, () => void][]} */ ([]) });
    try { fn(); } finally { catching = null; }
    return c;
  }
  const days_ = (/** @type {number} */ d) => (d <= 0 ? t('dff.town.today', 'today') : d === 1 ? t('dff.town.tomorrow', 'tomorrow') : t('dff.town.inDays', 'in {n} days', { n: d }));
  const warRows = () => S().wars.map((w) => ({ stance: mine(w.b) ? 'enemy' : w.by === me() || w.hm === me() ? 'mine' : 'neutral', name: t('dff.town.wRow', '{a} marches on {b}', { a: nameOf(w.a), b: nameOf(w.b) }),
    meta: t('dff.town.wMeta', '{n} soldiers, {when}', { n: w.n + L.total(w.h), when: days_(w.day - today()) }) }));
  const FORM = () => ({ line: t('dff.town.fmLine', 'Line'), wall: t('dff.town.fmWall', 'Shield wall'), wedge: t('dff.town.fmWedge', 'Wedge'), loose: t('dff.town.fmLoose', 'Loose'), square: t('dff.town.fmSquare', 'Circle') });
  const FORM_IS = () => ({ line: t('dff.town.fiLine', 'Side by side. No strength, no weakness.'), wall: t('dff.town.fiWall', 'Tight and slow to fall. Best in defence.'), wedge: t('dff.town.fiWedge', 'Hits hardest, falls sooner. Best in attack.'), loose: t('dff.town.fiLoose', 'Spread wide, a little better at both.'), square: t('dff.town.fiSquare', 'A ring round you. Hard to break.') });
  const ORDER = () => ({ follow: t('dff.town.orFollow', 'Follow me'), hold: t('dff.town.orHold', 'Hold here'), charge: t('dff.town.orCharge', 'Charge'), back: t('dff.town.orBack', 'Fall back') });
  const RANK = () => ({ elite: t('dff.town.raElite', 'Elite'), horse: t('dff.town.raHorse', 'Horsemen'), foot: t('dff.town.raFoot', 'Footmen'), archer: t('dff.town.raArcher', 'Archers'), knight: t('dff.town.raKnight', 'Knights'), shock: t('dff.town.raShock', 'Shock troops') });
  const BEATS = () => ({ foot: t('dff.town.rbFoot', 'beat knights'), archer: t('dff.town.rbArcher', 'beat shock troops'), knight: t('dff.town.rbKnight', 'beat archers'), shock: t('dff.town.rbShock', 'beat footmen') });
  const setOrder = (/** @type {string} */ x) => { goal = null; S().order = x; }, setForm = (/** @type {string} */ x) => { S().form = x; };
  /** The formation and the ranks of the player's soldiers: the same on the Army tab and in a battle. */
  const armyBlocks = () => [
    { type: 'group', items: [{ type: 'acts', h: t('dff.town.hForm', 'Formation'), items: C.FORMATIONS.map((x) => ({ label: /** @type {any} */ (FORM())[x], kind: S().form === x ? 'main' : '', act: () => setForm(x) })) }, { type: 'text', lines: [/** @type {any} */ (FORM_IS())[S().form]] }] },
    { type: 'laws', h: t('dff.town.hRanks', 'Ranks of 100 soldiers (press for ten more)'), items: C.RANKS.map((x) => ({ label: `${/** @type {any} */ (RANK())[x]}, ${/** @type {any} */ (BEATS())[x]}`, value: String(S().army[x]), act: () => { S().army = C.moreOf(S().army, x); } })) }];
  const battle_ = {
    closed() { hall = null; },
    tabs: () => [{ id: 'battle', label: t('dff.town.tabBattle', 'Battle') }],
    view() {
      if (!battle) return { title: t('dff.town.tabBattle', 'Battle'), sub: '', blocks: [] };
      const n = battle.run.left(), up = battle.run.ranks(), each = battle.run.each();
      return { title: t('dff.town.hudBattle', 'Battle for {town}', { town: nameOf(battle.k) }), sub: t('dff.town.battlePaused', 'The fight waits while you give orders'), blocks: [
        { type: 'acts', h: t('dff.town.hOrders', 'Orders'), wide: true, items: C.ORDERS.map((x) => ({ label: /** @type {any} */ (ORDER())[x], kind: S().order === x ? 'main' : '', act: () => setOrder(x) })) },
        ...armyBlocks(),
        { type: 'stats', items: [{ label: t('dff.town.hudFoes', 'Enemy soldiers'), value: n.foes, max: L.total(battle.them), ink: '#e24040' }, { label: t('dff.town.hudFriends', 'Your soldiers'), value: n.friends, max: L.total(battle.us), ink: '#46b85c' }] },
        { type: 'text', lines: [t('dff.town.standNow', 'Beside you now: {who}.', { who: [...[...C.RANKS, 'horse', 'elite'].filter((x) => up[x]).map((x) => `${up[x]} ${/** @type {any} */ (RANK())[x].toLowerCase()}`), ...(up.rogue ? [t('dff.town.nBandits', '{n} bandits', { n: up.rogue })] : [])].join(', ') || t('dff.town.nobody', 'nobody') }),
          ...(battle.run.named().length ? [battle.run.named().map((/** @type {any} */ x) => `${x.name} (${ART(x.art)})`).join(', ')] : []),
          ...(each.friends > 1 ? [t('dff.town.eachMine', 'Each stands for {n} soldiers.', { n: each.friends })] : []), t('dff.town.nextRanks', 'New ranks come with the next to join you.')] },
        { type: 'acts', wide: true, items: [{ label: t('dff.town.retreat', 'Sound the retreat'), kind: 'danger', act: () => { hall?.close(); battle?.run.end('fled'); } }] }] };
    },
  };
  // ---- the realms, on the map
  const stanceKey_ = () => { const s = S(); return o.on() ? `${s.day}|${Object.entries(s.ties).map(([k, x]) => k + (x.a ?? '') + (x.e ?? '')).join()}|${Object.entries(s.rep).filter(([, n]) => n <= -20).map(([k]) => k).join()}|${s.wars.map((w) => w.b + (w.by ?? '')).join()}|${Object.entries(s.rec).filter(([, r]) => r.l?.me).map(([k, r]) => k + r.l.me).join()}` : ''; }
  const grounds = /** @type {Map<number, any>} */ (new Map());
  let seenRegion = /** @type {number|null} */ (null), mode = 'realm';
  const region = () => seenRegion ?? (at ? place(at)?.region : null) ?? o.region();
  /** A region's ground: its holdings, and whose each map pixel is. Worked out once. */
  function landOf(/** @type {number} */ r) {
    atlas();
    let x = grounds.get(r);
    if (!x) { const holds = [...inRegion(r), ...wildsIn(r)]; x = { holds, keys: holds.map(L.keyOf), cells: R.claimCells(holds, (px, py) => !o.regionAt || o.regionAt(px, py) === r) }; grounds.set(r, x); }
    return x;
  }
  /** Whose realm a holding is of, and what it is to the player. */
  function realmOf(/** @type {string} */ k, depth = 0) {
    const tie = S().ties[k];
    if (mine(k)) return { realm: 'me', kind: 'mine' };
    if (tie?.v) return { realm: 'me', kind: 'vassal' };
    if (isWild(k)) return { realm: `w${k}`, kind: 'wild' };
    const kind = dip.enemy(k) ? 'enemy' : dip.stance(k) === 'ally' ? 'ally' : '', own = rec(k)?.own;
    let top = k;
    if (own && own !== 'sword' && place(own) && depth < 4) top = realmOf(own, depth + 1).realm;
    else for (let i = 0; i < 2; i++) { const l = house.liege(top); if (!l || mine(l)) break; top = l; }
    return { realm: top === 'me' ? k : top, kind };
  }
  /** The realms' hues in a region, worked out again when an owner changes. */
  function huesOf(/** @type {any} */ land) {
    const sig = landSig();
    if (land.hueSig !== sig) { land.hueSig = sig; land.hues = R.hues(land.cells, land.keys.map((/** @type {string} */ k) => realmOf(k).realm)); }
    return land.hues;
  }
  const lookBy = (/** @type {any} */ land, /** @type {string} */ how) => (/** @type {number} */ i) => {
    const k = land.keys[i], r = realmOf(k), ink = /** @type {any} */ (R.LAND_INK)[r.kind];
    if (how === 'like' && r.kind !== 'mine' && r.kind !== 'wild') return { realm: r.realm, ink: R.likeInk(house.person(k) == null ? 60 : house.opinion(k)) };
    if (how === 'men' && r.kind !== 'mine') return { realm: r.realm, ink: R.mightInk(men(k) / 80), hatch: r.kind === 'wild' };
    return { realm: r.realm, ink: ink ?? huesOf(land).get(r.realm) ?? R.hueOf(r.realm), hatch: r.kind === 'wild' };
  };
  const realmName = (/** @type {string} */ id) => (id === 'me' ? (S().house ? t('dff.town.realmHouse', 'House of {name}', { name: S().house.name }) : o.name()) : id.startsWith('w') ? '' : nameOf(id));
  const landSig = () => `${S().day}|${stanceKey_()}|${Object.entries(S().ties).filter(([, x]) => x.v).map(([k]) => k).join()}|${Object.entries(S().rec).filter(([, x]) => x.own).map(([k, x]) => k + x.own).join()}`;
  function realmMap(/** @type {string|null} */ picked) {
    const r = region(), land = landOf(r), look = lookBy(land, mode), here = o.pixel?.(), k = picked && land.keys.includes(picked) ? picked : at && land.keys.includes(at) ? at : null, side = /** @type {any[]} */ ([]);
    if (k) {
      const p = /** @type {L.Place} */ (place(k)), x = realmOf(k), wild = isWild(k), from = dip.mineNear(k, L.MARCH_REACH)[0], liege = house.liege(k);
      side.push({ type: 'text', h: p.name, lines: [
        wild ? t('dff.town.hWild', 'Held by {who}', { who: wildWord(k) }) : t('dff.town.lordIs', 'Lord: {lord}', { lord: lordName(lord(k), p.region) }),
        t('dff.town.mapMen', 'Soldiers: {n}', { n: men(k) }) + (mine(k) ? t('dff.town.mapSkill', ', skill {q}', { q: Math.round(B.skillOf(rec(k))) }) : ''),
        ...(x.kind === 'mine' ? [t('dff.town.mapMine', 'Yours.')] : wild ? [] : [t('dff.town.toYou', 'To you: {s}.', { s: dip.word(k) }), ...(house.person(k) != null ? [t('dff.town.mapLike', 'Opinion of you: {n}', { n: house.opinion(k) })] : [])]),
        ...(liege && x.kind !== 'mine' ? [t('dff.town.mapUnder', 'Serves {town}', { town: nameOf(liege) })] : [])] });
      const items = /** @type {any[]} */ ([]);
      if (!mine(k)) {
        if (from) items.push({ label: t('dff.town.mapMarch', 'March on it from {town}', { town: nameOf(from) }), kind: wild ? 'main' : '', act: () => dip.march(from, k) });
        if (!wild) items.push({ label: t('dff.town.rwDip', 'Diplomacy'), act: () => dip.talk(k) });
      }
      if (o.reveal) items.push({ label: t('dff.town.mapShow', 'Mark on the travel map'), act: () => { o.say(o.reveal(k) ? t('dff.town.mapShown', '{town} is marked on your travel map.', { town: p.name }) : t('dff.town.mapNot', 'It could not be marked.')); } });
      side.push({ type: 'acts', items });
      if (!mine(k) && !from) side.push({ type: 'text', lines: [t('dff.town.mapFar', 'None of your towns is near enough to march on it.')] });
    } else side.push({ type: 'text', lines: [t('dff.town.mapPick', 'Press a place on the map.')] });
    const mineHere = land.keys.filter(mine).length, wildHere = land.keys.filter(isWild).length, others = [...new Set([...myTowns().map((x) => /** @type {any} */ (place(x)).region), o.region()])].filter((x) => x !== r);
    side.push({ type: 'text', lines: [t('dff.town.mapCount', 'You hold {n} of {all} places here. {w} are lawless.', { n: mineHere, all: land.keys.length, w: wildHere })] });
    if (others.length) side.push({ type: 'acts', items: others.slice(0, 5).map((x) => ({ label: o.regionName(x), act: () => { seenRegion = x === o.region() ? null : x; } })) });
    const gsMods = realm.grandStrategyMods(r);
    const gsState = realm.state;
    const capKey = crown.seat(r);
    const dayNow = S().day;
    const regionWars = S().wars
      .map((w) => ({ w, a: place(w.a), b: place(w.b), foe: mine(w.b) }))
      .filter((x) => x.a?.region === r && x.b)
      .map((x) => {
        const span = Math.max(1, x.w.kw ? 5 : L.MARCH_DAYS);
        const left = Math.max(0, x.w.day - dayNow);
        const progress = Math.max(0.08, Math.min(0.95, 1 - left / span));
        return {
          a: [x.a?.px, x.a?.py],
          b: [x.b?.px, x.b?.py],
          foe: x.foe,
          men: (x.w.n || 0) + L.total(x.w.h),
          progress,
          daysLeft: left,
        };
      });
    const besiegedKeys = new Set(S().wars.filter((w) => w.day <= dayNow + 1).map((w) => w.b));
    if (gsState?.sieges) {
      for (const sg of Object.values(gsState.sieges)) {
        if (sg && sg.region === r && sg.active !== false && capKey) besiegedKeys.add(capKey);
      }
    }
    // Build lightweight regional trade routes between top cities/towns (up to 6 links)
    const hubs = land.holds
      .map((/** @type {any} */ p, /** @type {number} */ i) => ({ k: land.keys[i], x: p.px, y: p.py, type: p.type }))
      .filter((h) => !isWild(h.k) && h.type <= 1)
      .slice(0, 7);
    const routes = /** @type {Array<{ a: [number, number], b: [number, number], embargoed: boolean }>} */ ([]);
    for (let i = 0; i < hubs.length - 1 && routes.length < 6; i++) {
      let bestJ = -1, bestD = Infinity;
      for (let j = i + 1; j < hubs.length; j++) {
        const dist = Math.hypot(hubs[j].x - hubs[i].x, hubs[j].y - hubs[i].y);
        if (dist < bestD) { bestD = dist; bestJ = j; }
      }
      if (bestJ >= 0) {
        routes.push({
          a: [hubs[i].x, hubs[i].y],
          b: [hubs[bestJ].x, hubs[bestJ].y],
          embargoed: gsMods.embargoCount > 0,
        });
      }
    }
    const regionArmies = [];
    if (gsState?.armies) {
      for (const army of Object.values(gsState.armies)) {
        if (!army || army.strength <= 0) continue;
        if (army.region === r || army.targetRegion === r) {
          const anchor = capKey ? place(capKey) : land.holds[0];
          if (anchor) {
            regionArmies.push({
              x: anchor.px,
              y: anchor.py,
              men: Math.round(army.strength),
              foe: !!army.hostileToPlayer,
              name: army.name || '',
            });
          }
        }
      }
    }
    return { type: 'map', picked: k, side, modes: [['realm', t('dff.town.mdRealm', 'Realms')], ['like', t('dff.town.mdLike', 'Opinion')], ['men', t('dff.town.mdMen', 'Soldiers')]].map(([id, label]) => ({ id, label, on: mode === id, act: () => { mode = id; } })),
      legend: mode === 'realm' ? [['mine', t('dff.town.sMine', 'yours')], ['vassal', t('dff.town.lgVassal', 'vassal')], ['ally', t('dff.town.sAlly', 'ally')], ['enemy', t('dff.town.sEnemy', 'enemy')], ['wild', t('dff.town.lgWild', 'lawless')]].map(([id, label]) => ({ label, ink: /** @type {any} */ (R.LAND_INK)[id] }))
        : mode === 'like' ? [{ label: t('dff.town.lgHate', 'hates you'), ink: R.likeInk(-60) }, { label: t('dff.town.lgLove', 'likes you'), ink: R.likeInk(60) }] : [{ label: t('dff.town.lgFew', 'few'), ink: R.mightInk(0) }, { label: t('dff.town.lgMany', 'many'), ink: R.mightInk(1) }],
      data: { sig: `${r}|${mode}|${landSig()}`, region: r, regionName: o.regionName(r), control: gsMods.control, atWar: gsMods.atWar || regionWars.length > 0, embargoes: gsMods.embargoCount, cells: land.cells, look, holds: land.holds.map((/** @type {any} */ p, /** @type {number} */ i) => ({ k: land.keys[i], x: p.px, y: p.py, type: p.type, name: p.name, wild: isWild(land.keys[i]), men: men(land.keys[i]), mine: mine(land.keys[i]), capital: land.keys[i] === capKey, besieged: besiegedKeys.has(land.keys[i]) })),
        names: R.realmNames(land.cells, look).map((n) => ({ ...n, name: realmName(n.realm) })).filter((n) => n.name), me: here ? [here.px, here.py] : null,
        wars: regionWars, routes, armies: regionArmies } };
  }
  const heard = (/** @type {number} */ day) => { const n = S().news; return n.length ? [...n].reverse().map((x) => `${day - x.d <= 0 ? t('dff.town.todayCap', 'Today') : t('dff.town.ago', '{d} days ago', { d: day - x.d })}: ${x.text}`) : [t('dff.town.noNews', 'Nothing yet. Elections, wars and treaties are written here.')]; };
  const window_ = {
    closed() { hall = null; },
    tabs: () => [{ id: 'town', label: at ? t('dff.town.tabTown', 'Town') : t('dff.town.tabLands', 'My lands'), dot: !!at && S().wars.some((w) => w.b === at) },
      ...(at && !rec(at)?.own && laws(at).vote ? [{ id: 'vote', label: t('dff.town.tabVote', 'Election') }] : []),
      { id: 'map', label: t('dff.town.tabMap', 'Realm map') }, ...(at && mine(at) ? [{ id: 'build', label: t('dff.town.tabBuild', 'Buildings') }, { id: 'folk', label: t('dff.town.tabFolk', 'Villagers') }, { id: 'patrol', label: t('dff.town.tabPatrol', 'Patrols') }, { id: 'work', label: t('dff.town.tabWork', 'Work and tax') }, { id: 'people', label: t('dff.town.tabPeople', 'Best people') }] : []),
      ...(annals?.on() ? [{ id: 'legends', label: t('dff.an.tab', 'Legends') }] : []),
      { id: 'quests', label: t('dff.town.tabQuests', 'Quests') }, { id: 'crown', label: t('dff.town.tabCrown', 'Crown and wars'), dot: crown.dot() }, ...(realm.on() ? [{ id: 'nobles', label: t('dff.sm.tab', 'Nobles') }] : []), ...strife.tabs(), ...(at && !isWild(at) ? [{ id: 'know', label: t('dff.town.tabKnow', 'Knowledge') }, { id: 'factions', label: t('dff.town.tabFactions', 'Factions') }] : []), { id: 'near', label: t('dff.town.tabNear', 'Diplomacy') }, { id: 'house', label: t('dff.town.tabHouse', 'House') }, { id: 'plots', label: t('dff.town.tabPlots', 'Intrigue') }, { id: 'army', label: t('dff.town.tabArmy', 'Army and news'), dot: S().wars.some((w) => mine(w.b)) }],
    view(/** @type {string} */ tab, /** @type {string|null} */ picked) {
      const k = at, p = k ? /** @type {L.Place} */ (place(k)) : null, day = today();
      const title = p ? p.name : t('dff.town.tabLands', 'My lands');
      const sub = p ? `${[t('dff.town.city', 'city'), t('dff.town.town', 'town'), t('dff.town.village', 'village'), isWild(/** @type {string} */ (k)) ? t('dff.town.wildLand', 'land held by {who}', { who: wildWord(/** @type {string} */ (k)) }) : t('dff.town.newLand', 'new settlement')][p.type]}, ${o.regionName(p.region)}` : '';
      const blocks = /** @type {any[]} */ ([]);
      const landRows = () => myTowns().map((x) => ({ stance: 'mine', name: nameOf(x), meta: t('dff.town.lMeta', '{s} soldiers, {g} gold', { s: men(x), g: Math.floor(rec(x)?.g ?? 0) }) }));
      if (tab === 'vote' && k && p) {
        const lines = L.ballot(p, rec(k), day), d = L.electionDay(L.seedOf(p), day) - day;
        blocks.push({ type: 'polls', h: t('dff.town.hVote', 'If they voted now (the vote is {when})', { when: days_(d) }), items: lines.map((c) => ({ name: lordName(c.who, p.region), votes: c.votes, note: c.sits ? t('dff.town.sits', '(lord now)') : '', you: c.who.me === me() })) });
        blocks.push({ type: 'acts', h: t('dff.town.hAct', 'What you can do'), items: acts(read(() => election(k)).rows) });
        blocks.push({ type: 'text', wide: true, lines: [t('dff.town.voteHow', 'One campaign act a day. A good name here is worth votes when you put yourself up.')] });
      } else if (tab === 'near') {
        const all = dip.known(), sel = picked && all.includes(picked) ? picked : k && !mine(k) ? k : all[0] ?? null;
        blocks.push({ type: 'rows', h: t('dff.town.hNear', 'Settlements near you'), items: all.slice(0, 40).map((x) => ({ key: x, on: x === sel, stance: dip.stance(x), name: nameOf(x), meta: dip.word(x) })) });
        if (sel) {
          const page = read(() => dip.talk(sel)), q = /** @type {L.Place} */ (place(sel));
          blocks.push({ type: 'stick', items: [
            { type: 'text', h: nameOf(sel), lines: [t('dff.town.cardLord', 'Lord: {lord}. Soldiers: {n}', { lord: lordName(lord(sel), q.region), n: men(sel) }), ...page.lines.slice(2)] },
            { type: 'gauge', label: t('dff.town.yourName', 'Your name there'), n: rep(sel), word: opinion(rep(sel)) },
            ...(house.person(sel) != null ? [{ type: 'gauge', label: t('dff.town.lordThinks', 'What the lord thinks of you'), n: house.opinion(sel), word: house.traitWords(C.traitsOf(/** @type {number} */ (house.person(sel)))) }] : []), { type: 'acts', items: acts(page.rows) }] });
        }
        return { title, sub, picked: sel, blocks };
      } else if (tab === 'map') { const m = realmMap(picked); blocks.push(m); return { title: o.regionName(region()), sub: t('dff.town.mapSub', 'Drag to move, pinch or + and - to zoom, press a place to see it'), picked: m.picked, blocks };
      } else if (tab === 'build' && k && p) {
        const r = rec(k), q = B.skillOf(r);
        blocks.push({ type: 'text', wide: true, lines: [t('dff.town.wkPay', 'Wood and ore in the store pay for part of every building.') + ` ${t('dff.town.stNow', 'Store: {w} wood, {f} food, {o} ore.', { w: Math.floor(r?.st?.wood ?? 0), f: Math.floor(r?.st?.fruit ?? 0), o: Math.floor(r?.st?.ore ?? 0) })}`] });
        for (const id of B.WORKS_IDS) {
          const level = B.levelOf(r, id), busy = r?.bq?.id === id, pay = V.payIn(B.worksGold(id, Math.min(level, 2), p), r?.st), gold = pay.gold, more = pay.wood || pay.ore ? t('dff.town.wkAlso', ', {w} wood, {o} ore', { w: pay.wood, o: pay.ore }) : '', d = buildDays(k, id, level);
          blocks.push({ type: 'group', items: [
            { type: 'text', h: id === 'training' && culture(k) ? t('dff.town.wkSchool', 'Training ground: {name}', { name: WORKS_NAME(id, k) }) : WORKS_NAME(id, k), lines: [level ? t('dff.town.wkLevel', 'Level {n} of 3', { n: level }) : t('dff.town.wkNone', 'Not built'), WORKS_IS(id), ...(id === 'training' ? schoolLines(k, level) : []),
              ...(busy ? [t('dff.town.wkWhen', 'The builders are at work: ready {when}.', { when: days_(r.bq.day - day) })] : [])] },
            { type: 'acts', items: [...(level < 3 && !busy ? [{ label: level ? t('dff.town.wkRaise', 'Raise to level {n} ({g} gold{more}, {d} days)', { n: level + 1, g: gold, more, d }) : t('dff.town.wkBuild', 'Build it ({g} gold{more}, {d} days)', { g: gold, more, d }), kind: 'main', act: () => build(k, id) }] : []),
              ...(id === 'barracks' && level ? [{ label: t('dff.town.draft', 'Make soldiers of villagers'), act: () => draft(k) }] : []), ...(id === 'training' && level ? [{ label: t('dff.town.drill', 'Drill them today ({g} gold)', { g: Math.max(10, men(k) * B.DRILL_GOLD) }), act: () => drill(k) }, ...schoolActs(k, level)] : []), ...(id === 'stable' && level ? [{ label: t('dff.town.trainHorse', 'Train horsemen ({n} ride now)', { n: horsemen(k) }), act: () => trainHorse(k) }] : [])] }] });
        }
        blocks.push({ type: 'stats', wide: true, h: t('dff.town.hGarrison', 'The garrison'), items: [{ label: t('dff.town.villagers', 'Villagers'), value: L.folkNow(p, r), max: L.folkOf(p) }, { label: t('dff.town.soldiers', 'Soldiers'), value: men(k), max: L.menMost(p, laws(k), r), ink: '#5c86b0' },
          { label: t('dff.town.skillWord', 'Skill: {word}', { word: SKILL()[B.skillRank(q)] }), value: Math.round(q), max: 100, ink: '#c9a24a' }] });
      } else if (tab === 'work' && k && p) {
        const r = rec(k), w = laws(k), folk = L.folkNow(p, r), at_ = V.jobsNow(r?.j, folk), hands = at_.wood + at_.fruit + at_.ore, tl = crowd(k, 'folk').tally, seed = L.seedOf(p), name_ = L.lawsName(w);
        blocks.push({ type: 'sliders', wide: true, h: t('dff.town.hTax', 'Tax'), items: [{ label: t('dff.town.taxRate', 'Tax rate'), value: V.taxRate(w), min: 0, max: V.TAX_MOST, step: V.TAX_STEP, text: `${V.taxRate(w)}%`, set: (/** @type {number} */ n) => setTax(k, n) }] });
        blocks.push({ type: 'text', wide: true, lines: [t('dff.town.taxDoes', '{g} gold a day. Shop prices here: {p}%. Your reputation here changes by {n} a day.', { g: L.incomeOf(p, r, day), p: Math.round(V.taxPrice(V.taxRate(w)) * 100), n: `${name_ > 0 ? '+' : ''}${name_.toFixed(1)}` })] });
        const RICH = (/** @type {number} */ x) => (x < 0.8 ? t('dff.town.poorLand', 'poor land') : x < 1.2 ? t('dff.town.fairLand', 'fair land') : t('dff.town.richLand', 'rich land'));
        blocks.push({ type: 'sliders', h: t('dff.town.hWork', 'Villagers at work ({n} of {m})', { n: hands, m: V.jobsMost(folk) }), items: V.GOODS.map((g) => ({ label: `${/** @type {any} */ ({ wood: t('dff.town.jbWood', 'Cut trees for wood'), fruit: t('dff.town.jbFruit', 'Farm and pick fruit'), ore: t('dff.town.jbOre', 'Mine ore') })[g]} (${RICH(V.richness(seed, g))})`, value: at_[g], min: 0, max: Math.max(at_[g], V.jobsMost(folk) - hands + at_[g]), step: 1, by: Math.max(1, Math.round(V.jobsMost(folk) / 40)), text: String(at_[g]), set: (/** @type {number} */ n) => setJob(k, g, n) })) });
        blocks.push({ type: 'group', items: [{ type: 'stats', h: t('dff.town.hStore', 'The store'), items: V.GOODS.map((g) => ({ label: `${GOOD_NAME(g)} (+${V.dayOf(g, at_[g], goodLevel(r, g), seed, tl.by[/** @type {any} */ (V.GOOD)[g].skill] ?? [], leadOf(r, g)).toFixed(1)} ${t('dff.town.aDay', 'a day')})`, value: Math.floor(r?.st?.[g] ?? 0), max: V.storeMost(goodLevel(r, g), L.folkNow(/** @type {L.Place} */ (place(k)), r)), ink: /** @type {any} */ ({ wood: '#8a6236', fruit: '#c8553a', ore: '#8b94a0' })[g] })) },
          { type: 'acts', items: [...V.GOODS.map((g) => ({ label: t('dff.town.sell', 'Sell the {what} ({g})', { what: GOOD_NAME(g).toLowerCase(), g: Math.floor(r?.st?.[g] ?? 0) * /** @type {any} */ (V.GOOD)[g].gold }), act: () => sell(k, g) })), ...(o.goods ? [{ label: t('dff.town.bring', 'Bring my own logs and ore'), act: () => bring(k) }] : [])] }] });
        blocks.push({ type: 'text', wide: true, lines: [t('dff.town.workHow', 'Those at work pay half the tax. Wood and ore pay for buildings, food feeds the garrison and brings settlers, and all of it can be sold.')] });
      } else if (tab === 'folk' && k && p) { const x = workers.view(k, picked); return { title, sub, picked: x.picked, blocks: x.blocks };
      } else if (tab === 'patrol' && k && p) { const x = workers.patrolView(k, picked); return { title, sub, picked: x.picked, blocks: x.blocks };
      } else if (tab === 'people' && k && p) {
        const c = crowd(k, looking), r = rec(k), arts = looking === 'men' ? V.ARTS : V.TALENTS, cp = r?.cp, tl = c.tally;
        blocks.push({ type: 'acts', wide: true, items: [{ label: t('dff.town.pplMen', 'Soldiers ({n})', { n: men(k) }), kind: looking === 'men' ? 'main' : '', act: () => { looking = 'men'; } }, { label: t('dff.town.pplFolk', 'Villagers ({n})', { n: L.folkNow(p, r) }), kind: looking === 'folk' ? 'main' : '', act: () => { looking = 'folk'; } }] });
        const best = [...c.all].sort((a, b) => b.skill - a.skill || a.i - b.i).slice(0, 40), role = (/** @type {V.Person} */ q) => (cp?.s === q.seed ? `, ${t('dff.town.capWord', 'captain')}` : V.GOODS.some((g) => r?.fm?.[g]?.s === q.seed) ? `, ${t('dff.town.foreWord', 'foreman')}` : '');
        blocks.push({ type: 'rows', h: looking === 'men' ? t('dff.town.hBestMen', 'The best of your soldiers') : t('dff.town.hBestFolk', 'The best of your villagers'), items: best.length ? best.map((q) => ({ name: o.person(q.seed, p.region), meta: `${ART(q.art)}${role(q)} ${stars(q.skill)}`, act: () => personPage(k, looking, q) })) : [{ name: t('dff.town.nobody', 'nobody') }] });
        blocks.push({ type: 'group', items: [...(looking === 'men' ? [{ type: 'text', h: t('dff.town.hCaptain', 'Captain'), lines: [cp ? `${o.person(cp.s, p.region)}, ${ART(cp.a)} ${stars(cp.k)}` : t('dff.town.noCaptain', 'None. Press a soldier to name one.')] }] : [{ type: 'text', h: t('dff.town.hForemen', 'Who leads the work'), lines: V.GOODS.map((g) => `${GOOD_NAME(g)}: ${r?.fm?.[g] ? o.person(r.fm[g].s, p.region) : t('dff.town.noneWord', 'None')}`) }]),
          { type: 'rows', h: t('dff.town.hArts', 'What they can do'), items: arts.filter((a) => tl.count(a)).map((a) => ({ name: ART(a), meta: String(tl.count(a)) })) }] });
      } else if (tab === 'quests') blocks.push(...quests.view(k));
      else if (tab === 'crown') return { title: o.regionName(o.region()), sub: t('dff.town.crownSub', 'Kings, wars, truces and who serves whom'), picked, blocks: crown.view() };
      else if (tab === 'nobles') return { title: t('dff.sm.tab', 'Nobles'), sub: t('dff.sm.sub', 'Who they are, whom they serve, and what they think'), ...realm.view(picked) };
      else if (tab === 'rule' || tab === 'lords' || tab === 'seasons') return { title: { rule: t('dff.rs.tabRule', 'Right to rule'), lords: t('dff.rs.tabLords', 'Lords and council'), seasons: t('dff.rs.tabSeasons', 'Seasons') }[tab], sub: { rule: t('dff.rs.subRule', 'Why it is yours, and what they say of you'), lords: t('dff.rs.subLords', 'Who serves you, who plots, and who comes after'), seasons: t('dff.rs.subSeasons', 'Grain, and the winter to come') }[tab], picked, blocks: strife.view(tab) };
      else if (tab === 'know' && k && p && !isWild(k)) blocks.push(...growth.techView(k));
      else if (tab === 'factions' && k && p && !isWild(k)) blocks.push(...growth.factionView(k));
      else if (tab === 'house') blocks.push(...house.houseView());
      else if (tab === 'plots') blocks.push(...house.plotView());
      else if (tab === 'army') {
        const lands_ = landRows(), wars = warRows(), band = read(dip.bandPage), coal = read(dip.coalitionPage);
        const pals = share?.friends() ?? [];
        for (const x of myTowns().filter(growth.spoiled)) blocks.push({ type: 'group', wide: true, items: [{ type: 'text', h: nameOf(x), lines: [growth.spoiledLine(x)] }, { type: 'acts', items: [growth.huntRow(x)] }] });
        if (pals.length) blocks.push({ type: 'rows', wide: true, h: t('dff.town.hFriends', 'Friends in this game'), items: pals.map((f) => { const n = Object.keys(S().rec).filter((x) => rec(x)?.l?.me === f.who).length; return { stance: 'ally', name: f.name, meta: [f.at && place(f.at) ? t('dff.town.palAt', 'in {town}', { town: nameOf(f.at) }) : '', t('dff.town.palLands', 'lord of {n}', { n })].filter(Boolean).join(', ') }; }) });
        blocks.push({ type: 'rows', wide: true, h: t('dff.town.hWars', 'Wars'), items: wars.length ? wars : [{ name: t('dff.town.noWars', 'No war that you know of') }] });
        blocks.push({ type: 'rows', wide: true, h: t('dff.town.hLands', 'Your towns'), items: lands_.length ? lands_ : [{ name: t('dff.town.noLands', 'You are lord of no settlement.') }] });
        blocks.push(...armyBlocks());
        blocks.push({ type: 'group', items: [{ type: 'stats', h: t('dff.town.band', 'Bandits'), items: [{ label: t('dff.town.inPay', 'In your pay'), value: S().band.n, max: L.banditsMost(o.level()), ink: '#b0713a' }] }, { type: 'text', lines: [t('dff.town.bandCost', 'They cost {g} gold a day and fight beside you.', { g: S().band.n * L.BANDIT_KEEP })] }, { type: 'acts', items: acts(band.rows) }] });
        blocks.push({ type: 'group', items: [{ type: 'rows', h: t('dff.town.coalition', 'Coalition'), items: S().coal.length ? S().coal.map((x) => ({ stance: dip.stance(x), name: nameOf(x), meta: t('dff.town.nSoldiers', '{n} soldiers', { n: men(x) }) })) : [{ name: t('dff.town.coalNo', 'Nobody has sworn to you yet') }] }, { type: 'text', lines: [t('dff.town.coalHow', 'Sworn towns defend each other and yours, and can march with you.')] }, { type: 'acts', items: acts(coal.rows) }] });
        blocks.push({ type: 'text', wide: true, h: t('dff.town.hNews', 'What you have heard'), lines: heard(day) });
      } else if (tab === 'legends') {
        blocks.push(...annals.view(k && p && !isWild(k) ? k : null, picked));
      } else if (tab === 'news') {
        blocks.push({ type: 'text', wide: true, h: t('dff.town.hNews', 'What you have heard'), lines: heard(day) });
      } else if (k && p) {
        if (isWild(k)) {
          const w = /** @type {any} */ (R.WILD)[p.wild ?? 'bandits'];
          blocks.push({ type: 'group', items: [{ type: 'text', h: t('dff.town.hWild', 'Held by {who}', { who: wildWord(k) }), lines: [t('dff.town.wildIs', 'No law, no lord, no tax. Drive them out and the land is yours: settlers come, and it counts toward your title.'), ...(w.power > 1.2 ? [t('dff.town.wildStrong', 'Each of them is worth more than one soldier.')] : [])] }, { type: 'stats', items: [{ label: t('dff.town.wildMen', 'Their number'), value: men(k), max: R.wildMen(p), ink: '#e24040' }] }] });
          blocks.push({ type: 'acts', h: t('dff.town.hAct', 'What you can do'), items: [{ label: t('dff.town.attack', 'Attack {town}', { town: p.name }), kind: 'danger', act: () => attack(k) }] });
          return { title, sub, picked, blocks };
        }
        const w = laws(k), r = rec(k), war = S().wars.find((x) => x.b === k), rows = read(() => menu(k)).rows, own = mine(k);
        if (annals?.line(k)) blocks.push({ type: 'text', wide: true, h: t('dff.an.hState', 'The state of things'), lines: [annals.line(k)] });
        if (war) blocks.push({ type: 'text', wide: true, h: t('dff.town.hWar', 'War'), lines: [t('dff.town.warNow', '{n} soldiers of {a} arrive {when}.', { n: war.n + L.total(war.h), a: nameOf(war.a), when: days_(war.day - day) })] });
        blocks.push({ type: 'group', items: [
          { type: 'text', h: t('dff.town.hLord', 'Lord'), lines: [lordName(lord(k), p.region) + (r?.own && place(r.own) ? ` ${t('dff.town.ownedBy', '(conquered by {town})', { town: nameOf(r.own) })}` : ''), ...(own ? [] : [t('dff.town.toYou', 'To you: {s}.', { s: dip.word(k) })])] },
          { type: 'stats', items: [{ label: t('dff.town.villagers', 'Villagers'), value: L.folkNow(p, r), max: L.folkOf(p) }, { label: t('dff.town.soldiers', 'Soldiers'), value: men(k), max: L.menMost(p, w, r), ink: '#5c86b0' }] },
          { type: 'gauge', label: t('dff.town.yourNameHere', 'Your name here'), n: rep(k), word: opinion(rep(k)) }] });
        if (!own) blocks.push({ type: 'rows', h: t('dff.town.hLaws', 'Its laws'), items: lawWords(w).split(', ').map((x) => ({ name: x })) });
        const skip = new Set([t('dff.town.setLaws', 'Set the laws'), t('dff.town.neighbours', 'Diplomacy with the neighbours'), t('dff.town.diplomacy', 'Diplomacy: trade, alliance, help'), t('dff.town.election', 'The election'), t('dff.town.lands', 'My lands, coalition, bandits, news')]);
        const bad = new Set([t('dff.town.attack', 'Attack {town}', { town: p.name }), t('dff.town.leave', 'Give up the lordship')]);
        if (own) blocks.push({ type: 'acts', wide: true, h: t('dff.town.hManage', 'Run your town'), items: [{ label: t('dff.town.goBuild', 'Build: barracks, training ground, lodges'), kind: 'main', act: () => hall?.go?.('build') }, { label: t('dff.town.goHall', 'Town hall: people, work, resources and defences'), kind: 'main', act: () => { townHall.open(k); } }, { label: t('dff.town.goFolk', 'Villagers: give them work and errands'), kind: 'main', act: () => hall?.go?.('folk') }] });
        if (k === at && !isWild(k)) blocks.push({ type: 'acts', wide: true, items: [{ label: t('dff.town.wayHall', 'Where is the town hall?'), act: () => { townHall.way(); } }] });
        blocks.push({ type: 'acts', wide: !own, h: t('dff.town.hAct', 'What you can do'), items: acts(rows.filter(([label]) => !skip.has(label))).map((a) => (bad.has(a.label) ? { ...a, kind: 'danger' } : a)) });
        if (own) blocks.push({ type: 'laws', wide: true, h: t('dff.town.hLawsMine', 'Your laws (press to change)'), items: read(() => setLaws(k)).rows.slice(1).map(([label, act], i) => {
          const cut = label.lastIndexOf(': ');
          return { label: cut > 0 ? label.slice(0, cut) : label, value: cut > 0 ? label.slice(cut + 2) : '', act: () => { act(); hall?.unask(); }, i };
        }) });
      } else {
        const l = landRows();
        blocks.push({ type: 'rows', wide: true, h: t('dff.town.hLands', 'Your towns'), items: l.length ? l : [{ name: t('dff.town.noLands', 'You are lord of no settlement.') }] });
        blocks.push({ type: 'text', wide: true, lines: [t('dff.town.goThere', 'Stand in a city, town or village to see its lord, its laws and its election.')] });
      }
      return { title, sub, picked, blocks };
    },
  };

  /** Who is at a building now: woodcutters, miners and farmers by day, soldiers drill by day, and at night nobody but the barracks' own. */
  const HANDS = /** @type {Record<string, [string, string]>} */ ({ lumber: ['woodcutter', 'wood'], mine: ['miner', 'ore'], orchard: ['farmer', 'fruit'] });
  function handsAt(/** @type {string} */ k, /** @type {any} */ r, /** @type {string} */ id) {
    const m = o.minute(), x = HANDS[id];
    if (x) return { hands: m >= 390 && m < 1050 ? 1 + workers.count(k, x[0]) + Math.ceil((r.j?.[x[1]] ?? 0) / 15) : 0 };
    return id === 'training' && (m < 420 || m >= 1110) ? { hands: 0 } : {};
  }
  const cycle = (/** @type {readonly string[]} */ all, /** @type {string} */ now) => all[(all.indexOf(now) + 1) % all.length];
  const self = {
    open, roads, /** What a settlement thinks of the player, -100 to 100. */ standing: (/** @type {string} */ k) => (place(k) ? rep(k) : 0),
    /** The two buttons on the battle's panel: the next order, the next formation. */
    nextOrder() { setOrder(cycle(C.ORDERS, S().order)); },
    nextForm() { setForm(cycle(C.FORMATIONS, S().form)); },
    /** What the screen shows (ui/townHud.js), or null. */
    hud() {
      if (!o.on() || (!at && !battle)) return null;
      const fd = battle ? null : share?.field(at), th = fd && sideThem(fd);
      const w = S().wars.find((x) => x.b === at), left = battle?.run.left();
      return { stance: at ? (isWild(at) ? 'wild' : dip.stance(at)) : 'neutral', war: !!(battle || w || fd), battle: fd ? { town: nameOf(fd.k), foes: th ? fd.us : fd.foes, foesOf: th ? fd.usOf : fd.foesOf, friends: th ? fd.foes : fd.us, friendsOf: th ? fd.foesOf : fd.usOf, with: String(fd.n ?? '?').slice(0, 40) } : battle ? { town: nameOf(battle.k), foes: left.foes, foesOf: L.total(battle.them), friends: left.friends, friendsOf: L.total(battle.us), order: /** @type {any} */ (ORDER())[S().order], form: /** @type {any} */ (FORM())[S().form] } : null,
        coming: w ? t('dff.town.warNow', '{n} soldiers of {a} arrive {when}.', { n: w.n + L.total(w.h), a: nameOf(w.a), when: days_(w.day - today()) }) : null };
    },
    /** Once a frame in every mode; `dt` real seconds, 0 while the game stands. */
    frame(/** @type {number} */ dt) {
      if (seen !== loads) { seen = loads; const b = battle; battle = null; if (b) b.run.end = () => {}; sagas?.clear(); figures?.clear(); courts?.clear(); live = null; realm?.clear(); esc?.clear(); esc = null; goal = null; at = null; asked = ''; lastCrime = 0; curfew = arms = 0; share?.forget(); }   // another life loaded
      if (!o.on()) { if (battle) battle.run.end('fled'); at = null; return; }
      battle?.run.frame(dt);
      escortFrame(dt);
      if (share && battle && !battle.practice && (fieldIn -= dt) <= 0) { fieldIn = 1; tellField(); }
      if (o.slice) { if (live) pump(false); else if (S().day === today() && realm?.owed) realm.run(SLICE_MS); }   // a little of each frame
      if (!(dt > 0) || (look += dt) < 0.5) return;
      const step = look;
      look = 0;
      const h = o.here(), k = h ? L.keyOf(h) : null, was = at;
      at = k && place(k) ? k : null;
      share?.frame(step);
      if (o.solo && willSeen !== `${loads} ${me()}`) { const w = o.willFor?.(); if (w !== undefined) { willSeen = `${loads} ${me()}`; if (w && self.inherit(w)) o.willTaken?.(w); } }   // the realm of the one before
      days(); if (!o.slice) { pump(); realm?.run(); }
      if (S().born && o.outdoors() && house.found()) S().born = 0;   // the first sight of the sky: the family's village
      if (at && at !== was && street()) greet(at);
      const crime = Number(o.crime?.()) || 0;
      if (at && crime && !lastCrime && !battle) addRep(at, -4);
      lastCrime = crime;
      enforce(step);
      bells();
      lordHome?.frame(step);
      if (at && street()) arrived();
      const calm = !o.danger?.();   // no letter is read in the middle of a fight
      if (calm && !S().born && !battle && street() && crown.waiting()) crown.ask();
      else if (calm && !S().born && !battle && !sagas.fighting && street() && strife.waiting() && !share?.field(at ?? '')) strife.ask();
      else if (calm && !S().born && !battle && !sagas.fighting && street() && courts.waiting() && !share?.field(at ?? '') && !S().wars.some((x) => x.b === at && x.day <= today())) courts.ask();   // a king's letter, or his knife
      if (!S().born && !battle && !o.busy()) quests.look();
      if (!battle && !S().born) sagas.frame(step, true);
      annals.nearWorks(step, street() ? at : null, !battle && !S().born && !o.busy());
      courts.frame(step);
      figures.frame(step);
      const d = today(), did = S().did;   // yesterday's errands are nobody's
      if (Object.keys(did).length > 60) {
        const killSuffix = ` ${d}`;
        for (const x of Object.keys(did)) {
          if (x.startsWith('kill ')) {
            if (!x.endsWith(killSuffix)) delete did[x];
          } else if (did[x] !== d) delete did[x];
        }
      }
    },
    /** A town's own person struck dead in its streets. */
    folkSlain(byPlayer = false, /** @type {any} */ who = null) {
      if (!at) return;
      const p = /** @type {L.Place} */ (place(at)), r = open_(at);
      r.v = Math.max(0, L.folkNow(p, r) - 1); r.vf = (r.vf ?? 0) + 1;
      if (share) tell(at);
      if (byPlayer) { addRep(at, -15); sagas.killed(at, who); }
    },
    /** THE SAGAS (townSagas.js): what one of the town says of the player before anything else. */
    memory: (/** @type {number} */ seed, /** @type {string|null} */ home) => (o.on() && at ? sagas.word(at, seed, home) : null), get sagas() { return sagas; },
    /** THE WORLD'S PEOPLE: who of note a settlement's street carries, what one says first, and one struck down (scenes/worldSimHost.js). */
    figureFolk: (/** @type {string} */ k) => (o.on() ? figures.folk(k) : []), figureWord: (/** @type {string|undefined} */ id) => (o.on() && id ? figures.word(id) : null), figureSlain: (/** @type {string} */ id, byPlayer = false) => { if (o.on()) figures.slain(id, at, byPlayer); }, get figures() { return figures; },
    /** The door of the player's home in the town they stand in, [east, north] of them, or null. */
    homeMark: () => (o.on() ? lordHome?.mark() ?? null : null),
    /** STORY SCENES (scenes/storyScenesHost.js): how a settlement looks for the state it is in: { look, seed, fresh }, or null. */
    look: (/** @type {string} */ k) => {
      if (!o.on() || !annals?.on() || !place(k) || isWild(k)) return null;
      const w = rec(k)?.ws, d = today();
      if (w) return { look: w.s, seed: L.seedOf(/** @type {L.Place} */ (place(k))) ^ w.d, fresh: false };
      const e = S().an.ev.findLast((/** @type {any} */ x) => x.k === k && d - x.d <= 15 && ['sack', 'fell', 'youtook'].includes(x.t));
      if (!e && figures?.on()) { const st = figures.site(k); if (st === 'besieged' || st === 'thriving') return { look: st, seed: L.seedOf(/** @type {L.Place} */ (place(k))), fresh: false }; }
      return e ? { look: 'burnt', seed: L.seedOf(/** @type {L.Place} */ (place(k))) ^ e.d, fresh: d - e.d <= 2 } : null;
    },
    /** BEATEN, NOT DEAD (scenes/downfallHost.js): a town near where a thief may be found, its name, and whether the player stands in its street. */
    haunt: (/** @type {number} */ dice) => { const q = o.pixel?.(); if (!o.on() || !q) return null; const l = inRegion(o.region()).filter((p) => !p.wild).sort((a, b) => L.apart(a, q) - L.apart(b, q)).slice(0, 6); return l.length ? L.keyOf(l[dice % l.length]) : null; },
    townName: nameOf, inStreet: (/** @type {string} */ k) => at === k && street(), fiefs: () => (o.on() ? myTowns().length : 0),
    ownedTowns: () => (o.on() ? myTowns().map((k) => ({ key: k, name: nameOf(k) })) : []),
    /** Resolve the ruling lord of the land at (px, py) or the current region. */
    landLord(/** @type {number} */ px = 0, /** @type {number} */ py = 0) {
      if (!o.on()) return null;
      const pick = (/** @type {string} */ k) => {
        const p = place(k);
        if (!p || isWild(k)) return null;
        return {
          townKey: k,
          townName: p.name,
          region: p.region,
          regionName: o.regionName(p.region),
          lordName: lordName(lord(k), p.region),
          isMine: mine(k),
          seatKey: crown.seat(p.region) ?? null,
        };
      };
      if (at && !isWild(at) && !mine(at)) {
        const h = pick(at);
        if (h) return h;
      }
      const r = at ? (place(at)?.region ?? o.region()) : o.region();
      const cand = inRegion(r).filter((p) => !isWild(L.keyOf(p)) && !mine(L.keyOf(p)));
      if (!cand.length) {
        const seat = crown.seat(r);
        if (seat && !isWild(seat) && !mine(seat)) return pick(seat);
        // Fallback across Tamriel if the current region has no direct town records
        const anyForeign = [...byKey.values()].filter((p) => !p.wild && !isWild(L.keyOf(p)) && !mine(L.keyOf(p)));
        if (!anyForeign.length) return null;
        anyForeign.sort((a, b) => L.apart({ px, py }, a) - L.apart({ px, py }, b));
        return pick(L.keyOf(anyForeign[0]));
      }
      cand.sort((a, b) => L.apart({ px, py }, a) - L.apart({ px, py }, b));
      return pick(L.keyOf(cand[0]));
    },
    /** Founding a bandit camp in a lord's land makes the player an enemy of that lord (and regional seat). */
    onBanditCampFounded(/** @type {{ px?: number, py?: number, campName?: string }} */ { px = 0, py = 0, campName = 'Bandit Camp' } = {}) {
      if (!o.on()) return { hostile: false, townKey: null, townName: null, lordName: null };
      const land = self.landLord(px, py);
      if (!land || land.isMine) return { hostile: false, townKey: land?.townKey ?? null, townName: land?.townName ?? null, lordName: land?.lordName ?? null };
      dip.offend(land.townKey);
      addRep(land.townKey, -35);
      if (land.seatKey && land.seatKey !== land.townKey && !mine(land.seatKey) && !isWild(land.seatKey)) {
        dip.offend(land.seatKey);
        addRep(land.seatKey, -25);
      }
      // Merge with Outlaw Camp gameplay path in RealmSim
      const sim = realm?.state;
      if (sim) {
        const pid = `P:${me()}`;
        goLawless(sim, pid, { reason: 'bandit_camp', region: land.region, campName });
        addOutlawHeat(sim, pid, land.region, 25, 200);
      }
      const msg = t('dff.colony.banditEnemy', '{lord} of {town} has declared you an enemy for raising {camp} on their land.', {
        lord: land.lordName,
        town: land.townName,
        camp: campName,
      });
      news(msg, true);
      o.say?.(msg);
      return { hostile: true, townKey: land.townKey, townName: land.townName, lordName: land.lordName, region: land.region, regionName: land.regionName };
    },
    /** A soldier of the watch slain by the player. */
    guardSlain() { if (!at || battle || share?.field(at)) return; spend(at, 1); if (share) tell(at); addRep(at, -8); },
    /** A monster or an outlaw put down inside the town or beside escort soldiers by the player. */
    foeSlain() {
      const escNamed = esc?.named?.() ?? [];
      for (const w of escNamed) {
        if (w?.k && w.id) workers.recordKill(w.k, w.id, 1);
      }
      if (!at || battle) return;
      const s = S(), key = `kill ${at}`, day = today(), n = s.did[`${key} ${day}`] ?? 0;
      if (n >= 5) return;
      s.did[`${key} ${day}`] = n + 1;
      addRep(at, 1);
    },
    /** What the counters here ask, against Daggerfall's price. */
    prices: () => (o.on() && at && place(at) ? L.priceFactor(laws(at), rep(at)) * getTownSupplyPriceFactor(at) * (annals?.price(at) ?? 1) * realm.grandStrategyMods(place(at).region).shopPriceMult : 1),
    grandStrategy: (/** @type {number} */ r) => {
      const m = realm.grandStrategyMods(r);
      const st = realm.state;
      return { ...m, numidiumStage: st?.numidium?.stage ?? 0, guildFeud: m.shopPriceMult >= 1.15 };
    },
    /** What a settlement is to the player, for the maps: 'mine', 'ally', 'enemy', 'hostile', 'neutral'; null for no settlement. */
    stance: (/** @type {number} */ px, /** @type {number} */ py) => { const k = `${px},${py}`; return o.on() && place(k) ? (isWild(k) ? 'wild' : dip.stance(k)) : null; },
    words: () => ({ ...dip.words(), wild: t('dff.town.lgWild', 'lawless') }),
    /** The card the map shows over it. */
    card(/** @type {number} */ px, /** @type {number} */ py) {
      const k = `${px},${py}`, p = o.on() ? place(k) : null;
      if (p && isWild(k)) return [t('dff.town.hWild', 'Held by {who}', { who: wildWord(k) }), t('dff.town.wildMen', 'Their number') + `: ${men(k)}`];
      return p ? [t('dff.town.cardTo', 'To you: {s}', { s: dip.word(k) }), t('dff.town.cardLord', 'Lord: {lord}. Soldiers: {n}', { lord: lordName(lord(k), p.region), n: men(k) }), ...(annals?.line(k) ? [annals.line(k)] : [])] : null;
    },
    /** THE ANNALS (townAnnals.js): a word for a townsman's gossip, and the share of a town's people still in its street. */
    rumor: (/** @type {any} */ session) => (o.on() ? figures.rumor(session) ?? annals.rumor(session) : null), streetShare: (/** @type {string} */ k) => (o.on() ? annals.share(k) : 1), get annals() { return annals; },
    /** Changes when any settlement's standing may have: the maps' cue to ink their marks again. */
    stanceKey: () => stanceKey_(),
    /** The lands for the travel map: [{ cells, look, sig }] of the region the player is in and those they hold ground in. */
    lands: () => (o.on() ? [...new Set([o.region(), ...myTowns().map((k) => /** @type {any} */ (place(k)).region)])].filter((r) => r >= 0).map((r) => { const land = landOf(r); return { cells: land.cells, look: lookBy(land, 'realm'), sig: `${r}|${landSig()}` }; }) : []),
    /** The buildings the world is to stand (scenes/townWorksHost.js). */
    riders: () => [...(battle?.run.riders() ?? []), ...(esc?.riders() ?? []), ...(share ? o.mounts?.() ?? [] : [])],
    /** A friend's fighter in a battle, as this player should see it: { ally, mount }, or null for no soldier of a battle. */
    side(/** @type {string} */ from, /** @type {number} */ seq) { const f = share?.fieldOf(from), x = f?.m.get(seq); return x == null ? null : { ally: !(x & 2) !== sideThem(f), mount: !!(x & 1) }; },
    works: () => Object.entries(S().rec).flatMap(([k, r]) => (r.bs ? B.WORKS_IDS.filter((id) => r.bs[id]?.n && (B.levelOf(r, id) || r.bq?.id === id)).map((id) => ({ key: `${k}:${id}`, id, level: B.levelOf(r, id), building: r.bq?.id === id, men: men(k), ...handsAt(k, r, id), n: r.bs[id].n, yaw: Number(r.bs[id].yaw) || 0, look: id === 'training' ? 1 + U.CULTURES.indexOf(culture(k)) : 0 })) : [])),
    get battling() { return battle != null; },
    get townHall() { return townHall; },
    command,
    /** The hall beside the settlement the player is at, and its defences (scenes/townWorksHost.js, siegeHost.js): the lord's own as they were set,
     *  another's as the town can afford them; `war` while the player's side is storming it. */
    ground(/** @type {string|null} */ by = null) {
      beside = by && place(by) ? by : null;
      const k = o.on() ? spot() : null, p = k ? /** @type {L.Place} */ (place(k)) : null;
      if (!k || !p || isWild(k) || p.type > 2) return null;
      const own = mine(k), storm = !!battle && !battle.defend && battle.k === k;
      const lorded_ = !!rec(k)?.l?.me;   // the player's, or a friend's
      const b = battle, run = b?.defend && b.k === k && own ? b.run : null;   // an army has come for a town of the player's
      return { k, own, war: storm, seed: L.seedOf(p), shut: !!siegeRules().shut, siege: run ? { of: run, foes: () => run.fighters().filter((/** @type {any} */ x) => x.them).map((/** @type {any} */ x) => x.f), men: () => run.left().foes, rules: siegeRules, lore: () => SG.cleanLore(rec(k)?.sl), learn: (/** @type {any} */ x) => learnt(k, x), soil: () => o.soil?.() ?? null, night: () => { const m = o.minute(); return m < 330 || m >= 1200; } } : null,
        set: lorded_ ? townHall.engines(k) : null, theirs: lorded_ ? [] : SG.lordsEngines(p, men(k)) };
    },
    /** A resident met in the street of the player's own town: talk, or the page on them. */
    meet(/** @type {any} */ person, /** @type {() => void} */ talk) {
      const id = person?.living?.res?.id, w = o.on() && at && mine(at) && !battle && !S().born && id ? workers.known(at, id) : null;
      const poor_ = o.on() && at && !battle && id ? needy(at, id) : null;   // THE TOWN'S COIN: one who goes hungry may be given something, in any town
      if (poor_) {
        const rows = /** @type {any[]} */ ([[t('dff.town.meetTalk', 'Talk'), talk], [t('dff.coin.give', 'Give {n} gold for bread', { n: 5 }), () => {
          if (!o.pay(5)) { poor(); return; }
          almsTo(/** @type {string} */ (at), poor_, 5, today()); addRep(/** @type {string} */ (at), 1);
          o.say(t('dff.coin.thanks', '{name}: "Bless you. We will eat tonight."', { name: poor_.name }));
        }]]);
        if (w) rows.push([t('dff.town.meetWork', 'Give them work or an errand'), () => { open(); hall?.go?.('folk', id); }]);
        list([t('dff.coin.meet', '{name} looks thin and tired.', { name: poor_.name })], rows);
        return true;
      }
      if (!w) return false;
      list([t('dff.town.meet', 'What do you want of {name}?', { name: w.name })], [[t('dff.town.meetTalk', 'Talk'), talk], [t('dff.town.meetWork', 'Give them work or an errand'), () => { open(); hall?.go?.('folk', id); }]]);
      return true;
    },
    /** THE STREET'S MIND: what one of `k` calls to the player, or null. */
    /** RADIANT MINDS: the coin and bread of one of the street, and something eaten. */
    purseFor: (/** @type {string} */ k, /** @type {any} */ res) => (o.on() && isNpcAutonomyOn({ online: !o.solo && !!share }) ? getPurse(k, res?.id) : null),
    feed(/** @type {string} */ k, /** @type {any} */ res) { const w = workers.known(k, res?.id); if (w) almsTo(k, w, 3, today()); },
    knownThief: (/** @type {string} */ k, /** @type {any} */ res) => (getPurse(k, res?.id) && isKnownThief(k, res?.id)) ?? false,
    pleaOf(/** @type {string} */ k, /** @type {any} */ res) {
      if (!o.on() || !needy(k, res?.id)) return null;
      const lines = [t('dff.coin.plea1', 'A coin, please? I have not eaten.'), t('dff.coin.plea2', 'Is there any work going? I would do anything.'), t('dff.coin.plea3', 'The tax took the last of it.')];
      return lines[Math.floor(roll() * lines.length) % lines.length];
    },
    /** livingTown.js `workOf`: the day of a resident given work by their lord. */
    workOf: (/** @type {string} */ k, /** @type {string} */ id) => (rec(k)?.wk ? workers.planOf(k, id) : null),
    /** livingTown.js `autonomyOf`: reactive needs, family home-sharing & migration for a resident. */
    autonomyOf(/** @type {string} */ k, /** @type {any} */ res, /** @type {number} */ day) {
      if (!o.on() || !isNpcAutonomyOn({ online: !o.solo && !!share })) return null;
      const p = place(k);
      if (!p || isWild(k)) return null;
      const r = rec(k), folk = L.folkNow(p, r);
      const capFood = V.storeMost(goodLevel(r, 'fruit'), folk);
      const foodRatio = capFood > 0 ? Math.max(0, Math.min(1, (r?.st?.fruit ?? capFood * 0.55) / capFood)) : 0.55;
      const regState = getRegionState?.(p.region);
      return getResidentAutonomyPlan(k, res, day, {
        foodRatio,
        crisisType: regState?.crisisType ?? 'PEACE',
        underSiege: S().wars.some((w) => w.b === k) || alarmAt === k,
        taxRate: V.taxRate(laws(k)),
        workerRec: r?.wk?.[res.id] ?? null,
      });
    },
    /** THE HUNT (scenes/wildHuntHost.js): a huntsman's meat into a town's store, and the lord's tenth of its price. */
    huntIn(/** @type {string} */ k, /** @type {number} */ meat, /** @type {number} */ gold) {
      const r = rec(k), p = place(k);
      if (!o.on() || !r || !p) return;
      if (r.st && meat > 0) r.st = { ...r.st, fruit: Math.min(Math.max(r.st.fruit ?? 0, V.storeMost(goodLevel(r, 'fruit'), L.folkNow(p, r))), (r.st.fruit ?? 0) + meat) };
      if (gold > 0) r.g = (r.g ?? 0) + Math.round(gold / 10);
      tell(k);
    },
    /** Note a slain town resident for autonomous family succession. */
    noteAutonomyDeath(/** @type {string} */ k, /** @type {any} */ res) {
      const p = place(k);
      if (!p || !res) return null;
      return noteResidentDeathForAutonomy(k, {
        residentId: res.id,
        residentName: res.name,
        job: res.job,
        townName: p.name,
        day: today(),
        cause: 'slain',
      });
    },
    get workers() { return workers; },
    get strife() { return strife; }, get realm() { return realm; },
    /** What the player did elsewhere that a lord would hear of (scenes/world.js): a faction's work, a crime, a word in the street. */
    repute: (/** @type {any} */ f, /** @type {number} */ n) => { if (o.on()) realm.repute(f, n); }, crimeHeard: (/** @type {number} */ r, /** @type {number} */ n) => { if (o.on()) realm.crime(r, n); }, talked: (/** @type {number} */ n) => { if (o.on()) realm.talked(at, n); },
    /** What the player leaves, and another of their line coming after (scenes/world.js, the Succession). */
    will: () => (strife.on() && !S().born ? strife.war.will() : null),
    inherit(/** @type {any} */ w) {
      if (!strife.on() || !isObj(w?.s) || w.who === me() || /** @type {any} */ (S()).wl === w.id) return false;
      if (!o.solo) return false;
      const s = /** @type {any} */ (clean(w.s));
      if (myTowns().length && !S().born) {   // one who rules already: the dead's lands beside their own
        for (const [k, r] of Object.entries(s.rec)) if (/** @type {any} */ (r).l?.me === w.who && !mine(k)) S().rec[k] = r;
        for (const [k, x] of Object.entries(s.ties)) if (/** @type {any} */ (x).v && !mine(k)) S().ties[k] = x;
      } else { s.born = s.house ? 0 : S().born; s.esc = null; kept.solo = s; }
      /** @type {any} */ (S()).wl = String(w.id ?? ''); grounds.clear();
      strife.war.inherit(w, s); realm.clear(); realm.follow(String(w.who)); return true;
    },
    get crown() { return crown; }, get courts() { return courts; }, get growth() { return growth; },
    panelCtrl() { if (!o.on()) return null; days(); pump(); realm?.run(); return battle ? battle_ : window_; },
    attachHall(/** @type {any} */ h) { hall = h; },
    /** The conquest quests, for the journal, the tracker and the map (conquestQuests.js). */
    questEntries: () => (o.on() && !S().born ? quests.entries() : []),
    get town() { return at; },
    /** The console's hand (`town status|lord|name <n>|war|attack|vote`). */
    force(/** @type {string} */ what, /** @type {any} */ arg) {
      if (what === 'open') { open(); return ''; }
      if (what === 'worldsim') return figures.force(String(arg?.[0] ?? 'status').toLowerCase(), arg?.[1], at);
      if (!at) return 'Stand in a city, town or village first.';
      const p = /** @type {L.Place} */ (place(at));
      if (what === 'famine') { if (rec(at)?.ws) delete rec(at).ws; annals.hunger(at, today()); }
      else if (what === 'chief') annals.seize(at, today());
      else if (what === 'burnt') { const r = rec(at); if (r?.ws) delete r.ws; annals.write('sack', { town: p.name, who: 'Orcs', by: 'the console', n: 12 }, { k: at }); }
      else if (what === 'calm') { const r = rec(at); if (r) { delete r.ws; delete r.v; if (r.l?.ch) { delete r.l; delete r.own; delete r.od; delete r.w; } } S().an.ev = S().an.ev.filter((/** @type {any} */ e) => e.k !== at); }
      else if (what === 'empty') annals.leave(at, today());
      else if (what === 'avenger') { sagas.cast('avenger', at, { m: 1, of: o.person(77, p.region), rel: 'son' }); return sagas.face() ? 'They are here.' : 'Nobody.'; }
      else if (what === 'grateful') { sagas.cast('grateful', at, { m: 1 }); sagas.thanks(); }
      else if (what === 'sagas') { sagas.quicken(); return JSON.stringify(sagas.lives()); }
      else if (what === 'throne') { const r = p.region, k = crown.seat(r); if (!k) return 'No crown here.'; const w = crown.king(r); annals.heir(k); annals.kingDies(r, w, 'the console', today()); }
      else if (what === 'lord') { const r = open_(at); r.l = { me: me(), name: o.name() }; r.w = { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 1 }; tell(at); }
      else if (what === 'name') setRep(at, Number(arg) || 0);
      else if (what === 'war') { const a = L.reachOf(p, inRegion(p.region))[0]; if (!a) return 'No neighbour in reach.'; const n = Math.max(3, Math.floor(men(L.keyOf(a)) * 0.7)); S().wars = S().wars.filter((w) => w.b !== at); addWar({ a: L.keyOf(a), b: at, day: today(), n }); }
      else if (what === 'attack') fight({ k: at, them: [{ k: at, n: men(at) }], us: Number(arg) > 0 ? [{ k: 'bandit@test', n: Number(arg) }] : [] });
      else if (what === 'defend') fight({ k: at, them: [{ k: 'bandit@test', n: Number(arg) || 12 }], us: [{ k: at, n: men(at) }], defend: true });
      else if (what === 'horse') { const r = open_(at); r.hr = L.clamp((Number(arg) || 50) / 100, 0, 0.5); }
      else if (what === 'elite') { const r = open_(at); r.b = { ...(r.b ?? {}), training: Math.max(2, B.levelOf(r, 'training')) }; r.q = Math.max(60, B.skillOf(r)); r.el = L.clamp((Number(arg) || 20) / 100, 0, 0.2); }
      else if (what === 'ally') { S().ties[at] = { a: 1 }; setRep(at, Math.max(40, rep(at))); }
      else if (what === 'enemy') dip.offend(at);
      else if (what === 'build') { const r = open_(at); const level = L.clamp(Number(arg) || 3, 1, 3); let n = 0; for (const id of B.WORKS_IDS) { r.b = { ...(r.b ?? {}), [id]: level }; const land = r.bs?.[id] ?? o.worksLand?.(id); if (land) { r.bs = { ...(r.bs ?? {}), [id]: land }; n++; } } return n ? `Built ${n}.` : 'No land near for them.'; }
      else if (what === 'house') { S().house = null; return house.found() ? 'Your family holds a village now.' : 'No village near.'; }
      else if (what === 'kingwar') { const r = o.region(), b = crown.beside(r).find((x) => crown.seat(x)); if (b == null) return 'No crown beside this one.'; const d = today(); return crown.begin({ id: `${r}-${b}@${d}`, a: r, b, d, n: 0, cb: 'border', nx: d + 1 }) ? 'The banners are called.' : 'The crown is at war already.'; }
      else if (what === 'nobles') { const [a, b] = Array.isArray(arg) ? arg : [arg]; return realm.force(a ?? undefined, b); }
      else if (what === 'strife') {   // `town strife civil|coal|throne|minister|bomb`
        const x = strife.X(), kin = strife.lords.all();
        if (arg === 'civil') { if (!kin.length) return 'Nobody serves you.'; const f = { t: 'free', k: kin.slice(0, 2).map((/** @type {any} */ y) => y.k), d: today(), u: today() }; x.f = [f]; strife.queue({ t: 'ultimatum', a: 'free' }); }
        else if (arg === 'coal') { S().cr.ae[p.region] = 90; for (let i = 0; i < 6; i++) strife.peace.coalDay(today() + i); }
        else if (arg === 'throne') return String(strife.war.dispute(p.region, today(), true));
        else if (arg === 'bomb') strife.war.bombshell(p.region);
        return JSON.stringify({ lg: strife.rule.lg(), h: x.h, dr: x.dr, f: x.f, cw: x.cw, co: x.co, su: x.su, season: strife.winter.now() });
      }
      else if (what === 'truce') { const k = crown.root(at); S().cr.truce[k] = today() + 60; S().cr.truce[at] = today() + 60; }
      else if (what === 'fear') S().cr.ae[p.region] = L.clamp(Number(arg) || 0, 0, 100);
      else if (what === 'favour') crown.earn(house.person(at), Number(arg) || 50, 20);
      else if (what === 'tech') { const r = open_(at); r.tc = Object.fromEntries(['drillbook', 'steel', 'walls', 'siege', 'fields', 'roads', 'charter', 'guildhall', 'couriers', 'healers', 'watch', 'academy'].map((x) => [x, 1])); delete r.tq; tell(at); }
      else if (what === 'spoil') { open_(at).nr = today() + 15; tell(at); }
      else if (what === 'hook' || what === 'secret') { const p = house.person(at); if (p != null) { if (what === 'hook') S().court.hooks[p] = { s: 1 }; else S().court.known[p] = 1; } }
      else if (what === 'quest') { const [j] = quests.offers(at); if (!j) return 'Nothing is asked here now.'; quests.accept(j); return `${j.type} ${nameOf(j.k)}`; }
      else if (what === 'bandits') S().band.n = L.clamp(Number(arg) || 5, 0, 30);
      else if (what === 'patrol') { const sq = workers.squadsOf(at), pp = workers.postsOf(at), sol = workers.soldiersOf(at); return `Patrols (${p.name}): ${sol.length} soldiers, ${sq.length} generals [${sq.map((s) => `${rec(at)?.wk?.[s.gen]?.n ?? s.gen} (${s.m.length}/10 @ ${workers.placeName(at, s.place)})`).join(', ') || 'none'}], ${pp.length} custom posts.`; }
      else if (what === 'post') { const pt = workers.placePost(at); return pt ? `Patrol post #${pt.i} placed at (${pt.x}, ${pt.z}).` : 'Could not place patrol post (need lordship + street position).'; }
      else if (what === 'general') { const cand = workers.soldiersOf(at).find((y) => !workers.squadsOf(at).some((s) => s.gen === y.w.id)); if (!cand) return 'No unassigned soldier to promote (assign a soldier first).'; const sq = workers.appointGeneral(at, cand.w.id, typeof arg === 'string' && arg ? arg : 'all'); return sq ? `Appointed General ${cand.w.name} (squad ${sq.m.length}/10 @ ${workers.placeName(at, sq.place)}).` : 'Could not appoint general.'; }
      else if (what === 'hierarchy') { const rList = workers.roster(at); return rList.length ? rList.map((s) => `${s.name} [${workers.rankName(s.rank.id)} Lv.${s.level} K:${s.kills} M:${s.missions}${s.eq ? ' GEAR' : ''}]`).join(' | ') : 'No assigned soldiers here.'; }
      else if (what === 'soldier_xp') { const amt = Math.max(1, Number(arg) || 100); const n = workers.recordMission(at, null, amt); return `Awarded ${amt} XP to ${n} soldiers in ${p.name}.`; }
      else if (what === 'soldier_kill') { const cnt = Math.max(1, Number(arg) || 1); const listS = workers.roster(at); for (const s of listS) workers.recordKill(at, s.id, cnt); return `Recorded ${cnt} enemy kill(s) for ${listS.length} soldiers in ${p.name}.`; }
      else if (what !== 'status') return 'town open | status | lord | name <n> | war | attack <soldiers> | defend <bandits> | horse <of 100> | elite <of 100> | ally | enemy | bandits <n> | house | hook | secret | quest | build | kingwar | truce | fear <of 100> | favour <n> | tech | spoil | patrol | post | general [place] | hierarchy | soldier_xp <n> | soldier_kill [n]';
      return head(at).join(' | ');
    },
  };
  return self;
}
