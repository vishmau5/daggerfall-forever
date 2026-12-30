// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../../../src/systems/politics/annalsLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import { cleanTown } from '../../../src/systems/politics/villageLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

const NAMES = ['Daggerfall', 'Sentinel', 'Glenpoint', 'Betony', 'Shalgora'];
const PLACES = NAMES.flatMap((n, r) => Array.from({ length: 24 }, (_, i) => ({ name: i ? `${n} ${i}` : n, region: r, px: 100 + r * 9 + (i % 6), py: 100 + Math.floor(i / 6) * 2, type: i ? (i % 5 === 0 ? 1 : 2) : 0 })));
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
function game(over = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, at: PLACES[1], gold: 100000, food: 0, said: [], win: null, foes: [], n: 0 };
  g.pol = createTownPolitics({ solo: true, story: () => true, date: (d) => ({ year: 405 + Math.floor((d - 1000) / 360) }), food: { count: () => g.food, take: (n) => { const k = Math.min(n, g.food); g.food -= k; return k; } },
    on: () => true, day: () => g.day, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: g.at.px, py: g.at.py }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => !!g.win, region: () => g.at.region,
    regionName: (r) => NAMES[r] ?? '?', rulesRegion: () => false, who: () => 'me1', name: () => 'Vishesh', level: () => 10, personality: () => 60, speech: () => 40, pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; },
    say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; }, person: (s) => `Per${s % 997} Son${s % 991}`, drawn: () => false, danger: () => false, crime: () => 0, offence: () => {}, disgrace: () => {},
    stand: async (hit) => { const f = { ai: {}, entity: { maxHealth: 40, health: 40 }, hit, ally: !!hit.spawn.allied }; g.foes.push(f); return f; }, inPool: (f) => g.foes.includes(f), remove: (f) => { g.foes = g.foes.filter((x) => x !== f); }, dead: () => false, roll: () => 0.1, ...over });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); await flush(); } };
  g.press = (re) => { const w = g.win, x = w.options.find((y) => re.test(y.label)); assert.ok(x, `${re} in ${w.options.map((y) => y.label)}`); x.action(); if (g.win === w) g.win = null; };
  g.S = () => _politicsForTests().solo; g.k = () => L.keyOf(g.at); g.rec = () => g.S().rec[g.k()];
  g.winFight = async () => { for (let i = 0; i < 60 && g.pol.battling; i++) { await g.run(3); for (const f of g.foes) if (!f.ally) f.dead = true; } };
  return g;
}
const TOWNS = (r) => PLACES.filter((p) => p.region === r).map((p) => ({ k: L.keyOf(p), name: p.name, type: p.type }));
const past = (seed, r = 2, lands = [0, 1, 3, 4]) => A.pastOf({ seed, region: r, name: NAMES[r], year: 405, lands: lands.filter((q) => q !== r).map((q) => ({ r: q, name: NAMES[q] })), towns: TOWNS(r), seatName: NAMES[r], person: (s) => `P${s}`, ruler: r ? null : 'King Gothryd' });

