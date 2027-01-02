// @ts-check
// Regression tests for the 9 NPC livingWorld bug fixes (npc-life Part 1)
import test from 'node:test';
import assert from 'node:assert/strict';
import { ResidentWalker } from '../../../src/characters/residentWalker.js';
import { residentWalkerActor } from '../../../src/characters/rosterBodies.js';
import { createTownImmersion, townKeyOf, spotForNeedKind } from '../../../src/systems/livingWorld/townImmersion.js';
import {
  resetDfMinds,
  personalityOf,
  pushThought,
  mindOf,
  tickMindDecay,
  kinWebOf,
  recordBloodFeud,
  pendingAvengers,
  feudFor,
  markAvengerSpawned,
  resolveBloodFeud,
} from '../../../src/systems/livingWorld/dfNpcMind.js';
import {
  resetDfWorldEvents,
  maybeStartStrangeMood,
  supplyStrangeMood,
  mintStrangeMoodItem,
  seedRumor,
  rumorsKnownInTown,
  syncTripRumors,
} from '../../../src/systems/livingWorld/dfWorldEvents.js';
import { resetStreetGrudges, woundsOf } from '../../../src/systems/livingWorld/streetGrudges.js';
import { createFocusInteract } from '../../../src/systems/livingWorld/focusInteract.js';
import { createTownFight } from '../../../src/systems/townFight.js';
import { resetColonies, ensureColony, tickColonyDay, colonyOf } from '../../../src/systems/livingWorld/colonyMode.js';
import { BUILDING_TYPES } from '../../../src/world/buildingNames.js';

test('1) walkSpeedMult, idlePose, bandaged, carryingLantern & highAlert are read by ResidentWalker and residentWalkerActor', () => {
  const nav = { grid: new Uint8Array(4), width: 2, height: 2, originX: 0, originZ: 0 };
  const walker = new ResidentWalker(nav, { archive: 182, guard: true, frameCount: () => 5 });
  walker.living = { res: { id: 'guard-1', name: 'Marcus', guard: true, archive: 182 } };
  walker.pos[0] = 0; walker.pos[1] = 0; walker.pos[2] = 0;
  walker.moving = false;
  walker.idlePose = 'tantrum';
  walker.highAlert = true;
  walker.bandaged = true;
  walker.walkSpeedMult = 0.65;
  walker.carryingLantern = true;

  walker.update(0.25, [0, 1.7, 5], false);
  assert.equal(walker.stir, 'shift', 'tantrum idlePose drives shift animation');
  assert.equal(walker.shownYaw, walker.yaw, 'tantrum idlePose holds focus without random glance');

  const actor = residentWalkerActor(walker, [0, 0, 0]);
  assert.ok(actor);
  assert.equal(actor.drawn, true, 'highAlert guard draws weapon in 3D actor');
  assert.ok(actor.swings >= 1, 'tantrum pose triggers swing gesture');
  assert.ok(actor.hits >= 1, 'bandaged state triggers hunched/hit pose');
});

test('2) Blood feud records on slain resident and stays unresolved until avenger fighter encounter ends', async () => {
  resetDfMinds();
  const victim = { id: 'vic-1', name: 'Alden Thorne' };
  const kin = { id: 'kin-1', name: 'Bram Thorne' };
  const feud = recordBloodFeud({ victimId: victim.id, victimName: victim.name, kind: 'slain', day: 5, townResidents: [victim, kin] });
  assert.ok(feud);
  assert.equal(pendingAvengers(6).length, 1);

  const pool = [];
  let spawnedFeud = null;
  const fight = createTownFight({
    stand: async (_t, _p, pos) => {
      const f = { entity: { health: 25, maxHealth: 25, name: 'Bram Thorne', items: [], armorValues: [] }, ai: { feet: [...pos], isHostile: true }, mobile: { basics: {}, update() {} }, attack: {}, dead: false };
      pool.push(f);
      return f;
    },
    take: () => {},
    remove: (f) => { const idx = pool.indexOf(f); if (idx >= 0) pool.splice(idx, 1); },
    foes: () => pool,
    killed: () => {},
    say: () => {},
    playerLevel: () => 2,
  });

  const imm = createTownImmersion({
    spawnAvenger: (due, speakerRow) => {
      spawnedFeud = due;
      fight.provoke({ person: speakerRow.person, pos: [2, 0, 2], bloodFeudVictimId: due.victimId });
      return true;
    },
  });

  const town = { _lastPlayer: [0, 0, 0], _now: 6 * 1440 + 600, o: { town: { px: 109, py: 158 } } };
  const row = { res: kin, person: { pos: [2, 0, 2], guard: false, living: { res: kin } } };
  imm.think(town, { now: 10, want: new Map() }, [row], [row], () => {});
  await new Promise((r) => setTimeout(r, 10));

  assert.ok(spawnedFeud, 'avenger should spawn via spawner');
  assert.equal(pendingAvengers(6).length, 0, 'spawned avenger is not double-spawned');
  assert.equal(feudFor(victim.id)?.resolved, false, 'feud remains unresolved while fight is active');

  // End the encounter (avenger defeated)
  pool[0].dead = true;
  fight.step([0, 0, 0]);
  assert.equal(feudFor(victim.id)?.resolved, true, 'feud resolves after avenger encounter ends');
  imm.dispose();
});

