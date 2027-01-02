// @ts-check
// Regression & feature verification suite for Daggerfall Ultimate improvements
// covering Living World (Kenshi/DF/Focus-Interact/TownFight), CK3 (Dilemmas/Outlaw/Drawer),
// and Android/Mobile performance (FramePacer, PerfSampler P95, Multitouch stale pruning).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setPref } from '../../src/systems/uiPrefs.js';
import {
  resetKenshiNpcs,
  ensureKenshiNpc,
  knockdownNpc,
  stepKenshiStates,
  applyLimbInjury,
  planAllyRescue,
  treatWoundedNpc,
  combatBonusOf,
  canRecruitDesperateNpc,
  kenshiStateOf,
  recordSkillUse,
  snapshotKenshiNpcs,
  restoreKenshiNpcs,
  MAX_KENSHI_NPCS,
} from '../../src/systems/livingWorld/kenshiNpcs.js';
import { resetDfMinds, pushThought } from '../../src/systems/livingWorld/dfNpcMind.js';
import { createFocusInteract } from '../../src/systems/livingWorld/focusInteract.js';
import { createTownFight } from '../../src/systems/townFight.js';
import { create } from '../../src/systems/realmSim/state.js';
import { triggerDilemma, resolveDilemma, dailyDilemmaFollowUps } from '../../src/systems/realmSim/dilemmas.js';
import {
  goLawless,
  addOutlawHeat,
  upgradeOutlawCamp,
  raidTradeRoute,
  applyDisguiseOrBribe,
  negotiateRoyalPardon,
  relocateOutlawCamp,
  monthlyOutlawTick,
  outlawOf,
} from '../../src/systems/realmSim/outlaw.js';
import { createFixedFramePacer, _resetFramePacerForTests } from '../../src/systems/framePacer.js';
import { createPerfSampler } from '../../src/ui/perfHudOverlay.js';
import { createMultitouchRouter } from '../../src/combat/touchCombat.js';

function makeRealm() {
  return create({
    seed: 9001,
    day: 40,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 101 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 202 }] },
      { r: 64, seat: '1180,220', people: 0, at: [1180, 220], towns: [{ k: '1180,220', p: 303 }] },
    ],
  });
}

test('Kenshi NPCs: protected eviction, coma floor, nearest rescue, toggle safety, and deep limb restore', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();
  resetDfMinds();

  // Companion must survive MAX_KENSHI_NPCS eviction
  ensureKenshiNpc('comp-1', { name: 'Lyra', role: 'companion', faction: 'player', day: 1 });
  for (let i = 0; i < MAX_KENSHI_NPCS + 10; i++) {
    ensureKenshiNpc(`filler-${i}`, { name: `Filler ${i}`, role: 'townsfolk', day: 1 });
  }
  assert.ok(kenshiStateOf('comp-1'), 'recruited companion is protected from LRU eviction');

  // High-toughness NPC still gets a non-zero minimum coma floor (>= 12s)
  resetKenshiNpcs();
  for (let i = 0; i < 40; i++) recordSkillUse('tough-1', 'toughness', 20);
  const ko = knockdownNpc('tough-1', { name: 'Ironhide', damage: 5, day: 10 });
  assert.ok((ko?.comaSecs ?? 0) >= 12, 'comaSecs enforces minimum floor even at high toughness');

  // planAllyRescue chooses the NEAREST healthy ally, not just the first element
  const plan = planAllyRescue(
    'tough-1',
    [
      { id: 'far-ally', pos: [100, 0, 100] },
      { id: 'near-ally', pos: [3, 0, 4] },
      { id: 'mid-ally', pos: [25, 0, 25] },
    ],
    { x: 50, z: 50 },
    [0, 0, 0],
  );
  assert.equal(plan?.rescuerId, 'near-ally');

  // canRecruitDesperateNpc rejects invalid day < beatenDay and already-recruited companions
  assert.equal(canRecruitDesperateNpc('tough-1', { day: 2, gold: 200 }).ok, true, 'currently unconscious is recruitable');
  treatWoundedNpc('tough-1', { healerId: 'player', day: 10 });
  assert.equal(canRecruitDesperateNpc('tough-1', { day: 2, gold: 200 }).ok, false, 'day < beatenDay does not falsely match beaten window');
  assert.equal(canRecruitDesperateNpc('tough-1', { day: 11, gold: 200 }).ok, true, 'within 3 days of beatenDay is recruitable');

  // Deep limb copy on restoreKenshiNpcs prevents shared mutation
  applyLimbInjury('tough-1', { limb: 'leftLeg', severity: 40, day: 10 });
  const snap = snapshotKenshiNpcs();
  restoreKenshiNpcs(snap);
  const restored = kenshiStateOf('tough-1');
  assert.equal(restored?.limbs.leftLeg.hp, 60);
  assert.notEqual(restored?.limbs.leftLeg, snap.npcs[0].limbs.leftLeg, 'limbs are deep-copied on restore');

  // combatBonusOf respects kenshiNpcs toggle OFF
  knockdownNpc('nem-1', { name: 'Varek', damage: 25, attackerId: 'player', day: 10 });
  treatWoundedNpc('nem-1', { day: 10 });
  recordSkillUse('nem-1', 'melee', 30);
  assert.equal(combatBonusOf('nem-1', 'player').nemesis, true);
  setPref('kenshiNpcs', false);
  assert.deepEqual(combatBonusOf('nem-1', 'player'), { damageMult: 1, hpBonus: 0, nemesis: false });
});

