import test from 'node:test';
import assert from 'node:assert/strict';
import * as U from '../../../src/systems/politics/cultureLaw.js';
import { REGION_NAMES, REGION_RACES } from '../../../src/formats/mapsTables.js';
import { MOBILE_TYPES } from '../../../src/characters/mobile/mobileTypes.js';
import * as V from '../../../src/systems/politics/villageLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';
import { calculateTradePrice } from '../../../src/systems/shopStock.js';
import { setTownPrices } from '../../../src/systems/politics/townPrices.js';

const P = (name, px, py, type = 2, region = 17) => ({ name, px, py, type, region });
const PLACES = [P('Aford', 100, 100), P('Bham', 104, 100), P('Cwick', 103, 106, 1), P('Dtown', 110, 104, 0), P('Efar', 300, 300, 2, 5)];
const ALONE = [PLACES[0]];
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

function game(over = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 1000, minute: 720, at: PLACES[0], street: true, gold: 100000, level: 10, said: [], win: null, foes: [], dead: false, drawn: false, offences: [], legal: 0, crime: 0, who: 'me1' };
  g.pol = createTownPolitics({
    solo: true, on: () => true, day: () => g.day, minute: () => g.minute, places: () => PLACES, here: () => g.at, outdoors: () => g.street, pixel: () => ({ px: 105, py: 101 }), stealth: () => 40, feet: () => g.feet ?? [0, 0, 0], ahead: () => [0, 1], busy: () => g.win != null, region: () => 17,
    regionName: () => 'Daggerfall', rulesRegion: () => false, who: () => g.who, name: () => 'Vishesh', level: () => g.level, personality: () => 60, speech: () => 40,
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

test('TOWN LAW: a settlement is the same every time it is asked, and its size is its kind', () => {
  for (const p of PLACES) {
    assert.equal(L.folkOf(p), L.folkOf({ ...p })); assert.equal(L.menOf(p), L.menOf({ ...p }));
    const k = L.kindOf(p);
    assert.ok(L.folkOf(p) >= k.folk[0] && L.folkOf(p) <= k.folk[0] + k.folk[1]);
    assert.ok(L.menOf(p) >= k.men[0] && L.menOf(p) <= k.men[0] + k.men[1]);
  }
});
test('TOWN LAW: a vote nobody meddled with ends as the untouched town would have it', () => {
  let changes = 0, asked = 0;
  for (let i = 0; i < 400; i++) {
    const p = P('x', i, 7), seed = L.seedOf(p), day = L.electionDay(seed, 5000), was = L.lordOfTown(p, null, day - 1), rec = {};
    const out = L.holdElection(p, rec, day);
    if (L.inherited(seed)) { assert.equal(out, null, 'no vote where the seat is inherited'); continue; }
    asked++;
    assert.ok(out);
    assert.equal(out.won.p, L.lordOfTown(p, null, day).p, 'the record and the bare town agree');
    assert.equal(rec.l, undefined);
    if (out.won.p !== was.p) changes++;
  }
  assert.ok(asked > 230 && asked < 300 && changes > asked * 0.22 && changes < asked * 0.48, `about a third change hands: ${changes}`);
});
test('TOWN LAW: more soldiers win more often, walls help, nobody gains men by fighting', () => {
  assert.ok(L.oddsOf(20, 5) > 95); assert.ok(L.oddsOf(5, 20) < 5); assert.ok(L.oddsOf(10, 10) < 50);
  for (let i = 0; i < 300; i++) { const r = L.reckon(30, 25, i); assert.ok(r.n <= 30 && r.d <= 25 && r.n >= 0 && r.d >= 0); }
});
test('ELECTION: stand, campaign and become lord; the days pay the treasury', async () => {
  const g = game({ places: () => ALONE });   // no neighbour to march on it
  await g.run(1);
  assert.match(g.said[0], /Aford, under (Lord|Lady) P/);
  g.hall(/election/); g.press(/Stand for lord/);
  assert.match(g.said.at(-1), /good name/, 'a stranger may not stand');
  g.hall(/Give 100 gold/); assert.equal(g.rep(PLACES[0]), 5);
  g.hall(/Give 100 gold/); assert.match(g.said.at(-1), /tomorrow/); assert.equal(g.rep(PLACES[0]), 5);
  // the next vote, and a whole term before it
  g.day = L.electionDay(L.seedOf(PLACES[0]), g.day); await g.run(1);
  g.hall(/election/); g.press(/Stand for lord/); assert.match(g.said.at(-1), /ballot/);
  const vote = L.electionDay(L.seedOf(PLACES[0]), g.day);
  while (g.day < vote - 1) { g.day++; await g.run(1); g.hall(/election/); g.press(/feast/); }
  g.day = vote; await g.run(1);
  assert.equal(g.rec(PLACES[0]).l.me, 'me1');
  assert.ok(g.said.some((s) => /you are its lord/.test(s)));
  g.day += 10; await g.run(1);
  const gold = g.gold; g.hall(/treasury/); assert.ok(g.gold > gold);
  g.hall(/Set the laws/); g.press(/Curfew/); assert.equal(g.rec(PLACES[0]).w.curfew, 1);
});
test('BATTLE: a town attacked with soldiers is won man by man, then ruled', async () => {
  const g = game();
  await g.run(1); g.pol.force('lord'); g.pol.force('name', 30);
  g.at = PLACES[1]; await g.run(1);
  const foes = L.menOf(PLACES[1]), mine = Math.floor(L.menOf(PLACES[0]) * 0.7);
  g.hall(/Attack Bham/); g.press(/Your soldiers/);
  assert.ok(g.pol.battling); assert.ok(g.legal < 0);
  assert.equal(L.menNow(PLACES[0], g.rec(PLACES[0]), g.day), L.menOf(PLACES[0]) - mine, 'they left their town');
  await g.run(6);
  assert.ok(g.foes.some((f) => f.ally) && g.foes.some((f) => !f.ally));
  await g.winFight();
  assert.equal(g.foes.filter((f) => !f.ally).every((f) => f.dead), true);
  assert.equal(g.foes.filter((f) => !f.ally).length, foes, 'as many fell as the town had');
  g.press(/Rule it/);
  assert.equal(g.rec(PLACES[1]).l.me, 'me1'); assert.equal(g.rec(PLACES[1]).own, L.keyOf(PLACES[0]));
  g.hall(); assert.match(g.win.lines.join('\n'), /conquered by Aford/);
});
test('BATTLE: walking away or falling loses it, and the soldiers left keep the town', async () => {
  for (const how of ['flee', 'die']) {
    const g = game();
    await g.run(1); g.hall(/Attack Aford/); g.press(/alone/);
    await g.run(6); g.foes[0].dead = true; await g.run(1);
    if (how === 'die') { g.dead = true; await g.run(1); } else { g.at = null; await g.run(30); }
    assert.equal(g.pol.battling, false);
    assert.equal(g.rec(PLACES[0]).s, L.menOf(PLACES[0]) - 1);
    assert.equal(g.foes.filter((f) => !f.dead).length, 0, 'no soldier is left in the street');
  }
});
test('WAR: soldiers that march on the player\'s town are met there, or decide it alone', async () => {
  const g = game();
  await g.run(1); g.pol.force('lord'); g.pol.force('name', 10); g.pol.force('war');
  await g.run(1);
  assert.ok(g.pol.battling, 'the lord at home leads the defence');
  await g.winFight();
  assert.ok(g.rep(PLACES[0]) >= 29); assert.equal(_politicsForTests().solo.wars.length, 0);
  // away: the numbers settle it
  g.day++; g.pol.force('war'); g.rec(PLACES[0]).s = 0; g.at = null; g.day += 1; await g.run(1);
  assert.equal(g.rec(PLACES[0]).l.me, undefined, 'an empty town falls');
  assert.ok(g.said.some((s) => /has conquered Aford/.test(s)));
});
test('WAR: a march sent from the hall arrives in two days and can take a town', async () => {
  const g = game();
  g.at = PLACES[3]; await g.run(1); g.pol.force('lord');
  g.hall(/March on/); assert.match(g.win.options[0].label, /in 100 to win/);
  g.press(/soldiers/); g.press(/Nobody else/); assert.equal(_politicsForTests().solo.wars.length, 1);
  const b = _politicsForTests().solo.wars[0].b;
  g.at = null; g.day += 3; await g.run(1);
  assert.equal(_politicsForTests().solo.rec[b].l.me, 'me1');
});
test('LAW: a drawn weapon and a night walk are warned first, then answered; a lord is not', async () => {
  const g = game();
  await g.run(1);
  g.pol.force('lord'); const r = g.rec(PLACES[0]); r.w.arms = 1; r.w.curfew = 1; g.drawn = true; g.minute = 60;
  await g.run(80); assert.deepEqual(g.offences, []);
  r.l = { p: 5 };
  await g.run(5); assert.ok(g.said.some((s) => /No weapon/.test(s))); assert.deepEqual(g.offences, []);
  await g.run(8); assert.deepEqual(g.offences, ['arms']);
});
test('LORD: a hated lord who holds no votes is thrown out', async () => {
  const g = game();
  await g.run(1); g.pol.force('lord'); g.pol.force('name', -80); g.rec(PLACES[0]).w.vote = 0; g.at = null;
  g.day += 59; await g.run(1);
  assert.ok(g.said.some((s) => /thrown you out/.test(s)));
});
test('SAVE: the towns come back as they were, and another save\'s do not leak', async () => {
  const g = game();
  await g.run(1); g.pol.force('lord'); g.pol.force('name', 33);
  const kept = JSON.parse(JSON.stringify(modSaveRecords()));
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } }); await g.run(1);
  assert.equal(g.rec(PLACES[0]), undefined);
  restoreModSaveRecords(kept); await g.run(1);
  assert.equal(g.rec(PLACES[0]).l.me, 'me1'); assert.equal(g.rep(PLACES[0]), 33);
});
test('THE DAYS: a year of the Bay left to itself stays sane', async () => {
  const many = []; for (let i = 0; i < 300; i++) many.push(P(`T${i}`, 200 + (i % 20) * 3, 200 + Math.floor(i / 20) * 3, i % 11 === 0 ? 0 : i % 3 === 0 ? 1 : 2));
  const g = game({ places: () => many, here: () => null });
  for (let d = 0; d < 365; d++) { g.day++; await g.run(1); }
  const s = _politicsForTests().solo;
  assert.ok(Object.keys(s.rec).length < 60, `records ${Object.keys(s.rec).length}`); assert.ok(s.wars.length < 5); assert.ok(s.news.length <= 14 && s.news.length > 3);
  for (const r of Object.values(s.rec)) assert.ok(!(r.s < 0) && !(r.v < 0));
});
test('PRICES: the lord\'s tax and the town\'s opinion move a counter, and nothing does where no host answers', () => {
  const skills = { mercantile: 50, personality: 50, entity: {} }, plain = calculateTradePrice(1000, 10, skills, false, { online: false });
  setTownPrices(() => L.priceFactor({ tax: 2 }, 0));
  assert.equal(calculateTradePrice(1000, 10, skills, false, { online: false }), Math.round(plain * 1.1));
  setTownPrices(null);
  assert.equal(calculateTradePrice(1000, 10, skills, false, { online: false }), plain);
});
test('CO-OP: a friend\'s crown and march are heard, an old word is not, and a newcomer is told', async () => {
  const { coopAttach, coopHear, coopPump, _resetCoopBusForTests } = await import('../../../src/systems/online/coopBus.js');
  const sent = [];
  coopAttach({ coopOk: true, status: 'open', sendCoop: (d) => { sent.push(d); return true; } }, { id: 'a', name: 'Me' });
  const g = game({ solo: false }), k = L.keyOf(PLACES[1]), S = () => _politicsForTests().coop;
  let clock = 0; const pump = () => { for (let i = 0; i < 20; i++) coopPump((clock += 1000)); };
  await g.run(1);
  const say = (k2, d) => coopHear('b', { w: JSON.stringify({ k: k2, d }) }, clock);
  say('town', { k, r: { r: 3, l: { me: 'friend', name: 'Ann' } } });
  assert.equal(S().rec[k].l.name, 'Ann'); assert.ok(g.said.some((s) => /Ann is now lord of Bham/.test(s)));
  say('town', { k, r: { r: 2, l: { p: 4 } } }); assert.equal(S().rec[k].l.name, 'Ann', 'an older word changes nothing');
  say('town', { k: '__proto__', r: { r: 9 } }); say('town', null); say('townwar', { a: 5 }); say('townwar', null);
  const w = { a: k, b: L.keyOf(PLACES[2]), day: g.day + 2, n: 4, by: 'friend', name: 'Ann' };
  say('townwar', w); say('townwar', w); assert.equal(S().wars.filter((x) => x.by === 'friend').length, 1);
  g.pol.force('lord'); pump();
  assert.ok(sent.some((d) => d.w.includes('"k":"town"') && d.w.includes('me1')));
  sent.length = 0; coopHear('c', { w: JSON.stringify({ k: 'hi', d: { n: 'Cy', r: 'x' } }) }, clock); pump();
  assert.ok(sent.some((d) => d.w.includes('Ann')) && sent.some((d) => d.w.includes('townwar')));
  _resetCoopBusForTests();
});

