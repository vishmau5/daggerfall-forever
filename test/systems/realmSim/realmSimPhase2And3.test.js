// HEADLESS PHASE 2 (CK3-Style) & PHASE 3 (Grand Strategy) REALM SIMULATION TESTS (Daggerfall Ultimate).
import test from 'node:test';
import assert from 'node:assert/strict';
import { create, pass } from '../../../src/systems/realmSim/state.js';
import * as P from '../../../src/systems/realmSim/characters.js';
import * as O from '../../../src/systems/realmSim/opinions.js';
import * as T from '../../../src/systems/realmSim/titles.js';
import * as D from '../../../src/systems/realmSim/dynasties.js';
import * as Cn from '../../../src/systems/realmSim/council.js';
import * as St from '../../../src/systems/realmSim/stress.js';
import * as Sc from '../../../src/systems/realmSim/secrets.js';
import * as Al from '../../../src/systems/realmSim/alliances.js';
import * as W from '../../../src/systems/realmSim/wars.js';
import * as F from '../../../src/systems/realmSim/factions.js';
import * as Sch from '../../../src/systems/realmSim/schemes.js';
import * as Es from '../../../src/systems/realmSim/estates.js';
import * as Tr from '../../../src/systems/realmSim/trade.js';
import * as Co from '../../../src/systems/realmSim/coalitions.js';
import * as Ct from '../../../src/systems/realmSim/control.js';
import * as Nm from '../../../src/systems/realmSim/numidium.js';
import * as Mb from '../../../src/systems/realmSim/mapBridge.js';
import * as Pmo from '../../../src/ui/politicalMapOverlay.js';
import { createPoliticalMapBridge } from '../../../src/render/politicalMapBridge.js';
import { getGrandStrategyMods, setGrandStrategyModsProvider } from '../../../src/systems/politics/grandStrategyBridge.js';
import { evaluateTravelInterruption, TRAVEL_EVENT_TYPE } from '../../../src/systems/living/travelDirector.js';
import { apply } from '../../../src/systems/realmSim/commands.js';
import { die } from '../../../src/systems/realmSim/succession.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { createScheduler } from '../../../src/systems/realmSim/scheduler.js';

const REGIONS = [5, 9, 17, 18, 19, 20, 21, 22, 23, 26, 32, 33];
const LANDS = REGIONS.map((r, idx) => ({
  r,
  seat: `${r},0`,
  people: r === 20 || r === 22 ? 1 : 0,
  at: [(idx % 4) * 50, Math.floor(idx / 4) * 60],
  towns: Array.from({ length: 8 }, (_, j) => ({
    k: `${r},${j}`,
    p: ((r * 1009 + j * 13 + 7777) * 2654435) % 0x7fffffff,
  })),
}));

const world = (seed = 42) => create({ seed, day: 150000, lands: /** @type {any} */ (LANDS) });
const snapOf = (s, day, more = {}) => ({
  day,
  holders: {},
  men: Object.fromEntries(
    Object.values(s.titles)
      .filter((t) => t.tier === 'county')
      .map((t) => [t.id, 20 + (t.region * 5 + Number(t.place.split(',')[1]) * 7) % 50]),
  ),
  beside: Object.fromEntries(REGIONS.map((r) => [r, REGIONS.filter((q) => q !== r)])),
  bound: [],
  busy: [],
  near: [],
  served: {},
  named: {},
  ...more,
});

// ---- PHASE 2 TESTS ----

