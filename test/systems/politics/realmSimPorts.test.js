// THE REALM SIMULATION, WIRED TO THE TOWNS (Daggerfall Ultimate): who sits where, what they think, what the player does, the save, and a day lived in pieces.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../../../src/systems/politics/townLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

const REGIONS = [17, 18, 20, 23, 1, 5], PLACES = [];
REGIONS.forEach((r, i) => { const x = 100 + (i % 3) * 14, y = 200 + Math.floor(i / 3) * 14; for (let n = 0; n < 16; n++) PLACES.push({ name: n === 0 ? `Land${r}` : `T${r}x${n}`, px: x + (n % 4) * 3, py: y + Math.floor(n / 4) * 3, type: n === 0 ? 0 : n < 5 ? 1 : 2, region: r }); });
const key = (n) => L.keyOf(PLACES.find((p) => p.name === n));
function game(over = {}, kept = { v: 1 }, more = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: kept });
  const g = { day: 150000, at: PLACES[0], gold: 1e6, said: [], win: null, roll: 0.5, who: 'me1', foes: [], sim: true, ...more };
  g.pol = createTownPolitics({
    solo: true, on: () => true, strife: () => true, realm: () => g.sim, slice: g.slice ? () => g.slice : undefined, winters: () => true, heirs: () => g.heirs ?? [], day: () => g.day, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: 105, py: 201 }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => g.win != null, region: () => 17,
    regionName: (r) => `Land${r}`, rulesRegion: () => false, ruler: (r) => (r === 17 ? 'King Gothryd' : null), who: () => g.who, name: () => 'Vishesh', level: () => 10, personality: () => 60, speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; },
    person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, stand: async (hit) => { const f = { ai: { get speed() { return 3; } }, entity: { maxHealth: 40, health: 40 }, hit, ally: !!hit.spawn.allied }; g.foes.push(f); return f; }, inPool: () => true, remove() {}, dead: () => false, roll: () => g.roll, ...over });
  g.s = () => _politicsForTests().solo; g.live = (n) => { for (let i = 0; i < n; i++) { g.day++; g.pol.frame(0.5); g.win = null; } };
  g.pol.frame(0.5); g.win = null;
  return g;
}