test('3) Shared townKey and syncTripRumors carry/deliver rumors when trips leave and arrive', () => {
  resetDfWorldEvents();
  const keyA = townKeyOf({ o: { town: { px: 109, py: 158 } } });
  const keyB = townKeyOf({ o: { town: { px: 210, py: 180 } } });
  assert.equal(keyA, '109,158');
  assert.equal(keyB, '210,180');

  seedRumor({ originTown: keyA, kind: 'duel', text: 'A knight won a duel at the gates!', day: 2 });
  assert.equal(rumorsKnownInTown(keyB).length, 0);

  const trip = { id: 'trip-1', from: { px: 109, py: 158 }, to: { px: 210, py: 180 } };
  const phases = new Map();
  const r1 = syncTripRumors([trip], () => ({ phase: 'out' }), 3, phases);
  assert.equal(r1.carried, 1);
  assert.equal(rumorsKnownInTown(keyB).length, 0);

  const r2 = syncTripRumors([trip], () => ({ phase: 'stay' }), 4, phases);
  assert.equal(r2.delivered, 1);
  assert.equal(rumorsKnownInTown(keyB).length, 1);
});

test('4) pushThought does not block daily stress decay, and repeated weather/war stress is capped', () => {
  resetDfMinds();
  const npc = { id: 'decay-1', name: 'Edda' };
  pushThought(npc, { tag: 'insulted', label: 'was insulted', delta: 40, day: 1 });
  const before = mindOf('decay-1')?.stress ?? 0;

  // Receive a small thought on day 2, then decay on day 2 -> decay must still run!
  pushThought(npc, { tag: 'greeted', label: 'greeted', delta: 0, day: 2 });
  tickMindDecay(2);
  assert.ok((mindOf('decay-1')?.stress ?? 999) < before, 'stress decays on day 2 even though a thought arrived on day 2');

  // Repeated weather & war stress capped
  resetDfMinds();
  const npc2 = { id: 'weather-1', name: 'Talen' };
  for (let d = 1; d <= 10; d++) {
    pushThought(npc2, { tag: 'soaked_rain', label: 'got soaked', delta: 10, day: d });
    pushThought(npc2, { tag: 'war_fear', label: 'feared war', delta: 12, day: d });
  }
  const stress = mindOf('weather-1')?.stress ?? 0;
  assert.ok(stress <= 30, `ambient weather/war stress should stay capped, got ${stress}`);
});

test('5) kinWebOf uses real npcFamilies.js marriages/children and real surnames', () => {
  resetDfMinds();
  const alaric = { id: 'npc-a', name: 'Alaric Blackthorn', home: 3 };
  const mara = { id: 'npc-b', name: 'Mara Blackthorn', home: 3 };
  const child = { id: 'child:1:99', name: 'Bryn Blackthorn' };
  const stranger = { id: 'npc-c', name: 'Doran Silverhand', home: 9 };
  const townState = {
    marriages: [{ a: 'npc-a', b: 'npc-b', aName: 'Alaric Blackthorn', bName: 'Mara Blackthorn', surname: 'Blackthorn', home: 3, day: 1 }],
    children: [{ id: 'child:1:99', name: 'Bryn Blackthorn', parentA: 'npc-a', parentB: 'npc-b', surname: 'Blackthorn', birthDay: 2, grown: false }],
  };

  assert.equal(personalityOf(alaric).surname, 'Blackthorn');
  const web = kinWebOf(alaric, [alaric, mara, child, stranger], townState);
  assert.equal(web.surname, 'Blackthorn');
  assert.ok(web.family.some((f) => f.id === 'npc-b' && f.relation === 'spouse'));
  assert.ok(web.family.some((f) => f.id === 'child:1:99' && f.relation === 'child'));
  assert.ok(!web.family.some((f) => f.id === 'npc-c'), 'unrelated stranger is not placed in family');
});