const DIP = async (over) => { const g = game(over); await g.run(1); g.pol.force('lord'); g.pol.force('name', 30); g.S = () => _politicsForTests().solo; g.k = PLACES.map(L.keyOf); return g; };
const calm = { places: () => [PLACES[0], PLACES[1]] };
test('TRADE: a route pays the town the carts leave from, and stops with the lordship', async () => {
  const g = await DIP(calm);
  g.at = PLACES[1]; await g.run(1);
  g.hall(/Diplomacy/); g.press(/Open a trade route/);
  assert.equal(g.S().ties[g.k[1]].tr.from, g.k[0]);
  const plain = L.incomeOf(PLACES[0], g.rec(PLACES[0]), g.day); g.rec(PLACES[0]).g = 0;
  g.at = null; g.day += 5; await g.run(1);
  assert.ok(g.rec(PLACES[0]).g > plain * 5 && g.rep(PLACES[1]) > 0);
  delete g.rec(PLACES[0]).l; g.day++; await g.run(1); assert.equal(g.S().ties[g.k[1]], undefined);
});
test('ALLIANCE, COALITION: asked for, sworn, and at the wall unasked when a sworn lord is attacked', async () => {
  const g = await DIP();
  g.at = PLACES[2]; await g.run(1);
  g.hall(/Diplomacy/); g.press(/Offer an alliance/); assert.match(g.said.at(-1), /good name/);
  g.pol.force('name', 50); g.hall(/Diplomacy/); g.press(/Offer an alliance/);
  assert.equal(g.pol.stance(103, 106), 'ally');
  g.hall(/Diplomacy/); g.press(/Call into your coalition/); assert.deepEqual(g.S().coal, [g.k[2]]);
  g.at = PLACES[0]; await g.run(1); g.S().wars = []; const before = L.menNow(PLACES[2], g.rec(PLACES[2]), g.day);
  g.pol.force('war');   // Bham, the nearest, marches on Aford
  const w = g.S().wars[0]; assert.equal(w.g[0].k, g.k[2]);
  assert.equal(L.menNow(PLACES[2], g.rec(PLACES[2]), g.day), before - w.g[0].n);
  await g.run(1); await g.winFight(); assert.ok(L.menNow(PLACES[2], g.rec(PLACES[2]), g.day) > before - w.g[0].n, 'they go home after');
});
test('BANDITS: hired, paid by the day, sent to rob, beside the player in a fight', async () => {
  const g = await DIP(calm);
  g.hall(/My lands/); g.press(/Bandits/); g.press(/Hire 5/); assert.equal(g.S().band.n, 5); assert.equal(g.gold, 100000 - 200);
  g.day++; await g.run(1); assert.equal(g.gold, 100000 - 210 + 250, 'and the first quest of the road paid');
  g.at = PLACES[1]; await g.run(1); g.hall(/Attack/); g.press(/Bandits: 5/); assert.equal(g.S().band.n, 0);
  await g.run(5); assert.ok(g.foes.some((f) => f.ally)); await g.winFight(); g.press(/Spare it/); assert.equal(g.S().band.n, 5, 'home again');
  assert.equal(g.pol.stance(104, 100), 'enemy');
  g.gold = 0; g.day++; await g.run(1); assert.equal(g.S().band.n, 2, 'unpaid, half are gone');
  g.gold = 1e5; g.hall(/My lands/); g.press(/Bandits/); g.press(/rob/); g.press(/Bham/); assert.match(g.said.at(-1), /came back/);
});
test('HELP: an ally sends soldiers to the player\'s march; the player joins an ally\'s conquest, and the ally rules it', async () => {
  const g = await DIP();
  const one = (/** @type {string} */ k) => { g.S().ties[k] = { a: 1 }; g.S().rep[k] = 60; };
  g.S().wars = []; one(g.k[2]);
  g.at = PLACES[2]; await g.run(1); g.hall(/Diplomacy/); g.press(/Ask for soldiers/); assert.match(g.said.at(-1), /no war/);
  g.S().wars = []; g.hall(/Diplomacy/); g.press(/Help it conquer/); g.press(/Bham/); g.press(/Your soldiers/);
  const w = g.S().wars.find((x) => x.hm === 'me1'); assert.ok(w && w.a === g.k[2] && w.h[0].k === g.k[0]);
  assert.equal(L.menNow(PLACES[0], g.rec(PLACES[0]), g.day), L.menOf(PLACES[0]) - w.h[0].n);
  g.at = PLACES[1]; g.day += 2; await g.run(1); assert.ok(g.pol.battling); await g.winFight();
  assert.equal(g.rec(PLACES[1]).own, g.k[2]); assert.equal(g.rec(PLACES[1]).l.me, undefined);
  // and the ally's own soldiers for the player's march
  g.S().wars = []; g.S().rec[g.k[0]].s = 6; g.at = PLACES[0]; await g.run(1); g.S().wars = [];
  g.hall(/March on/); g.press(/Dtown/); g.press(/Nobody else/);
  g.at = PLACES[2]; await g.run(1); g.hall(/Diplomacy/); g.press(/Ask for soldiers/); g.press(/To attack Dtown/);
  const m = g.S().wars.find((x) => x.by === 'me1'); assert.equal(m.h[0].k, g.k[2]);
  g.hall(/Diplomacy/); g.press(/Ask for soldiers/); assert.match(g.said.at(-1), /lately/);
});
test('HELP: soldiers sent to a town under attack fight there and come home; none are made or lost on the way', async () => {
  const g = await DIP(calm);
  g.S().rep[g.k[1]] = 10; const start = L.menOf(PLACES[0]);
  g.at = PLACES[1]; await g.run(1); g.S().wars = [{ a: g.k[1], b: g.k[1], day: g.day + 2, n: 1 }];   // one man against it
  g.hall(/Diplomacy/); g.press(/Send soldiers/); g.press(/Your soldiers/);
  assert.ok(g.S().wars[0].g[0].n > 0); g.day += 2; await g.run(1); await g.winFight();
  assert.equal(g.pol.battling, false); assert.ok(g.rep(PLACES[1]) >= 30);
  assert.equal(L.menNow(PLACES[0], g.rec(PLACES[0]), g.day), start);
});
test('PEACE: an enemy bought off turns back, and the map says so', async () => {
  const g = await DIP(calm);
  g.at = PLACES[1]; await g.run(1); g.pol.force('enemy'); const key = g.pol.stanceKey();
  assert.equal(g.pol.stance(104, 100), 'enemy'); assert.equal(g.pol.stance(100, 100), 'mine'); assert.equal(g.pol.stance(1, 1), null);
  g.S().wars = [{ a: g.k[1], b: g.k[0], day: g.day + 2, n: 3 }];
  g.hall(/Diplomacy/); g.press(/Buy peace/);
  assert.equal(g.S().wars.length, 0); assert.equal(g.pol.stance(104, 100), 'neutral'); assert.notEqual(g.pol.stanceKey(), key);
  g.S().rep[g.k[1]] = -40; assert.equal(g.pol.stance(104, 100), 'hostile');
});
test('SHARES: what is left of a force is shared out whole, and no part comes back larger', () => {
  for (let i = 0; i < 500; i++) { const parts = [{ k: 'a', n: i % 13 }, { k: 'b', n: (i * 7) % 31 }, { k: 'c', n: (i * 3) % 5 }], n = i % 50, got = L.shareOut(parts, n); assert.equal(got.reduce((s, x) => s + x, 0), Math.min(n, L.total(parts))); got.forEach((x, j) => assert.ok(x >= 0 && x <= parts[j].n)); }
});
test('SAVE: ties, the coalition and the band come back; a spoiled save does not break the day', async () => {
  const g = await DIP(calm);
  g.S().ties[g.k[1]] = { a: 1, tr: { from: g.k[0], x: 0 } }; g.S().coal = [g.k[1]]; g.S().band.n = 7;
  const kept = JSON.parse(JSON.stringify(modSaveRecords())); restoreModSaveRecords(kept);
  assert.deepEqual(g.S().coal, [g.k[1]]); assert.equal(g.S().band.n, 7); assert.equal(g.S().ties[g.k[1]].tr.from, g.k[0]);
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1, solo: { day: g.day, ties: { [g.k[1]]: { tr: 5 }, x: 1 }, coal: 'no', band: 4, wars: [{ a: g.k[0], b: g.k[1], day: g.day, n: 2, h: [{ k: 5 }], g: 7 }] } } });
  g.day += 3; await g.run(2); g.pol.open();
});
test('A LONG REIGN: two years of allies, trade, bandits and wars keep their numbers', async () => {
  const many = []; for (let i = 0; i < 120; i++) many.push(P(`T${i}`, 200 + (i % 12) * 3, 200 + Math.floor(i / 12) * 3, i % 11 === 0 ? 0 : i % 3 === 0 ? 1 : 2));
  let here = many[5]; const g = game({ places: () => many, here: () => here });
  await g.run(1); for (const i of [5, 6, 17, 18, 30]) { here = many[i]; g.day++; await g.run(1); g.pol.force('lord'); g.pol.force('name', 40); }
  const S = () => _politicsForTests().solo; for (const i of [7, 19, 20]) { S().ties[L.keyOf(many[i])] = { a: 1, tr: { from: L.keyOf(many[6]), x: 0 } }; S().rep[L.keyOf(many[i])] = 70; } S().coal = [L.keyOf(many[7]), L.keyOf(many[19])]; S().band.n = 10; here = null; g.gold = 1e6;
  let rallied = 0;
  for (let d = 0; d < 730; d++) { g.day++; await g.run(1); g.win = null; rallied += S().wars.some((w) => w.g?.length) ? 1 : 0; for (const [k, r] of Object.entries(S().rec)) { const p = many.find((x) => L.keyOf(x) === k); assert.ok(!(r.s < 0) && !(r.v < 0) && Number.isFinite(r.g ?? 0), k); assert.ok((r.s ?? 0) <= L.menOf(p) * 2); } assert.ok(S().wars.length < 8 && S().band.n <= 30); }
  assert.ok(rallied > 0, 'the coalition came at least once');
});

