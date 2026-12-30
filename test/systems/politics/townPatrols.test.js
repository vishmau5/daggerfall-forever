// TOWN POLITICS, SOLDIER PATROLS & GENERAL SQUADS (max 10):
// Verifies patrol places (named zones + custom street posts), Generals commanding squads capped at 10 soldiers,
// coordinated dayPlan street patrolling, battle leadership, Town Hall / Politics UI views, console commands,
// save/load persistence, and co-op diff parity.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../../src/systems/politics/patrolLaw.js';
import * as L from '../../../src/systems/politics/townLaw.js';
import * as V from '../../../src/systems/politics/villageLaw.js';
import { townDiff, layDiff } from '../../../src/systems/politics/townShare.js';
import { createTownPolitics, _politicsForTests, POLITICS_VENDOR } from '../../../src/systems/politics/townPolitics.js';
import { restoreModSaveRecords, modSaveRecords } from '../../../src/systems/modSaveData.js';
import { mix } from '../../../src/systems/cityEvents/cityEventLaw.js';
import { dayPlan } from '../../../src/systems/livingWorld/dayPlan.js';
import { createTownBattle } from '../../../src/systems/politics/townBattle.js';
import { equipTableOf, EQUIP_SLOTS } from '../../../src/systems/equip.js';

const soul = (i, over = {}) => ({
  id: `L9.${i}`,
  seed: mix(9, i),
  name: `Soldier${i}`,
  job: 'labourer',
  temper: 1,
  social: 0.5,
  pious: 0.2,
  drink: 0.2,
  ...over,
});

const AT = { name: 'Aford', px: 100, py: 100, type: 0, region: 17 };
const K = '100,100';

function game() {
  restoreModSaveRecords({ [POLITICS_VENDOR]: { v: 1 } });
  const g = {
    day: 1000,
    minute: 720,
    gold: 1e6,
    said: [],
    replans: 0,
    win: null,
    patrolPos: { x: 42.5, z: 64.25 },
    pack: [],
    folk: Array.from({ length: 80 }, (_, i) => ({ ...soul(i), town: 9, roll: 'h', slot: i })),
  };
  g.pol = createTownPolitics({
    solo: true,
    on: () => true,
    day: () => g.day,
    minute: () => g.minute,
    places: () => [AT],
    here: () => AT,
    outdoors: () => true,
    region: () => 17,
    regionName: () => 'Daggerfall',
    rulesRegion: () => false,
    who: () => 'me1',
    name: () => 'LordV',
    level: () => 10,
    personality: () => 60,
    speech: () => 40,
    pay: (n) => (g.gold < n ? false : ((g.gold -= n), true)),
    give: (n) => { g.gold += n; },
    say: (x) => g.said.push(x),
    choose: (lines, options) => { g.win = { lines, options }; },
    person: (s) => `P${s}`,
    drawn: () => false,
    danger: () => false,
    crime: () => 0,
    offence() {},
    disgrace() {},
    stealth: () => 10,
    stand: async () => null,
    inPool: () => false,
    remove() {},
    dead: () => false,
    roll: () => 0.5,
    busy: () => false,
    pixel: () => ({ px: 100, py: 100 }),
    worksLand: () => ({ n: [0, 0, 0], yaw: 0 }),
    patrolHere: () => g.patrolPos,
    gear: {
      list: () => g.pack,
      take: (uid) => {
        const i = g.pack.findIndex((it) => it && (it.uid === uid || it === uid));
        if (i < 0) return null;
        const [it] = g.pack.splice(i, 1);
        delete it.equipSlot;
        return it;
      },
      give: (it) => {
        if (!it) return;
        delete it.equipSlot;
        g.pack.push(it);
      },
    },
    residents: () => ({
      list: g.folk,
      sig: `${g.day}`,
      now: () => 'post',
      day: () => [[4, 'home'], [7, 'post'], [18, 'tavern']],
    }),
    replan: () => { g.replans++; },
  });
  g.run = async (s) => {
    for (let i = 0; i < s * 4; i++) {
      g.pol.frame(0.25);
      for (let j = 0; j < 4; j++) await Promise.resolve();
    }
  };
  g.rec = () => _politicsForTests().solo.rec[K];
  g.days = async (n) => {
    for (let i = 0; i < n; i++) {
      g.day++;
      await g.run(2);
    }
  };
  return g;
}

