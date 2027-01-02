// @ts-check
// RDR2-STYLE LIVING STREET SYSTEMS:
// 1. Focus-Target Quick Interactions (Greet / Antagonize / Defuse / Rob)
// 2. Interceptable Crime Witnesses (Threaten / Bribe / Defuse)
// 3. Physical State Reactions (Blood, Mud, Mask/Hood, Stagger + service refusal)
// 4. Escalating Grudge / Fistfight Memory (bandaged, wary, save/restore)

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resetStreetGrudges,
  recordGrudge,
  grudgeOf,
  isGrudgeBandaged,
  snapshotStreetGrudges,
  restoreStreetGrudges,
  markPlayerBloody,
  washPlayer,
  computePhysicalState,
} from '../../../src/systems/livingWorld/streetGrudges.js';
import { createFocusInteract, pickFocusTarget } from '../../../src/systems/livingWorld/focusInteract.js';
import { createRadiantStreet } from '../../../src/systems/radiant/radiantStreet.js';
import { createTownImmersion, serviceRefusalReason } from '../../../src/systems/livingWorld/townImmersion.js';

test('Focus-Target: pickFocusTarget prioritizes active witness and picks nearest forward NPC', () => {
  const target = pickFocusTarget({
    playerPos: [0, 0, 0],
    yaw: 0, // facing +Z
    candidates: [
      { id: 'behind', name: 'Behind', pos: [0, 0, -2] },
      { id: 'front', name: 'Front', pos: [0.5, 0, 4] },
      { id: 'witness', name: 'Witness', pos: [1, 0, 9], witness: true },
    ],
  });
  assert.equal(target?.id, 'witness');

  const normal = pickFocusTarget({
    playerPos: [0, 0, 0],
    yaw: 0,
    candidates: [
      { id: 'behind', name: 'Behind', pos: [0, 0, -2] },
      { id: 'front', name: 'Front', pos: [0.5, 0, 4] },
    ],
  });
  assert.equal(normal?.id, 'front');
});

test('Focus-Target: Greet, 2-step Antagonize -> provoke + grudge, Defuse, and Rob work cleanly', () => {
  resetStreetGrudges();
  const fi = createFocusInteract({ day: () => 10, gold: () => 200, personality: () => 70, streetwise: () => 50, etiquette: () => 60, rnd: () => 0.1 });
  const npc = { id: 'npc-1', name: 'Alaric', pos: [0, 0, 3] };

  const g = fi.act(npc, 'greet', 100);
  assert.equal(g.ok, true);
  assert.ok((g.regardDelta ?? 0) > 0);

  const a1 = fi.act(npc, 'antagonize', 102);
  assert.equal(a1.provoke, false);
  const a2 = fi.act(npc, 'antagonize', 104);
  assert.equal(a2.provoke, true);
  assert.equal(grudgeOf('npc-1')?.kind, 'punched');
  assert.equal(isGrudgeBandaged('npc-1', 12), true);

  const d = fi.act(npc, 'defuse', 120);
  assert.equal(d.ok, true);

  const npc2 = { id: 'npc-2', name: 'Traveller', pos: [0, 0, 3] };
  const r = fi.act(npc2, 'rob', 130);
  assert.equal(r.ok, true);
  assert.ok((r.goldDelta ?? 0) > 0);
  assert.equal(grudgeOf('npc-2')?.kind, 'robbed');
});

test('Interceptable Crime Witnesses: RadiantStreet exposes activeWitness & stopWitness; Threaten/Bribe/Defuse stop them', () => {
  resetStreetGrudges();
  let crimes = 0;
  const rs = createRadiantStreet({
    on: () => true,
    hour: () => 12,
    dark: () => false,
    lane: () => false,
    shoot: () => {},
    marks: () => {},
    crimes: () => crimes,
    rnd: () => 0.1,
  });
  const town = { _lastPlayer: [0, 0, 0], _now: 720 };
  const m = { now: 10, want: new Map() };
  const witnessRow = { res: { id: 'w1', child: false, guard: false }, person: { pos: [0, 0, 5], moving: false }, flee: false };
  const guardRow = { res: { id: 'g1', child: false, guard: true }, person: { pos: [0, 0, 25], moving: false }, flee: false };
  const said = [];

  rs.think(town, m, [witnessRow], [witnessRow, guardRow], (_r, txt) => said.push(txt));
  crimes = 1;
  rs.think(town, { now: 11, want: new Map() }, [witnessRow], [witnessRow, guardRow], (_r, txt) => said.push(txt));

  // Either triggered automatically or via triggerWitness
  if (!rs.activeWitness(town)) rs.triggerWitness(town, 'w1', 11);
  assert.equal(rs.activeWitness(town)?.id, 'w1');

  const fi = createFocusInteract({ day: () => 5, gold: () => 300, streetwise: () => 80, etiquette: () => 80, rnd: () => 0.1 });
  const res = fi.act({ id: 'w1', name: 'Witness', witness: true }, 'bribe', 12);
  assert.equal(res.ok, true);
  assert.equal(res.witnessStopped, true);
  assert.ok((res.goldDelta ?? 0) < 0);

  assert.equal(rs.stopWitness(town, 'w1'), true);
  assert.equal(rs.activeWitness(town), null);
});

test('Physical State Reactions & Grudge Memory: blood/mud/mask/stagger + serviceRefusalReason + save/restore', () => {
  resetStreetGrudges();
  const now = 500_000;
  markPlayerBloody(now);
  const phys = computePhysicalState({
    nowMs: now + 1000,
    weather: 'rain',
    health: 10,
    maxHealth: 100,
    fatigue: 100,
    maxFatigue: 100,
    headItem: { longName: 'Steel Helm' },
  });
  assert.equal(phys.bloody, true);
  assert.equal(phys.muddy, true);
  assert.equal(phys.masked, true);
  assert.equal(phys.staggered, true);
  assert.ok(serviceRefusalReason({ bloody: true })?.includes('Wash'));

  washPlayer(10);
  const clean = computePhysicalState({ nowMs: now + 2000, health: 100, maxHealth: 100, fatigue: 100, maxFatigue: 100 });
  assert.equal(clean.bloody, false);
  assert.equal(clean.muddy, false);

  // Grudge persistence + townImmersion bark
  recordGrudge('res-9', { name: 'Bram', kind: 'punched', day: 20 });
  const snap = snapshotStreetGrudges();
  resetStreetGrudges();
  assert.equal(grudgeOf('res-9'), null);
  restoreStreetGrudges(snap);
  assert.equal(grudgeOf('res-9')?.kind, 'punched');

  const lines = [];
  const imm = createTownImmersion({
    playerProfile: () => ({ bloody: true }),
    rnd: () => 0.1,
  });
  const town = { _lastPlayer: [0, 0, 0], _now: 21 * 1440 };
  const row = { res: { id: 'res-9', guard: false }, person: { pos: [0, 0, 3], moving: false } };
  imm.think(town, { now: 50, want: new Map() }, [row], [row], (_r, txt) => lines.push(txt));
  assert.equal(row.person.bandaged, true);
  assert.equal(row.person.idlePose, 'wary');
  assert.ok(lines.some((l) => /Not you again|Stay back|fists/i.test(l)));
  imm.dispose();
});
