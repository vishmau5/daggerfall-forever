// THE AGES AND THE LAND (Daggerfall Ultimate): a past lived through before the game, the same for one number, whole in every link; and ground that is of the maps.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../../../src/systems/politics/agesLaw.js';
import * as D from '../../../src/systems/politics/landLaw.js';
import * as A from '../../../src/systems/politics/annalsLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

const LANDS = [...Array(30).keys()].map((r) => ({ r, name: `Land${r}`, beside: [r - 1, r + 1, r - 6, r + 6].filter((x) => x >= 0 && x < 30), towns: [0, 1, 2].map((i) => ({ k: `${r},${i}`, name: `Town${r}.${i}`, type: i })), wilds: [{ k: `${r},9`, name: `Ruin${r}` }], rain: 200 + r * 40, ore: 0.5 + (r % 3) * 0.3 }));
const make = (settings = {}, seed = 7) => G.agesOf({ seed, settings, lands: LANDS, person: (n) => `Per${n % 99991} Son${n % 97}` });
test('AGES: one number makes one past; another, another; the settings are obeyed', () => {
  assert.deepEqual(make(), make()); assert.notDeepEqual(make().events, make({}, 8).events); assert.notDeepEqual(make().events, make({ seed: 99 }).events);
  assert.equal(make({ years: 0 }).from, G.AGES_END - 150); assert.ok(make({ years: 3 }).events.length > make({ years: 1 }).events.length * 1.5);
  const n = (s, k) => [1, 2, 3, 4].reduce((a, seed) => a + make(s, seed)[k].length, 0); assert.ok(n({ works: 2 }, 'works') > n({ works: 0 }, 'works') && n({ beasts: 2 }, 'beasts') > n({ beasts: 0 }, 'beasts') && n({ gods: 2 }, 'gods') > n({ gods: 0 }, 'gods')); const war = (w) => [1, 2, 3].reduce((a, s) => a + make({ war: w }, s).events.filter((e) => e.t === 'awar').length, 0); assert.ok(war(2) > war(0));
  assert.deepEqual(G.cleanSettings({ years: 9, war: -1, seed: 5, x: 1 }), { years: 3, war: 0, beasts: 1, gods: 1, works: 1, seed: 5 });
});
test('AGES: every event is told whole, comes after what it came of, and every people ends', () => {
  for (const seed of [1, 2, 3]) { const g = make({ years: 2 }, seed), by = new Map(g.events.map((e) => [e.id, e])); assert.ok(g.events.length > 200);
    for (const e of g.events) { assert.ok(!/undefined|NaN|\{\w+\}/.test(A.textOf(e) + A.titleOf(e)), A.textOf(e)); assert.ok(e.y <= G.AGES_END); if (e.c) { assert.ok(by.has(e.c), e.id); assert.ok(by.get(e.c).y <= e.y, `${e.id} after ${e.c}`); } }
    assert.ok(g.peoples.length >= 3 && g.peoples.every((p) => p.end != null && p.end >= p.born)); assert.ok(g.snaps.length > 10); }
});
test('AGES: a great work has a maker, a story and one resting place, no two in one ruin', () => {
  let n = 0; for (const seed of [1, 2, 3, 4]) { const g = make({ works: 2 }, seed), used = new Set(); for (const w of g.works) { n++; assert.ok(['lost', 'kept'].includes(w.state) && w.place?.k && w.story.length >= 3, w.name); assert.ok(G.workPrice(w, 10) > 1000); if (w.state === 'lost') { assert.ok(!used.has(w.place.k)); used.add(w.place.k); } const s = w.story.map((id) => g.events.find((e) => e.id === id)); assert.ok(s.every(Boolean) && s[0].t === 'amade'); } } assert.ok(n > 8, String(n));
});
test('LAND: rain falls where the wind climbs, rivers run down, the beds lie one on another, and what they give stays in bounds', () => {
  const l = D.makeLand({ seed: 3, w: 400, h: 200, height: (x) => (x < 80 ? 2 : 30 + 90 * Math.exp(-(((x - 200) / 30) ** 2))), climate: (x) => (x < 80 ? 223 : 231) }), mean = (a, b) => { let n = 0, k = 0; for (let y = 20; y < 180; y += 8) for (let x = a; x < b; x += 4) { n += l.at(x, y).rain; k++; } return n / k; };
  assert.ok(mean(160, 200) > mean(240, 300) * 1.15, `${mean(160, 200)} ${mean(240, 300)}`); assert.ok(l.at(10, 50).sea);
  for (let x = 84; x < 400; x += 13) for (let y = 3; y < 200; y += 17) { const g = l.at(x, y); assert.ok(g.mine >= 0.75 && g.mine <= 1.35 && g.field >= 0.7 && g.field <= 1.25 && g.rain > 0); g.beds.reduce((d, b) => { assert.equal(b.from, d); assert.ok(b.to > b.from && D.ROCKS[b.id]); return b.to; }, 0); const s = D.shovel(g); assert.ok(s.dig > 0 && s.dig <= 3 && s.says.length === 2); assert.ok(!/undefined|NaN|\{/.test(D.landLines(g).join() + s.says.join())); }
});

const PLACES = [...['Daggerfall', 'Sentinel', 'Glenpoint', 'Betony'].flatMap((n, r) => Array.from({ length: 16 }, (_, i) => ({ name: i ? `${n} ${i}` : n, region: r, px: 100 + r * 9 + (i % 6), py: 100 + Math.floor(i / 6) * 2, type: i ? 2 : 0 }))), ...[0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((i) => ({ name: `Ruin ${r}${i}`, region: r, px: 100 + r * 9 + i, py: 120, type: 3, wild: 'orcs' })))];
const LAND = D.makeLand({ seed: 3, w: 400, h: 200, height: () => 40, climate: (x) => (x < 80 ? 223 : 231) });
const flush = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
function game(over = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { at: PLACES[1], gold: 1e6, said: [], win: null, foes: [], got: [] };
  g.pol = createTownPolitics({ solo: true, story: () => true, date: () => ({ year: 405 }), on: () => true, day: () => 1000, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: g.at.px, py: g.at.py }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => !!g.win, region: () => g.at.region, regionName: (r) => `Land${r}`, rulesRegion: () => false, who: () => 'me1', name: () => 'Vishesh', level: () => 10, personality: () => 60, speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; }, person: (s) => `Per${s % 997} Son${s % 991}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, greatWork: (w) => { g.got.push(w.name); return true; }, land: (x, y) => LAND.at(x, y),
    stand: async (hit) => { const f = { ai: { feet: [0, 0, 0] }, entity: { maxHealth: 40, health: 40 }, hit }; g.foes.push(f); return f; }, inPool: (f) => g.foes.includes(f), remove: (f) => { g.foes = g.foes.filter((x) => x !== f); }, dead: () => false, roll: () => 0.5, ...over });
  g.run = async (s) => { for (let i = 0; i < s * 4; i++) { g.pol.frame(0.25); await flush(); } }; g.press = (re) => { const w = g.win, x = w.options.find((y) => re.test(y.label)); assert.ok(x, `${re} in ${w.options.map((y) => y.label)}`); g.win = null; x.action(); };
  return g;
}
test('AGES IN PLAY: a lost work is dug for, its keeper fought, and it is in hand once; the save keeps it', async () => {
  const g = game(); await g.run(1); const an = g.pol.annals; _politicsForTests().solo.an.w = G.cleanSettings({ works: 2 }); let w = null; for (let s = 1; s < 60 && !w; s++) { _politicsForTests().solo.an.w = G.cleanSettings({ works: 2, seed: s }); w = an.ages().works.find((x) => x.state === 'lost'); } assert.ok(w);
  g.win = null; g.at = PLACES.find((p) => L.keyOf(p) === w.place.k); await g.run(9); assert.ok(g.win && g.win.lines[0].includes(w.name), JSON.stringify(g.win)); g.press(/Dig/); await g.run(1); const f = g.foes.at(-1); assert.ok(f.entity.name.includes(w.name)); assert.deepEqual(g.got, []); f.dead = true; await g.run(1); assert.deepEqual(g.got, [w.name]); assert.equal(an.workNow(w).state, 'found');
  g.win = null; await g.run(12); assert.equal(g.win, null, 'once'); const rl = JSON.stringify(_politicsForTests().solo.an.rl); restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(JSON.stringify(_politicsForTests().solo.an.rl), rl); assert.ok(_politicsForTests().solo.an.ev.some((e) => e.t === 'rfound'));
});
test('AGES IN PLAY: the pages are whole, and a kept work is bought by one the town likes', async () => {
  const g = game(); await g.run(1); const an = g.pol.annals; let w = null; for (let s = 1; s < 80 && !w; s++) { _politicsForTests().solo.an.w = G.cleanSettings({ works: 2, seed: s }); w = an.ages().works.find((x) => x.state === 'kept'); } assert.ok(w); const k = w.place.k;
  const press = (re) => { const b = an.view(k, null).flatMap((x) => x.items ?? []).find((x) => x.act && re.test(x.label ?? '')); assert.ok(b, String(re)); b.act(); }; for (const re of [/^Ages$/, /^Great works$/, /^Gods and/, /^Land$/, /^Make the/]) { press(re); const s = JSON.stringify(an.view(k, null)); assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(s), `${re} ${s.match(/.{40}(undefined|NaN|\{\w+\}|\[object).{20}/)?.[0]}`); }
  g.at = PLACES.find((p) => L.keyOf(p) === k); const row = () => an.help(k).find((r) => r[0].includes(w.name)); assert.ok(row()); row()[1](); assert.deepEqual(g.got, []); _politicsForTests().solo.rep[k] = 40; const had = g.gold; row()[1](); assert.deepEqual(g.got, [w.name]); assert.ok(g.gold < had); assert.equal(row(), undefined);
});
test('FORT IN PLAY: raised for gold in its material, harmed, mended by hand and by the days, rebuilt; practice costs nobody anything', async () => {
  const plans = []; const g = game({ fortLand: (l) => { plans.push(l); return l.map(([e, x, z]) => ({ e, n: [x, 0, z], yaw: 0 })); }, soil: () => ({ dig: 1, wet: false, says: ['Soft.'] }), siegeCamp: () => [0, 0, 50] }); await g.run(2); g.pol.force('lord'); const k = L.keyOf(g.at), H = g.pol.townHall, rec = () => _politicsForTests().solo.rec[k];
  H.open(k); assert.ok(H.ledger.tabs().some((x) => x.id === 'siege')); const page = () => H.ledger.view('siege', null).blocks; assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(JSON.stringify(page()))); const acts = () => page().flatMap((b) => (b.type === 'group' ? b.items : [b])).flatMap((b) => b.items ?? []);
  acts().find((x) => /^Stone/.test(x.label)).act(); let gold = g.gold; acts().find((x) => /whole fort/.test(x.label)).act(); assert.ok(g.gold < gold); assert.ok(rec().tr.length >= 14 && rec().tr.every((x) => x.m === 2)); assert.equal(new Set(rec().tr.map((x) => x.i)).size, rec().tr.length);
  const one = rec().tr[0]; H.harm(k, one.i, 55); assert.equal(rec().tr[0].h, 55); gold = g.gold; acts().find((x) => /Repair all/.test(x.label)).act(); assert.equal(rec().tr[0].h, undefined); assert.ok(g.gold < gold); H.harm(k, one.i, 100); const r = rec(); r.st = { wood: 5, fruit: 5, ore: 5 }; H.mendDay(k, r); assert.equal(one.h ?? r.tr[0].h, 85); acts().find((x) => /mend walls/.test(x.label)).act(); H.mendDay(k, r); assert.equal(r.tr[0].h, 85);
  H.touch(k, one.i, 'wall'); g.press(/Rebuild it in iron/); assert.equal(rec().tr[0].m, 3); assert.equal(rec().tr[0].h, undefined);
  rec().s = 20; const men = rec().s, tr = JSON.stringify(rec().tr); acts().find((x) => /8 attackers/.test(x.label)).act(); assert.equal(g.pol.battling, true); const s = g.pol.ground().siege; assert.ok(s && s.men() === 8); H.harm(k, one.i, 90); s.learn({ w: ['ram', true] }); s.learn({ t: one.i });
  for (let i = 0; i < 60 && g.pol.battling; i++) { await g.run(3); for (const f of g.foes) if (f.hit.spawn?.team === 'TownSoldiers') { assert.deepEqual(f.hit.at, [0, 0, 50]); f.dead = true; } } assert.equal(g.pol.battling, false); assert.equal(rec().s, men); assert.equal(JSON.stringify(rec().tr), tr); assert.equal(rec().sl, undefined); assert.match(g.said.join(), /Your walls held/);
});
