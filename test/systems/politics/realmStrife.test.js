// THE REALM IN DANGER (Daggerfall Ultimate): the right to rule, lords with wishes, factions and civil war, the succession, the table, coalitions, hostages, long winters.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../../../src/systems/politics/strifeLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

const P = (name, px, py, type = 2, region = 17) => ({ name, px, py, type, region });
const PLACES = [P('Aford', 100, 200), P('Bham', 104, 200), P('Cwick', 103, 206, 1), P('Dtown', 110, 204, 0), P('Eton', 98, 204), P('Fham', 107, 198), P('Gwick', 112, 199, 1), P('Hport', 96, 210, 1), P('Irow', 101, 209), P('Wone', 107, 212, 2, 18), P('Wtwo', 111, 213, 1, 18), P('Wayrest', 118, 216, 0, 18), P('Wfour', 105, 214, 2, 18)];
const key = (n) => L.keyOf(PLACES.find((p) => p.name === n));
function game(over = {}) {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = { day: 150000, at: PLACES[0], gold: 1e6, said: [], win: null, roll: 0.1, who: 'me1', foes: [] };
  while (R.seasonAt(g.day).s !== 'summer' || R.seasonAt(g.day).to - g.day < 120) g.day++;
  g.pol = createTownPolitics({
    solo: true, on: () => true, strife: () => true, winters: () => true, heirs: () => g.heirs ?? [], day: () => g.day, minute: () => 720, places: () => PLACES, here: () => g.at, outdoors: () => true, pixel: () => ({ px: 105, py: 201 }), stealth: () => 40, feet: () => [0, 0, 0], ahead: () => [0, 1], busy: () => g.win != null, region: () => 17,
    regionName: (r) => ({ 17: 'Daggerfall', 18: 'Wayrest' })[r] ?? '?', rulesRegion: () => false, who: () => g.who, name: () => 'Vishesh', level: () => 10, personality: () => 60, speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)), give: (n) => { g.gold += n; }, say: (x) => g.said.push(x), choose: (lines, options) => { g.win = { lines, options }; },
    person: (s) => `P${s}`, drawn: () => false, danger: () => false, crime: () => 0, offence() {}, disgrace() {}, stand: async (hit) => { const f = { ai: { get speed() { return 3; } }, entity: { maxHealth: 40, health: 40 }, hit, ally: !!hit.spawn.allied }; g.foes.push(f); return f; }, inPool: () => true, remove() {}, dead: () => false, roll: () => g.roll, ...over });
  g.s = () => _politicsForTests().solo; g.x = () => g.pol.strife.X();
  g.press = (re) => { const w = g.win, o = w.options.find((x) => re.test(x.label)); assert.ok(o, `${re} in ${w.options.map((x) => x.label)}`); o.action(); if (g.win === w) g.win = null; };
  g.pol.frame(0.5); g.win = null; g.s().born = 0; g.s().wars = []; g.s().house = null;
  g.hold = (n, men = 40) => { g.s().rec[key(n)] = { r: 1, l: { me: 'me1', name: 'Vishesh' }, w: { tax: 1, curfew: 0, arms: 0, levy: 0, vote: 0 }, g: 500, s: men }; };
  g.serve = (n, men = 20) => { g.s().rec[key(n)] = { r: 1, s: men }; g.s().ties[key(n)] = { a: 1, v: 1 }; };
  return g;
}

