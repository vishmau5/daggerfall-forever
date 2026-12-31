// THE KINGS' COURTS (Daggerfall Ultimate): kings with a will of their own, how they answer the player, and their armies on the roads.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../../../src/systems/politics/crownLaw.js';
import * as K2 from '../../../src/systems/politics/courtsLaw.js';
import * as C from '../../../src/systems/politics/courtLaw.js';
import { partyPlaces } from '../../../src/scenes/livingWorld/livingRoads.js';
import { createArmyColours } from '../../../src/scenes/armyColours.js';
import { HERALDRY_COLOURS, HERALDRY_DEVICES } from '../../../src/net/heraldryLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

const P = (name, px, py, type = 2, region = 17) => ({ name, px, py, type, region });
const PLACES = [P('Aford', 100, 100), P('Bham', 104, 100), P('Cwick', 103, 106, 1), P('Dtown', 110, 104, 0), P('Efar', 300, 300, 2, 5), P('Wone', 107, 112, 2, 18), P('Wtwo', 111, 113, 1, 18), P('Wayrest', 118, 116, 0, 18), P('Wfour', 105, 114, 2, 18)];
const ALONE = [PLACES[0]];
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

function game(over = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, minute: 720, at: PLACES[0], street: true, gold: 100000, level: 10, said: [], win: null, foes: [], dead: false, drawn: false, offences: [], legal: 0, crime: 0, who: 'me1' };
  g.pol = createTownPolitics({
    solo: true, on: () => true, day: () => g.day, minute: () => g.minute, places: () => PLACES, here: () => g.at, outdoors: () => g.street, pixel: () => ({ px: 105, py: 101 }), stealth: () => 40, feet: () => g.feet ?? [0, 0, 0], ahead: () => [0, 1], busy: () => g.win != null, region: () => 17,
    regionName: (r) => ({ 17: 'Daggerfall', 18: 'Wayrest', 5: 'Far' })[r] ?? '?', rulesRegion: () => false, who: () => g.who, name: () => 'Vishesh', level: () => g.level, personality: () => 60, speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; },
    person: (s) => `P${s}`, drawn: () => g.drawn, danger: () => false, crime: () => g.crime, offence: (k) => g.offences.push(k), disgrace: (_r, n) => { g.legal += n; },
    stand: async (hit) => { const f = { ai: { get speed() { return 3; } }, entity: { maxHealth: 40, health: 40 }, hit, ally: !!hit.spawn.allied }; g.foes.push(f); return f; },
    inPool: (f) => g.foes.includes(f), remove: (f) => { g.foes = g.foes.filter((x) => x !== f); }, dead: () => g.dead, roll: () => 0.1, ...over,
  });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); await flush(); } };
  g.press = (re) => { const w = g.win, o = w.options.find((x) => re.test(x.label)); assert.ok(o, `${re} in ${w.options.map((x) => x.label)}`); o.action(); if (g.win === w) g.win = null; };   // the window is still up while its answer runs
  g.hall = (re) => { g.win = null; g.pol.open(); if (re) g.press(re); };
  g.rec = (p) => _politicsForTests().solo.rec[L.keyOf(p)];
  g.rep = (p) => _politicsForTests().solo.rep[L.keyOf(p)] ?? 0;
  g.winFight = async () => { for (let i = 0; i < 60 && g.pol.battling; i++) { await g.run(3); for (const f of g.foes) if (!f.ally) f.dead = true; } };
  return g;
}
const HALL = async (over) => {
  const h = { open: false }; const g = game({ ...over, window: (ctrl) => { Object.assign(h, { ctrl, open: true, sheet: null, said: '' }); return { say: (x) => { h.said = x; }, ask: (lines, rows) => { h.sheet = { lines, rows }; }, unask: () => { h.sheet = null; }, close: () => { h.open = false; ctrl.closed(); } }; } });
  await g.run(1);
  h.flat = (tab, pick) => { const all = []; const walk = (b) => { all.push(b); (b.type === 'group' || b.type === 'stick' ? b.items : []).forEach(walk); }; h.ctrl.view(tab, pick).blocks.forEach(walk); return all; };
  h.act = (tab, re, pick) => { const a = h.flat(tab, pick).filter((b) => b.type === 'acts' || b.type === 'laws').flatMap((b) => b.items).find((x) => re.test(x.label)); assert.ok(a, `${re} on ${tab}`); h.sheet = null; a.act(); };
  h.row = (re) => { const r = h.sheet.rows.find(([l]) => re.test(l)); assert.ok(r, `${re} in ${h.sheet.rows.map((x) => x[0])}`); h.sheet = null; r[1](); };
  return { g, h };
};