test('Phase 2.1: Noble Houses (Gothryd, Woodborne, Akorithi, Direnni), yearly aging, Partition vs Primogeniture & Succession Crises', () => {
  const s = world(11);
  assert.equal(D.houseOf(s, s.chars[s.titles['d.17'].holder])?.name, 'House Gothryd');
  assert.equal(D.houseOf(s, s.chars[s.titles['d.23'].holder])?.name, 'House Woodborne');
  assert.equal(D.houseOf(s, s.chars[s.titles['d.20'].holder])?.name, 'House Akorithi');
  assert.equal(D.houseOf(s, s.chars[s.titles['d.9'].holder])?.name, 'House Direnni');

  // Yearly aging & prestige accrual
  const h17 = D.houseOf(s, s.chars[s.titles['d.17'].holder]);
  const prestigeBefore = h17.prestige;
  const out = [];
  D.yearlyTick(s, out);
  assert.ok(h17.prestige > prestigeBefore, 'yearly tick accrues house prestige');

  // Primogeniture keeps all titles on eldest; Partition splits secondary titles
  const ruler = s.chars[s.titles['d.17'].holder];
  const mate = s.chars[ruler.spouse];
  const childA = P.bear(s, ruler, mate, 22);
  const childB = P.bear(s, ruler, mate, 20);
  childB.traits = [10, 0, 5]; // Ambitious rival
  const extraCounty = s.titles['c.18,2'];
  pass(s, extraCounty, ruler.id);
  T.index(s);
  s.titles['k.17'].law = 'partition';
  s.titles['d.17'].law = 'partition';
  // Ensure at least one vassal dislikes the eldest heir so a succession crisis ignites
  const vassals = T.vassalsOf(s, ruler.id);
  for (const v of vassals.slice(0, 3)) O.remember(s, v, childA.id, 'seized', -40);
  const heir = die(s, ruler, 'age', undefined, out);
  assert.ok(heir, 'heir inherits');
  assert.notEqual(extraCounty.holder, heir.id, 'partition splits secondary county to sibling');
  assert.ok(out.some((e) => e.t === 'successionCrisis'), 'adult rival + angry vassals ignite a Succession Crisis');
  assert.ok(s.factions.some((f) => f.against === heir.id && f.aim === 'claim'), 'Claimant Faction seeded');
});

test('Phase 2.2: 5 Council roles, Powerful Vassals -40 opinion penalty & Liberty/Claimant faction pressure', () => {
  const s = world(12);
  const snap = snapOf(s, s.day);
  const liegeId = s.titles['d.23'].holder;
  const pvs = Cn.powerfulVassals(s, snap, liegeId);
  assert.ok(pvs.length >= 2, 'identifies powerful vassals');

  // Initialize council and fill with weaker vassals, leaving top powerful vassal excluded
  const allVassals = T.vassalsOf(s, liegeId);
  const weak = allVassals.filter((v) => !pvs.includes(v));
  const out = [];
  Cn.COUNCIL_ROLES.forEach((role, i) => {
    if (weak[i]) Cn.appoint(s, liegeId, role, weak[i], out);
  });
  const snubbed = pvs[0];
  assert.equal(Cn.isExcludedPowerfulVassal(s, liegeId, snubbed, snap), true);
  const reasons = O.reasons(s, snubbed, liegeId);
  assert.ok(reasons.some(([why, val]) => why === 'council_snub' && val === -40), 'excluded powerful vassal suffers -40 opinion penalty');

  // Seating the powerful vassal flips penalty to +10 council seat bonus
  apply(s, { t: 'appoint', liege: liegeId, role: 'courtMage', who: snubbed }, out);
  assert.equal(Cn.roleOf(s, liegeId, snubbed), 'courtMage');
  assert.ok(O.reasons(s, snubbed, liegeId).some(([why, val]) => why === 'council' && val === 10), 'seated councillor gets +10 bonus');
  assert.ok(Cn.councilBonuses(s, liegeId).courtMageStressRelief >= 0);

  // Excluded powerful vassal joins Liberty/Claimant faction
  const snubbed2 = pvs[1];
  O.remember(s, snubbed2, liegeId, 'seized', -30);
  s.chars[liegeId].dread = 0;
  F.weigh(s, snap, liegeId, out);
  const fac = s.factions.find((f) => f.against === liegeId);
  assert.ok(fac && fac.members.includes(snubbed2), 'excluded powerful vassal joins faction');
  assert.ok(fac.aim === 'dues' || fac.aim === 'claim', 'prefers Liberty (dues) or Claimant (claim) faction');
});