test('6) evaluateUnmetNeed walks NPC to targetKind and pushes calming thought on arrival', () => {
  resetDfMinds();
  const npc = { id: 'need-1', name: 'Sera Ashwood' };
  pushThought(npc, { tag: 'trauma', label: 'bad day', delta: 60, day: 3 });
  const stressBefore = mindOf('need-1')?.stress ?? 0;

  const town = {
    _lastPlayer: [0, 0, 0],
    _now: 3 * 1440 + 720,
    o: { town: { px: 109, py: 158 } },
    _places: {
      doors: new Map([
        ['b1', { x: 10, z: 0 }],
        ['b2', { x: -10, z: 0 }],
      ]),
      types: new Map([
        ['b1', BUILDING_TYPES.Temple],
        ['b2', BUILDING_TYPES.Tavern],
      ]),
    },
  };
  assert.deepEqual(spotForNeedKind(town, 'temple', [0, 0, 0]), { x: 10, z: 0 });

  const imm = createTownImmersion();
  const want = new Map();
  const row = { res: npc, person: { pos: [1, 0, 0], guard: false } };
  imm.think(town, { now: 30, want }, [row], [row], () => {});

  const goal = want.get('need-1');
  assert.ok(goal, 'NPC should receive a walk goal toward targetKind');
  assert.ok(Math.abs(goal.x) === 10, 'goal coordinates match temple or tavern door');

  // Move NPC to goal and tick again -> calming thought on arrival
  row.person.pos[0] = goal.x;
  row.person.pos[2] = goal.z;
  imm.think(town, { now: 35, want }, [row], [row], () => {});
  assert.ok((mindOf('need-1')?.stress ?? 999) < stressBefore, 'calming thought reduces stress on arrival');
  assert.ok(mindOf('need-1')?.thoughts.some((t) => t.tag === 'need_fulfilled'));
  imm.dispose();
});

test('7) Wounds are recorded from real hits in townFight, NOT from insults in focusInteract', async () => {
  resetStreetGrudges();
  resetDfMinds();
  const fi = createFocusInteract({ day: () => 4, weaponName: () => 'Steel Longsword' });
  const target = { id: 'insult-1', name: 'Garrick' };
  fi.act(target, 'antagonize', 10);
  fi.act(target, 'antagonize', 12);
  assert.equal(woundsOf('insult-1').length, 0, 'verbal insults must not inflict physical wounds');

  const pool = [];
  const fight = createTownFight({
    stand: async (_t, _p, pos) => {
      const f = { entity: { health: 30, maxHealth: 30, name: 'Garrick', items: [], armorValues: [] }, ai: { feet: [...pos], isHostile: true }, mobile: { basics: {}, update() {} }, attack: {}, dead: false };
      pool.push(f);
      return f;
    },
    take: () => {},
    remove: () => {},
    foes: () => pool,
    killed: () => {},
    say: () => {},
    playerLevel: () => 2,
    weaponName: () => 'Steel Longsword',
    dayNow: () => 4,
  });
  await fight.provoke({ person: { nameNPC: 'Garrick', living: { res: { id: 'insult-1', name: 'Garrick' } } }, pos: [1, 0, 1] });
  pool[0].entity.health -= 12; // real hit
  fight.step([0, 0, 0]);
  assert.equal(woundsOf('insult-1').length, 1, 'real hit in townFight records wound');
});

test('8) Colonies tick once per game day (idempotent within same day, advances next day)', () => {
  resetColonies();
  ensureColony({ townKey: '109,158', townName: 'Daggerfall Outpost', residents: [{ id: 'c1', name: 'Rolf', job: 'farmer' }], day: 1 });
  const col = colonyOf('109,158');
  assert.ok(col);
  const foodBefore = col.stock.food;
  tickColonyDay('109,158', 2);
  const afterDay2 = col.stock.food;
  tickColonyDay('109,158', 2); // duplicate same-day call
  assert.equal(col.stock.food, afterDay2, 'duplicate same-day tick is ignored');
  tickColonyDay('109,158', 3);
  assert.equal(col.lastDay, 3);
  assert.notEqual(col.stock.food, foodBefore);
});

test('9) Strange Mood artifact reaches player as a real canonical Daggerfall item', () => {
  resetDfMinds();
  resetDfWorldEvents();
  maybeStartStrangeMood({ artisanId: 'art-1', artisanName: 'Haldor', townKey: '109,158', day: 1, force: true });
  const res = supplyStrangeMood('art-1', { day: 2, gold: 500 });
  assert.equal(res.ok, true);
  assert.ok(res.artifact);

  const item = mintStrangeMoodItem(res.artifact);
  assert.ok(item, 'must mint a real item');
  assert.ok(item.uid != null, 'canonical uid required');
  assert.ok(item.value >= 900, 'canonical value required');
  assert.ok(Number.isFinite(item.weightInKg) && item.weightInKg > 0, 'canonical weight required');
  assert.ok(Number.isFinite(item.currentCondition) && item.currentCondition > 0, 'canonical condition required');
  assert.equal(item.customName, res.artifact.name);
  assert.equal(item.isArtifact, true);
});