async function ruledWithSoldiers(count = 14) {
  const g = game();
  await g.run(2);
  g.pol.force('lord');
  const r = g.rec();
  r.b = { barracks: 3 };
  r.s = 5;
  g.w = g.pol.workers;
  const all = g.w.soulsOf(K);
  g.soldiers = [];
  for (let i = 0; i < count; i++) {
    g.w.assign(K, all[i], 'soldier');
    g.soldiers.push(all[i]);
  }
  return g;
}

function mockPlaces() {
  const spot = (key, kind, cx, cy) => ({ key, kind, cell: [cx, cy], x: cx * 2 + 1, z: cy * 2 + 1, yaw: 0 });
  const door0 = spot('d0', 'door', 5, 5);
  const tav0 = spot('t0', 'door', 10, 10);
  const doors = new Map([[0, door0], [1, tav0]]);
  const types = new Map([[0, 12], [1, 15]]); // House2, Tavern
  return {
    doors,
    types,
    factions: new Map(),
    square: spot('sq0', 'square', 15, 15),
    squares: [spot('sq0', 'square', 15, 15), spot('sq1', 'square', 17, 15)],
    corners: [spot('co0', 'corner', 25, 25), spot('co1', 'corner', 28, 25)],
    social: [spot('so0', 'social', 12, 12), spot('so1', 'social', 14, 12)],
    market: [spot('mk0', 'market', 20, 10), spot('mk1', 'market', 22, 10)],
    dock: [spot('dk0', 'dock', 3, 30)],
    exits: [spot('ex0', 'exit', 1, 15), spot('ex1', 'exit', 30, 15)],
    net: new Int32Array(1),
    netId: 1,
  };
}

test('PATROL LAW: cleanSquads enforces max 10 soldiers per general, disjoint squads, and valid patrol places', () => {
  const wk = Object.fromEntries(Array.from({ length: 16 }, (_, i) => [`s${i}`, { j: 'soldier', d: 1, g: 0, n: `S${i}`, s: i + 1 }]));
  wk.farmer1 = { j: 'farmer', d: 1, g: 0, n: 'F', s: 99 };
  const pp = P.cleanPatrolPosts([
    { i: 1, x: 12.345, z: 56.789, name: 'North Bridge' },
    { i: 1, x: 0, z: 0 }, // duplicate id dropped
    { i: 2, x: NaN, z: 5 }, // NaN dropped
  ]);
  assert.equal(pp?.length, 1);
  assert.deepEqual(pp?.[0], { i: 1, x: 12.35, z: 56.79, name: 'North Bridge' });

  const tooMany = Array.from({ length: 14 }, (_, i) => `s${i + 1}`);
  const cleaned = P.cleanSquads(
    [
      { id: 1, gen: 's0', m: [...tooMany, 's0', 'farmer1', 's1'], place: 'post:1' },
      { id: 2, gen: 's15', m: ['s1', 's14', 's13'], place: 'post:99' }, // s1 already in sq1, post:99 invalid
      { id: 3, gen: 's0', m: ['s12'], place: 'gates' }, // duplicate general dropped
    ],
    wk,
    pp,
  );
  assert.equal(cleaned?.length, 2);
  assert.equal(cleaned?.[0].m.length, P.SQUAD_MAX);
  assert.equal(P.SQUAD_MAX, 10);
  assert.equal(cleaned?.[0].place, 'post:1');
  assert.ok(!cleaned?.[0].m.includes('s0'));
  assert.ok(!cleaned?.[0].m.includes('farmer1'));
  assert.equal(cleaned?.[1].place, 'all'); // invalid post:99 fell back to all
  assert.ok(!cleaned?.[1].m.includes('s1')); // disjoint across squads
  assert.deepEqual(cleaned?.[1].m, ['s14', 's13']);
});