test('Phase 2.3: Ruler Stress meter tied to Traits, Mental Breaks, Secrets & Spymaster discovery into Hooks', () => {
  const s = world(13);
  const out = [];
  const liegeId = s.titles['d.17'].holder;
  const liege = s.chars[liegeId];
  liege.traits = [4, 6, 14]; // Honest, Just, Kind
  const delta = St.stressDeltaForAction(liege, 'murder');
  assert.ok(delta >= 70, `honest/just/kind ruler gains heavy stress (${delta}) from murder`);

  // Push past Level 1 Mental Break (100)
  St.addStress(s, liege, 110, out);
  assert.ok(out.some((e) => e.t === 'stressBreak' && e.level === 1), 'crossing 100 triggers Level 1 stressBreak');

  // Secrets: Spymaster uncovers Daedric pact / murder plot and turns it into a Strong Hook
  const vassalId = T.vassalsOf(s, liegeId)[0];
  const vassal = s.chars[vassalId];
  const sc = Sc.addSecret(s, 'daedric_pact', vassalId);
  assert.ok(sc, 'secret added');
  sc.knownBy.push(liegeId);
  const hook = Sc.blackmailSecret(s, liegeId, sc.id, out);
  assert.ok(hook && hook.strong === true, 'blackmailing Daedric pact yields a Strong Hook');
  assert.ok(Sch.hookOn(s, liegeId, vassalId)?.strong, 'hook stored on state');
  assert.ok((vassal.stress ?? 0) > 0, 'blackmailed victim gains stress');

  // Exposing another secret fires secretExposed & lowers vassal/liege opinion
  const sc2 = Sc.addSecret(s, 'illegitimate_heir', vassalId);
  sc2.knownBy.push(liegeId);
  assert.equal(Sc.exposeSecret(s, liegeId, sc2.id, out), true);
  assert.equal(sc2.exposed, true);
  assert.ok(out.some((e) => e.t === 'secretExposed' && e.kind === 'illegitimate_heir'));
});

test('Phase 2.4: Marriage Alliances (defensive call-to-arms) & War Score / Exhaustion (Enforced, White Peace, Surrender)', () => {
  const s = world(14);
  const snap = snapOf(s, s.day);
  const out = [];
  const df = s.titles['d.17'].holder;
  const wy = s.titles['d.23'].holder;
  const sn = s.titles['d.20'].holder;

  // Form defensive marriage alliance between Wayrest and Sentinel
  const al = Al.formMarriageAlliance(s, wy, sn, [wy, sn], out);
  assert.ok(al);
  assert.equal(Al.areAllied(s, wy, sn), true);
  assert.ok(W.collectDefensiveAllies(s, df, wy).includes(sn), 'Sentinel called as defensive ally when Wayrest is attacked');

  // Enforced Demands via War Score >= 100
  const w1 = { a: 'd.17', b: 'd.18', cause: /** @type {const} */ ('claim'), since: s.day, by: df, score: 95, exhaustionA: 20, exhaustionB: 60, battles: 2, sieges: 1, ticking: 10, lastTick: s.day - 25 };
  s.wars.push(w1);
  // Make attacker overwhelmingly stronger so battle pushes score to 100
  s.chars[df].skills.martial = 20;
  s.chars[s.titles['d.18'].holder].skills.martial = 1;
  snap.men['c.17,0'] = 500;
  W.advanceWar(s, snap, w1, out);
  const e1 = out.find((e) => e.t === 'warSettled' && e.b === 18);
  assert.ok(e1 && e1.outcome === 'enforced', `expected enforced outcome, got ${JSON.stringify(e1)}`);

  // White Peace via mutual high exhaustion
  const w2 = { a: 'd.21', b: 'd.22', cause: /** @type {const} */ ('claim'), since: s.day, by: s.titles['d.21'].holder, score: 0, exhaustionA: 80, exhaustionB: 80, battles: 4, sieges: 0, ticking: 0, lastTick: s.day - 25 };
  s.wars.push(w2);
  W.advanceWar(s, snap, w2, out);
  const e2 = out.find((e) => e.t === 'warSettled' && e.b === 22);
  assert.ok(e2 && e2.outcome === 'white_peace', `expected white_peace, got ${JSON.stringify(e2)}`);
});