test('THE ANNALS, the past: a hundred years, in order, each thing after what led to it, the same every time and another in another game', () => {
  let chained = 0, all = 0, feuds = 0;
  for (let s = 1; s <= 60; s++) {
    const p = past(s), by = new Map(p.events.map((e) => [e.id, e])); feuds += p.feuds.length;
    assert.deepEqual(p, past(s)); assert.ok(p.events.length >= 8 && p.events.length <= 60, String(p.events.length));
    p.events.forEach((e, i) => { all++; assert.ok(e.y >= 305 && e.y < 405, `${e.t} ${e.y}`); assert.ok(!i || p.events[i - 1].y <= e.y); if (e.c) { chained++; assert.ok(by.get(e.c).y <= e.y, `${e.t} before its cause`); }
      for (const s_ of [A.titleOf(e), A.textOf(e)]) assert.ok(!/\{|undefined|null/.test(s_), s_); });
  }
  assert.ok(chained > all * 0.4 && feuds > 60, `${chained}/${all} ${feuds}`); assert.notDeepEqual(past(1).events, past(2).events);
  const w = (r, q) => past(9, r).events.filter((e) => e.t === 'pwar' && [e.x.a, e.x.b].includes(NAMES[q])).map((e) => [e.y, e.x.why, e.x.won]);
  for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) if (r !== q) assert.deepEqual(w(r, q), w(q, r), 'both lands tell one war');
  const d = past(4, 0).events; assert.ok(d.some((e) => e.t === 'betony' && e.y === 403)); assert.equal(d.filter((e) => e.t === 'crown').at(-1).x.king, 'King Gothryd'); assert.equal(d.filter((e) => e.t === 'crown').at(-2).x.king, 'King Lysandus');
});
test('THE ANNALS, a famine: the people dwindle, prices rise, and food or gold ends it', async () => {
  const g = game(); await g.run(1); const k = g.k(), folk = L.folkNow(g.at, null);
  g.pol.annals.hunger(k, g.day); const p0 = g.pol.prices(); assert.equal(g.rec().ws.s, 'hunger'); assert.ok(p0 > 1.2);
  g.day += 9; await g.run(1); assert.ok(L.folkNow(g.at, g.rec()) < folk * 0.95); assert.ok(g.pol.streetShare(k) < 1);
  g.food = 2; const want = g.rec().ws.n; g.win = null; g.pol.open(); g.press(/^\d - Give 2 food/); assert.equal(g.rec().ws.n, want - 2); assert.equal(g.food, 0);
  g.pol.open(); const gold = g.gold; g.press(/Send for grain/); assert.equal(gold - g.gold, (want - 2) * A.GRAIN_PRICE); assert.equal(g.rec()?.ws, undefined); assert.ok(g.S().rep[k] > 15);
  const ev = g.S().an.ev, fed = ev.find((e) => e.t === 'fed'); assert.equal(fed.c, ev.find((e) => e.t === 'hunger').id, 'it knows what it ended');
});
test('THE ANNALS, outlaws: their chief is the lord until driven out, and the town may be given back', async () => {
  const g = game(); await g.run(1); const k = g.k();
  g.pol.annals.seize(k, g.day); assert.match(g.pol.card(g.at.px, g.at.py).join(), /outlaw chief/); assert.equal(g.pol.crown.cause(k), 'free');
  g.win = null; g.pol.open(); g.press(/Attack/); assert.match(g.win.lines.join(), /outlaws hold/); g.press(/alone/); await g.winFight(); assert.match(g.win.lines.join(), /is dead and the outlaws/);
  g.press(/Give .* back/); assert.equal(g.rec()?.l, undefined); assert.equal(g.rec()?.ws, undefined); assert.ok(g.S().rep[k] >= 30); assert.equal(g.S().an.ev.at(-1).t, 'freed');
  const h = game(); await h.run(1); h.pol.annals.seize(h.k(), h.day); h.at = PLACES[60]; for (let i = 0; i < 12; i++) { h.day += 6; await h.run(1); } assert.notEqual(h.S().rec[L.keyOf(PLACES[1])]?.l?.ch, 1, 'they do not rule for ever');
});
test('THE ANNALS, an empty town: nobody in it, no growth, until settlers come or are paid for', async () => {
  const g = game(); await g.run(1); const k = g.k(); g.pol.annals.leave(k, g.day); g.day += 5; await g.run(1);
  assert.equal(L.folkNow(g.at, g.rec()), 0); assert.equal(g.pol.streetShare(k), 0.05); assert.match(g.pol.annals.line(k), /abandoned/);
  g.win = null; g.pol.open(); g.press(/Bring settlers/); assert.equal(g.rec().l.me, 'me1'); assert.ok(L.folkNow(g.at, g.rec()) > 5);
  const h = game(); await h.run(1); h.pol.annals.leave(h.k(), h.day); for (let i = 0; i < 4; i++) { h.day += 25; await h.run(1); } assert.notEqual(h.rec()?.ws?.s, 'empty', 'settled by itself');
});
test('THE ANNALS, a throne: empty for a month, its seat fair game, then another king', async () => {
  const g = game(); g.at = PLACES[48]; await g.run(1); const seat = g.pol.crown.seat(2), was = g.pol.crown.king(2);
  g.pol.annals.heir(seat); g.pol.annals.kingDies(2, was, 'a fever', g.day); assert.ok(g.pol.annals.throne(2)); assert.equal(g.pol.crown.cause(seat), 'claim'); assert.match(g.pol.annals.line(seat), /throne/);
  g.day += A.THRONE_DAYS + 1; await g.run(1); assert.equal(g.pol.annals.throne(2), null); assert.notEqual(g.pol.crown.king(2), was);
  const e = g.S().an.ev.find((x) => ['crowned', 'usurped'].includes(x.t)); assert.equal(g.S().an.ev.find((x) => x.id === e.c).t, 'kingdead');
});
test('THE ANNALS, two years of the world: things happen everywhere, little is kept, it survives a save, and every page reads', async () => {
  const g = game(); await g.run(1); for (let i = 0; i < 72; i++) { g.day += 10; g.win = null; await g.run(0.5); }
  const an = g.S().an, kinds = new Set(an.ev.map((e) => e.t)); assert.ok(an.ev.length > 60 && an.ev.length <= A.EVENTS_MOST, String(an.ev.length)); for (const t of ['hunger', 'fell', 'chief']) assert.ok(kinds.has(t), `${t} in ${[...kinds]}`);
  assert.ok(Object.values(g.S().rec).filter((r) => r.ws).length < PLACES.length * 0.35, 'most of the world still stands');
  assert.ok(new Set(an.ev.map((e) => e.r)).size >= 4, 'far lands too'); assert.ok(JSON.stringify(g.S()).length < 90000, String(JSON.stringify(g.S()).length));
  const save = JSON.parse(JSON.stringify(modSaveRecords())); restoreModSaveRecords(save); assert.deepEqual(g.S().an, an);
  const read = (bs) => bs.forEach((b) => { if (b.items && ['group', 'stick'].includes(b.type)) read(b.items); for (const l of b.lines ?? []) assert.ok(l && !/undefined|\{\w+\}|NaN/.test(l), l); for (const x of b.items ?? []) for (const v of [x.name, x.meta, x.label]) if (v !== undefined) assert.ok(!/undefined|\{\w+\}|NaN/.test(String(v)), String(v)); });
  for (let i = 0; i < 5; i++) { const v = g.pol.annals.view(g.k(), null); v[0].items[i].act(); const w = g.pol.annals.view(g.k(), null); assert.ok(w.length > 1); read(w); }
  let told = 0; for (let i = 0; i < 20; i++) if (g.pol.rumor({})) told++; assert.ok(told > 0); assert.equal(g.pol.rumor({ numAnswersGivenTellMeAboutOrRumors: 1 }), null);
});
test('THE ANNALS: junk in a save is thrown out, and with the setting off nothing happens', async () => {
  assert.equal(cleanTown({ ws: { s: 'boom', d: 1 } }).ws, undefined); assert.deepEqual(cleanTown({ ws: { s: 'hunger', d: 1, n: 3, z: 1 } }).ws, { s: 'hunger', d: 1, n: 3 });
  assert.deepEqual(A.cleanAnnals({ ev: [1, { id: 'a', t: 'nope', d: 1 }, { id: 'b', t: 'fed', d: 1, x: { town: 'A' } }], th: { x: 1 } }), { ev: [{ id: 'b', d: 1, t: 'fed', x: { town: 'A' } }], th: {}, sd: 0 });
  const g = game({ story: () => false }); await g.run(1); for (let i = 0; i < 20; i++) { g.day += 10; await g.run(0.5); } assert.equal(g.S().an.ev.length, 0); assert.ok(!Object.values(g.S().rec).some((r) => r.ws));
});
