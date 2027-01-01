// @ts-check
// THE WORLD'S PEOPLE (systems/worldSim/, politics/worldSimPorts.js, scenes/worldSimHost.js): lives before the game, weeks in play, and who is met in town.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as F from '../../../src/systems/worldSim/figureLaw.js';
import { livesOf, knownAtOnce } from '../../../src/systems/worldSim/prehistory.js';
import { weekOf } from '../../../src/systems/worldSim/macroTick.js';
import { siteState } from '../../../src/systems/worldSim/siteState.js';
import { createFigureFolk, isFigureRes } from '../../../src/scenes/worldSimHost.js';
import { buildTownMarks } from '../../../src/world/storyModels.js';
import * as A from '../../../src/systems/politics/annalsLaw.js';
import * as G from '../../../src/systems/politics/agesLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';
import { setSettlementProsperity, clearSettlementProsperity } from '../../../src/systems/living/settlementProsperity.js';
import { familyResOf } from '../../../src/systems/legacy/household.js';
import { FEATURES, checkFeature } from '../../../src/systems/features.js';
import { whereIs } from '../../../src/ui/settings/settingsMap.js';

const TOWNS = Array.from({ length: 24 }, (_, i) => ({ k: `${i},1`, name: `T${i}`, type: i ? 2 : 0 }));
const EVENTS = [{ id: 'p0.1', y: 340, t: 'plague', k: '3,1' }, { id: 'p0.2', y: 360, t: 'razed', k: '0,1' }, { id: 'p0.3', y: 380, t: 'pwar' }];
const lives = (seed = 7, from = 305) => livesOf({ seed, region: 0, from, to: 405, towns: TOWNS, events: EVENTS });

test('LIVES: one number makes one past, every life is whole, and some live into the game', () => {
  assert.deepEqual(lives(), lives()); assert.notDeepEqual(lives(), lives(8));
  let touched = 0, slain = 0, kin = 0, wed = 0;
  for (let s = 1; s <= 40; s++) {
    const l = lives(s), by = new Map(l.map((f) => [f.id, f])), live = l.filter((f) => f.d == null);
    assert.ok(live.length >= 1 && live.length <= knownAtOnce(24), String(live.length));
    for (const f of l) {
      assert.ok(F.ROLES.includes(f.role) && TOWNS.some((x) => x.k === f.home)); assert.ok(f.d == null || (f.d > f.b && f.d < 405)); assert.ok(f.y - f.b >= F.ADULT, `${f.id} ${f.b} ${f.y}`); assert.ok((f.d ?? 404) - f.b < 115);
      if (f.par) { kin++; assert.ok(by.get(f.par).b + 18 <= f.b); }
      if (f.sp) { wed++; assert.equal(by.get(f.sp).sp, f.id); assert.notEqual(by.get(f.sp).p & 1, f.p & 1); }
      touched += f.ev.length; if (EVENTS.some((e) => e.id === f.dc)) slain++;
    }
  }
  assert.ok(touched > 40 && slain > 5 && kin > 20 && wed > 10, `${touched} ${slain} ${kin} ${wed}`);
  assert.deepEqual(livesOf({ seed: 1, region: 0, from: 305, to: 405, towns: [], events: [] }), []);
});
test('WEEK: the same week is the same, nobody dies twice, and the lost is found once', () => {
  const living = Array.from({ length: 4000 }, (_, i) => ({ id: `${i % 40}.${i}`, r: i % 40, p: i, role: F.ROLES[i % 6], b: 330 + (i % 60) })), o = { week: 3, seed: 5, living, age: (f) => 405 - f.b, spouse: () => undefined, lost: [{ id: 1, r: 2 }] };
  const a = weekOf(o); assert.deepEqual(a, weekOf(o));
  let finds = 0; for (let w = 0; w < 60; w++) { const l = weekOf({ ...o, week: w }), dead = l.filter((e) => e.t === 'die' || e.t === 'duel').map((e) => e.f.id); assert.equal(new Set(dead).size, dead.length); const n = l.filter((e) => e.t === 'find').length; assert.ok(n <= 1); finds += n; for (const e of l) if (e.t === 'wed') assert.ok(!dead.includes(e.f.id) && !dead.includes(e.by.id)); }
  assert.ok(finds > 0);
});
test('SITE: ruin before siege, siege before trouble, and good times only in peace', () => {
  const s = (x) => siteState({ day: 10, ...x });
  assert.equal(s({ state: 'empty', prosperity: 5 }), 'ruined'); assert.equal(s({ burnt: true }), 'ruined'); assert.equal(s({ foe: 11, state: 'hunger' }), 'besieged'); assert.equal(s({ foe: 12 }), 'normal');
  assert.equal(s({ state: 'chief', prosperity: 5 }), 'troubled'); assert.equal(s({ prosperity: 3 }), 'thriving'); assert.equal(s({}), 'normal');
  const doors = Array.from({ length: 30 }, (_, i) => ({ at: [i * 5, 1, 0], yaw: 0, w: 1.2, h: 2.2, house: i % 3 > 0, gap: 9 }));
  for (const look of ['besieged', 'thriving']) { const m = buildTownMarks({ look, seed: 4, doors }); assert.ok(m.marks > 0); assert.ok([...m.model.positions].every(Number.isFinite)); assert.equal(!!m.solid, look === 'besieged'); }
});
test('SAVE: only what is sound is kept', () => {
  const s = F.cleanFigures({ sp: 9, wk: 4, n: 2, gone: { '1.2': { d: 5, c: 'x' }, bad: { d: 1 } }, wed: { '1.1': '1.2', '1.2': '1.1', '1.3': '1.1' }, at: { '1.1': [3, '4,5'], '1.2': [3, 'x'] }, nw: [{ id: '1.1000', p: 1, role: 'healer', b: 380, y: 400, home: '1,1' }, { id: 'z' }] });
  assert.deepEqual([s.sp, s.wk, s.n, s.gone, s.wed, s.at, s.nw.length], [2, 4, 2, { '1.2': { d: 5, c: 'age' } }, { '1.1': '1.2', '1.2': '1.1' }, { '1.1': [3, '4,5'] }, 1]);
  assert.deepEqual(F.cleanFigures(null), F.freshFigures());
});

