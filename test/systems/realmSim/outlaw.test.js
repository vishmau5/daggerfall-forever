// @ts-check
// HEADLESS UNIT TESTS FOR LAWLESS / OUTLAW CAMP GAMEPLAY PATH + COLONY BANDIT CAMP MERGE + GREET LAYOUT:
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { create } from '../../../src/systems/realmSim/state.js';
import { pack, unpack } from '../../../src/systems/realmSim/save.js';
import { processCrossSystemCascades } from '../../../src/systems/realmSim/eventBus.js';
import { addTyranny } from '../../../src/systems/realmSim/contracts.js';
import {
  addOutlawHeat,
  applyDisguiseOrBribe,
  checkExileTrigger,
  goLawless,
  monthlyOutlawTick,
  negotiateRoyalPardon,
  outlawCampModifiers,
  outlawGuardHostility,
  outlawOf,
  raidProvince,
  raidTradeRoute,
  relocateOutlawCamp,
  seizeHoldingBanditRealm,
  takeUnderworldContract,
  upgradeOutlawCamp,
} from '../../../src/systems/realmSim/outlaw.js';
import { getBaseGrandStrategyData } from '../../../src/systems/politics/grandStrategyData.js';

function makeRealm() {
  return create({
    seed: 4242,
    day: 50,
    lands: [
      { r: 17, seat: '100,200', people: 0, at: [100, 200], towns: [{ k: '100,200', p: 101 }] },
      { r: 23, seat: '140,210', people: 0, at: [140, 210], towns: [{ k: '140,210', p: 202 }] },
      { r: 64, seat: '1180,220', people: 0, at: [1180, 220], towns: [{ k: '1180,220', p: 303 }] },
    ],
  });
}

test('Outlaw JSON schema loads into Grand Strategy data registry', () => {
  const data = getBaseGrandStrategyData();
  assert.ok(data.outlaw);
  assert.equal(data.outlaw.upgrades.length, 6);
  assert.equal(data.outlaw.contracts.length, 4);
});

test('1-2) Going Lawless, Tyranny Exile Trigger, Relocating Camp across Tamriel & 6 Camp Upgrades', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  const rulerId = /** @type {string} */ (s.titles['d.17'].holder);

  // High Tyranny triggers automatic exile into an Outlaw Camp
  addTyranny(s, rulerId, 85, events);
  const exiled = checkExileTrigger(s, rulerId, 17, events);
  assert.ok(exiled?.ok);
  assert.equal(outlawOf(s, rulerId)?.active, true);
  assert.equal(outlawOf(s, rulerId)?.reason, 'exiled');

  // Relocate Hidden Camp to Outer Tamriel (Skyrim, region 64)
  const reloc = relocateOutlawCamp(s, rulerId, 64, events);
  assert.equal(reloc.ok, true);
  assert.equal(outlawOf(s, rulerId)?.region, 64);

  // Build camp upgrades (Smuggler's Stash + Lookout Watch)
  outlawOf(s, rulerId).gold = 600;
  assert.equal(upgradeOutlawCamp(s, rulerId, 'smugglers_stash', events).ok, true);
  assert.equal(upgradeOutlawCamp(s, rulerId, 'lookout_watch', events).ok, true);
  const mods = outlawCampModifiers(s, rulerId);
  assert.ok(mods.lootMult > 1.15);
  assert.equal(mods.stealth, 20);
});

test('3-4) Raiding Trade Routes & Provinces, Underworld Contracts, Guard Hostility (Disguise/Bribe) & Manhunts', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  s.control = { 17: 45, 23: 80 };
  goLawless(s, 'P:rogue', { reason: 'landless', region: 17 }, events);

  // Raid trade route -> steals gold, disrupts route, drops Control, raises Infamy/Bounty
  const rTrade = raidTradeRoute(s, 'P:rogue', 'df-wayrest', events);
  assert.equal(rTrade.ok, true);
  assert.ok(rTrade.gold > 0);
  assert.ok((s.control[17] ?? 100) < 45);

  // Raid low-control province & complete Dark Brotherhood contract
  const rProv = raidProvince(s, 'P:rogue', 17, events);
  assert.equal(rProv.ok, true);
  const rCon = takeUnderworldContract(s, 'P:rogue', 'assassination', 17, {}, events);
  assert.equal(rCon.ok, true);
  assert.equal(rCon.patron, 'Dark Brotherhood');

  // Event bus cascade boosts Thieves Guild influence
  processCrossSystemCascades(s, events);
  assert.ok(events.some((e) => e.t === 'tradeRouteRaided'));
  assert.ok(events.some((e) => e.t === 'underworldContractCompleted'));

  // High Infamy -> 3D guards hostile until Disguise/Bribe applied
  assert.equal(outlawGuardHostility(s, 'P:rogue', 17).hostile, true);
  assert.equal(applyDisguiseOrBribe(s, 'P:rogue', 17, 'disguise', events).ok, true);
  assert.equal(outlawGuardHostility(s, 'P:rogue', 17).hostile, false);

  // High Infamy spawns AI Bounty Hunter manhunt army on monthly tick
  addOutlawHeat(s, 'P:rogue', 17, 100, 0);
  let spawned = false;
  for (let i = 0; i < 6 && !spawned; i++) {
    s.day += 30;
    monthlyOutlawTick(s, events);
    spawned = (s.armies ?? []).some((a) => a.companyId === 'bounty_hunters');
  }
  assert.equal(spawned, true);
});

test('5) Outlaw Endgame: Seize Weak Holding (Bandit Realm), Royal Pardon (Gold/Strong Hook) & Save Round-Trip', () => {
  const s = makeRealm();
  const events = /** @type {any[]} */ ([]);
  s.control = { 17: 40, 23: 70 };
  goLawless(s, 'P:bandit', { reason: 'landless', region: 17 }, events);

  // Seize weak holding (Control 40 <= 55) -> Bandit Realm founded
  const seized = seizeHoldingBanditRealm(s, 'P:bandit', 17, events);
  assert.equal(seized.ok, true);
  assert.equal(s.titles['d.17'].holder, 'P:bandit');
  assert.equal(outlawOf(s, 'P:bandit')?.active, false);

  // Royal Pardon via Strong Hook
  goLawless(s, 'P:outlaw2', { reason: 'landless', region: 23 }, events);
  addOutlawHeat(s, 'P:outlaw2', 23, 70, 400);
  const ruler23 = /** @type {string} */ (s.titles['d.23'].holder);
  s.hooks.push({ by: 'P:outlaw2', on: ruler23, strong: true, since: s.day });
  const pardon = negotiateRoyalPardon(s, 'P:outlaw2', 23, { useHook: true }, events);
  assert.equal(pardon.ok, true);
  assert.equal(pardon.method, 'hook');
  assert.equal(outlawOf(s, 'P:outlaw2')?.bountyByRegion[23], 0);

  // Save/Load round-trip preserves outlaw state
  const restored = unpack(pack(s));
  assert.ok(restored?.outlaws?.['P:bandit']);
  assert.equal(restored.outlaws['P:bandit'].foundedBanditRealmRegion, 17);
});

test('Greet HUD is registered as movable in Android Layout editor', () => {
  const androidJs = readFileSync(new URL('../../../android/web/android.js', import.meta.url), 'utf8');
  const greetHud = readFileSync(new URL('../../../src/ui/focusInteractHud.js', import.meta.url), 'utf8');
  assert.match(androidJs, /makeMovable\('focushud',\s*fh\)/);
  assert.match(androidJs, /focushud:\s*'Greet HUD'/);
  assert.match(greetHud, /\.dff-editing #dff-focus-hud/);
});