test('PATROLS & SQUADS: appoint general, assign up to max 10 soldiers, reject 11th, and assign patrol places', async () => {
  const g = await ruledWithSoldiers(14);
  const s = g.soldiers;

  // Individual patrol place before joining a squad
  assert.equal(g.w.setSoldierPatrol(K, s[1].id, 'market'), true);
  assert.equal(g.pol.workOf(K, s[1].id).patrol, 'market');
  assert.equal(g.pol.workOf(K, s[1].id).squadId, null);

  // Appoint s[0] as General
  const sq = g.w.appointGeneral(K, s[0].id, 'gates');
  assert.ok(sq && sq.gen === s[0].id && sq.place === 'gates');
  const genPlan = g.pol.workOf(K, s[0].id);
  assert.equal(genPlan.isGeneral, true);
  assert.equal(genPlan.squadId, sq.id);
  assert.equal(genPlan.patrol, 'gates');
  // Referential stability when unchanged (zero unnecessary livingTown replans)
  assert.strictEqual(g.pol.workOf(K, s[0].id), genPlan);

  // Assign 10 soldiers (s[1]..s[10]) -> all succeed
  for (let i = 1; i <= 10; i++) {
    assert.equal(g.w.assignToSquad(K, sq.id, s[i].id), true, `soldier ${i} should join`);
  }
  assert.equal(g.w.squadsOf(K)[0].m.length, 10);

  // 11th soldier strictly rejected at max 10
  assert.equal(g.w.assignToSquad(K, sq.id, s[11].id), false);
  assert.match(g.said.at(-1), /10\/10/);
  assert.equal(g.w.squadsOf(K)[0].m.length, 10);

  // Changing squad patrol place moves General AND all 10 squad members together
  assert.equal(g.w.setSquadPatrol(K, sq.id, 'square'), true);
  assert.equal(g.pol.workOf(K, s[0].id).patrol, 'square');
  for (let i = 1; i <= 10; i++) {
    const plan = g.pol.workOf(K, s[i].id);
    assert.equal(plan.patrol, 'square');
    assert.equal(plan.squadId, sq.id);
    assert.equal(plan.isGeneral, false);
  }

  // A soldier in a squad cannot override their own patrol place separately from their General
  assert.equal(g.w.setSoldierPatrol(K, s[2].id, 'docks'), false);
  assert.equal(g.pol.workOf(K, s[2].id).patrol, 'square');

  // Remove one soldier, now 11th can join
  assert.equal(g.w.removeFromSquad(K, sq.id, s[1].id), true);
  assert.equal(g.w.squadsOf(K)[0].m.length, 9);
  assert.equal(g.w.assignToSquad(K, sq.id, s[11].id), true);
  assert.equal(g.w.squadsOf(K)[0].m.length, 10);

  // Battle edge includes General & squad leadership bonus
  const edgeWithGen = g.w.edge(K);
  assert.equal(g.w.relieveGeneral(K, sq.id), true);
  assert.equal(g.w.squadsOf(K).length, 0);
  assert.ok(edgeWithGen > g.w.edge(K), 'general + squad should add battle leadership edge');
});

test('PATROL POSTS: place custom patrol posts, assign squad to post, remove post reverts cleanly', async () => {
  const g = await ruledWithSoldiers(4);
  const s = g.soldiers;
  const post = g.w.placePost(K);
  assert.ok(post && post.i === 1 && post.x === 42.5 && post.z === 64.25);

  const sq = g.w.appointGeneral(K, s[0].id, 'post:1');
  assert.ok(sq);
  g.w.assignToSquad(K, sq.id, s[1].id);
  g.w.setSoldierPatrol(K, s[2].id, 'post:1');

  assert.deepEqual(g.pol.workOf(K, s[0].id).post, { i: 1, x: 42.5, z: 64.25 });
  assert.deepEqual(g.pol.workOf(K, s[1].id).post, { i: 1, x: 42.5, z: 64.25 });
  assert.deepEqual(g.pol.workOf(K, s[2].id).post, { i: 1, x: 42.5, z: 64.25 });

  // Remove custom post -> everyone assigned to it falls back to 'all'
  assert.equal(g.w.removePost(K, 1), true);
  assert.equal(g.w.postsOf(K).length, 0);
  assert.equal(g.pol.workOf(K, s[0].id).patrol, 'all');
  assert.equal(g.pol.workOf(K, s[0].id).post, null);
  assert.equal(g.pol.workOf(K, s[2].id).patrol, 'all');
});

