// @ts-check
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from '../../../src/systems/politics/annalsLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import * as G from '../../../src/systems/politics/sagaLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

const NAMES = ['Daggerfall', 'Sentinel', 'Glenpoint', 'Betony', 'Shalgora'];
const PLACES = NAMES.flatMap((n, r) => Array.from({ length: 24 }, (_, i) => ({ name: i ? `${n} ${i}` : n, region: r, px: 100 + r * 9 + (i % 6), py: 100 + Math.floor(i / 6) * 2, type: i ? (i % 5 === 0 ? 1 : 2) : 0 })));
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };
function game(over = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, at: PLACES[1], gold: 100000, food: 0, said: [], win: null, foes: [], n: 0 };
  g.pol = createTownPolitics({ solo: true, story: () => true, sagas: () => true, date: (d) => ({ year: 405 + Math.floor((d - 1000) / 360) }), food: { count: () => g.food, take: (n) => { const k = Math.min(n, g.food); g.food -= k; return k; } },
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

const cast = (g) => g.S().sg.c, kinds = (g) => g.S().an.ev.map((e) => e.t);
const chain = (g, t) => { const ev = g.S().an.ev, out = []; for (let e = ev.findLast((x) => x.t === t); e; e = ev.find((x) => x.id === e.c)) out.unshift(e.t); return out; };
const days = async (g, n, by = 1) => { for (let i = 0; i < n; i += by) { g.day += by; await g.run(0.5); } };
const RES = { name: 'Old Tam Bell', home: 'h3', kin: { name: 'Mira Bell', female: true } };

test('THE SAGAS, a killing: the daughter swears, trains and finds you; she may be paid', async () => {
  const g = game({ danger: () => true }); await g.run(1); g.pol.folkSlain(true, RES);
  const f = cast(g)[0]; assert.equal(f.a, 'avenger'); assert.equal(f.n, 'Mira Bell'); assert.ok(['daughter', 'sister'].includes(f.rel)); assert.equal(f.of, RES.name);
  await days(g, 24); assert.equal(f.st, 2); assert.ok(g.said.some((s) => /Mira Bell of .* sworn to kill you/.test(s))); assert.equal(g.pol.sagas.lives()[0].meta, 'is looking for you');
  g.win = null; g.pol.sagas.face(); assert.match(g.win.lines[0], /Mira Bell steps out/); const gold = g.gold; g.press(/Pay for/); assert.ok(g.gold < gold); assert.equal(cast(g).length, 0);
  assert.deepEqual(chain(g, 'sgpaid'), ['sgkill', 'sgoath', 'sgtrain', 'sgpaid']);
  assert.match(g.pol.memory(5, 'h3') ?? '', /Old Tam Bell/, 'the house never forgets'); let n = 0; for (let i = 0; i < 100; i++) if (g.pol.memory(i * 7919, 'other')) n++; assert.ok(n > 15 && n < 75, String(n));
});
test('THE SAGAS, the fight: she is named, may be spared and then owes you, or gets away from you and comes back stronger', async () => {
  const g = game(); await g.run(1); g.pol.folkSlain(true, RES); const f = cast(g)[0]; f.st = 2; f.at = g.day; f.p = 1;
  g.win = null; await g.run(8); assert.match(g.win.lines[0], /steps out/); g.press(/Then draw/); await g.run(1); assert.equal(g.foes.length, 1); assert.equal(g.foes[0].entity.displayNameOverride, 'Mira Bell'); assert.ok(g.pol.sagas.fighting);
  g.foes[0].entity.health = 8; g.win = null; await g.run(1); g.press(/Let Mira Bell live/); assert.equal(g.foes.length, 0); assert.equal(g.pol.sagas.fighting, false); assert.equal(chain(g, 'sgspared').at(-1), 'sgspared'); assert.equal(cast(g).filter((x) => x.a === 'avenger').length, 0);
  const h = game(); await h.run(1); h.pol.folkSlain(true, RES); const q = cast(h)[0]; q.st = 2; q.at = h.day; h.win = null; await h.run(8); h.press(/Then draw/); await h.run(1); h.foes[0].ai.feet = [200, 0, 0]; await h.run(1); assert.equal(h.pol.sagas.fighting, false); assert.equal(q.tr, 1); assert.ok(q.at > h.day); assert.equal(h.foes.length, 0);
  const k = game({ roll: () => 0.2 }); await k.run(1); k.pol.folkSlain(true, RES); const z = cast(k)[0]; z.st = 2; z.at = k.day; k.win = null; await k.run(8); k.press(/Then draw/); await k.run(1); k.foes[0].entity.health = 0; await k.run(1); assert.ok(kinds(k).includes('sgslain')); const sib = cast(k).find((x) => x.a === 'avenger'); assert.ok(sib && sib.of === 'Mira Bell' && / Bell$/.test(sib.n), 'another of the house may take it up');
});
test('THE SAGAS, no town forgets what was done for it: thanks, a purse, and a friend for the next fight', async () => {
  const g = game(); await g.run(1); g.pol.annals.hunger(g.k(), g.day); g.win = null; g.pol.open(); g.press(/Send for grain/); assert.ok(cast(g).some((f) => f.a === 'grateful'));
  const gold = g.gold; for (let i = 0; i < 12 && !kinds(g).includes('sgthanks'); i++) { g.win = null; g.day++; await g.run(8); } assert.ok(g.gold > gold); assert.match(g.win?.lines[0] ?? '', /purse/); assert.ok(cast(g).some((f) => f.a === 'friend')); assert.deepEqual(chain(g, 'sgthanks').slice(-3), ['hunger', 'fed', 'sgthanks']);
  const said = []; for (let i = 0; i < 40; i++) { const w = g.pol.memory(i * 104729, null); if (w) said.push(w); } assert.ok(said.length && said.every((s) => !/\{/.test(s)), said.join());
});
test('THE SAGAS of others: a sacked town raises outlaws and heroes, a fallen lord comes back with soldiers, and each step knows the last', async () => {
  const seen = new Set(); let long = 0;
  for (let s = 0; s < 14; s++) {
    const g = game({ danger: () => true }); g.day = 1000 + s * 37; await g.run(1); for (const i of [1, 5, 7, 9, 12]) { const p = PLACES[i]; g.pol.annals.write('sack', { town: p.name, who: 'Orcs', by: 'a camp', n: 9 }, { k: L.keyOf(p) }); }
    g.pol.annals.seize(L.keyOf(PLACES[14]), g.day); g.pol.annals.write('fell', { town: PLACES[10].name, was: 'Lord Osric Vane', by: 'x', now: 'y' }, { k: L.keyOf(PLACES[10]) }); g.S().rec[L.keyOf(PLACES[10])] = { s: 4, l: { p: 5 }, own: L.keyOf(PLACES[20]), od: g.day, r: 1 };
    await days(g, 60, 2); const ev = g.S().an.ev; for (const e of ev) { seen.add(e.t); let n = 0; for (let x = e; x; x = ev.find((y) => y.id === x.c)) n++; long = Math.max(long, n); assert.ok(!/\{|undefined/.test(A.textOf(e) + A.titleOf(e)), A.textOf(e)); } assert.ok(cast(g).length <= G.CAST_MOST);
  }
  for (const k of ['sgroad', 'chief', 'sgband', 'sgexile', 'sgclaim']) assert.ok(seen.has(k), `${k} in ${[...seen]}`); assert.ok(seen.has('sgfree') || seen.has('sgfell')); assert.ok(long >= 4, `a chain of ${long}`);
});
test('THE SAGAS: kept with the character, junk thrown out, off with its setting, and a year of it stays small', async () => {
  const g = game({ danger: () => true }); await g.run(1); g.pol.folkSlain(true, RES); const sg = g.S().sg, save = JSON.parse(JSON.stringify(modSaveRecords())); restoreModSaveRecords(save); assert.deepEqual(g.S().sg, sg);
  assert.deepEqual(G.cleanSaga({ c: [{ a: 'x' }, 3, { id: 1, a: 'hero', at: 1, p: 1, r: 1, k: '1,1', evil: 1 }], m: [{ t: 'nope' }, { t: 'fed', k: '1,1', d: 2 }], i: 4 }), { c: [{ id: 1, a: 'hero', st: 0, at: 1, p: 1, r: 1, k: '1,1', d: 1 }], m: [{ t: 'fed', k: '1,1', d: 2 }], i: 4 });
  await days(g, 360, 6); assert.ok(cast(g).length <= G.CAST_MOST); assert.ok(JSON.stringify(g.S().sg).length < 9000);
  const h = game({ sagas: () => false }); await h.run(1); h.pol.folkSlain(true, RES); assert.equal(cast(h).length, 0); assert.equal(h.pol.memory(1, 'h3'), null);
});