test('THE MAP: a settlement carries its stance, and a place that is none carries nothing', async () => {
  const { buildInkMarks, STANCE_INK } = await import('../../../src/ui/ink/inkMap.js');
  const at = (x, y, type) => ({ mapID: y * 1000 + x, mapId: y * 1000 + x, id: y * 1000 + x, locationType: type, pixel: { x, y } });
  const seen = []; const marks = buildInkMarks({ summaries: [at(100, 100, 2), at(104, 100, 2)], isDiscovered: () => true, stanceAt: (x, y) => { seen.push(`${x},${y}`); return x === 100 ? 'ally' : null; } });
  assert.deepEqual(seen, ['100,100', '104,100']); assert.equal(marks[0].stance, 'ally'); assert.ok(!('stance' in marks[1])); assert.ok(STANCE_INK.ally);
});

/** The town hall's window, without a page: it keeps the sheet and the word, as the real one does. */
const HALL = async (over) => {
  const h = { open: false }; const g = game({ ...over, window: (ctrl) => { Object.assign(h, { ctrl, open: true, sheet: null, said: '' }); return { say: (x) => { h.said = x; }, ask: (lines, rows) => { h.sheet = { lines, rows }; }, unask: () => { h.sheet = null; }, close: () => { h.open = false; ctrl.closed(); } }; } });
  await g.run(1);
  h.flat = (tab, pick) => { const all = []; const walk = (b) => { all.push(b); (b.type === 'group' || b.type === 'stick' ? b.items : []).forEach(walk); }; h.ctrl.view(tab, pick).blocks.forEach(walk); return all; };
  h.act = (tab, re, pick) => { const a = h.flat(tab, pick).filter((b) => b.type === 'acts' || b.type === 'laws').flatMap((b) => b.items).find((x) => re.test(x.label)); assert.ok(a, `${re} on ${tab}`); h.sheet = null; a.act(); };
  h.row = (re) => { const r = h.sheet.rows.find(([l]) => re.test(l)); assert.ok(r, `${re} in ${h.sheet.rows.map((x) => x[0])}`); h.sheet = null; r[1](); };
  return { g, h };
};
test('THE WINDOW: every tab draws, and only looking at one changes nothing and says nothing', async () => {
  const { g, h } = await HALL(); g.pol.open(); assert.ok(h.open); assert.equal(g.win, null, 'no menu beside it');
  const before = JSON.stringify(_politicsForTests()), gold = g.gold;
  for (const lordly of [false, true]) { if (lordly) g.pol.force('lord'); const b4 = JSON.stringify(_politicsForTests()); h.said = '';
    for (const { id } of h.ctrl.tabs()) { const v = h.ctrl.view(id, null); assert.ok(v.title && v.blocks.length, id); for (const b of h.flat(id)) for (const x of b.items ?? []) assert.ok(!/\{\w+\}|undefined|NaN/.test(JSON.stringify(x)), `${id} ${JSON.stringify(x)}`); }
    assert.equal(JSON.stringify(_politicsForTests()), b4); assert.equal(h.said, ''); assert.equal(h.sheet, null); }
  assert.equal(g.gold, gold); assert.ok(before);
});
test('THE WINDOW: gifts, laws, the vote and a march are done in it; a battle closes it', async () => {
  const { g, h } = await HALL(); g.pol.open();
  h.act('town', /^Give 100/); assert.match(h.said, /thank you/); assert.equal(g.said.length, 1, 'its word is in the window, not on the screen');
  g.pol.force('name', 40); h.act('vote', /Stand for lord/); assert.match(h.said, /ballot/); h.act('vote', /feast/); assert.match(h.said, /eats at your table/);
  g.pol.force('lord'); h.act('town', /Curfew/); assert.equal(g.rec(PLACES[0]).w.curfew, 1); assert.equal(h.sheet, null, 'the laws stay where they stand');
  h.act('town', /March on/); h.row(/Bham/); h.row(/Nobody else/); assert.equal(_politicsForTests().solo.wars.length, 1); assert.match(h.said, /leave Aford for Bham/);
  h.act('army', /Hire 5/); assert.equal(_politicsForTests().solo.band.n, 5);
  g.pol.force('attack', 3); assert.equal(h.open, false); assert.ok(g.pol.battling);
  const hud = g.pol.hud(); assert.equal(hud.battle.foes, hud.battle.foesOf); assert.equal(hud.battle.friends, 3);
});
test('THE SCREEN: the button stands in a settlement with its stance, says a war, and goes in the wilds', async () => {
  const g = game(); await g.run(1); assert.deepEqual(g.pol.hud(), { stance: 'neutral', war: false, battle: null, coming: null });
  _politicsForTests().solo.wars = [{ a: L.keyOf(PLACES[1]), b: L.keyOf(PLACES[0]), day: g.day + 2, n: 4 }]; assert.match(g.pol.hud().coming, /4 soldiers of Bham arrive in 2 days/); assert.equal(g.pol.hud().war, true);
  _politicsForTests().solo.wars = []; g.at = null; await g.run(1); assert.equal(g.pol.hud(), null);
});