test('DAYPLAN: soldiers patrol their assigned place and a General + squad share identical coordinated patrol stops', () => {
  const places = mockPlaces();
  const gen = { id: 'g1', town: 9, roll: 'h', slot: 1, job: 'town-soldier', home: 0, work: null, temper: 1, social: 0.5, pious: 0.2, drink: 0.2 };
  const mem1 = { ...gen, id: 'm1', slot: 2 };
  const mem2 = { ...gen, id: 'm2', slot: 7 };

  const genPlan = dayPlan(gen, places, 100, { mpm: 40, patrol: { place: 'market', squadId: 1, isGeneral: true } });
  const m1Plan = dayPlan(mem1, places, 100, { mpm: 40, patrol: { place: 'market', squadId: 1, isGeneral: false } });
  const m2Plan = dayPlan(mem2, places, 100, { mpm: 40, patrol: { place: 'market', squadId: 1, isGeneral: false } });

  const watches = (plan) => plan.filter((e) => e.kind === 'watch').map((e) => [e.at?.key, e.t0, e.t1]);
  const gw = watches(genPlan);
  assert.ok(gw.length >= 2, 'squad should have patrol stops');
  assert.ok(gw.every(([k]) => k === 'mk0' || k === 'mk1'), `expected market spots, got ${JSON.stringify(gw)}`);
  assert.deepEqual(watches(m1Plan), gw, 'squad member 1 shares exact patrol route & schedule with general');
  assert.deepEqual(watches(m2Plan), gw, 'squad member 2 shares exact patrol route & schedule with general');

  // Custom patrol post spot
  const customSpot = { key: 'patrolpost:1', kind: 'social', cell: [8, 8], x: 17, z: 17, yaw: 0 };
  const postPlan = dayPlan(gen, places, 100, { mpm: 40, patrol: { place: 'post:1', squadId: 2, isGeneral: true, spot: customSpot } });
  assert.ok(postPlan.some((e) => e.at?.key === 'patrolpost:1'), 'custom patrol post must appear on patrol route');
});

test('PERSISTENCE, CO-OP DIFF, UI VIEWS & CONSOLE: save/restore, townDiff/layDiff, Town Hall Patrols tab, and console commands', async () => {
  const g = await ruledWithSoldiers(5);
  const s = g.soldiers;
  g.w.placePost(K);
  const sq = g.w.appointGeneral(K, s[0].id, 'post:1');
  g.w.assignToSquad(K, sq.id, s[1].id);
  g.w.assignToSquad(K, sq.id, s[2].id);
  g.w.setSoldierPatrol(K, s[3].id, 'docks');

  // Save/load round-trip
  const snapSq = JSON.parse(JSON.stringify(g.rec().sq));
  const snapPp = JSON.parse(JSON.stringify(g.rec().pp));
  const snapWk = JSON.parse(JSON.stringify(g.rec().wk));
  restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords())));
  assert.deepEqual(g.rec().sq, snapSq);
  assert.deepEqual(g.rec().pp, snapPp);
  assert.deepEqual(g.rec().wk, snapWk);
  assert.equal(L.isPlain(g.rec()), false);

  // Co-op townDiff / layDiff round-trip
  const base = V.cleanTown({ r: 1, l: g.rec().l, wk: snapWk });
  const diff = townDiff(AT, base, g.rec(), g.day);
  assert.ok(diff?.set?.sq && diff?.set?.pp);
  layDiff(AT, base, diff, g.day);
  assert.deepEqual(base.sq, snapSq);
  assert.deepEqual(base.pp, snapPp);

  // Town Hall Patrols tab & Villager soldier page render cleanly without undefined/NaN/unresolved placeholders
  g.pol.townHall.open(K, 'patrol');
  const patrolTab = g.pol.townHall.ledger.view('patrol', `sq:${sq.id}`);
  const txt = JSON.stringify(patrolTab);
  assert.ok(txt.includes(s[0].name) && txt.includes('2/10') && txt.includes('Patrol post #1'), txt);
  assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(txt));

  const solPage = JSON.stringify(g.w.view(K, s[0].id));
  assert.ok(solPage.includes('General') && solPage.includes('2/10'));
  assert.ok(!/undefined|NaN|\{\w+\}|\[object/.test(solPage));

  // Console commands
  const statusOut = g.pol.force('patrol');
  assert.match(statusOut, /5 soldiers, 1 generals/);
  assert.match(statusOut, /2\/10/);
  const genOut = g.pol.force('general', 'streets');
  assert.match(genOut, /Appointed General/);
  assert.equal(g.w.squadsOf(K).length, 2);
});