test('Phase 2.5: WebGL2 Political Map Modes bridge (Realm, Opinion, Dread, Faction) with dirty-checked GL uploads', () => {
  const s = world(15);
  const snap = snapOf(s, s.day);
  let texUploads = 0;
  const mockGl = /** @type {any} */ ({
    TEXTURE_2D: 1, TEXTURE_MIN_FILTER: 2, TEXTURE_MAG_FILTER: 3, TEXTURE_WRAP_S: 4, TEXTURE_WRAP_T: 5,
    NEAREST: 6, CLAMP_TO_EDGE: 7, RGBA: 8, UNSIGNED_BYTE: 9,
    createTexture: () => ({ id: 1 }),
    bindTexture: () => {},
    texParameteri: () => {},
    texImage2D: () => {},
    texSubImage2D: () => { texUploads++; },
    deleteTexture: () => {},
  });

  const bridge = createPoliticalMapBridge(mockGl);
  assert.equal(bridge.mode, 'off');
  assert.equal(bridge.sync(s, snap, 'P:me'), true);
  assert.equal(texUploads, 0, 'off mode performs zero GL uploads');

  for (const mode of /** @type {const} */ (['realm', 'opinion', 'dread', 'faction'])) {
    bridge.setMode(mode);
    const before = texUploads;
    assert.equal(bridge.sync(s, snap, 'P:me'), true, `${mode} uploads once on mode change`);
    assert.equal(texUploads, before + 1);
    assert.equal(bridge.sync(s, snap, 'P:me'), false, `${mode} is a zero-cost O(1) cache hit on repeat frames`);
    assert.equal(texUploads, before + 1);
    const rgba = bridge.getRegionRgba(17);
    assert.equal(rgba.length, 4);
    if (mode === 'realm') assert.ok(rgba[3] > 0, 'Daggerfall has non-zero realm alpha');
  }
  bridge.dispose();
});

// ---- PHASE 3 GRAND STRATEGY TESTS ----

test('Phase 3.1: Guild Estates (Mages, Fighters, Thieves, Temples) affect shop prices, taxes, and guards', () => {
  const s = world(21);
  const out = [];
  Es.ensureEstates(s, 17);
  // High Mages/Temples loyalty & low Thieves influence -> cheaper shops, higher taxes
  apply(s, { t: 'estate', region: 17, estate: 'mages', loyalty: 40, influence: 30 }, out);
  apply(s, { t: 'estate', region: 17, estate: 'temples', loyalty: 40, influence: 30 }, out);
  apply(s, { t: 'estate', region: 17, estate: 'fighters', loyalty: 40, influence: 30 }, out);
  apply(s, { t: 'estate', region: 17, estate: 'thieves', loyalty: -20, influence: -30 }, out);
  const good = Es.estateModifiers(s, 17);
  assert.ok(good.shopPriceMult < 1, `expected shop discount, got ${good.shopPriceMult}`);
  assert.ok(good.taxYieldMult > 1, `expected higher tax yield, got ${good.taxYieldMult}`);
  assert.ok(good.guardStrengthMult > 1, `expected stronger guards, got ${good.guardStrengthMult}`);

  // Flip to high Thieves influence & disloyal Fighters -> worse guards & lower taxes
  apply(s, { t: 'estate', region: 17, estate: 'thieves', loyalty: 10, influence: 80 }, out);
  apply(s, { t: 'estate', region: 17, estate: 'fighters', loyalty: -80, influence: 20 }, out);
  const bad = Es.estateModifiers(s, 17);
  assert.ok(bad.guardStrengthMult < good.guardStrengthMult);
  assert.ok(bad.taxYieldMult < good.taxYieldMult);
});