// ---- the house, the court and the orders
import * as C from '../../../src/systems/politics/courtLaw.js';
import { newGameModSaveRecords } from '../../../src/systems/modSaveData.js';
const S_ = () => _politicsForTests().solo;
/** A coin that always falls as asked. */
const HOUSE = async (over = {}, born = true) => { const x = await HALL({ roll: () => x_.roll, ...over }); const g = x.g; if (born) { newGameModSaveRecords(); await g.run(1); } g.pol.open(); return x; };
const x_ = { roll: 0 };
const lordAt = (p) => L.lordOfTown(p, S_().rec[L.keyOf(p)], S_().day).p;

test('NEW GAME: the family holds the nearest village, once; an older character has none until they seek it', async () => {
  const { g } = await HOUSE();
  const h = S_().house; assert.ok(h); assert.equal(h.k, L.keyOf(PLACES[1]), 'Bham is nearest'); assert.equal(h.name, 'Vishesh');
  assert.equal(S_().rec[h.k].l.me, 'me1'); assert.equal(g.pol.stance(104, 100), 'mine'); assert.ok(h.kin.length >= 5 && h.kin.every((x) => x.age >= 18 && x.tr.length === 3 && x.seed >= 0 && /^P\d+$/.test(x.n)));
  assert.ok(g.said.some((s) => /holds the village of Bham/.test(s)));
  const n = g.said.length; g.day += 3; await g.run(2); assert.equal(g.said.slice(n).some((s) => /holds the village/.test(s)), false);
  const old = await HOUSE({}, false); assert.equal(S_().house, null); await old.g.run(2); assert.equal(S_().house, null);
  old.h.act('house', /Seek out your family/); assert.ok(S_().house);
});
test('TABS: House and Intrigue draw at every stage and change nothing by being looked at', async () => {
  const { g, h } = await HOUSE();
  for (const stage of [() => {}, () => { S_().ties[L.keyOf(PLACES[0])] = { a: 1, v: 1 }; S_().court.hooks[lordAt(PLACES[0])] = { s: 1 }; S_().court.known[lordAt(PLACES[0])] = 1; S_().court.plots = [{ k: L.keyOf(PLACES[2]), p: lordAt(PLACES[2]), kind: 'spy', pr: 40 }]; }]) {
    stage(); const was = JSON.stringify(S_());
    for (const id of ['house', 'plots', 'army', 'near']) for (const b of h.flat(id)) assert.ok(!/\{\w+\}|undefined|NaN/.test(JSON.stringify(b)), JSON.stringify(b));
    assert.equal(JSON.stringify(S_()), was);
  }
  g.pol.force('status');
});
test('NATURE: three traits, no two opposite; alike lords like the player and opposite ones do not', async () => {
  const { h } = await HOUSE(); h.act('house', /Choose your nature/); h.row(/^brave/); assert.ok(!h.sheet.rows.some(([l]) => /^craven|^brave/.test(l))); h.row(/^honest/); h.row(/^kind/);
  assert.deepEqual(S_().court.tr, [0, 4, 14]);
  assert.equal(C.natures([0, 4, 14], [0, 4, 14]), 36); assert.equal(C.natures([0, 4, 14], [1, 5, 15]), -36);
  for (let p = 1; p < 500; p++) { const tr = C.traitsOf(p); assert.equal(new Set(tr.map((x) => x >> 1)).size, 3); }
});
test('PLOTS: a secret found, a hook, a killing and its heir; a plot found out makes an enemy', async () => {
  const { g, h } = await HOUSE({ places: () => PLACES.slice(0, 2) }); const k = L.keyOf(PLACES[0]);
  const plot = (re) => { const p0 = h.flat('plots').find((b) => /lords think/.test(b.h ?? '')).items.find((x) => /Aford/.test(x.meta)); h.sheet = null; p0.act(); h.row(/Plan something/); h.row(re); };
  const wait = async (n) => { for (let i = 0; i < n; i++) { g.day++; await g.run(1); } };
  x_.roll = 0.5; plot(/Search for a secret/); assert.equal(S_().court.plots.length, 1); x_.roll = 0.03; const p = lordAt(PLACES[0]); await wait(14);
  assert.equal(S_().court.plots.length, 0); assert.equal(S_().court.known[p], 1);
  plot(/into your debt/); await wait(20); assert.deepEqual(S_().court.hooks[p], { s: 0 });
  const gold = g.gold; h.sheet = null; h.flat('plots').find((b) => /Hooks/.test(b.h ?? '')).items[0].act(); h.row(/Demand 200 gold/); assert.equal(g.gold, gold + 200); assert.equal(S_().court.hooks[p], undefined, 'a favour is owed once');
  plot(/killed/); await wait(25); assert.equal(lordAt(PLACES[0]), C.heirOf(p)); assert.equal(g.pol.stance(100, 100), 'neutral', 'nobody knows');
  const q = lordAt(PLACES[0]); plot(/killed/); x_.roll = 0.01; await wait(2); assert.equal(lordAt(PLACES[0]), q); assert.equal(g.pol.stance(100, 100), 'enemy'); assert.ok(g.said.some((s) => /found out your plan/.test(s)) || /found out/.test(h.said));
});
test('TITLES: ranks by lands, a vassal pays and marches, a town given to a brother serves', async () => {
  assert.deepEqual([0, 1, 3, 4, 10, 25, 60].map(C.rankOf), [0, 1, 1, 2, 3, 4, 5]); assert.equal(L.keyOf(C.liegeOf(PLACES[0], PLACES)), L.keyOf(PLACES[2])); assert.equal(C.liegeOf(PLACES[3], PLACES), null);
  const { g, h } = await HOUSE(); const D = PLACES[3]; g.at = D; await g.run(1); g.pol.force('lord'); S_().court.free = 1;
  const k = L.keyOf(PLACES[0]); S_().rep[k] = 100; S_().court.op[lordAt(PLACES[0])] = { n: 100 }; x_.roll = 0;
  h.act('near', /Ask them to serve you/, k); assert.equal(S_().ties[k].v, 1);
  S_().rec[L.keyOf(PLACES[1])].g = 0; S_().rec[L.keyOf(D)].g = 0; g.day++; await g.run(1); assert.ok(S_().rec[L.keyOf(PLACES[1])].g > 0);
  h.sheet = null; h.act('house', /Give a town/); h.row(/Dtown/); h.sheet.rows[0][1](); const r = S_().rec[L.keyOf(D)]; assert.ok(r.l.kin && r.l.n && S_().ties[L.keyOf(D)].v); assert.match(g.said.concat(h.said).join(), /serves you/);
});
test('SUCCESSION: the head dies and the law says who follows; passed over, the player keeps a claim', async () => {
  for (const mineIs of [true, false]) {
    const { g, h } = await HOUSE(); const H = S_().house, top = H.kin[0], sib = H.kin.find((x) => /brother|sister/.test(x.rel));
    H.law = 'eldest'; H.age = mineIs ? 40 : 19; sib.age = mineIs ? 20 : 30; for (const x of H.kin) if (x !== top) x.age = Math.min(x.age, 45); top.age = 1e5;   // no life is so long
    const half = S_().rec[H.k]; assert.ok(half); g.day++; await g.run(1);
    assert.equal(top.dead, 1); assert.equal(S_().rec[H.k].l.me === 'me1', mineIs); if (!mineIs) { assert.equal(S_().court.claim[H.k], 1); assert.equal(g.pol.stance(104, 100), 'ally'); }
    assert.ok(h.flat('house').length);
  }
});
test('SAVE: the house, the court and the army come back; a spoiled one does not break a day', async () => {
  const { g } = await HOUSE(); S_().court.tr = [1, 2, 4]; S_().army = { foot: 10, archer: 60, knight: 20, shock: 10 }; S_().form = 'wedge';
  const kept = JSON.parse(JSON.stringify(modSaveRecords())), house = JSON.parse(JSON.stringify(S_().house)); restoreModSaveRecords(kept);
  assert.deepEqual(S_().house, house); assert.deepEqual(S_().court.tr, [1, 2, 4]); assert.equal(S_().army.archer, 60); assert.equal(S_().form, 'wedge');
  const bad = kept[POLITICS_VENDOR].solo; bad.army = { foot: 50, archer: -3 }; bad.house = { k: 'x', kin: 3 }; bad.court = { tr: 'no', plots: [{ k: 5 }], hooks: { a: 1 }, op: 4 }; bad.form = 'pile'; restoreModSaveRecords(kept);
  assert.equal(S_().house, null); assert.deepEqual(S_().army, C.ARMY); assert.equal(S_().form, 'line'); g.day += 2; await g.run(2);
});
test('RANKS AND FORMATIONS: always a hundred; the right ranks and shape win more', () => {
  let a = { ...C.ARMY }; for (let i = 0; i < 40; i++) { a = C.moreOf(a, C.RANKS[(i * 7) % 4]); assert.equal(C.RANKS.reduce((s, r) => s + a[r], 0), 100); assert.ok(C.RANKS.every((r) => a[r] >= 0)); }
  const all = (r) => Object.fromEntries(C.RANKS.map((x) => [x, x === r ? 100 : 0]));
  assert.ok(C.might(all('foot'), all('knight'), 'line', true, 0) > 1.3); assert.ok(C.might(all('knight'), all('foot'), 'line', true, 0) < 0.7);
  assert.ok(C.might(C.ARMY, C.ARMY, 'wedge', true, 0) > C.might(C.ARMY, C.ARMY, 'wall', true, 0)); assert.ok(C.might(C.ARMY, C.ARMY, 'wall', false, 0) > C.might(C.ARMY, C.ARMY, 'wedge', false, 0));
  const n = {}; for (let i = 0; i < 10; i++) { const r = C.rankAt(C.ARMY, i); n[r] = (n[r] ?? 0) + 1; } assert.deepEqual(n, { foot: 4, archer: 3, knight: 2, shock: 1 });
  for (const f of C.FORMATIONS) { const at = Array.from({ length: 6 }, (_, i) => C.slotOf(f, i, 6, 'foot')); for (let i = 0; i < 6; i++) for (let j = 0; j < i; j++) assert.ok(Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]) > 1.2, `${f}: nobody stands on another`); }
});
test('ORDERS: the player\'s soldiers keep their places, hold the ground they were given, charge free, and the window gives the word', async () => {
  const { g, h } = await HOUSE({ places: () => PLACES.slice(0, 2) }); g.at = PLACES[0]; await g.run(1); S_().order = 'follow'; g.pol.force('attack', 12); g.win = null;
  for (let i = 0; i < 6; i++) await g.run(5); const own = () => g.foes.filter((f) => f.ally && !f.dead); assert.equal(own().length, 6);
  const at = (f) => f.ai.follow.feet(); g.feet = [50, 0, 50]; await g.run(1); assert.ok(own().every((f) => Math.hypot(at(f)[0] - 50, at(f)[2] - 50) < 12)); assert.equal(own()[0].ai.follow.leash, 13);
  g.pol.nextOrder(); assert.equal(S_().order, 'hold'); await g.run(1); g.feet = [80, 0, 50]; await g.run(1); assert.ok(own().every((f) => Math.hypot(at(f)[0] - 50, at(f)[2] - 50) < 12), 'they stay');
  g.feet = [80, 0, 869]; await g.run(1); assert.ok(own().every((f) => Math.hypot(at(f)[0] - 50, at(f)[2] - 869) < 12), 'the world laid out again moves the ground they hold with it');
  g.pol.open(); assert.deepEqual(h.ctrl.tabs().map((x) => x.id), ['battle']); h.act('battle', /^Charge/); await g.run(1); assert.ok(own().every((f) => f.ai.follow === null));
  h.act('battle', /^Wedge/); await g.run(1); assert.ok(own()[0].entity.damageScale > 1.2); h.act('battle', /^Archers/); assert.equal(S_().army.archer, 40);
  h.act('battle', /retreat/); assert.equal(g.pol.battling, false);
});
test('A LONG LIFE: twenty years of a house, plots, vassals and wars break nothing', async () => {
  const many = []; for (let i = 0; i < 90; i++) many.push(P(`T${i}`, 100 + (i % 10) * 3, 95 + Math.floor(i / 10) * 3, i % 11 === 0 ? 0 : i % 3 === 0 ? 1 : 2));
  let seed = 9; const x = await HOUSE({ places: () => many, here: () => null, roll: () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; } }); const { g, h } = x; g.gold = 1e7;
  const s = S_(), near = many.slice(20, 40).map(L.keyOf).filter((k) => k !== s.house.k); s.court.tr = [11, 5, 13];
  for (const k of near.slice(0, 4)) { s.ties[k] = { a: 1, v: 1 }; s.rep[k] = 60; } for (const k of near.slice(5, 9)) { s.rep[k] = -80; }
  let deaths = 0;
  for (let d = 0; d < 7200; d++) {
    g.day++; await g.run(0.5); g.win = null;
    if (d % 40 === 0) { const all = h.ctrl ? h.flat('plots') : []; const row = all.find((b) => /lords think/.test(b.h ?? ''))?.items[(d / 40) % 6]; if (row) { h.sheet = null; row.act(); const r = h.sheet?.rows.find(([l]) => /Plan/.test(l)); if (r) { h.sheet = null; r[1](); const z = h.sheet?.rows[(d / 40) % (h.sheet.rows.length || 1)]; if (z) z[1](); } } for (const id of ['house', 'army', 'near', 'news']) for (const b of h.flat(id)) assert.ok(!/undefined|NaN/.test(JSON.stringify(b)), `${d} ${id} ${JSON.stringify(b).slice(0, 300)}`); }
    const now = S_(); for (const r of Object.values(now.rec)) assert.ok(!(r.s < 0) && !(r.v < 0) && Number.isFinite(r.g ?? 0)); assert.ok(now.court.plots.length <= 2);
  }
  deaths = S_().house.kin.filter((k) => k.dead).length; assert.ok(deaths >= 1, 'twenty years take somebody');
  assert.ok(JSON.stringify(_politicsForTests()).length < 60000, `the save stays small: ${JSON.stringify(_politicsForTests()).length}`);
});