test('HIERARCHY & EXP PROGRESSION: enemy kills & missions level soldiers up and advance military ranks', async () => {
  const g = await ruledWithSoldiers(4);
  const [genSol, memSol, freeSol] = g.soldiers;
  const sq = g.w.appointGeneral(K, genSol.id, 'gates');
  g.w.assignToSquad(K, sq.id, memSol.id);

  // Initial ranks: General is tier 5, others start as Recruit Lv.1
  assert.equal(g.w.rankOf(K, genSol.id).id, 'general');
  assert.equal(g.w.rankOf(K, memSol.id).id, 'recruit');
  assert.equal(P.soldierLevelOf(g.rec().wk[memSol.id]), 1);

  // Enemy kills grant EXP to soldier + assist EXP to their General
  g.w.recordKill(K, memSol.id, 3); // 3 * 35 = 105 XP -> Lv.2 (60 needed, 45 left); General gets 3 * 15 = 45 XP
  assert.equal(P.soldierLevelOf(g.rec().wk[memSol.id]), 2);
  assert.equal(g.rec().wk[memSol.id].kl, 3);
  assert.equal(P.soldierXpOf(g.rec().wk[genSol.id]), 45);

  // Mission completion grants EXP & increments missions counter; crossing Lv.3 auto-promotes Recruit -> Footman
  g.w.recordMission(K, [memSol.id], 120); // 45 + 120 = 165 -> Lv.3 (145 needed, 20 left)
  assert.equal(P.soldierLevelOf(g.rec().wk[memSol.id]), 3);
  assert.equal(g.rec().wk[memSol.id].ms, 1);
  assert.equal(g.w.rankOf(K, memSol.id).id, 'footman');

  // Errand completion also awards mission EXP automatically
  g.w.send(K, freeSol, 'wood');
  await g.days(1);
  assert.equal(g.rec().wk[freeSol.id].ms, 1);
  assert.ok(P.soldierXpOf(g.rec().wk[freeSol.id]) >= P.XP_MISSION_ERRAND);

  // Field promotion by lord advances hierarchy (Footman -> Corporal -> Sergeant -> Lieutenant)
  const goldBefore = g.gold;
  assert.equal(g.w.promoteSoldier(K, memSol.id), true);
  assert.equal(g.w.rankOf(K, memSol.id).id, 'corporal');
  assert.ok(g.gold < goldBefore, 'early field promotion costs promotion gold');

  // Heavy battle EXP climbs through Sergeant & Lieutenant up to cap (Lv.20)
  g.w.awardXp(K, memSol.id, 100000);
  assert.equal(P.soldierLevelOf(g.rec().wk[memSol.id]), P.SOLDIER_LEVEL_MAX);
  assert.equal(g.w.rankOf(K, memSol.id).id, 'lieutenant');
  assert.equal(g.pol.workOf(K, memSol.id).rankTier, 4);

  // Console hierarchy & XP commands work cleanly
  const hOut = g.pol.force('hierarchy');
  assert.match(hOut, /General/);
  assert.match(hOut, /Lieutenant Lv\.20/);
  assert.match(g.pol.force('soldier_kill', 2), /Recorded 2 enemy kill/);
  assert.match(g.pol.force('soldier_xp', 100), /Awarded 100 XP/);
});