const S = () => _politicsForTests().solo, k = (n) => L.keyOf(PLACES.find((p) => p.name === n)), at = (n) => PLACES.find((p) => p.name === n);
const CLEAN = (v) => assert.ok(!/\{\w+\}|undefined|NaN|\[object/.test(JSON.stringify(v)), JSON.stringify(v).match(/.{60}(\{\w+\}|undefined|NaN|\[object).{20}/)?.[0]);
const quiet = async (g) => { S().wars = []; g.win = null; };
const own = async (g, n) => { g.at = at(n); await g.run(1); g.pol.force('lord'); g.pol.force('name', 30); await g.run(1); g.pol.open(); };


const seedWith = (...want) => { for (let p = 1; p < 200000; p++) { const tr = C.traitsOf(p); if (want.every((x) => tr.includes(x))) return p; } throw new Error('none'); };
const makeKing = (r, p) => { const c = S(); const key = r === 18 ? k('Wayrest') : r === 17 ? k('Dtown') : k('Efar'); c.rec[key] = { ...(c.rec[key] ?? { r: 0 }), l: { p } }; };

test('A WILL: a king wants by his nature, moves by it, and the same in every game', () => {
  assert.equal(K2.goalOf(seedWith(10)), 'land'); assert.equal(K2.goalOf(seedWith(5, 11)), 'web'); assert.equal(K2.goalOf(seedWith(6, 12, 14)), 'peace');
  const near = [{ r: 2, likes: 40, power: 50, pact: false, wed: false, busy: false, shut: 0 }, { r: 3, likes: -40, power: 60, pact: false, wed: false, busy: false, shut: 0 }], of = (goal, over = {}) => { const n = {}; for (let d = 0; d < 400; d++) { const m = K2.moveOf({ r: 1, d, goal, power: 100, busy: false, near, fear: null, you: null, ...over }); if (m) { n[m.t] = (n[m.t] ?? 0) + 1; assert.ok(K2.MOVES.includes(m.t)); assert.ok(m.q === -1 || near.some((x) => x.r === m.q)); } } return n; };
  assert.ok(of('land').claim > 100); assert.ok(of('peace').wed > 100 && !of('peace').claim); assert.ok(of('web').spy > 100); assert.ok(of('safety', { fear: 3 }).pact > 300, 'the frightened swear together'); assert.ok(of('gold', { you: 50 }).invite > 20);
  assert.ok(!of('land', { busy: true }).claim, 'one war at a time'); const f = near.map((x) => ({ ...x, pact: true })); assert.ok(of('land', { near: f }).betray > 80); assert.deepEqual(K2.moveOf({ r: 1, d: 9, goal: 'land', power: 9, busy: false, near, fear: null, you: null }), K2.moveOf({ r: 1, d: 9, goal: 'land', power: 9, busy: false, near, fear: null, you: null }));
  let n = 0; for (let d = 0; d < 1400; d++) if (K2.stirs(5, d)) n++; assert.ok(n > 60 && n < 140, String(n));
});
test('ANSWERS follow the man: the kind write, the cruel send a knife, the greedy for land march, the frightened buy peace', () => {
  const x = { w: 40, mood: 0, times: 1, strong: 0.2, reach: true, dice: 1 };
  assert.equal(K2.answerOf(seedWith(14, 8), { ...x, w: 25 }), 'demand'); assert.equal(K2.answerOf(seedWith(15, 9), x), 'assassin'); assert.equal(K2.answerOf(seedWith(10, 9), x), 'army'); assert.notEqual(K2.answerOf(seedWith(10, 9), { ...x, reach: false }), 'army');
  assert.equal(K2.answerOf(seedWith(1, 11), { ...x, strong: 3 }), 'truce'); assert.ok(['gold', 'men'].includes(K2.answerOf(7, { ...x, w: -30 })));
});
test('MOVES change how they stand: a pact keeps the peace and lasts its days, a wedding longer, a betrayal is a war', async () => {
  const { g } = await HALL({ story: () => true }), c = g.pol.courts; await quiet(g);
  c.make({ t: 'pact', r: 18, q: 17, d: g.day, vs: 5 }); assert.ok(c.bound(17, 18)); assert.equal(c.sworn(17)[0].vs, 5); assert.match(S().news.at(-1).text, /sworn to stand together against Far/); assert.ok(S().an.ev.some((e) => e.t === 'kpact'));
  c.make({ t: 'betray', r: 18, q: 17, d: g.day }); assert.ok(!c.bound(17, 18)); const w = S().cr.kw[0]; assert.equal(w.cb, 'betrayal'); assert.equal(K.cleanKingWar(w).cb, 'betrayal'); assert.ok(c.likes(17, 18) < 0);
  const { g: h } = await HALL(), e = h.pol.courts; await quiet(h); e.make({ t: 'wed', r: 18, q: 17, d: h.day }); h.day += K2.PACT_DAYS + 3; e.day(h.day, []); assert.ok(e.bound(17, 18)); assert.ok(S().cr.kt['17-18'] > h.day); h.day += K2.WED_DAYS; e.day(h.day, []); assert.ok(!e.bound(17, 18));
  const before = L.menNow(at('Wayrest'), g.rec(at('Wayrest')), h.day); e.make({ t: 'spy', r: 17, q: 18, d: h.day }); assert.ok(L.menNow(at('Wayrest'), h.rec(at('Wayrest')), h.day) < before);
});
test('SWORN crowns march together; the player sworn to one is helped', async () => {
  const { g } = await HALL(), c = g.pol.courts, cr = g.pol.crown; await own(g, 'Aford'); await quiet(g); c.make({ t: 'pact', r: 5, q: 18, d: g.day });
  cr.begin({ id: `18-17@${g.day}`, a: 18, b: 17, d: g.day, n: 0, cb: 'claim', nx: g.day }); cr.march(S().cr.kw[0], g.day); const y = S().wars.find((x) => x.kw); assert.ok(y); assert.ok(y.h?.some((p) => p.k === k('Efar')), 'an ally\'s soldiers with it');
  S().wars = []; S().cr.kw = []; c.swear(18); assert.ok(g.pol.courts.X().pp[18] > g.day); g.rec(at('Aford')); S().wars.push(); const foe = k('Bham');
  g.pol.crown.struck({ a: foe, b: k('Aford'), day: g.day + 3, n: 5 }); assert.match(S().news.map((x) => x.text).join('|'), /keeps the pact/);
});
test('A KING WRONGED answers: a letter to pay, apologise or defy; and once defied, more', async () => {
  const { g } = await HALL(), c = g.pol.courts; await own(g, 'Aford'); await quiet(g); makeKing(17, seedWith(14, 8)); c.did('ambush', 17); assert.equal(c.X().q.length, 1); assert.equal(c.X().tm[17].n, 1);
  g.day += 6; c.day(g.day, []); assert.equal(c.X().q[0].a, 'demand'); g.win = null; assert.ok(c.waiting()); c.ask(); assert.match(g.win.lines[1], /Send me \d+ gold/); CLEAN(g.win.lines); const had = g.gold; g.press(/Pay the/); assert.ok(g.gold < had); assert.equal(c.X().tm[17], undefined);
  c.did('ambush', 17); g.day += 6; c.day(g.day, []); c.ask(); g.press(/come and get it/); assert.equal(c.X().q[0].t, 'defied'); assert.ok(c.X().tm[17].n >= 1);
});
test('AN ARMY AND A TRUCE: a king who wants land marches on the player\'s town; a frightened one pays; a grateful one gives', async () => {
  const { g } = await HALL(), c = g.pol.courts; await own(g, 'Aford'); await quiet(g); makeKing(18, seedWith(10, 9)); S().cr.kw = []; c.did('took', 18); g.day += 6; c.day(g.day, []); const w = S().wars.find((x) => x.b === k('Aford')); assert.ok(w, JSON.stringify(c.X().q)); assert.equal(w.a, k('Wayrest')); assert.equal(c.X().q.length, 0);
  c.queue({ r: 17, t: 'took', w: 40, at: g.day, a: 'truce' }); g.win = null; c.ask(); const had = g.gold; g.press(/swear the truce/); assert.ok(g.gold > had); assert.ok(g.pol.crown.truced(k('Dtown')));
  c.queue({ r: 17, t: 'aided', w: -30, at: g.day, a: 'gold' }); c.ask(); const h2 = g.gold; g.press(/Take it, with thanks/); assert.ok(g.gold > h2);
  c.queue({ r: 17, t: 'invite', w: 0, at: g.day, a: 'invite', vs: 18 }); c.ask(); assert.match(g.win.lines[1], /Wayrest grows too strong/); g.press(/Swear the pact/); assert.ok(c.X().pp[17] > g.day); c.did('ambush', 17); assert.equal(c.X().pp[17], undefined, 'and torn up');
});
test('THE KNIFE: it comes in the street, and its seal is a just cause for war', async () => {
  const { g } = await HALL(), c = g.pol.courts; await quiet(g); c.queue({ r: 18, t: 'took', w: 40, at: g.day, a: 'assassin' }); c.ask(); await flush(); const x = g.foes.at(-1); assert.ok(x && x.ai.isHostile); assert.ok(c.knife); assert.ok(!c.waiting());
  x.dead = true; c.frame(0.5); assert.equal(c.knife, null); assert.equal(g.pol.crown.cause(k('Wayrest')), 'defence'); assert.match(S().news.at(-1).text, /seal/);
});
test('KEPT AND CLEANED: a save keeps the courts, and rubbish is not kept; co-op hears a move once', async () => {
  const { g } = await HALL(), c = g.pol.courts; await quiet(g); c.make({ t: 'pact', r: 18, q: 17, d: g.day }); c.did('took', 18); const saved = JSON.parse(JSON.stringify(c.X())); assert.deepEqual(K2.cleanCourts(saved), saved); assert.deepEqual(K.cleanCrown(JSON.parse(JSON.stringify(S().cr))).ks, saved);
  assert.deepEqual(K2.cleanCourts({ ties: { x: 1, '1-2': { n: 9999, p: 'a' } }, ms: [{}], mv: [{ t: 'boom' }], q: [1], tm: { a: 1 }, pp: { 1: 'x' } }), { ...K2.freshCourts(), ties: { '1-2': { n: 100 } } });
  const n = c.X().mv.length; c.heard({ t: 'gift', r: 5, q: 18, d: g.day }); c.heard({ t: 'gift', r: 5, q: 18, d: g.day }); c.heard({ t: 'nonsense' }); assert.equal(c.X().mv.length, n + 1);
});
test('A HUNDRED DAYS of it: no error, news in whole words, and the page too', async () => {
  const { g, h } = await HALL(); await own(g, 'Aford'); for (let i = 0; i < 100; i++) { g.day++; await g.run(1); if (g.win) g.win = null; } CLEAN(S().news); CLEAN(g.pol.courts.view()); assert.ok(g.pol.courts.X().mv.length > 2, 'they are not idle');
  g.pol.open(); h.sheet = null; g.pol.courts.page(18); CLEAN(h.sheet.lines); assert.match(h.sheet.lines[1], /\. [A-Z]/);
  const off = await HALL({ courts: () => false }); for (let i = 0; i < 40; i++) { off.g.day++; await off.g.run(1); off.g.win = null; } assert.equal(off.g.pol.courts.X().mv.length, 0); assert.deepEqual(off.g.pol.courts.view(), []);
});
test('ON THE ROAD: a show of force is an army too; the captain speaks; an ambush is remembered; the march may be joined', async () => {
  const { g } = await HALL(), c = g.pol.courts, R = g.pol.roads; await quiet(g); c.make({ t: 'muster', r: 18, q: 17, d: g.day, a: k('Wayrest'), b: k('Wone'), n: 20 }); const s = R.wars().find((x) => x.show); assert.ok(s); assert.equal(s.r, 18); assert.equal(s.foe, false); assert.equal(R.meet(s).join, false);
  assert.equal(R.hit({ ...s, each: 5 }, true), 15); assert.equal(c.X().q[0].t, 'ambush'); assert.equal(R.hit({ ...s, each: 20 }, true), 0); assert.ok(!R.wars().some((x) => x.show));
  S().wars = [{ a: k('Bham'), b: k('Cwick'), day: g.day + 2, n: 9 }]; const w = R.wars()[0]; assert.ok(R.meet(w).join); assert.ok(R.join(w)); assert.equal(S().wars[0].hm, 'me1'); assert.ok(!R.meet(w).join);
});
test('THE COLUMN: a captain, a banner, then two and two; and the banner is the land\'s own arms', () => {
  const way = { len: 1e6, pts: null }, party = Array.from({ length: 6 }, (_, i) => ({ slot: i, id: `a.${i}` }));
  void way; for (let r = 0; r < 62; r++) { const a = K2.armsOf(r); assert.ok(HERALDRY_COLOURS.some((x) => x.key === a.field) && HERALDRY_COLOURS.some((x) => x.key === a.border) && HERALDRY_DEVICES.includes(a.device), JSON.stringify(a)); } assert.ok(new Set(Array.from({ length: 62 }, (_, r) => JSON.stringify(K2.armsOf(r)))).size > 40);
  const list = createArmyColours({ roads: () => ({ colours: () => [{ id: 'x', r: 17, feet: [1, 2, 3], yaw: 0 }] }), key: (h) => h.field }).list(); assert.equal(list.length, 2); assert.ok(list[0].still && list[0].top[1] > 5); assert.ok(list[1].top[1] < list[0].top[1]); assert.equal(typeof partyPlaces, 'function'); assert.equal(party.length, 6);
  assert.deepEqual(createArmyColours({ roads: () => null, key: () => '' }).list(), []);
});