test('THE RIGHT TO RULE: towns taken by the sword alone weigh on it, charters and a blessing mend it, and a usurper frightens more', () => {
  const lg = (r, n) => R.legitimacy({ lands: Array.from({ length: n }, () => ({ right: r, worth: 3 })), honour: 50, brands: 0, blessed: false, crown: false, unsure: 0 });
  assert.ok(lg('sword', 1) < 40 && lg('sword', 5) < lg('sword', 1)); assert.ok(lg('charter', 3) > 60); assert.ok(R.fearFactor(20) > R.fearFactor(80));
  const g = game(); g.hold('Aford'); g.hold('Bham'); const st = g.pol.strife, was = st.rule.lg();
  st.rule.took(key('Bham'), 'none'); assert.equal(st.rule.right(key('Bham')), 'sword'); assert.ok(st.rule.lg() < was);
  st.rule.given(key('Bham'), 'charter'); assert.ok(st.rule.lg() >= was); const gold = g.gold; st.rule.bless(); assert.ok(g.gold < gold && g.x().bl > g.day);
  g.hold('Cwick'); g.x().rt[key('Cwick')] = 'sword'; assert.equal(g.pol.strife.rule.right(key('Cwick')), 'sword');
});
test('LOYALTY: a large realm is harder to hold; a seat, a hostage and dread over a coward help; what each wants follows from what they are', () => {
  const b = { p: 12345, kind: 'vassal', opinion: 10, trust: 45, rep: 0, mood: 0, strain: R.strainOf(1, 2), lg: 50, dread: 0, seat: false, unsure: 0, hostage: false };
  assert.ok(R.loyaltyOf({ ...b, strain: R.strainOf(8, 8) }) < R.loyaltyOf(b)); assert.ok(R.loyaltyOf({ ...b, seat: true }) > R.loyaltyOf(b)); assert.ok(R.loyaltyOf({ ...b, hostage: true }) > R.loyaltyOf(b)); assert.ok(R.loyaltyOf({ ...b, lg: 10 }) < R.loyaltyOf(b));
  const g = game(); g.hold('Aford'); g.serve('Bham'); const x = g.pol.strife.lords.one(key('Bham')), m = g.pol.strife.lords.mood(x), n = g.pol.strife.lords.loyal(x);
  m.w = 'gold'; g.pol.strife.lords.page(key('Bham')); g.press(/Give them \d+ gold/); assert.equal(m.w, null); assert.ok(g.pol.strife.lords.loyal(x) > n);
  m.w = 'office'; g.pol.strife.lords.page(key('Bham')); g.press(/master of coin/); assert.equal(g.x().cn.coin, key('Bham'));
  m.w = 'glory'; g.pol.strife.lords.glory(); assert.equal(m.w, null);
  m.w = 'gold'; m.d = g.day - R.WANT_DAYS; const low = m.n; g.pol.strife.lords.day(g.day); assert.ok(m.n < low, 'one kept waiting is the worse for it');
});
test('THE COUNCIL: a bitter master of coin skims, is found out, and can be fined, thrown out or killed', () => {
  const g = game(); g.hold('Aford'); g.serve('Bham'); const st = g.pol.strife; st.lords.sit('coin', key('Bham')); st.lords.mood(st.lords.one(key('Bham'))).n = -60;
  assert.equal(st.lords.treason('coin'), 'skims'); const r = g.s().rec[key('Aford')], had = r.g; st.lords.day(g.day); assert.ok(r.g < had);
  g.roll = 0; st.lords.audit('coin'); g.press(/Throw them off/); assert.equal(g.x().cn.coin, undefined);
});
test('CIVIL WAR: lords who have had enough ask, then rise; of the rest some ride for the crown and some wait; won, they are judged', () => {
  const g = game(); g.hold('Aford', 30); for (const n of ['Bham', 'Cwick', 'Eton', 'Fham', 'Dtown']) g.serve(n, 30); g.s().rec[key('Bham')].s = 60; g.s().rec[key('Cwick')].s = 60;
  const st = g.pol.strife, mood = (n, v) => { st.lords.mood(st.lords.one(key(n))).n = v; }; mood('Bham', -60); mood('Cwick', -60); mood('Eton', 60); mood('Fham', 60);
  for (let i = 0; i < 24 && !g.x().f.some((f) => f.u != null); i++) { g.day++; st.war.day(g.day); mood('Bham', -60); mood('Cwick', -60); }
  const f = g.x().f.find((y) => y.u != null); assert.ok(f, 'a letter came'); assert.ok(st.waiting()); g.win = null; st.ask(); assert.match(g.win.lines[0], /letter/); g.press(/Burn the letter/);
  const cw = g.x().cw; assert.ok(cw.k.includes(key('Bham'))); assert.ok(st.war.rebel(key('Bham')) && g.pol.crown.atWar(key('Bham'))); assert.equal(g.s().ties[key('Bham')].v, undefined);
  assert.ok(Object.values(cw.sd).includes(1), 'some ride for the player');
  for (let i = 0; i < 9 && !g.s().wars.some((w) => w.cv); i++) { g.day++; st.war.day(g.day); } assert.ok(g.s().wars.some((w) => w.cv), 'they march');
  assert.equal(g.pol.crown.cause(key('Bham')), 'reconquest'); g.pol.crown.blow(key('Bham'), 90); g.s().wars = []; st.war.day(g.day + 1); assert.equal(g.x().cw, null);
  g.win = null; st.ask(); g.press(/Pardon them all/); assert.equal(g.s().ties[key('Bham')].v, 1); assert.ok(g.x().h > 50);
  assert.equal(R.rides(50, 7, 0), 0); assert.equal(R.rides(50, 7, 90), 1); assert.equal(R.rides(20, 7, 0), -1);
});
test('CIVIL WAR: to yield is to lose them, and a captain takes the town along', () => {
  const g = game(); g.hold('Aford'); g.hold('Bham'); g.hold('Eton'); const st = g.pol.strife;
  st.war.civil({ t: 'free', k: [key('Bham')], d: g.day }, g.day); assert.ok(!g.s().rec[key('Bham')].l.me); assert.ok(st.war.rebel(key('Bham')));
  st.war.table(); g.press(/give them what they want/); assert.equal(g.x().cw, null); assert.ok(g.pol.crown.truced(key('Bham')));
});
test('THE SUCCESSION: partition divides a realm, one heir keeps it whole; whoever comes after is unsure on the seat', () => {
  const lands = [{ k: 'a', worth: 1, home: true }, { k: 'b', worth: 8 }, { k: 'c', worth: 3 }, { k: 'd', worth: 3 }];
  const p = R.divide(lands, 3, 'partition'); assert.equal(p[0][0], 'a'); assert.ok(p[1].length && p[2].length); assert.equal(p.flat().length, 4); assert.equal(R.divide(lands, 3, 'eldest')[0].length, 4);
  assert.ok(R.unsureOf(100, 100) > R.unsureOf(100, 140)); assert.equal(R.unsureOf(100, 200), 0);
  const g = game(); g.hold('Aford'); g.hold('Bham'); g.hold('Cwick'); g.serve('Eton'); const w = { ...g.pol.will(), id: 'f-1', others: ['Mara'] };
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } }); g.who = 'me2'; assert.ok(g.pol.inherit(w));
  const all = ['Aford', 'Bham', 'Cwick'].map((n) => g.s().rec[key(n)].l); assert.ok(all.some((l) => l.me === 'me2') && all.some((l) => l.n === 'Mara')); assert.ok(!all.some((l) => l.me === 'me1'));
  assert.equal(g.s().ties[key('Eton')].v, 1); assert.ok(g.pol.strife.rule.unsure() > 10); assert.equal(g.pol.inherit(w), false, 'once');
});
test('CROWNS IN DISPUTE: a dead king may leave several who would be king, with houses and neighbours behind them, until one is crowned', () => {
  const g = game(), st = g.pol.strife; let d = g.day; while (R.claimants(17, d, false) < 2) d++; g.day = d; assert.ok(st.war.dispute(17, d));
  const x = g.x().su[17]; assert.ok(x.c.length >= 2); g.pol.strife.war.disputePage(17); g.press(/Declare for/); assert.equal(x.me, 0); assert.ok(x.c[0].s > 0);
  st.war.fought({ su: 17, si: 0, sj: 1 }, true); st.war.fought({ su: 17, si: 0, sj: 1 }, true); x.c[0].s = 90; const gold = g.gold; st.war.disputeDay(17, d + 1); assert.equal(g.x().su[17], undefined); assert.ok(g.gold > gold, 'the one backed remembers');
  assert.equal(st.war.dispute(17, d + 2, true), true, 'a shamed heir is always disputed');
});
test('THE TABLE: several things are asked at once, each dearer with the next, and the fear of it is told before it is sealed', () => {
  assert.ok(R.bill([30, 20, 15]) > 65); assert.equal(R.bill([-25]), -25);
  const g = game(); g.hold('Aford', 60); const k = key('Gwick'), crown = g.pol.crown; crown.declare(k); const top = crown.root(k); g.s().cr.dw[top].n = 95;
  crown.peacePage(k); assert.match(g.win.options[0].label, /Stop as things stand/); g.press(/They pay \d+ gold \(/); g.press(/hostage \(20\)/); assert.match(g.win.options[0].label, /Seal this peace/); assert.match(g.win.options[0].label, new RegExp(`score ${R.bill([15, 20])}`));
  const gold = g.gold; g.press(/Seal/); assert.ok(g.gold > gold); assert.ok(g.pol.strife.peace.holds(top)); assert.equal(g.s().cr.dw[top], undefined); assert.ok(crown.truced(k));
});
test('HOSTAGES: one sent home is a friend made; one killed is a brand, a feud, and dread', () => {
  const g = game(); g.hold('Aford'); const st = g.pol.strife, k = key('Cwick'); st.peace.take(k); const h = st.X().h; st.peace.free(st.X().hs[0]); assert.ok(st.X().h > h && !st.peace.holds(k));
  st.peace.take(k); st.peace.kill(st.X().hs[0]); assert.equal(st.X().br[0].t, 'child'); assert.ok(st.rule.feud(k)); assert.ok(g.pol.strife.reasons(k).some(([, n]) => n === -60)); assert.ok(st.X().dr > 20);
});
test('GUEST RIGHT: murder at the table all but wins the war, and is never forgiven', () => {
  const g = game(); g.hold('Aford'); const k = key('Cwick'), st = g.pol.strife; g.pol.crown.declare(k); const w = g.s().cr.dw[g.pol.crown.root(k)], n = w.n; g.roll = 0; st.peace.redFeast(k, 99); assert.ok(w.n >= n + 50); assert.equal(st.X().br[0].t, 'guest'); assert.ok(st.X().h < 20);
});
test('COALITIONS: the frightened swear together, all come when one is touched, and beaten they part', () => {
  const g = game(); g.hold('Aford', 200); g.s().cr.ae[17] = 95; const st = g.pol.strife; for (let i = 0; i < 12; i++) { g.day++; st.peace.coalDay(g.day); }
  const c = g.x().co[17]; assert.ok(c?.k.length >= 2); assert.ok(st.peace.helpers(c.k[0]).length); g.pol.crown.declare(c.k[0]); assert.ok(c.war); assert.ok(g.pol.crown.atWar(c.k[1]));
  st.peace.blow(c.k[1], 50); st.peace.coalDay(g.day); assert.equal(g.x().co[17], undefined); assert.ok(g.pol.crown.truced(c.k[0]));
});
test('LONG WINTERS: no two the same; fields give little, towns eat their stores and then starve, and armies melt on the road', () => {
  const n = new Set(); for (let e = 480; e < 500; e++) for (let d = e * R.ERA; d < (e + 1) * R.ERA; d++) { const x = R.seasonAt(d); assert.ok(d >= x.from && d < x.to); if (x.s === 'winter' && d === x.from) n.add(x.to - x.from); }
  assert.ok(n.size > 12 && Math.min(...n) >= 30 && Math.max(...n) > 80);
  const g = game(); g.hold('Aford'); while (R.seasonAt(g.day).s !== 'winter') g.day++; const r = g.s().rec[key('Aford')], w = g.pol.strife.winter; r.st = { wood: 0, fruit: 100, ore: 0 }; w.day(g.day); assert.ok(r.st.fruit < 100); assert.ok(w.harvest() < 0.2);
  r.st.fruit = 0; const folk = L.folkNow(PLACES[0], r), men = r.s; w.day(g.day + 1); assert.ok(L.folkNow(PLACES[0], r) < folk && r.s < men); w.buy(key('Aford'), 50); assert.equal(Math.round(r.st.fruit), 50);
  const war = { a: key('Cwick'), b: key('Aford'), day: g.day + 5, n: 50 }; g.s().wars = [war]; w.day(g.day + 1); assert.ok(war.n < 50);
});
test('KEPT: it all comes back from a save, and nonsense does not', () => {
  const g = game(); g.hold('Aford'); g.serve('Bham'); const st = g.pol.strife; st.rule.did('kin'); st.lords.sit('hand', key('Bham')); st.war.civil({ t: 'free', k: [key('Bham')], d: g.day }, g.day);
  const x = JSON.parse(JSON.stringify(st.X())); assert.deepEqual(JSON.parse(JSON.stringify(R.cleanStrife(x))), x);
  const saved = modSaveRecords(); restoreModSaveRecords(saved); assert.equal(_politicsForTests().solo.rs.cw.k[0], key('Bham'));
  assert.deepEqual(R.cleanStrife({ rt: { x: 'sword' }, f: [1], cw: {}, co: { 1: {} }, q: 'no', h: 'x' }), R.freshStrife());
});
test('A YEAR OF IT: a realm left to itself turns its days without a fault, and every page can be read', () => {
  const g = game({ roll: undefined }); g.hold('Aford', 60); g.hold('Bham'); g.hold('Eton'); for (const n of ['Cwick', 'Fham', 'Gwick', 'Hport']) g.serve(n);
  g.s().cr.ae[17] = 60; let wars = 0;
  for (let i = 0; i < 400; i++) { g.day++; g.pol.frame(0.5); if (g.win) { const o = g.win.options; g.win = null; o[i % o.length].action(); g.win = null; } wars += g.s().wars.length; for (const tab of ['rule', 'lords', 'seasons']) assert.ok(g.pol.strife.view(tab).length); }
  assert.ok(wars > 0);
});
test('NO QUESTION IN A FIGHT: a letter waits while somebody near means harm', () => {
  let danger = true; const g = game({ danger: () => danger }); g.hold('Aford'); g.serve('Bham', 60); const st = g.pol.strife; st.X().f = [{ t: 'free', k: [key('Bham')], d: g.day, u: g.day }]; st.queue({ t: 'ultimatum', a: 'free' });
  g.win = null; g.pol.frame(1); g.pol.frame(1); assert.equal(g.win, null); danger = false; g.pol.frame(1); g.pol.frame(1); assert.match(g.win.lines[0], /letter/);
});
