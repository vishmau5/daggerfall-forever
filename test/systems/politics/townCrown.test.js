// THE CROWNS AND THE GROWTH OF TOWNS (Daggerfall Ultimate): kings and their banners, casus belli, war score, peace, truces, aggressive
// expansion, subjects, trust and favours; the factions inside a town, spies among its recruits, and what each settlement knows.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../../../src/systems/politics/crownLaw.js';
import * as G from '../../../src/systems/politics/growthLaw.js';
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

test('KINGS: each province has its seat, the same king every time, and its neighbours over the border', async () => {
  const { g } = await HALL(), c = g.pol.crown;
  assert.equal(c.seat(17), k('Dtown')); assert.equal(c.seat(18), k('Wayrest')); assert.equal(c.seat(99), null);
  assert.match(c.king(17), /^(King|Queen) P\d+/); assert.equal(c.king(17), c.king(17)); assert.deepEqual(c.beside(17), [18]); assert.deepEqual(c.beside(5), [18]);
  const { g: h } = await HALL({ ruler: (r) => (r === 17 ? 'King Gothryd' : null) }); assert.equal(h.pol.crown.king(17), 'King Gothryd');
  let n = 0; for (let d = 0; d < 5000; d++) if (K.kingWarOf(17, [18, 19], d)) n++; assert.ok(n > 50 && n < 160, String(n)); assert.deepEqual(K.kingWarOf(17, [18], 77), K.kingWarOf(17, [18], 77));
});
test('BANNERS: the king calls, the player rides with him, wins the day, and is paid when the war is won', async () => {
  const { g } = await HALL(), c = g.pol.crown; await quiet(g);
  g.pol.force('kingwar'); await g.run(1); assert.match(g.win.lines[0], /calls the banners/); g.press(/Ride to war$/); const w = S().cr.kw[0]; assert.equal(w.side, 'a');
  assert.equal(c.cause(k('Wone')), 'king', 'the enemy crown\'s towns may be marched on'); assert.equal(c.cause(k('Bham')), 'none');
  g.day++; await g.run(1); const y = S().wars.find((x) => x.kw === w.id); assert.ok(y, 'a march within a day'); assert.equal(PLACES.find((p) => L.keyOf(p) === y.b).region, 18); assert.equal(y.hm, 'me1');
  g.at = PLACES.find((p) => L.keyOf(p) === y.b); g.day = y.day; await g.run(2); assert.ok(g.pol.battling, 'met on the field'); await g.winFight(); g.win = null; await g.run(1);
  assert.equal(w.ct, 1); assert.ok(w.n > 0); assert.ok(c.favors(c.kingP(17)) >= 12); assert.equal(g.rec(at(PLACES.find((p) => L.keyOf(p) === y.b).name)).own, k('Dtown'), 'what falls is the king\'s');
  w.ct = 2; w.n = 100; const had = g.gold; g.day++; await g.run(2); assert.equal(S().cr.kw.length, 0); assert.ok(g.gold > had + 500); assert.match(g.win.lines[0], /offered to you/); g.press(/Take it/); assert.equal(g.rec(g.at).l.me, 'me1'); assert.ok(Object.values(S().cr.kt)[0] > g.day);
});
test('BANNERS: soldiers sent go with his march; a lord who stays home is trusted less; asked but once', async () => {
  const { g } = await HALL(), c = g.pol.crown; await own(g, 'Aford'); await quiet(g); const t0 = c.trust(c.kingP(17));
  g.pol.force('kingwar'); await g.run(1); const men0 = L.menNow(at('Aford'), g.rec(at('Aford')), g.day); g.press(/send \d+ soldiers/); g.day++; await g.run(1);
  const y = S().wars.find((x) => x.kw); assert.ok(y.h.some((p) => p.k === k('Aford'))); assert.ok(L.menNow(at('Aford'), g.rec(at('Aford')), g.day) < men0); assert.ok(c.trust(c.kingP(17)) > t0);
  const { g: h } = await HALL(), e = h.pol.crown; await own(h, 'Aford'); await quiet(h); const t1 = e.trust(e.kingP(17)); h.pol.force('kingwar'); await h.run(1); h.press(/Not this time/); assert.ok(e.trust(e.kingP(17)) < t1); await h.run(3); assert.equal(h.win, null);
  h.pol.open(); CLEAN(e.view());
});
test('CASUS BELLI: robbery without one, and less anger, less fear with one', async () => {
  const { g, h } = await HALL(), c = g.pol.crown; await own(g, 'Aford'); await quiet(g);
  assert.equal(c.cause(k('Bham')), 'none'); S().cr.gr[k('Bham')] = g.day; assert.equal(c.cause(k('Bham')), 'defence'); S().court.claim[k('Bham')] = 1; assert.equal(c.cause(k('Bham')), 'claim'); S().cr.lost[k('Bham')] = 1; assert.equal(c.cause(k('Bham')), 'reconquest');
  S().rec[k('Cwick')] = { r: 0, own: k('Dtown'), od: g.day }; assert.equal(c.cause(k('Cwick')), 'free');
  for (const why of Object.keys(K.CAUSES)) assert.ok(K.fearOf(at('Dtown'), why) <= K.fearOf(at('Dtown'), 'none')); assert.ok(K.fearOf(at('Dtown'), 'none') > K.fearOf(at('Aford'), 'none'));
  g.at = at('Aford'); await g.run(1); h.act('town', /March on/); h.row(/Cwick/); assert.ok(h.sheet.lines.some((x) => /casus belli/.test(x)));
});
test('WAR SCORE AND PEACE: a war is with the town and the lord it serves; battles raise it, and it buys a peace and a truce', async () => {
  const { g, h } = await HALL(), c = g.pol.crown; await own(g, 'Aford'); await quiet(g);
  const top = c.root(k('Bham')); c.declare(k('Bham')); assert.ok(S().cr.dw[top]); assert.ok(c.atWar(top) && c.atWar(k('Bham'))); c.peacePage(top); const row = (re) => { h.sheet = null; c.peacePage(top); h.row(re); };
  g.pol.open(); row(/serves you/); assert.match(h.said, /laugh/); c.blow(k('Bham'), 60); const gold = g.gold; row(/They pay you/); assert.ok(g.gold > gold); assert.equal(S().cr.dw[top], undefined); assert.ok(c.truced(top) > g.day && c.truced(k('Bham')) > g.day); assert.ok(!c.atWar(top));
  assert.ok(c.warLines(k('Bham')).some((x) => /truce/i.test(x))); const t0 = c.trust(g.pol.crown.kingP(17)), before = c.fear(17); c.declare(k('Bham')); assert.equal(c.truced(k('Bham')), 0); assert.ok(c.fear(17) > before); assert.ok(g.said.concat(h.said).some((x) => /broken your truce/.test(x)) || S().news.some((x) => /broken your truce/.test(x.text)));
  c.blow(k('Bham'), 100); g.pol.open(); row(/is yours/); assert.equal(g.rec(at('Bham')).l.me, 'me1'); assert.equal(t0, c.trust(g.pol.crown.kingP(17)));
  c.declare(k('Cwick')); const cold = c.root(k('Cwick')); S().cr.dw[cold].l = g.day - K.WAR_COLD; c.day(g.day, [17]); assert.equal(S().cr.dw[cold], undefined, 'a war nobody fights ends');
});
test('WAR SCORE: a town stormed counts, frightens the neighbours, and lords think less of the conqueror', async () => {
  const { g } = await HALL(), c = g.pol.crown; await own(g, 'Aford'); await quiet(g); g.at = at('Bham'); await g.run(1); g.pol.crown.declare(k('Bham')); g.pol.force('attack', 80); await g.winFight(); g.press(/Rule it/); await g.run(1);
  const top = c.root(k('Bham')); assert.ok(S().cr.dw[top].n >= K.SCORE.won + K.SCORE.town); assert.ok(c.fear(17) > 0); S().cr.ae[17] = 60; assert.ok(c.feared(17)); for (let i = 0; i < 40; i++) c.day(++g.day, []); assert.ok(c.fear(17) < 50);
});
test('SUBJECTS: three ways to serve, what each gives, and one that rises', async () => {
  const { g, h } = await HALL(), c = g.pol.crown; await own(g, 'Dtown'); await quiet(g); S().ties[k('Bham')] = { a: 1, v: 1 }; g.pol.force('name', 40);
  assert.equal(c.kindOf(k('Bham')), 'vassal'); g.pol.open(); c.subjectPage(k('Bham')); h.row(/tributary/); assert.equal(c.kindOf(k('Bham')), 'tributary'); assert.equal(K.subjectOf(3).men, 0); assert.ok(K.subjectOf(2).men > 1 && K.subjectOf(3).gold > K.subjectOf(1).gold);
  S().cr.vd[k('Bham')] = g.day; c.subjectPage(k('Bham')); h.row(/Take it into/); assert.match(h.said, /has served you 0 days/); S().cr.vd[k('Bham')] = g.day - 60; S().rep[k('Bham')] = 100; S().court.op[L.lordOfTown(at('Bham'), g.rec(at('Bham')), g.day).p] = { n: 50 }; c.subjectPage(k('Bham')); h.row(/Take it into/); assert.equal(g.rec(at('Bham')).l.me, 'me1'); assert.equal(S().ties[k('Bham')], undefined);
  S().ties[k('Cwick')] = { a: 1, v: 1 }; S().rep[k('Cwick')] = -100; S().court.op[L.lordOfTown(at('Cwick'), null, g.day).p] = { n: -100 }; S().cr.ae[17] = 100; S().rec[k('Dtown')].s = 1; assert.ok(c.chafes(k('Cwick')) >= K.RISES_AT); for (let i = 0; i < 200 && S().ties[k('Cwick')]?.v; i++) c.day(++g.day, []); assert.ok(!S().ties[k('Cwick')]?.v); assert.equal(c.cause(k('Cwick')), 'reconquest');
  CLEAN(c.view());
});
test('TRUST AND FAVOURS: earned by kindness, spent for gold, men and a claim, lost by broken faith', async () => {
  const { g, h } = await HALL(), c = g.pol.crown; await own(g, 'Aford'); await quiet(g); const p = L.lordOfTown(at('Bham'), null, g.day).p, t0 = c.trust(p); assert.equal(t0, K.trustBorn(p));
  h.act('near', /Do them a kindness/, k('Bham')); assert.equal(c.favors(p), 8); assert.ok(c.trust(p) > t0); h.act('near', /Do them a kindness/, k('Bham')); assert.match(h.said, /tomorrow/);
  c.earn(p, 60); const gold = g.gold; h.act('near', /Call in favours/, k('Bham')); h.row(/Ask for \d+ gold/); assert.ok(g.gold > gold); assert.equal(c.favors(p), 68 - K.FAVOR.gold);
  S().ties[k('Bham')] = { a: 1 }; g.at = at('Bham'); await g.run(1); g.pol.force('enemy'); assert.ok(c.trust(p) < t0 - 20);
  c.earn(c.kingP(17), 100); c.favorPage(c.seat(17), 17); h.row(/rightful claim/); assert.equal(Object.keys(S().court.claim).length, 1);
});
test('FACTIONS: four in every town, moved by its laws, that help or hurt its lord', async () => {
  for (const p of PLACES) { const w = G.powersOf(p); assert.ok(Math.abs(Object.values(w).reduce((a, b) => a + b, 0) - 100) <= 2); }
  const easy = G.likesOf({ tax: 0, curfew: 0, arms: 0, levy: 0, vote: 1 }, 5), hard = G.likesOf({ tax: 2, curfew: 1, arms: 1, levy: 1, vote: 0 }, 50); for (const f of ['merchants', 'commons']) assert.ok(easy[f] >= G.GLAD && hard[f] <= G.ANGRY, `${f} ${easy[f]} ${hard[f]}`); assert.ok(hard.nobles < easy.nobles || hard.nobles > 25);
  const { g, h } = await HALL(), x = g.pol.growth; await own(g, 'Dtown'); await quiet(g); const was = x.mood(k('Dtown')).merchants; h.act('factions', /Grant them a favour/); assert.ok(x.mood(k('Dtown')).nobles > 0); const r = g.rec(at('Dtown')); r.fa = { merchants: 40 }; assert.ok(x.mood(k('Dtown')).merchants > was); assert.ok(x.gives(k('Dtown')).tax > 0);
  r.fa = { merchants: -50, nobles: -50 }; assert.ok(x.gives(k('Dtown')).tax < 0); let out = 0; r.g = 1000; for (let i = 0; i < 120; i++) { r.fa = { merchants: -50 }; r.w.tx = 50; r.s = 50; x.day(k('Dtown'), at('Dtown'), r, ++g.day); if (r.g < 1000) { out = 1; break; } } assert.equal(out, 1, 'angry merchants keep back the gold');
  r.fa = { merchants: 50 }; r.w.tx = 0; const gold = g.gold; h.act('factions', /Ask for gold/); assert.ok(g.gold > gold);
  g.at = at('Bham'); await g.run(1); g.pol.open(); const n = g.rep(at('Bham')); h.act('factions', /Win them over/); assert.ok(g.rep(at('Bham')) > n);
});
test('SPIES AMONG THE RECRUITS: a town so spoiled takes on nobody, the player\'s until the spies are found', async () => {
  const { g, h } = await HALL(); await own(g, 'Aford'); await quiet(g); const r = { r: 0, s: 1, nr: g.day + 30 }; L.dayOver(at('Bham'), r, g.day); assert.equal(r.s, 1); delete r.nr; L.dayOver(at('Bham'), r, g.day); assert.ok(r.s > 1);
  g.pol.open(); const { g: q } = { g }; q.pol.force('spoil'); S().rec[k('Aford')].s = 1; h.act('town', /Hire soldiers/); assert.match(h.said, /Nobody will take up arms/); h.act('army', /Hunt the spies/); assert.equal(S().rec[k('Aford')].nr, undefined); h.act('town', /Hire soldiers/); assert.ok(h.sheet);
  S().court.plots = [{ k: k('Bham'), p: L.lordOfTown(at('Bham'), null, g.day).p, kind: 'recruit', pr: 99 }]; for (let i = 0; i < 3; i++) { g.day++; await quiet(g); await g.run(1); } assert.ok(g.rec(at('Bham')).nr > g.day);
});
test('TECH: every village has its own tree; each step needs the last; what is learnt is felt and kept', async () => {
  for (const p of PLACES) { const a = G.techBorn(p, 1000); for (const b of Object.values(G.BRANCHES)) for (let i = 1; i < 4; i++) if (a[b[i]]) assert.ok(a[b[i - 1]], 'no gaps'); } const n = (p, d) => Object.keys(G.techBorn(p, d)).length; assert.ok(n(at('Dtown'), 0) > n(at('Aford'), 0) || n(at('Dtown'), 0) >= 4); assert.ok(n(at('Aford'), 3000) > n(at('Aford'), 0));
  const { g, h } = await HALL(), x = g.pol.growth; await own(g, 'Aford'); await quiet(g); const r = g.rec(at('Aford')); r.tc = {}; assert.equal(G.techState({}, 'steel'), 'shut'); assert.equal(x.edge(k('Aford'), false), 0); h.act('know', /Study Drill book/); assert.equal(r.tq.id, 'drillbook'); h.flat('know').forEach((b) => assert.ok(!(b.items ?? []).some((y) => /^Study /.test(y.label ?? '')), 'one at a time'));
  for (let i = 0; i < 5; i++) { g.day++; await quiet(g); await g.run(1); } assert.equal(r.tc.drillbook, 1); assert.equal(r.tq, undefined); assert.equal(x.edge(k('Aford'), false), 4); g.pol.force('tech'); assert.ok(x.edge(k('Aford'), false) >= 22 && x.does(k('Aford'), 'tax') > 0.2);
  restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(Object.keys(S().rec[k('Aford')].tc).length, 12);
});
test('SAVES: the crowns\' part is read back whole, and a broken one is mended; no page says anything raw', async () => {
  const { g, h } = await HALL(); await own(g, 'Aford'); g.pol.force('kingwar'); await g.run(1); g.press(/Ride to war$/); g.pol.crown.declare(k('Bham')); S().cr.ae[17] = 12; S().cr.bn = 5; const was = JSON.stringify(S().cr); restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.deepEqual(S().cr, JSON.parse(was));
  await g.run(1); for (const id of ['crown', 'know', 'factions', 'near', 'army', 'town', 'house', 'plots']) CLEAN(h.flat(id));
  assert.deepEqual(K.cleanCrown({ kw: [1, { id: 'x' }], dw: { a: 1, '1,1': { g: 2 } }, ae: { 17: 'x' }, tf: [1], truce: { '1,1': 'no' } }), K.freshCrown()); const r = G.cleanGrowth({ tc: [1], tq: { id: 'x', day: 1 }, fa: { nobles: 999, x: 1 }, nr: 'z' }); assert.deepEqual(r, { fa: { nobles: 50 } });
});