test('Focus-Interact: Kenshi Bandage, Desperate Squad Recruitment & Inspect Sheet limbs/skills', () => {
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();
  resetDfMinds();

  knockdownNpc('npc-9', { name: 'Alden', damage: 30, attackerId: 'player', day: 5 });
  applyLimbInjury('npc-9', { limb: 'rightArm', severity: 50, day: 5 });
  pushThought({ id: 'npc-9', name: 'Alden' }, { tag: 'ruined', label: 'lost their workshop', delta: 60, day: 5 });

  const squad = [];
  const fi = createFocusInteract({
    day: () => 6,
    gold: () => 250,
    personality: () => 60,
    squadDesk: () => ({ recruit: (m) => { squad.push(m); return true; } }),
  });

  const insp = /** @type {any} */ (fi.act({ id: 'npc-9', name: 'Alden' }, 'inspect'));
  assert.equal(insp.ok, true);
  assert.ok(insp.inspectSheet.kenshi, 'inspect sheet includes Kenshi body & combat data');
  assert.equal(insp.inspectSheet.kenshi.limbs.rightArm.hp, 50);

  const heal = fi.act({ id: 'npc-9', name: 'Alden' }, 'bandage');
  assert.equal(heal.ok, true);
  assert.equal(kenshiStateOf('npc-9')?.conscious, 'awake');
  assert.ok((heal.regardDelta ?? 0) > 0);

  const rec = /** @type {any} */ (fi.act({ id: 'npc-9', name: 'Alden' }, 'recruit'));
  assert.equal(rec.ok, true);
  assert.ok(rec.goldDelta < 0);
  assert.equal(squad.length, 1);
  assert.equal(squad[0].id, 'npc-9');

  // Cannot recruit the same companion twice
  const rec2 = fi.act({ id: 'npc-9', name: 'Alden' }, 'recruit');
  assert.equal(rec2.ok, false);
  setPref('kenshiNpcs', false);
});