test('WHO SITS WHERE: every land of the bay has its lords, the towns are ruled by the same people, and the game\'s own rulers keep their names', () => {
  const g = game(), s = g.pol.realm.state; assert.ok(s); g.live(3);
  assert.equal(Object.values(s.titles).filter((x) => x.tier === 'duchy').length, 6);
  const c = s.titles[`c.${key('T18x3')}`], l = L.lordOfTown(PLACES.find((p) => p.name === 'T18x3'), null, g.day);
  assert.equal(s.chars[c.holder].seed, l.p); assert.equal(g.pol.crown.kingP(18), s.chars[s.titles['d.18'].holder].seed);
  assert.equal(s.chars[s.titles['d.17'].holder].name, 'King Gothryd');
  g.sim = false; assert.equal(L.lordOfTown(PLACES.find((p) => p.name === 'T18x3'), null, g.day).p, L.bornLord(L.seedOf(PLACES.find((p) => p.name === 'T18x3')), L.termOf(L.seedOf(PLACES.find((p) => p.name === 'T18x3')), g.day)), 'off: as the towns were before');
});
test('YEARS: seats and lords never fall out of step, the lords change when they die, and nothing throws', () => {
  const bad = [], err = console.error; console.error = (...a) => bad.push(a.map(String).join(' '));
  const g = game(); g.live(720); console.error = err; const s = g.pol.realm.state; assert.deepEqual(bad, []);
  let n = 0; for (const t of Object.values(s.titles)) { if (t.tier !== 'county') continue; const p = PLACES.find((x) => L.keyOf(x) === t.place), l = L.lordOfTown(p, g.s().rec[t.place], g.day); if (l.me || l.ch) continue; n++; assert.equal(s.chars[t.holder]?.seed, l.p, t.id); }
  assert.ok(n > 25, `${n} of ${Object.values(s.titles).filter((t) => t.tier === 'county').length}: ${Object.values(g.s().rec).filter((r) => r.l?.ch).length} outlaws, ${Object.values(g.s().rec).filter((r) => r.ws).length} ruined`); assert.equal(s.day, g.day); assert.ok(s.wars.length <= 12);
});
test('WHAT YOU DO IS REMEMBERED: work for a land warms its lords, a crime cools them, a great service is a favour owed', () => {
  const g = game(); g.live(2); const r = g.pol.realm, king = g.pol.crown.kingP(18), was = r.recall(king);
  g.pol.repute({ region: 18, type: 7 }, 10); assert.ok(r.recall(king) > was); assert.ok(g.s().court.hooks[king]);
  const high = r.recall(king); g.pol.crimeHeard(18, -10); assert.ok(r.recall(king) < high);
  const lord = L.lordOfTown(PLACES[0], null, g.day).p, a = r.recall(lord); g.pol.talked(1); g.pol.talked(1); assert.equal(r.recall(lord), a + 2, 'once a day');
  g.pol.repute({ region: -1, type: 2 }, 5); g.pol.repute(undefined, 5);
});
test('A SEAT TAKEN BY THE PLAYER is the player\'s in the tree, and the one put out of it remembers', () => {
  const g = game(); g.live(2); const k = key('T17x2'), s = g.pol.realm.state, was = s.titles[`c.${k}`].holder;
  g.s().rec[k] = { r: 1, l: { me: 'me1', name: 'Vishesh' }, w: { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 0 }, g: 500, s: 40 }; g.live(2);
  assert.equal(g.pol.realm.state.titles[`c.${k}`].holder, 'P:me1'); if (s.chars[was]) assert.ok(g.pol.realm.recall(s.chars[was].seed) < 0);
});
test('THE SAVE: the whole realm comes back as it was; a save from before it starts one; a broken one is not believed', () => {
  const g = game(); g.live(40); g.pol.repute({ region: 18, type: 7 }, 9); const day = g.day, rec = JSON.parse(JSON.stringify(modSaveRecords()[POLITICS_VENDOR])), a = JSON.stringify(g.pol.realm.state);
  const h = game({}, rec, { day }); assert.deepEqual(JSON.parse(JSON.stringify(h.pol.realm.state)), JSON.parse(a));
  const i = game({}, { v: 1, solo: { ...rec.solo, sim: { v: 1, junk: 3 } } }, { day }); assert.ok(Object.keys(i.pol.realm.state.titles).length > 30);
  const size = JSON.stringify(rec.solo.sim).length; assert.ok(size < 200000, `${size}`);
});
test('A DAY IN PIECES is the same day: lived a little of each frame, or all at once', () => {
  const a = game(); a.live(25); modSaveRecords(); const one = JSON.stringify(a.s());
  const b = game({}, { v: 1 }, { slice: 0.0001 }); for (let n = 0; n < 9; n++) b.pol.frame(0.016); for (let i = 0; i < 25; i++) { b.day++; b.pol.frame(0.5); for (let n = 0; n < 3000; n++) b.pol.frame(0.016); b.win = null; } modSaveRecords();
  const two = JSON.parse(JSON.stringify(b.s())), first = JSON.parse(one); for (const k of Object.keys(first)) assert.deepEqual(two[k], first[k], k);
});
test('THE NOBLES\' PAGE: a tree, a person, what they think; and the console\'s hand', () => {
  const g = game(); g.live(30); const v = g.pol.realm.view(null), rows = v.blocks[0].items[1].items; assert.ok(rows.length > 5); assert.ok(v.picked);
  for (const r of rows) { const w = g.pol.realm.view(r.key); assert.equal(w.picked, r.key); assert.ok(!/undefined|NaN|\{|null/.test(JSON.stringify(w.blocks.map((b) => b.items)).replace(/[{}]/g, (c) => (c === '{' ? '<' : '>')).replace(/<"/g, '').replace(/null/g, '')), r.name); }
  assert.match(g.pol.force('nobles', []), /nobles, \d+ titles/); assert.match(g.pol.force('nobles', ['who', 'gothryd']), /King Gothryd/); assert.match(g.pol.force('nobles', ['months', '2']), /2 months/);
});
test('THE HEIR: what was thought of the last is half remembered of the next', () => {
  const g = game(); g.live(2); g.pol.repute({ region: 18, type: 7 }, 12); const k = g.pol.crown.kingP(18), n = g.pol.realm.recall(k); g.who = 'me2'; g.pol.realm.follow('me1'); assert.ok(Math.abs(g.pol.realm.recall(k) - n / 2) <= 1);
});
test('WARS NEED A RIGHT: a crown with no claim only insults, a war sworn in the game is one war in both, and a truce holds after it', () => {
  const g = game(); g.live(2); const r = g.pol.realm, s = r.state; for (const t of Object.values(s.titles)) t.claims = [];
  assert.equal(r.mayMarch(18, 17), false); s.titles['d.17'].claims.push({ by: s.titles['d.18'].holder, kind: 'made', since: 0 }); assert.equal(r.mayMarch(18, 17), true);
  r.warBegan(18, 17, 'claim'); r.warBegan(17, 18, 'claim'); assert.equal(r.state.wars.length, 1); r.warOver(18, 17, 'a'); assert.equal(r.state.wars.length, 0);
  assert.equal(r.mayMarch(18, 17), false); assert.equal(r.mayMarch(17, 18, true), false); assert.equal(s.chars[s.titles['d.17'].holder].name, 'King Gothryd', 'the story\'s own king keeps his seat'); assert.equal(s.titles['d.17'].claims.length, 0);
});
test('LORDS STAY: a known lord nobody stands against keeps the seat past the vote; stood against, the town votes', () => {
  const g = game(); g.live(2); const p = PLACES.find((x) => x.name === 'T18x2'), was = L.lordOfTown(p, null, g.day).p, rec = { r: 1 };
  for (let i = 0; i < 70; i++) assert.equal(L.holdElection(p, rec, g.day + i), null); assert.equal(L.lordOfTown(p, rec, g.day).p, was);
});
test('A FAMILY NAME goes down to the children, in the tree and wherever the towns speak of them; no child is voted in over a grown one', () => {
  const g = game({ person: (s) => `P${s} House${s}` }); g.live(2); const s = g.pol.realm.state, kid = Object.values(s.chars).find((x) => x.house != null), v = JSON.stringify(g.pol.realm.view(`sm${kid.id}`)); assert.ok(v.includes(`P${kid.seed} House${kid.house}`));
  const back = game({ person: (x) => `P${x} House${x}` }, JSON.parse(JSON.stringify(modSaveRecords()[POLITICS_VENDOR])), { day: g.day }); assert.equal(back.pol.realm.state.chars[kid.id].house, kid.house);
});
test('WHAT COMES BACK is said in whole sentences: a murder, a plot, a child king, a rising that marches, a war and its end', () => {
  const g = game(); g.live(3); const r = g.pol.realm, s = r.state, d = g.day, c = s.chars[s.titles['d.17'].holder], v = s.chars[s.titles[`c.${key('T17x3')}`].holder], bad = [], err = console.error; console.error = (...a) => bad.push(a); g.s().news = []; g.said = [];
  const a = { day: d, region: 17 }, L_ = { lead: v.seed, leadAt: key('T17x3'), liege: c.seed, liegeName: c.name, seat: key('Land17') };
  const wars = g.s().wars.length;
  for (const e of [{ t: 'murder', on: v.seed, by: c.seed, byName: c.name }, { t: 'murder', on: v.seed }, { t: 'plotFound', kind: 'hook', on: v.seed, by: c.seed, byName: c.name }, { t: 'succession', tier: 'county', k: key('T17x3'), was: v.seed, heir: 99, cause: 'murder' }, { t: 'succession', tier: 'duchy', k: key('Land17'), was: c.seed, wasName: c.name, heir: 99, cause: 'age', green: true },
    { t: 'duesCut', liege: c.seed, liegeName: c.name }, { t: 'rising', aim: 'claim', n: 3, ...L_ }, { t: 'rising', aim: 'free', n: 3, ...L_ }, { t: 'risingOver', aim: 'claim', won: true, ...L_ }, { t: 'risingOver', aim: 'free', won: true, ...L_ }, { t: 'risingOver', aim: 'free', won: false, ...L_ },
    { t: 'warSettled', a: 17, b: 18, cause: 'dejure', won: 'a' }, { t: 'warSettled', a: 17, b: 18, cause: 'free', won: 'a' }, { t: 'warSettled', a: 17, b: 18, cause: 'claim', won: 'a' }, { t: 'warSettled', a: 18, b: 17, cause: 'claim', won: 'a', paid: true }, { t: 'war', a: 17, b: 18, cause: 'claim', near: true }, { t: 'war', a: 1, b: 5, cause: 'claim', near: false }, { t: 'holder', k: key('T17x3'), p: 99 }, { t: 'plotPlayer', by: v.seed, k: key('T17x3'), who: 'P:me1' }]) r.hear({ ...a, ...e });
  console.error = err; assert.deepEqual(bad, []); const all = g.s().news.map((x) => x.text); assert.ok(all.length >= 14, `${all.length}`); for (const x of all) assert.ok(!/undefined|NaN|[{}]|null|\?/.test(x), x);
  assert.equal(g.s().cr.kw.length, 1); assert.ok(g.s().wars.length > wars, 'the risen march on the seat'); if (process.env.SHOW) console.log(all.join('\n'));
});