test('Phase 3.2: Iliac Bay Trade Routes (Daggerfall, Wayrest, Sentinel, Betony) & Embargoes', () => {
  const s = world(22);
  const out = [];
  const tr = Tr.ensureTrade(s);
  assert.equal(tr.routes.length, 6, 'all 6 Iliac Bay hub links initialized');
  const hubs = new Set(tr.routes.flatMap((r) => [r.from, r.to]));
  for (const h of [17, 19, 20, 23]) assert.ok(hubs.has(h), `hub ${h} connected`);

  const beforeGold = s.chars[s.titles['d.17'].holder].gold;
  Tr.monthlyTrade(s, out);
  assert.ok(s.chars[s.titles['d.17'].holder].gold > beforeGold, 'active trade routes generate gold');

  // Impose embargo between Daggerfall (17) and Betony (19)
  apply(s, { t: 'embargo', by: 17, target: 19, days: 180 }, out);
  assert.equal(Tr.isEmbargoed(s, 17, 19), true);
  Tr.monthlyTrade(s, out);
  assert.equal(tr.routes.find((r) => r.id === 'df-betony').disrupted, true);
  assert.ok(out.some((e) => e.t === 'tradeDisrupted' && e.reason === 'embargo'));

  // Lift embargo restores route
  apply(s, { t: 'embargo', by: 17, target: 19, lift: true }, out);
  Tr.monthlyTrade(s, out);
  assert.equal(tr.routes.find((r) => r.id === 'df-betony').disrupted, false);
});

test('Phase 3.3: Aggressive Expansion & Defensive Coalitions form when conquering too fast', () => {
  const s = world(23);
  const snap = snapOf(s, s.day);
  const out = [];
  const conqueror = s.titles['d.17'].holder;
  Co.addAE(s, conqueror, 65);
  assert.equal(Co.aeOf(s, conqueror), 65);
  // Ensure neighbors dislike the aggressive conqueror
  for (const r of [18, 19, 20, 23]) O.remember(s, s.titles[`d.${r}`].holder, conqueror, 'war', -40);
  Co.updateCoalitions(s, snap, out);
  assert.ok(s.coalitions && s.coalitions.length === 1, 'defensive coalition formed');
  assert.ok(s.coalitions[0].members.length >= 2);
  assert.ok(out.some((e) => e.t === 'coalitionFormed'));

  // Attacking one coalition member calls the rest defensively
  const member0 = s.coalitions[0].members[0];
  const member1 = s.coalitions[0].members[1];
  assert.ok(W.collectDefensiveAllies(s, conqueror, member0).includes(member1), 'coalition rallies defensively');

  // Yearly decay reduces AE
  Co.decayAE(s);
  assert.equal(Co.aeOf(s, conqueror), 65 - Co.AE_YEARLY_DECAY);
});

test('Phase 3.4: Regional Control (0..100) affects tax yield and bandit/dungeon spawn rates', () => {
  const s = world(24);
  const out = [];
  const high = Ct.controlModifiers(s, 17);
  apply(s, { t: 'control', region: 17, delta: -65 }, out);
  assert.equal(Ct.controlOf(s, 17), 15);
  assert.ok(out.some((e) => e.t === 'controlCollapsed' && e.region === 17));
  const low = Ct.controlModifiers(s, 17);
  assert.ok(low.taxMult < high.taxMult, 'low control slashes tax yield');
  assert.ok(low.banditSpawnMult > high.banditSpawnMult, 'low control spikes bandit spawns');
  assert.ok(low.dungeonThreatMult > high.dungeonThreatMult, 'low control increases dungeon threat');

  // Peace recovers control
  Ct.monthlyControl(s, out);
  assert.ok(Ct.controlOf(s, 17) > 15, 'monthly control recovers in peace');
});

test('Phase 3.5: Late-game Numidium Crisis tracker & Grand Strategy console debug inspector + save round-trip', () => {
  const s = world(25);
  const out = [];
  apply(s, { t: 'numidium', action: 'start' }, out);
  assert.equal(s.numidium.phase, 'awakening');
  apply(s, { t: 'numidium', action: 'claimTotem', region: 17 }, out);
  assert.equal(s.numidium.totemHolder, 17);
  assert.equal(s.numidium.phase, 'mantella_race');
  apply(s, { t: 'numidium', action: 'claimMantella', region: 17 }, out);
  assert.equal(s.numidium.phase, 'activated');
  assert.equal(s.numidium.winner, 17);
  assert.ok(out.some((e) => e.t === 'numidiumActivated' && e.winner === 17));

  // Console debug inspector covers all 5 Phase 3 systems
  const report = Mb.inspectGrandStrategy(s, 17);
  for (const label of ['1) Estates:', '2) Trade:', '3) AE & Coalitions:', '4) Control:', '5) Numidium Crisis:']) {
    assert.ok(report.includes(label), `inspector missing ${label}`);
  }

  // Full Phase 2 + Phase 3 save round-trip + scheduler run
  const g = createScheduler({ state: () => s, snapshot: (d) => snapOf(s, d) });
  g.come(s.day + 60);
  g.run();
  const packed = JSON.parse(JSON.stringify(pack(s)));
  const unpacked = unpack(packed);
  assert.ok(unpacked, 'unpacks cleanly');
  assert.deepEqual(JSON.parse(JSON.stringify(pack(unpacked))), packed, 'Phase 2 + Phase 3 pack/unpack round-trips identically');
});