test('TownFight: Kenshi knockdown protects first defeat and emits only knockout line without duplicate yield', async () => {
  setPref('essentialFolk', false);
  setPref('kenshiNpcs', true);
  resetKenshiNpcs();

  const said = [];
  let removed = 0;
  const pool = [];
  const fight = createTownFight({
    stand: async (_type, _person, pos) => {
      const f = {
        entity: { name: 'Bram', health: 20, maxHealth: 20, armorValues: [], items: [], spells: [] },
        ai: { feet: pos, isHostile: false, hasEncounteredPlayer: false },
        dead: false,
      };
      pool.push(f);
      return f;
    },
    take: () => {},
    remove: (f) => {
      removed++;
      const idx = pool.indexOf(f);
      if (idx >= 0) pool.splice(idx, 1);
    },
    foes: () => pool,
    killed: () => {},
    say: (msg) => { said.push(msg); },
    playerLevel: () => 4,
    dayNow: () => 7,
  });

  const person = { nameNPC: 'Bram', living: { res: { id: 'bram-1', name: 'Bram', guard: false }, town: { lend: () => {}, back: () => {} } } };
  const foe = await fight.provoke({ person, pos: [0, 0, 0] });
  assert.ok(foe && foe !== 'pending');
  // Simulate heavy lethal hit: lastBreath clamps health to 1 instead of killing before step()
  foe.entity.health -= 999;
  assert.equal(foe.entity.health, 1, 'Kenshi first defeat clamps at 1 HP for unconscious knockdown');
  fight.step([0, 0, 0]);
  assert.equal(said.length, 1, 'emits only a single knockout message (no duplicate yield)');
  assert.match(said[0], /unconscious/i);
  assert.equal(removed, 1, 'removes foe once');
  assert.equal(kenshiStateOf('bram-1')?.conscious, 'unconscious');
  setPref('kenshiNpcs', false);
  setPref('essentialFolk', true);
});

test('CK3 Dilemmas: player goldPort, custom mod catalog, and full delayed follow-up effect parity', () => {
  const s = makeRealm();
  const events = [];
  s.titles['d.17'].holder = 'P:hero';
  let playerGold = 300;
  const goldPort = {
    payGold: (n) => {
      playerGold = Math.max(0, playerGold - n);
      return true;
    },
    giveGold: (n) => {
      playerGold += n;
    },
  };

  const customCatalog = [
    {
      id: 'mod_custom_patron',
      options: [
        {
          id: 'accept',
          label: 'Accept patron coin',
          effects: { gold: 120, control: -4 },
          followUp: {
            delayDays: 10,
            text: 'The patron demands temple tithes.',
            effects: { estate: 'temples', estateLoyalty: -12, renown: 15, control: 6 },
          },
        },
      ],
    },
  ];
  const d = triggerDilemma(s, /** @type {any} */ ('stress_sleepless_vigil'), 17, events, 'P:hero');
  assert.ok(d);
  resolveDilemma(s, d.id, 'rest', events, 'P:hero', { goldPort });
  assert.equal(playerGold, 260, 'player goldPort deducted -40 gold on player-ruled dilemma');

  s.pendingDilemmas = [{ id: s.next++, kind: /** @type {any} */ ('mod_custom_patron'), day: s.day, region: 17, liegeId: 'P:hero', options: ['accept'] }];
  const res = resolveDilemma(s, s.pendingDilemmas[0].id, 'accept', events, 'P:hero', { goldPort, catalog: customCatalog });
  assert.equal(res.ok, true);
  assert.equal(playerGold, 380, 'custom mod dilemma applied +120 gold to player goldPort');

  const baseTempleLoyalty = s.estates?.[17]?.temples?.loyalty ?? 55;
  s.day += 10;
  dailyDilemmaFollowUps(s, events);
  assert.ok(events.some((e) => e.t === 'dilemmaFollowUp'));
  assert.ok((s.estates?.[17]?.temples?.loyalty ?? 55) < baseTempleLoyalty, 'follow-up applied estate loyalty shift');
});