test('a crown cut off by water or filler faces the nearest crown, and both sides can march', async () => {
  const names = { 17: 'Daggerfall', 18: 'Wayrest', 5: 'Betony', 24: 'High Rock sea coast' };
  const land = [...PLACES, P('Coast', 302, 301, 2, 24)], g = game({ places: () => land, region: () => 5, here: () => PLACES[4], regionName: (r) => names[r] ?? '?' });
  await g.run(1);
  const c = g.pol.crown;
  assert.equal(c.seat(24), null); assert.ok(c.seat(5));
  assert.deepEqual(c.beside(5).filter((r) => c.seat(r)), [18], 'the nearest crown, not the filler beside it');
  assert.deepEqual(c.beside(17), [18], 'one with a neighbour keeps its own borders');
  const seen = new Set(), w = { id: '5-18@1000', a: 5, b: 18, d: 1000, n: 0, cb: 'border', nx: 1001 };
  assert.ok(c.begin(w));
  for (let i = 0; i < 60; i++) { g.day++; await g.run(1); for (const y of _politicsForTests().solo.wars) if (y.kw === w.id) seen.add(L.placeOfKey?.(y.b)?.region ?? land.find((p) => L.keyOf(p) === y.b)?.region); }
  assert.ok(seen.size >= 1, 'their towns were marched on');
});