// ---- buildings, the wild lands, the realm map
import * as B from '../../../src/systems/politics/townWorks.js';
import * as R from '../../../src/systems/politics/realmLaw.js';
import { buildWorksModel, WORKS_LAND, WORKS_POSTS } from '../../../src/world/townWorksModel.js';
const W = (name, px, py, wild) => ({ ...P(name, px, py, 3), wild });
const WILDS = [...PLACES.slice(0, 2), W('Old Farm', 102, 102, 'bandits'), W('Ruin of Gha', 106, 103, 'orcs')];
const site = { worksLand: (id) => ({ n: [1, 2, id.length], yaw: 90 }) };

test('BUILDINGS: barracks make soldiers of villagers and house more; a training ground makes them better; both take days', async () => {
  const { g, h } = await HALL({ places: () => ALONE, ...site }); g.pol.force('lord'); g.pol.open(); const p = PLACES[0], own = L.menOf(p), folk = L.folkOf(p);
  assert.ok(h.ctrl.tabs().some((x) => x.id === 'build'));
  const gold = g.gold; h.act('build', /Build it \(600/); assert.equal(g.gold, gold - 600); assert.match(h.said, /ready in 2 days/);
  assert.deepEqual(g.pol.works().map((w) => [w.id, w.level, w.building]), [['barracks', 0, true]]);
  h.said = ''; h.act('build', /Build it \(500/); assert.match(h.said, /busy/); assert.equal(g.gold, gold - 600);
  g.day += 2; await g.run(1); assert.equal(B.levelOf(g.rec(p), 'barracks'), 1); assert.equal(L.menMost(p, { levy: 0 }, g.rec(p)), Math.round(own * 1.5)); assert.ok(L.menNow(p, g.rec(p), g.day) < own * 1.5, 'the bunks are empty at first');
  const had = L.menNow(p, g.rec(p), g.day), room = Math.round(own * 1.5) - had; h.act('build', /Make soldiers of villagers/); h.row(new RegExp(`^${room} villagers`)); assert.equal(L.menNow(p, g.rec(p), g.day), had + room); assert.equal(L.folkNow(p, g.rec(p)), folk - room);
  h.act('build', /Build it \(500/); g.day += 2; await g.run(1); h.act('build', /Drill/); assert.ok(g.rec(p).q >= 12); const q = g.rec(p).q; g.day += 60; await g.run(1); assert.equal(g.rec(p).q, 40, `${q}, then the most level 1 teaches`);
  g.rec(p).s = 1; g.day += 1; await g.run(1); assert.ok(g.rec(p).q < 40, 'new men dilute the old');
  assert.ok(L.oddsOf(10, 10, 1 + B.skillEdge(100) / 100) > L.oddsOf(10, 10) + 15);
});
test('WILD LANDS: held by bandits and worse, no lord and no law; won in a fight they become the player\'s, and settlers come', async () => {
  const { g, h } = await HALL({ places: () => WILDS }); const k = L.keyOf(WILDS[2]); g.at = WILDS[2]; await g.run(1);
  assert.equal(g.pol.stance(102, 102), 'wild'); assert.equal(g.pol.hud().stance, 'wild'); assert.ok(g.said.some((s) => /held by bandits/.test(s))); assert.equal(L.folkNow(WILDS[2], null), 0);
  g.pol.open(); assert.deepEqual(h.ctrl.tabs().map((x) => x.id).includes('vote'), false); const legal = g.legal; h.act('town', /Attack Old Farm/); h.row(/alone/); assert.ok(g.pol.battling); assert.equal(g.legal, legal, 'no crime');
  await g.run(5); assert.ok(g.foes.length && g.foes.every((f) => R.WILD.bandits.kinds.length)); await g.winFight(); g.press(/Claim this land/);
  assert.equal(g.pol.stance(102, 102), 'mine'); assert.ok(g.rep(PLACES[0]) > 0, 'the neighbours are glad'); assert.equal(g.rec(WILDS[2]).v, 5); S_().hit = g.day; g.day += 3; await g.run(1); assert.ok(g.rec(WILDS[2]).v > 5); assert.ok(L.incomeOf(WILDS[2], g.rec(WILDS[2]), g.day) >= 0);
  g.pol.open(); assert.ok(h.ctrl.tabs().some((x) => x.id === 'build'));
  // marched on from a town, unseen
  g.at = PLACES[0]; await g.run(1); g.pol.force('lord'); g.rec(PLACES[0]).b = { barracks: 3 }; g.rec(PLACES[0]).s = 25; h.act('town', /March on/); h.row(/Ruin of Gha \(orcs\)/); h.row(/Nobody else/); g.day += 4; await g.run(1);
  assert.ok(['mine', 'wild'].includes(g.pol.stance(106, 103)) && k);
});
test('WILD LANDS: their raid robs a town and does not rule it', async () => {
  const { g } = await HALL({ places: () => WILDS }); g.pol.force('lord'); const r = g.rec(PLACES[0]); r.s = 0; r.g = 500; const S = S_(); S.wars = [{ a: L.keyOf(WILDS[2]), b: L.keyOf(PLACES[0]), day: g.day, n: 9 }]; g.at = null; g.day += 1; await g.run(1);
  assert.equal(r.l.me, 'me1'); assert.equal(Math.floor(r.g) < 60, true); assert.ok(L.folkNow(PLACES[0], r) < L.folkOf(PLACES[0])); assert.ok(g.said.some((s) => /have sacked Aford/.test(s)));
});
test('THE LAND: every pixel its nearest holding\'s, no sea, no other region; the picture says whose', () => {
  const holds = [P('a', 10, 10, 0), P('b', 16, 10, 2), P('c', 60, 60, 2)], c = R.claimCells(holds, (x) => x !== 12);
  const at = (x, y) => c.own[(y - c.y0) * c.w + x - c.x0];
  assert.equal(at(10, 10), 0); assert.equal(at(16, 10), 1); assert.equal(at(12, 10), R.NO_LAND); assert.equal(at(13, 10), 0, 'the city reaches farther'); assert.equal(at(35, 35), R.NO_LAND); assert.equal(at(60, 60), 2);
  const pic = R.drawLand(c, (i) => ({ ink: [i * 50 + 20, 0, 0], realm: String(i) }), 4), mid = ((10 - c.y0) * 4 + 2) * pic.width + (10 - c.x0) * 4 + 2; assert.equal(pic.data[mid * 4], 20); assert.equal(pic.data.length, pic.width * pic.height * 4);
  assert.ok(R.borders(c, 3)[0].has(1)); assert.equal(R.realmNames(c, (i) => ({ realm: String(i) })).length, 3);
});
test('THE LAND: no realm wears its neighbour\'s colour', () => {
  let s = 3; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647), holds = Array.from({ length: 200 }, (_, i) => P(`h${i}`, Math.floor(r() * 70), Math.floor(r() * 70), i % 3)), c = R.claimCells(holds, () => true), realm = holds.map((_, i) => `r${i % 45}`), hue = R.hues(c, realm);
  let same = 0, all = 0; R.borders(c, holds.length).forEach((set, i) => { for (const j of set) if (realm[i] !== realm[j]) { all++; if (hue.get(realm[i]) === hue.get(realm[j])) same++; } }); assert.ok(all > 100 && same < all * 0.12, `${same} of ${all}`);
  const few = holds.map((_, i) => `r${i % 9}`), h2 = R.hues(c, few); R.borders(c, holds.length).forEach((set, i) => { for (const j of set) if (few[i] !== few[j]) assert.notEqual(h2.get(few[i]), h2.get(few[j])); });
});
test('REALM MAP: conquest colours the ground; each view draws; a place pressed says what can be done', async () => {
  const { g, h } = await HALL({ places: () => WILDS, regionAt: () => 17, reveal: () => true }); g.pol.force('lord'); g.pol.open();
  const map = (pick) => h.ctrl.view('map', pick).blocks[0], ink = (k) => { const d = map(null).data; return d.look(d.holds.findIndex((x) => x.k === k)); };
  const b = L.keyOf(PLACES[1]); assert.deepEqual(ink(L.keyOf(PLACES[0])).ink, R.LAND_INK.mine); assert.equal(ink(L.keyOf(WILDS[2])).hatch, true); const was = map(null).data.sig; assert.notDeepEqual(ink(b).ink, R.LAND_INK.mine);
  g.at = PLACES[1]; await g.run(1); g.pol.force('lord'); assert.deepEqual(ink(b).ink, R.LAND_INK.mine); assert.equal(ink(b).realm, 'me'); assert.notEqual(map(null).data.sig, was);
  for (const i of [1, 2, 0]) { map(null).modes[i].act(); for (const x of WILDS) assert.ok(!/undefined|NaN|\{\w+\}/.test(JSON.stringify(map(L.keyOf(x)).side)), x.name); const d = map(null).data; for (let j = 0; j < d.holds.length; j++) assert.equal(d.look(j).ink.length, 3); }
  const side = map(L.keyOf(WILDS[2])).side.flatMap((x) => x.items ?? []); assert.ok(side.some((x) => /^March on it from/.test(x.label))); h.sheet = null; side.find((x) => /^March/.test(x.label)).act(); assert.ok(h.sheet.rows.length);
  assert.equal(g.pol.lands().length, 1); assert.ok(map(null).data.names.some((n) => n.name));
});
test('THE SHAPES: every building is built at every level, within its land and with its men on the floor', () => {
  for (const id of B.WORKS_IDS) for (let level = 0; level <= 3; level++) {
    const m = buildWorksModel({ id, level }), [x0, x1, z0] = WORKS_LAND[id]; assert.ok(m.positions.length > 300, `${id} ${level}`);
    for (let i = 0; i < m.positions.length; i += 3) { assert.ok(Number.isFinite(m.positions[i + 1])); assert.ok(m.positions[i] >= x0 - 0.8 && m.positions[i] <= x1 + 0.8 && m.positions[i + 2] >= z0 - 0.8, `${id} ${level} ${m.positions[i]} ${m.positions[i + 2]}`); }
    for (const q of WORKS_POSTS[id]) assert.ok(q[0] > x0 && q[0] < x1);
  }
});
test('SAVE: the buildings and the training come back', async () => {
  const { g } = await HALL({ places: () => ALONE, ...site }); g.pol.force('build'); g.rec(PLACES[0]).q = 55; const kept = JSON.parse(JSON.stringify(modSaveRecords())); restoreModSaveRecords(kept); await g.run(1);
  assert.equal(B.levelOf(g.rec(PLACES[0]), 'training'), 3); assert.ok(g.rec(PLACES[0]).q >= 55); assert.equal(g.pol.works().length, B.WORKS_IDS.length);
});

test('TAX: any rate to 60, what it brings and what it costs; an old save keeps its own', () => {
  assert.equal(V.taxRate({ tax: 0 }), 10); assert.equal(V.taxRate({ tax: 2 }), 35); assert.equal(V.taxRate({ tax: 1, tx: 0 }), 0); assert.equal(V.taxRate({ tx: 900 }), 60);
  assert.ok(Math.abs(V.taxGold(20) - 0.35) < 1e-9 && V.taxPrice(20) === 1); let was = -1;
  for (let r = 0; r <= 60; r += 5) { assert.ok(V.taxGold(r) > was); was = V.taxGold(r); if (r > 20) assert.ok(V.taxName(r) < V.taxName(r - 5)); }
});
test('TAX AND WORK: the sliders set them, the days fill the store, the store pays and sells', async () => {
  const { g, h } = await HALL({ places: () => ALONE, ...site, goods: { count: () => 9, take: (_g, n) => Math.min(n, 9) } }); g.pol.force('lord'); g.pol.open(); const r = () => g.rec(PLACES[0]);
  const view = () => h.ctrl.view('work').blocks, sl = (re) => view().filter((b) => b.type === 'sliders').flatMap((b) => b.items).find((x) => re.test(x.label));
  sl(/^Tax/).set(45); assert.equal(V.taxRate(r().w), 45); assert.equal(sl(/^Tax/).text, '45%'); sl(/^Tax/).set(20);
  for (const re of [/^Cut/, /^Farm/, /^Mine/]) sl(re).set(12); assert.deepEqual(r().j, { wood: 12, fruit: 12, ore: 12 });
  sl(/^Cut/).set(9999); const j = V.jobsNow(r().j, L.folkNow(PLACES[0], r())); assert.ok(j.wood + j.fruit + j.ore <= V.jobsMost(L.folkNow(PLACES[0], r()))); assert.equal(j.ore, 12, 'nobody is taken off the other work'); sl(/^Cut/).set(12);
  for (let i = 0; i < 10; i++) { g.day++; await g.run(2); } assert.ok(r().st.wood > 8 && r().st.ore > 3 && r().st.fruit > 0, JSON.stringify(r().st)); assert.ok(r().st.wood <= V.storeMost(0));
  assert.ok(!/undefined|NaN|\{\w+\}/.test(JSON.stringify(view())));
  const act = (tab, re) => { h.sheet = null; const a = h.ctrl.view(tab).blocks.flatMap((b) => [b, ...(b.items ?? [])]).flatMap((b) => [b, ...(b.items ?? [])]).find((x) => re.test(x.label ?? '')); assert.ok(a, String(re)); a.act(); };
  const wood = Math.floor(r().st.wood); act('work', /^Bring/); assert.ok(r().st.wood >= wood + 9); const gold = g.gold; act('work', /^Sell the food/); assert.ok(g.gold > gold && r().st.fruit < 1);
  r().st = { wood: 100, fruit: 0, ore: 20 }; const had = g.gold; act('build', /^Build it \(\d+ gold, \d+ wood, \d+ ore/); assert.ok(r().st.wood < 100 && r().st.ore < 20); assert.ok(had - g.gold < B.worksGold('barracks', 0, PLACES[0]));
});
test('WORK: a worker more is never less, richer land and a leader give more', () => {
  const skills = [5, 4, 3, 1]; let was = 0; for (let n = 1; n < 90; n++) { const d = V.dayOf('wood', n, 1, 77, skills); assert.ok(d > was); was = d; }
  assert.ok(V.dayOf('ore', 10, 3, 5, []) > V.dayOf('ore', 10, 0, 5, [])); assert.ok(V.dayOf('ore', 10, 0, 5, [], 0.6) > V.dayOf('ore', 10, 0, 5, []));
  const p = V.payIn(1000, { wood: 9999, ore: 9999 }); assert.equal(p.gold, 300); assert.deepEqual(V.payIn(1000, null), { wood: 0, ore: 0, gold: 1000 });
});
test('HORSEMEN: no stables, no horses; then a share of the garrison rides, wins more, and new men on foot thin it', async () => {
  const { g, h } = await HALL({ places: () => ALONE, ...site }); g.pol.force('lord'); g.pol.open(); g.pol.force('build', 2); const r = () => g.rec(PLACES[0]); r().s = 20; r().st = { wood: 0, fruit: 200, ore: 100 };
  const btn = () => h.ctrl.view('build').blocks.flatMap((b) => b.items ?? []).flatMap((b) => b.items ?? []).find((x) => /^Train horsemen/.test(x.label)); btn().act();
  const rows = h.sheet.rows; const row = rows[rows.length - 1]; (row.act ?? row[1])(); assert.ok(r().hr > 0.3 && r().hr <= 0.35, String(r().hr)); assert.ok(r().st.fruit < 200);
  assert.ok(V.horseEdge(0.35, true, 0) > V.horseEdge(0.35, true, 100)); assert.ok(V.horseEdge(0.35, true, 40) > V.horseEdge(0.35, false, 40));
});
test('THE PEOPLE: everyone is somebody, the same each time; the dead are gone and nobody else changes', async () => {
  const all = V.people(99, 'men', 0, 400), n = V.tally(all); for (const a of V.ARTS) assert.ok(n.count(a) > 15, a); assert.deepEqual(V.people(99, 'men', 5, 1)[0], all[5]); assert.ok(all.every((p) => p.skill >= 1 && p.skill <= 5));
  assert.ok(V.saved(n) > 0 && V.saved(n) <= 0.35); const e = V.artsEdge(n, true); assert.ok(e > 3 && e < 25, String(e));
  const { g, h } = await HALL({ places: () => ALONE, ...site }); g.pol.force('lord'); g.pol.open(); const r = () => g.rec(PLACES[0]);
  const pick = () => h.ctrl.view('people').blocks.find((b) => b.type === 'rows'); const go = (re) => { const row = h.sheet.rows.find((x) => re.test(x.label ?? x[0])); assert.ok(row, String(re)); (row.act ?? row[1])(); };
  assert.ok(!/undefined|NaN|\{\w+\}/.test(JSON.stringify(h.ctrl.view('people')))); pick().items[2].act(); go(/captain/); assert.ok(r().cp.s); pick().items.at(-1).act(); go(/taught/); assert.equal(Object.keys(r().up).length, 1);
  h.ctrl.view('people').blocks[0].items[1].act(); pick().items[0].act(); go(/farmers/); assert.ok(r().fm.fruit.k >= 1); assert.ok(!/undefined|NaN|\{\w+\}/.test(JSON.stringify(h.ctrl.view('people'))));
  h.ctrl.view('people').blocks[0].items[0].act();
});
test('SAVE: people, work and horses come back, and a broken save is mended', async () => {
  const { g } = await HALL({ places: () => ALONE, ...site }); g.pol.force('lord'); Object.assign(g.rec(PLACES[0]), { j: { wood: 4 }, st: { wood: 5, fruit: 1, ore: 2 }, hr: 0.2, cp: { s: 7, a: 'medic', k: 3 }, sf: 2, up: { 7: 1 } });
  restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); const r = g.rec(PLACES[0]); assert.deepEqual([r.j, r.st, r.hr, r.cp, r.sf, r.up], [{ wood: 4 }, { wood: 5, fruit: 1, ore: 2 }, 0.2, { s: 7, a: 'medic', k: 3 }, 2, { 7: 1 }]);
  assert.deepEqual(V.cleanTown({ j: 'x', st: [], hr: 'no', cp: { s: 'a' }, fm: 4, up: [1], sf: -3 }), {}); assert.equal(V.cleanTown({ hr: 9 }).hr, 0.5);
});
test('BATTLE: people of a name fight beside the player, some on horses, and the fallen are named', async () => {
  const { g } = await HALL({ places: () => ALONE, ...site }); g.pol.force('lord'); const r = g.rec(PLACES[0]); r.s = 30; r.hr = 0.5; g.pol.force('defend', 24); await g.run(12);
  const mine = g.foes.filter((f) => f.ally); assert.ok(mine.length >= 3, String(mine.length)); assert.ok(mine.some((f) => f.townPost?.who?.name)); assert.ok(mine.some((f) => f.townMount > 0)); assert.ok(g.pol.riders().length > 0);
  const f = mine.find((x) => x.townPost?.who); f.dead = true; await g.run(3); assert.ok(g.said.some((x) => /has fallen/.test(x)), g.said.join('|'));
});

test('PEOPLES: Bretons north, Redguards south, Forebears by the sea, every order in its own kingdom', () => {
  const want = { Daggerfall: 'dragon', Anticlere: 'flame', Glenpoint: 'owl', Wayrest: 'rose', Dwynnen: 'raven', Sentinel: 'candle', Lainlyn: 'horn', Santaki: 'hawk', 'Abibon-Gora': 'wheel', Totambu: 'scarab' };
  for (const [r, o] of Object.entries(want)) assert.equal(U.ORDER_OF[REGION_NAMES.indexOf(r)], o, r); assert.equal(Object.keys(U.ORDER_OF).length, 10);
  assert.equal(U.cultureOf(17, REGION_RACES[17], true, 5), 'breton'); assert.equal(U.cultureOf(U.ORC_LAND, 0, false, 5), null); assert.equal(REGION_NAMES[U.ORC_LAND], 'Orsinium Area'); assert.equal(U.cultureOf(64, REGION_RACES[64], true, 5), null);
  let sea = 0, sand = 0; for (let i = 0; i < 400; i++) { if (U.cultureOf(20, 1, true, i * 97) === 'forebear') sea++; if (U.cultureOf(20, 1, false, i * 97) === 'crown') sand++; } assert.ok(sea > 300 && sea < 380 && sand > 300 && sand < 380, `${sea} ${sand}`);
  for (const c of U.CULTURES) { assert.equal(U.LESSONS[c].length, 3); for (const l of U.LESSONS[c]) assert.ok(U.LESSON_DOES[l].edge > 0); } assert.ok(U.lessonForce(3, 100) === 1 && Math.abs(U.lessonForce(1, 0) - 0.1) < 1e-9);
});
const CLEAN = (x) => assert.ok(!/undefined|NaN|\{\w+\}|null in/.test(JSON.stringify(x)), JSON.stringify(x).match(/.{60}(undefined|NaN|\{\w+\}).{30}/)?.[0]);
for (const [c, race, sea, head, elite] of [['breton', 0, false, /Tilt yard|chapterhouse/, /Knights of the Dragon/], ['crown', 1, false, /Hall of the Virtues of War/, /Sword-singers/], ['forebear', 1, true, /Naval garrison/, /Marines/]]) test(`SCHOOLS, ${c}: its own ground, lessons and best soldiers, in the window and in the street`, async () => {
  let k = 0; while (U.cultureOf(17, race, sea, L.seedOf({ ...PLACES[0], px: 100 + k })) !== c) k++; const home = { ...PLACES[0], px: 100 + k };
  const { g, h } = await HALL({ places: () => [home], people: () => race, sea: () => sea, here: () => home, ...site }); g.pol.force('lord'); g.pol.open(); g.pol.force('build', 3); const r = () => g.rec(home);
  assert.equal(g.pol.works().find((x) => x.id === 'training').look, 1 + U.CULTURES.indexOf(c)); assert.equal(g.pol.works().find((x) => x.id === 'mine').look, 0);
  const all = () => h.ctrl.view('build').blocks.flatMap((b) => [b, ...(b.items ?? [])]).flatMap((b) => [b, ...(b.items ?? [])]), act = (re) => { h.sheet = null; const a = all().find((x) => re.test(x.label ?? '')); assert.ok(a, String(re)); a.act(); }, row = (i) => { const x = h.sheet.rows.at(i); (x.act ?? x[1])(); };
  assert.ok(all().some((x) => head.test(x.h ?? '') && elite.test((x.lines ?? []).join(' ')))); CLEAN(h.ctrl.view('build'));
  act(/^Change what/); CLEAN(h.sheet); row(0); assert.equal(r().ls, U.LESSONS[c][1]);
  r().q = 10; act(/^Raise (knights|sword-singers|marines)/); assert.equal(r().el, undefined, 'raw men are no knights'); r().q = 80; r().s = 40; act(/^Raise (knights|sword-singers|marines)/); CLEAN(h.sheet); row(-1); assert.ok(r().el > 0.15 && r().el <= 0.2);
  h.ctrl.close?.(); g.pol.force('defend', 24); await g.run(30); const best = g.foes.filter((f) => f.townPost?.rank === 'elite'); assert.ok(best.length >= 1, 'an elite fighter stands'); assert.ok([MOBILE_TYPES.Knight, MOBILE_TYPES.Spellsword, MOBILE_TYPES.Warrior, MOBILE_TYPES.Ranger].includes(best[0].hit.mobileType)); assert.ok(best[0].entity.maxHealth > 40 && best[0].townPost.hit > 1.2);
  if (c === 'crown') assert.ok(g.foes.some((f) => f.townPost?.rank === 'foot'));
});
test('INTRIGUE: each land plots its own way, and the plots do what they say', async () => {
  const mk = async (race) => { const x = await HALL({ people: () => race, sea: () => false, ...site }); x.g.pol.force('lord'); x.g.pol.open(); return x; }, foe = L.keyOf(PLACES[1]), foe2 = PLACES[1];
  const court = () => _politicsForTests().solo.court, all = (h) => h.ctrl.view('plots').blocks;
  const plan = async (g, h, re) => { h.sheet = null; const lord = all(h).flatMap((b) => b.items ?? []).find((x) => /Bham/.test(x.meta ?? '') && x.act); lord.act(); const go = (q) => { const x = h.sheet.rows.find((y) => q.test(y.label ?? y[0])); assert.ok(x, `${q} in ${h.sheet.rows.map((y) => y.label ?? y[0])}`); h.sheet = null; (x.act ?? x[1])(); }; go(/secret/); CLEAN(h.sheet); go(re); assert.equal(court().plots.length, 1); court().plots[0].pr = 99; g.day++; await g.run(1); assert.equal(court().plots.length, 0); };
  { const { g, h } = await mk(0); CLEAN(all(h)); await plan(g, h, /informant/); assert.ok(court().eyes[foe] > g.day); await plan(g, h, /scandal/); assert.equal(Object.values(court().hooks)[0].s, 1); assert.ok(!all(h).some((b) => /Crowns or/.test(b.h ?? '')));
    await plan(g, h, /smuggler/); const at = g.day; while (g.day < at + 5) { g.day++; await g.run(1); } assert.ok(court().loot > 5); const had = g.gold; all(h).flatMap((b) => b.items ?? []).flatMap((b) => b.items ?? []).find((x) => /^Take the smug/.test(x.label ?? '')).act(); assert.ok(g.gold > had && court().loot === 0); CLEAN(all(h));
    h.sheet = null; }
  { const { g, h } = await mk(1); const was = L.menNow(foe2, g.rec(foe2), g.day); await plan(g, h, /Burn/); assert.ok(L.menNow(foe2, g.rec(foe2), g.day) < was); await plan(g, h, /merchants/); assert.ok(court().spies > g.day + 30);
    _politicsForTests().solo.wars = []; await plan(g, h, /false flag/); assert.ok(_politicsForTests().solo.wars.some((w) => w.a === foe) || g.said.concat(_politicsForTests().solo.news.map((n) => n.text)).some((x) => /marches on it with/.test(x)));
    const side = () => all(h).find((b) => /Crowns or/.test(b.h ?? '')).items; side()[0].act(); assert.equal(court().side, 'crown'); side()[1].act(); assert.equal(court().side, 'crown', 'not twice in a month'); CLEAN(all(h));
    restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(court().side, 'crown'); assert.ok(court().spies > 0); }
});
test('THE NIGHT WAR: Crowns and Forebears strike each other now and then, the same in every game', () => {
  const towns = [{ culture: 'crown' }, { culture: 'forebear' }, { culture: 'crown' }]; let n = 0; for (let d = 0; d < 1000; d++) { const x = U.covert(20, d, towns); assert.deepEqual(x, U.covert(20, d, towns)); if (x) { n++; assert.notEqual(x[0].culture, x[1].culture); } } assert.ok(n > 40 && n < 110, String(n)); assert.equal(U.covert(20, 3, [towns[0]]), null);
});
test('THE SHAPES of the three schools stand within the land', () => {
  const [x0, x1, z0] = WORKS_LAND.training; for (let look = 1; look <= 3; look++) for (let level = 1; level <= 3; level++) { const m = buildWorksModel({ id: 'training', level, look }); assert.ok(m.positions.length > 1000); for (let i = 0; i < m.positions.length; i += 3) assert.ok(Number.isFinite(m.positions[i + 1]) && m.positions[i] >= x0 - 0.8 && m.positions[i] <= x1 + 0.8 && m.positions[i + 2] >= z0 - 0.8, `${look} ${level}`); }
});
const QS = () => _politicsForTests().solo.cq;
test('THE CONQUEROR\'S ROAD: step by step, paid once, kept in the save, in the journal', async () => {
  const { g, h } = await HALL(site); const road = () => g.pol.questEntries().find((e) => e.id === 'TOWNQ:road');
  assert.match(road().name, /Swords for Hire/); assert.equal(road().questName, 'TOWN_ROAD'); CLEAN(g.pol.questEntries());
  g.pol.force('bandits', 5); let had = g.gold; await g.run(2); assert.equal(g.gold, had + 250); assert.equal(QS().at, 1); assert.match(road().name, /Lawless Ground/); await g.run(3); assert.equal(g.gold, had + 250);
  QS().ct.land = 1; await g.run(1); g.pol.force('lord'); g.pol.force('build', 1); await g.run(1); assert.equal(QS().at, 3);
  g.at = PLACES[1]; await g.run(1); g.pol.force('attack', 60); await g.run(2); await g.winFight(); g.press(/Take|Rule|lord/i); await g.run(2); assert.equal(QS().ct.take, 1); assert.equal(QS().at, 4);
  restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords()))); assert.equal(QS().at, 4); assert.match(road().name, /Friend at the Border/);
  g.pol.open(); CLEAN(h.ctrl.view('quests')); assert.ok(h.ctrl.tabs().some((x) => x.id === 'quests'));
  QS().at = 11; assert.equal(road(), undefined); CLEAN(h.ctrl.view('quests'));
});
test('JOBS: a lord asks, the player takes it on, it is paid, given up, or comes too late', async () => {
  const tracked = [], { g, h } = await HALL({ ...site, track: (id) => tracked.push(id) }); QS().at = 11;
  const jobs = () => g.pol.questEntries(), asks = () => { g.pol.open(); return h.flat('quests').filter((b) => b.type === 'acts' && b.items.some((x) => /Take the job/.test(x.label))); };
  let kinds = new Set();
  for (let d = 0; d < 120 && kinds.size < 3; d += 6) { g.day = 1000 + d; for (const p of PLACES.slice(0, 4)) { g.at = p; _politicsForTests().solo.wars = []; await g.run(1); if (!asks().length) continue; CLEAN(h.ctrl.view('quests')); QS().jobs = []; asks()[0].items[0].act(); const j = QS().jobs[0]; kinds.add(j.type); CLEAN(jobs()); assert.equal(jobs()[0].messages[0].townPlace.name, PLACES.find((x) => L.keyOf(x) === j.k).name); assert.notEqual(j.type === 'send' ? 0 : j.k, j.giver); } }
  assert.ok(kinds.size >= 2, [...kinds].join()); assert.ok(tracked.length && tracked[0].startsWith('TOWNQ:'));
  const giver = L.keyOf(PLACES[0]), k = L.keyOf(PLACES[1]), job = (x) => ({ id: `t${Math.random()}`, giver, k, end: g.day + 20, n: 9, need: 0, got: 0, ...x });
  g.at = null; QS().jobs = [job({ type: 'take' })]; let had = g.gold, name = g.rep(PLACES[0]); _politicsForTests().solo.rec[k] = { ..._politicsForTests().solo.rec[k], l: { me: 'me1', name: 'V' } }; await g.run(1); assert.ok(g.gold > had); assert.equal(QS().jobs.length, 0); assert.ok(g.rep(PLACES[0]) > name);
  QS().jobs = [job({ type: 'send', k: giver, need: 3 })]; await g.run(1); assert.equal(QS().jobs.length, 1); name = g.rep(PLACES[0]); had = g.gold; g.day += 21; await g.run(1); assert.equal(QS().jobs.length, 0); assert.ok(g.gold <= had);
  QS().jobs = [job({ type: 'weaken', k: L.keyOf(PLACES[2]), need: 0 })]; const n = QS().jobs.length; h.flat; g.at = PLACES[0]; await g.run(1); g.pol.open(); h.act('quests', /Give it up/); assert.equal(QS().jobs.length, n - 1);
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1, solo: { cq: { at: 99, jobs: [{ id: 1 }, 'x', null], ct: { take: 'z' }, gone: { a: 'b' } } } } }); assert.deepEqual(QS().jobs, []); g.pol.questEntries();
});