const NAMES = ['Daggerfall', 'Sentinel', 'Glenpoint', 'Betony', 'Shalgora'];
const PLACES = [...NAMES.flatMap((n, r) => Array.from({ length: 24 }, (_, i) => ({ name: i ? `${n} ${i}` : n, region: r, mapId: 1000 + r * 100 + i, px: 100 + r * 9 + (i % 6), py: 100 + Math.floor(i / 6) * 2, type: i ? (i % 5 === 0 ? 1 : 2) : 0 }))), ...NAMES.flatMap((n, r) => [0, 1, 2].map((i) => ({ name: `Ruin ${r}${i}`, region: r, px: 100 + r * 9 + i, py: 120, type: 3, wild: 'orcs' })))];
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
function game(over = {}, keep = false) {
  if (!keep) restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, at: PLACES[1], said: [], win: null, got: [], figures: true };
  g.pol = createTownPolitics({ solo: true, story: () => true, figures: () => g.figures, date: (d) => ({ year: 405 + Math.floor((d - 1000) / 360) }), on: () => true, day: () => g.day, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: g.at.px, py: g.at.py }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => !!g.win, region: () => g.at.region,
    regionName: (r) => NAMES[r] ?? '?', rulesRegion: () => false, who: () => 'me1', name: () => 'Vishesh', level: () => 10, personality: () => 60, speech: () => 40, pay: () => true, give() {}, greatWork: (w) => { g.got.push(w.name); return true; },
    say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; }, person: (s) => `Per${s % 997} Son${s % 991}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, stand: async () => null, inPool: () => false, remove() {}, dead: () => false, roll: () => 0.5, ...over });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); await flush(); } };
  g.S = () => _politicsForTests().solo; g.k = () => L.keyOf(g.at); g.fig = () => g.pol.figures; g.ws = (...a) => g.pol.force('worldsim', a);
  return g;
}
const clean = (s) => assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(s), s);

test('IN PLAY: a long journey lives every week it took, once, and stays small', async () => {
  const g = game(); await g.run(1); const start = g.S().fg.wk; assert.equal(start, Math.floor(1000 / 7));
  g.day += 360 * 30; const t0 = performance.now(); await g.run(1); const ms = performance.now() - t0;
  assert.equal(g.S().fg.wk, Math.floor(g.day / 7)); assert.ok(Object.keys(g.S().fg.gone).length > 10, 'thirty years take their toll'); assert.ok(g.S().fg.nw.length > 5, 'and others come up');
  for (let r = 0; r < 5; r++) assert.ok(g.fig().sim.living(r).length >= 1);
  const kinds = new Set(g.S().an.ev.map((e) => e.t)); assert.ok(kinds.has('fgdied')); for (const e of g.S().an.ev) { clean(A.textOf(e)); clean(A.titleOf(e)); }
  assert.ok(JSON.stringify(g.S().fg).length < 40000); assert.ok(ms < 20000, `${ms}`);
  const was = JSON.stringify(g.S().fg); await g.run(1); assert.equal(JSON.stringify(g.S().fg), was, 'the same day changes nothing');
  g.day -= 5000; await g.run(1); assert.equal(g.S().fg.wk, Math.floor(g.day / 7), 'another calendar is taken as it is');
});
test('IN PLAY: only the land underfoot is worked out on coming in; the rest a little at a time', async () => {
  const g = game(), asked = []; await g.run(1); const sim = g.fig().sim; for (let i = 0; i < 5; i++) asked.push(sim.warm()); assert.deepEqual(asked, [true, true, true, true, false], 'one of the five was ready');
  const h = game(); await h.run(14); assert.equal(h.fig().sim.warm(), false, 'the frames did it by themselves');
});
test('IN PLAY: a save brings the same people back, and another game has none of them', async () => {
  const g = game(); await g.run(1); g.day += 4000; await g.run(1); const names = g.ws('figures'), saved = JSON.parse(JSON.stringify(modSaveRecords()));
  g.day += 3000; await g.run(1); assert.notEqual(g.ws('figures'), names);
  restoreModSaveRecords(saved); g.day = 5000; await g.run(1); assert.equal(g.ws('figures'), names);
  const h = game(); await h.run(1); assert.deepEqual(h.S().fg.gone, {}); assert.equal(h.S().fg.nw.length, 0);
});
test('IN TOWN: who is there is told on coming in, talked of, stands in the street, and is gone when struck down', async () => {
  const g = game(); await g.run(1); const f = g.fig().sim.living(0).find((x) => !F.roams(x, F.legOf(g.day))) ?? null; let day = g.day; const one = f ?? g.fig().sim.living(0)[0];
  while (F.roams(one, F.legOf(day))) day++; g.day = day; const home = PLACES.find((p) => L.keyOf(p) === one.home); g.at = PLACES[30]; await g.run(1); g.said = []; g.at = home; await g.run(1);
  const name = g.fig().name(one); assert.ok(g.said.some((s) => s.includes(name)), g.said.join('|'));
  const k = g.k(), folk = g.pol.figureFolk(k); assert.ok(folk.some((x) => x.id === one.id)); assert.ok(g.pol.figureWord(one.id).includes(name)); assert.equal(g.pol.figureWord(undefined), null);
  g.pol.annals.write('hunger', { town: home.name }, { k }); g.fig().enter(k); const s1 = {}, r1 = g.pol.rumor(s1); assert.match(r1, /starve/); assert.equal(s1.numAnswersGivenTellMeAboutOrRumors, 1); assert.ok(g.pol.rumor({})?.length); 
  // the street
  const census = [{ id: 'L1.1', sex: 'male', roll: 'h', name: 'a', home: 5, archive: 1, face: 2 }, { id: 'L1.2', sex: 'female', roll: 'h', name: 'b', home: 6, archive: 3, face: 4 }], town = { residents: census, homeFor: () => 77 }, host = createFigureFolk({ folk: (q) => g.pol.figureFolk(q) }), base = [];
  const list = host.with(base, k, town), res = list.find((x) => x.figure === one.id); assert.equal(res.name, name); assert.equal(res.home, 77); assert.ok(isFigureRes(res) && !isFigureRes(census[0])); assert.equal(familyResOf(res.id), null, 'never taken for the player\'s own line'); assert.equal(res.sex, one.p & 1 ? 'female' : 'male');
  assert.equal(host.with(base, k, town), list, 'the same list while nothing changed');
  assert.equal(host.with(base, 'none', town), base);
  g.pol.figureSlain(one.id, true); assert.ok(!g.pol.figureFolk(k).some((x) => x.id === one.id)); assert.ok(!host.with(base, k, town).some((x) => x.figure === one.id)); assert.equal(g.S().fg.gone[one.id].c, 'slain'); assert.equal(g.S().an.ev.filter((e) => e.t === 'sgkill' && e.x.of === name).length, 1);
  const n = Object.keys(g.S().fg.gone).length; g.pol.figureSlain(one.id, true); assert.equal(Object.keys(g.S().fg.gone).length, n, 'nobody dies twice');
});
test('GREAT WORKS: a seeker carries one, dies and leaves it to the town; from the player\'s hand it is the player\'s', async () => {
  for (const mine of [false, true]) {
    const g = game(); await g.run(1); const an = g.pol.annals; let w = null; for (let s = 1; s < 60 && !w; s++) { g.S().an.w = G.cleanSettings({ works: 2, seed: s }); w = an.ages().works.find((x) => x.state === 'lost'); } assert.ok(w);
    const f = g.fig().sim.living(0)[0]; an.carry(w.id, f.id); assert.equal(an.workNow(w).state, 'held'); clean(an.heldLine(w)); assert.ok(an.heldLine(w).includes(g.fig().name(f)));
    const rl = JSON.stringify(g.S().an.rl); restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(JSON.stringify(g.S().an.rl), rl);
    g.figures = false; assert.equal(an.workNow(w).state, 'lost', 'with the figures off it lies where it lay'); g.figures = true;
    g.pol.figureSlain(f.id, mine);
    if (mine) { assert.deepEqual(g.got, [w.name]); assert.equal(an.workNow(w).state, 'found'); } else { assert.deepEqual(g.got, []); assert.deepEqual(an.workNow(w), { state: 'kept', k: f.home }); }
  }
});
test('SITES AND THE PAGE: siege and good times are seen, the People page is whole, the span may be set', async () => {
  const g = game(); await g.run(1); const k = g.k(); clearSettlementProsperity();
  try {
    assert.equal(g.pol.look(k), null); setSettlementProsperity(g.at.mapId, 5, g.day); assert.equal(g.pol.look(k)?.look, 'thriving'); assert.match(g.fig().enter(k), /prospering/);
    assert.match(g.ws('siege'), /army/); assert.equal(g.pol.look(k).look, 'besieged'); assert.match(g.fig().enter(k), /army stands/);
    const items = () => g.pol.annals.view(k, null).flatMap((x) => x.items ?? []); items().find((x) => x.label === 'People').act();
    clean(JSON.stringify(g.pol.annals.view(k, null))); const row = items().find((x) => /^fg/.test(x.key ?? '')); assert.ok(row); clean(JSON.stringify(g.pol.annals.view(k, row.key)));
    for (const n of [200, 50, 100]) { items().find((x) => /^Remembered/.test(x.label ?? '')).act(); assert.equal(g.fig().sim.span(), n); clean(JSON.stringify(g.pol.annals.view(k, null))); assert.ok(g.fig().sim.living(0).length); }
    for (const c of ['status', 'figures', 'here', 'bring', 'find', 'help']) clean(g.ws(c)); assert.match(g.ws('weeks', 10), /10 weeks/);
  } finally { clearSettlementProsperity(); }
});
test('OFF: nothing is lived, stood, said or shown; friends\' worlds have none', async () => {
  for (const over of [{ figures: () => false }, { solo: false }, { story: () => false }]) {
    let g; try { g = game(over); } catch (e) { if (over.solo === false) continue; throw e; }
    await g.run(1); const s = JSON.stringify((over.solo === false ? _politicsForTests().coop : g.S()).fg); g.day += 400; await g.run(1);
    assert.equal(JSON.stringify((over.solo === false ? _politicsForTests().coop : g.S()).fg), s); assert.deepEqual(g.pol.figureFolk(g.k()), []); assert.equal(g.fig().enter(g.k()), ''); assert.equal(g.fig().rumor({}), null); assert.match(g.ws('status'), /off/);
  }
});
test('SETTING AND WORDS: one row, and every word in every tongue with its places kept', () => {
  const row = FEATURES.find((f) => f.id === 'dff-world-figures'); assert.deepEqual(checkFeature(row), []); assert.equal(whereIs('feat:dff-world-figures').section.id, whereIs('feat:dff-world-story').section.id);
  const read = (l) => new Map(readFileSync(new URL(`../../../locales/${l}/Port_Strings.csv`, import.meta.url), 'utf8').split('\n').filter((x) => /^(dff\.ws\.|dff\.an\.[tx]\.fg|features\.dffWorldFigures)/.test(x)).map((x) => [x.slice(0, x.indexOf(',')), x.slice(x.indexOf(',') + 1)]));
  const en = read('en'), holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(); assert.equal(en.size, 27);
  for (const l of readdirSync(new URL('../../../locales/', import.meta.url))) { const m = read(l); assert.deepEqual([...m.keys()].sort(), [...en.keys()].sort(), l); for (const [k, v] of en) assert.equal(holes(m.get(k)), holes(v), `${l} ${k}`); }
});