test('UNIQUE WEAPON & ARMOUR: gift gear to soldier, fight equipped in townBattle, earn kill EXP, and recover gear safely', async () => {
  const g = await ruledWithSoldiers(2);
  const [hero] = g.soldiers;
  const sq = g.w.appointGeneral(K, hero.id, 'square');
  assert.ok(sq);

  const uniqueSword = {
    uid: 9001,
    group: 'Weapons',
    templateIndex: 118, // Broadsword
    name: 'Chrysamere',
    shortName: 'Chrysamere',
    nativeMaterialValue: 9, // Daedric
    material: 9,
    isArtifact: true,
    rarity: 'legendary',
    value: 50000,
    weightInKg: 6,
    currentCondition: 1200,
    maxCondition: 1200,
    equipSlot: EQUIP_SLOTS.RightHand,
  };
  const uniqueShield = {
    uid: 9002,
    group: 'Armor',
    templateIndex: 111, // Kite Shield
    name: 'Spell Breaker',
    shortName: 'Spell Breaker',
    nativeMaterialValue: 9,
    material: 9,
    esArtifact: 'spell-breaker',
    value: 40000,
    weightInKg: 5,
    currentCondition: 900,
    maxCondition: 900,
  };
  const uniqueCuirass = {
    uid: 9003,
    group: 'Armor',
    templateIndex: 102, // Cuirass
    name: "Lord's Mail",
    shortName: "Lord's Mail",
    nativeMaterialValue: 0x0209, // ARMOR_MATERIAL.Daedric
    material: 0x0209,
    isArtifact: true,
    value: 60000,
    weightInKg: 14,
    currentCondition: 1500,
    maxCondition: 1500,
  };
  const questSword = { uid: 9004, group: 'Weapons', templateIndex: 118, name: 'Quest Blade', isQuestItem: true };
  g.pack.push(uniqueSword, uniqueShield, uniqueCuirass, questSword);

  // Quest items cannot be given
  assert.equal(g.w.giveGear(K, hero.id, 9004), false);
  // Gift unique weapon, shield & armour -> removed from player pack, stored cleanly without equipSlot
  assert.equal(g.w.giveGear(K, hero.id, 9001), true);
  assert.equal(g.w.giveGear(K, hero.id, 9002), true);
  assert.equal(g.w.giveGear(K, hero.id, 9003), true);
  assert.equal(g.pack.length, 1); // only questSword remains
  assert.equal(g.rec().wk[hero.id].eq.w.equipSlot, undefined);
  assert.equal(g.rec().wk[hero.id].eq.s.name, 'Spell Breaker');
  assert.equal(g.rec().wk[hero.id].eq.a.length, 1);

  // Save/load preserves unique soldier gear & progression
  const snapEq = JSON.parse(JSON.stringify(g.rec().wk[hero.id].eq));
  restoreModSaveRecords(JSON.parse(JSON.stringify(modSaveRecords())));
  assert.deepEqual(g.rec().wk[hero.id].eq, snapEq);

  // Spawn soldier in townBattle -> equips unique weapon, shield & armour on BOTH equipTableOf & entity.items, boosts stats, and awards kill EXP!
  const pool = [];
  const kills = [];
  const rosterItem = g.w.roster(K)[0];
  let served = false;
  const battle = createTownBattle({
    foes: 1,
    friends: 1,
    level: () => 5,
    dead: () => false,
    there: () => true,
    feet: () => [0, 0, 0],
    ahead: () => [0, 1],
    inPool: (f) => pool.includes(f),
    remove: (f) => { const i = pool.indexOf(f); if (i >= 0) pool.splice(i, 1); },
    who: () => (served ? null : ((served = true), { ...rosterItem, art: 'veteran' })),
    kill: (who, info) => { kills.push({ who, info }); g.w.recordKill(who.k, who.id, info.count); },
    done() {},
    stand: async (req) => {
      const f = {
        dead: false,
        ai: { feet: req.spawn.allied ? [1, 0, 1] : [2, 0, 2], isHostile: !req.spawn.allied },
        entity: {
          level: req.spawn.level,
          health: 100,
          maxHealth: 100,
          damageScale: 1,
          armorValues: new Array(7).fill(100),
          items: [],
          weapon: null,
        },
      };
      pool.push(f);
      return f;
    },
  });
  for (let i = 0; i < 20; i++) {
    battle.frame(0.5);
    await Promise.resolve();
  }
  const ally = pool.find((f) => f.townPost?.who?.id === hero.id);
  const enemy = pool.find((f) => !f.townPost);
  assert.ok(ally && enemy, 'both ally and enemy should spawn');
  const slots = equipTableOf(ally.entity);
  assert.equal(slots[EQUIP_SLOTS.RightHand]?.name, 'Chrysamere');
  assert.equal(slots[EQUIP_SLOTS.LeftHand]?.name, 'Spell Breaker');
  assert.equal(slots[EQUIP_SLOTS.ChestArmor]?.name, "Lord's Mail");
  assert.equal(ally.entity.weapon?.name, 'Chrysamere');
  assert.ok(ally.entity.items.some((it) => it.name === 'Chrysamere' && it.equipSlot === undefined));
  assert.ok(ally.entity.armorValues[3] < 100, 'chest armor value should be reduced (improved) by gifted cuirass');
  assert.ok(ally.entity.maxHealth > 150, `expected boosted maxHealth from rank+gear, got ${ally.entity.maxHealth}`);
  assert.ok(ally.townPost.hit > 1.5, `expected boosted hit multiplier from rank+gear, got ${ally.townPost.hit}`);

  // Enemy dies -> kill callback fires and grants EXP to the soldier!
  enemy.dead = true;
  battle.frame(0.5);
  assert.equal(kills.length, 1);
  assert.equal(g.rec().wk[hero.id].kl, 1);
  assert.ok(P.soldierXpOf(g.rec().wk[hero.id]) >= P.XP_ENEMY_KILL);

  // Reassigning soldier away from soldier work returns ALL gifted unique gear safely to player's pack (zero loss!)
  g.w.assign(K, hero, 'farmer');
  assert.ok(g.pack.some((it) => it.name === 'Chrysamere' && it.equipSlot === undefined));
  assert.ok(g.pack.some((it) => it.name === 'Spell Breaker' && it.equipSlot === undefined));
  assert.ok(g.pack.some((it) => it.name === "Lord's Mail" && it.equipSlot === undefined));
});