test('CK3 Outlaw: camp costMult discounts, disrupted route diminishing returns, and stale bounty hunter cleanup', () => {
  const s = makeRealm();
  const events = [];
  goLawless(s, 'P:rogue', { reason: 'landless', region: 17 }, events);
  const oc = outlawOf(s, 'P:rogue');
  assert.ok(oc);
  oc.gold = 2000;

  // First raid on intact route yields full loot; immediate repeat raid on disrupted route yields far less
  const r1 = raidTradeRoute(s, 'P:rogue', 'df-wayrest', events);
  const r2 = raidTradeRoute(s, 'P:rogue', 'df-wayrest', events);
  assert.ok(r1.ok && r2.ok);
  assert.ok(r2.gold < r1.gold * 0.5, 'already-disrupted trade route yields diminished scrap');

  // Building Black-Market Armory (costReduction) discounts disguise & upgrades & royal pardon
  const armoryRes = upgradeOutlawCamp(s, 'P:rogue', 'black_market_armory', events);
  assert.equal(armoryRes.ok, true);
  const disgRes = applyDisguiseOrBribe(s, 'P:rogue', 17, 'disguise', events);
  assert.equal(disgRes.ok, true);
  assert.ok((disgRes.cost ?? 30) < 30, 'camp costMult discounts disguise cost');

  // Relocating cools old region infamy and retires bounty hunters left in vacated region
  addOutlawHeat(s, 'P:rogue', 17, 90, 200);
  const prevInf17 = oc.infamyByRegion[17];
  (s.armies ??= []).push(/** @type {any} */ ({
    id: s.next++, owner: 'bounty_crown', kind: 'mercenary', companyId: 'bounty_hunters',
    name: 'Hunters', region: 17, men: 200, maxMen: 200, morale: 100, supply: 100, upkeep: 0, martialBonus: 3, path: [], marchProgress: 0,
  }));
  relocateOutlawCamp(s, 'P:rogue', 64, events);
  const afterReloc17 = oc.infamyByRegion[17];
  monthlyOutlawTick(s, events);
  assert.ok(oc.infamyByRegion[17] < afterReloc17 && afterReloc17 < prevInf17, 'vacated region infamy cools monthly');
  assert.equal(s.armies.some((a) => a.companyId === 'bounty_hunters' && a.region === 17), false, 'stale bounty hunters stand down after quarry flees');

  const pardon = negotiateRoyalPardon(s, 'P:rogue', 64, { useHook: false }, events);
  assert.equal(pardon.ok, true);
});

test('Android Performance & UX: FramePacer VSync stability, true P95 sampler, Multitouch stale pruning & Drawer hygiene', () => {
  _resetFramePacerForTests();
  const pacer = createFixedFramePacer({ targetFps: 30, maxSubSteps: 2 });
  assert.equal(pacer.advance(1000).steps, 1);
  // 32.5ms is within the 2ms VSync tolerance for 33.33ms (30 FPS): must step 1 and NOT double-step next frame
  const f2 = pacer.advance(1032.5);
  assert.equal(f2.shouldRender, true);
  assert.equal(f2.steps, 1);
  const f3 = pacer.advance(1065.84);
  assert.equal(f3.shouldRender, true);
  assert.equal(f3.steps, 1, 'no accumulator double-step jitter after early VSync frame');

  // PerfSampler computes true P95 (not single-frame max spike)
  const sampler = createPerfSampler();
  for (let i = 0; i < 59; i++) sampler.recordFrame(16.0, 120);
  sampler.recordFrame(95.0, 120); // single spike
  const snap = sampler.snapshot();
  assert.ok(snap.p95Ms < 20, `true P95 (${snap.p95Ms}ms) ignores single 1/60 outlier spike`);

  // Multitouch router prunes stale stuck pointers while preserving fresh ones
  const mt = createMultitouchRouter();
  mt.down(1, 'move', 10, 10, 1000);
  mt.down(2, 'attack', 300, 300, 9500);
  assert.equal(mt.pruneStale(10000, 5000), 1);
  assert.equal(mt.isZoneHeld('move'), false);
  assert.equal(mt.isZoneHeld('attack'), true);

  // CK3 Drawer has single Outlaw branch and non-blocking collapsed backdrop
  const drawerSrc = readFileSync(new URL('../../src/ui/ck3RealmDrawer.js', import.meta.url), 'utf8');
  const outlawBranches = drawerSrc.match(/else if \(tab === 'outlaw'\)/g) ?? [];
  assert.equal(outlawBranches.length, 1, 'no duplicate unreachable Outlaw tab branch');
  assert.match(drawerSrc, /\.dff-ck3-backdrop\.collapsed[\s\S]*pointer-events:\s*none/);
});