test('Phase 2.5 UI: politicalMapOverlay Bay cache, legends, and hover tooltips', () => {
  const s = world(26);
  const snap = snapOf(s, s.day);
  const data = Mb.buildPoliticalMapData(s, snap, 'realm', 'P:me');
  assert.equal(Pmo.nextPoliticalMapMode('off'), 'realm');
  assert.equal(Pmo.nextPoliticalMapMode('faction'), 'off');

  let puts = 0;
  const mockCanvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => { puts++; },
    }),
  };
  const mockMaps = { getPoliticIndex: () => 128 + 17 };
  const l1 = Pmo.syncBayPoliticalLayer(null, data, 'realm', mockMaps, mockCanvas);
  assert.ok(l1 && puts === 1, 'builds Bay layer once');
  const l2 = Pmo.syncBayPoliticalLayer(l1, data, 'realm', mockMaps, mockCanvas);
  assert.equal(l2, l1, 'reuses cached Bay layer on identical sig');
  assert.equal(puts, 1, 'zero redundant putImageData calls');

  for (const mode of /** @type {const} */ (['realm', 'opinion', 'dread', 'faction'])) {
    assert.ok(Pmo.politicalMapLegendEntries(mode).length >= 2, `${mode} legend has swatches`);
    const d = Mb.buildPoliticalMapData(s, snap, mode, 'P:me');
    const line = Pmo.formatRegionPoliticalLine(d, 17, mode);
    assert.ok(typeof line === 'string' && line.length > 0, `${mode} hover line formatted`);
  }
});

test('Phase 3 Live Bridge: Guild Estates & Regional Control affect shop prices, guard scale, and wilderness bandit ambushes', () => {
  setGrandStrategyModsProvider(null);
  assert.equal(getGrandStrategyMods(17).shopPriceMult, 1);
  assert.equal(getGrandStrategyMods(17).guardStrengthMult, 1);
  assert.equal(getGrandStrategyMods(17).banditSpawnMult, 1);

  const s = world(27);
  const out = [];
  Es.ensureEstates(s, 17);
  apply(s, { t: 'estate', region: 17, estate: 'fighters', loyalty: 45, influence: 40 }, out);
  apply(s, { t: 'estate', region: 17, estate: 'thieves', loyalty: -20, influence: -25 }, out);
  apply(s, { t: 'control', region: 17, delta: -65 }, out); // control -> 15 (lawless)

  setGrandStrategyModsProvider((r) => ({
    ...Es.estateModifiers(s, r),
    ...Ct.controlModifiers(s, r),
  }));
  try {
    const mods = getGrandStrategyMods(17);
    assert.ok(mods.guardStrengthMult > 1, `strong Fighters Guild boosts guards (${mods.guardStrengthMult})`);
    assert.ok(mods.banditSpawnMult > 1.8, `low control spikes bandit spawns (${mods.banditSpawnMult})`);

    // With subRoll = 0.40 (normally ROAD_DILEMMA at >=0.26..<0.48), low control shifts ambushFloor to 0.36 -> AMBUSH
    let call = 0;
    const seq = [0.01, 0.40];
    const res = evaluateTravelInterruption({
      regionIndex: 17,
      playerLuck: 50,
      nowMinutes: 900000,
      tripMinutes: 720,
      sailing: false,
      rng: () => seq[call++] ?? 0.5,
    });
    assert.equal(res.shouldInterrupt, true);
    assert.equal(res.eventType, TRAVEL_EVENT_TYPE.AMBUSH, 'lawless regional control shifts road encounters to bandit ambushes');
  } finally {
    setGrandStrategyModsProvider(null);
  }
});
