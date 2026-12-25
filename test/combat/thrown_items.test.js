import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  THROW_PREF_KEY,
  throwItemsEnabled,
  throwItemWeightKg,
  isFragileThrownItem,
  canThrowItem,
  listThrowableItems,
  computeThrowProfile,
  computeThrownImpactDamage,
  applyThrownConditionWear,
  extractOneForThrow,
  computeThrowLaunch,
  predictThrowArc,
} from '../../src/combat/thrownItems.js';
import { createThrownItemsHost } from '../../src/scenes/thrownItemsHost.js';
import { stepThrownItemRig, resetThrownItemRig, isThrowItemAiming } from '../../src/combat/thrownItemsRig.js';
import { TOUCH_BUTTON_ACTIONS, touchButtonAction } from '../../src/ui/touch/touchButtons.js';
import { setTouchHeld, clearTouchHeld } from '../../src/ui/touch/touchHeld.js';
import { FEATURES, checkFeature } from '../../src/systems/features.js';
import { whereIs } from '../../src/ui/settings/settingsMap.js';
import { setPref, getPref } from '../../src/systems/uiPrefs.js';
import { setItemFields, mintCondition } from '../../src/systems/item/itemTemplates.js';
import { TEMPLATES } from '../../src/systems/item/itemKinds.js';
import { WEAPONS } from '../../src/characters/weapons.js';
import { ELIXIR_OF_UNLIFE_KEY } from '../../src/systems/potionRecipes.js';
import { EQUIP_SLOTS, equipTableOf } from '../../src/systems/equip.js';

const mkEntity = (str = 50) => ({
  level: 5,
  stats: { strength: str, agility: 50, speed: 50, endurance: 50, willpower: 50, intelligence: 50, personality: 50, luck: 50 },
  items: [],
  equip: { slots: new Array(27).fill(null) },
  lightSource: null,
  activeEffects: [],
  fatigue: 5000,
});

const mkItem = (group, templateIndex, extra = {}) =>
  mintCondition(setItemFields({ group, templateIndex, stackCount: 1, ...extra }));

test('settings contract: feat:dff-throw-items is valid, registered under combat/rules, and toggles live', () => {
  const entry = FEATURES.find((f) => f.id === 'dff-throw-items');
  assert.ok(entry, 'FEATURES declares dff-throw-items');
  assert.deepEqual(checkFeature(entry), []);
  const loc = whereIs('feat:dff-throw-items');
  assert.equal(loc?.tab?.id, 'combat');
  assert.equal(loc?.section?.id, 'rules');

  const prev = getPref(THROW_PREF_KEY);
  try {
    setPref(THROW_PREF_KEY, true);
    assert.equal(throwItemsEnabled(), true);
    setPref(THROW_PREF_KEY, false);
    assert.equal(throwItemsEnabled(), false);
  } finally {
    setPref(THROW_PREF_KEY, prev);
  }
});

test('weight-to-damage scaling: heavier items deal strictly more damage, fly slower, cost more fatigue, and stagger above 4 kg', () => {
  const hero = mkEntity(50);
  const potion = mkItem('UselessItems1', TEMPLATES.Glass_Bottle, { weightInKg: 0.25 });
  const dagger = mkItem('Weapons', WEAPONS.Dagger, { weightInKg: 0.5 });
  const sword = mkItem('Weapons', WEAPONS.Broadsword, { weightInKg: 3.5 });
  const hammer = mkItem('Weapons', WEAPONS.Warhammer, { weightInKg: 8.0 });
  const cuirass = mkItem('Armor', 102, { weightInKg: 15.0 });
  const stendarr = mkItem('Weapons', WEAPONS.Warhammer, { weightInKg: 85.0, esArtifact: 'stendarrs-hammer' });

  const profiles = [potion, dagger, sword, hammer, cuirass, stendarr].map((it) => computeThrowProfile(it, hero, 1.0));
  for (let i = 1; i < profiles.length; i++) {
    assert.ok(profiles[i].rawDamage > profiles[i - 1].rawDamage, `damage increases with weight (${profiles[i - 1].kg} -> ${profiles[i].kg})`);
    assert.ok(profiles[i].speed < profiles[i - 1].speed, `speed decreases with weight (${profiles[i - 1].kg} -> ${profiles[i].kg})`);
    assert.ok(profiles[i].gravity >= profiles[i - 1].gravity, 'gravity increases with weight');
    assert.ok(profiles[i].fatigueCost >= profiles[i - 1].fatigueCost, 'fatigue cost increases with weight');
  }

  assert.equal(profiles[0].staggerPower, 0, 'light potion does not stagger');
  assert.equal(profiles[2].staggerPower, 0, '3.5kg sword below 4kg stagger threshold');
  assert.ok(profiles[3].staggerPower > 0, '8kg warhammer staggers');
  assert.ok(profiles[5].staggerPower >= profiles[3].staggerPower, '85kg hammer has stronger stagger');

  // Strength & throw charge scaling
  const strongHero = mkEntity(100);
  const weakTap = computeThrowProfile(hammer, hero, 0.25);
  const fullThrow = computeThrowProfile(hammer, hero, 1.0);
  const strongThrow = computeThrowProfile(hammer, strongHero, 1.0);
  assert.ok(fullThrow.rawDamage > weakTap.rawDamage, 'full hold deals more damage than tap');
  assert.ok(fullThrow.speed > weakTap.speed, 'full hold throws faster than tap');
  assert.ok(strongThrow.rawDamage > fullThrow.rawDamage, 'higher Strength deals more throw damage');
  assert.ok(strongThrow.speed > fullThrow.speed, 'higher Strength throws faster');
});

test('eligibility & fragility: respects drop guards and spares artifacts from shattering', () => {
  const hero = mkEntity(50);
  const sword = mkItem('Weapons', WEAPONS.Longsword);
  const locked = mkItem('Weapons', WEAPONS.Dagger, { locked: true });
  const spellbook = mkItem('MiscItems', TEMPLATES.Spellbook);
  const horse = mkItem('Transportation', 94);
  const summoned = mkItem('Weapons', WEAPONS.Dagger, { timeForItemToDisappear: 99999 });
  const potion = mkItem('UselessItems1', TEMPLATES.Glass_Bottle, { potionRecipeKey: 1 });
  const elixir = mkItem('UselessItems1', TEMPLATES.Glass_Bottle, { potionRecipeKey: ELIXIR_OF_UNLIFE_KEY });
  const relicBottle = mkItem('UselessItems1', TEMPLATES.Glass_Bottle, { esArtifact: 'white-phial' });

  assert.equal(canThrowItem(sword, hero), true);
  assert.equal(canThrowItem(potion, hero), true);
  assert.equal(canThrowItem(locked, hero), false);
  assert.equal(canThrowItem(spellbook, hero), false);
  assert.equal(canThrowItem(horse, hero), false);
  assert.equal(canThrowItem(summoned, hero), false);
  assert.equal(canThrowItem(sword, hero, { dropRefusal: 'Not here.' }), false);

  hero.items = [sword, locked, spellbook, potion];
  assert.deepEqual(listThrowableItems(hero), [sword, potion]);

  assert.equal(isFragileThrownItem(potion), true);
  assert.equal(isFragileThrownItem(sword), false);
  assert.equal(isFragileThrownItem(elixir), false, 'Elixir of Unlife never shatters');
  assert.equal(isFragileThrownItem(relicBottle), false, 'ES Relics never shatter');
});

test('extractOneForThrow splits stacks and unequips worn gear cleanly', () => {
  const hero = mkEntity(50);
  const stack = mkItem('UselessItems1', TEMPLATES.Glass_Bottle, { stackCount: 3, potionRecipeKey: 2 });
  const sword = mkItem('Weapons', WEAPONS.Broadsword);
  sword.equipSlot = EQUIP_SLOTS.RightHand;
  equipTableOf(hero)[EQUIP_SLOTS.RightHand] = sword;
  hero.items = [stack, sword];

  const first = extractOneForThrow(hero, stack);
  assert.ok(first?.thrownItem);
  assert.equal(first.thrownItem.stackCount, 1);
  assert.equal(stack.stackCount, 2, 'remaining stack decremented by 1');
  assert.equal(hero.items.includes(first.thrownItem), false, 'extracted unit removed from pack');

  const second = extractOneForThrow(hero, sword);
  assert.equal(second?.thrownItem, sword);
  assert.equal(sword.equipSlot, undefined, 'worn gear unequipped');
  assert.equal(equipTableOf(hero)[EQUIP_SLOTS.RightHand], null);
  assert.equal(hero.items.includes(sword), false);
});

test('condition wear: durable items wear on impact; artifacts stay >= 1; unbreakable stay untouched', () => {
  const sword = mkItem('Weapons', WEAPONS.Longsword, { weightInKg: 4, currentCondition: 50, maxCondition: 50 });
  const lost = applyThrownConditionWear(sword, 14);
  assert.ok(lost > 0 && sword.currentCondition < 50);

  const relic = mkItem('Weapons', WEAPONS.Warhammer, { weightInKg: 85, currentCondition: 2, maxCondition: 100, esArtifact: 'stendarrs-hammer' });
  applyThrownConditionWear(relic, 20);
  assert.equal(relic.currentCondition, 1, 'relic never drops below 1 condition');

  const godWeapon = mkItem('Weapons', WEAPONS.Longsword, { weightInKg: 5, currentCondition: 100, maxCondition: 100, apotheosisUnbreakable: true });
  assert.equal(applyThrownConditionWear(godWeapon, 20), 0);
  assert.equal(godWeapon.currentCondition, 100);
});

test('predictThrowArc & thrownItemsHost: durable heavy item damages foe and lands on ground; fragile bottle shatters', () => {
  const hero = mkEntity(60);
  const hammer = mkItem('Weapons', WEAPONS.Warhammer, { weightInKg: 10, currentCondition: 100, maxCondition: 100 });
  const profile = computeThrowProfile(hammer, hero, 1.0);
  const cam = { pos: [0, 1.7, 0], feet: [0, 0, 0], yaw: 0, pitch: 0 };
  const launch = computeThrowLaunch(cam, profile);
  assert.ok(launch);

  const foe = {
    dead: false,
    entity: { level: 3, health: 100, maxHealth: 100, armorValue: 10, activeEffects: [] },
    ai: { feet: [0.3, 0, 3.0], height: 1.8, yaw: 0, isHostile: false, makeEnemyHostileToAttacker() { this.isHostile = true; } },
  };
  const collider = {
    heightAt: () => 0,
    raycast: () => Infinity,
    raycastHit: () => ({ dist: Infinity, normal: null }),
  };

  const arc = predictThrowArc({ origin: launch.origin, vel: launch.vel, gravity: profile.gravity, collider, foes: [foe] });
  assert.ok(arc.points.length >= 2);
  assert.equal(arc.hitFoe, foe, 'arc preview locks onto enemy in path');

  const dropped = [];
  const fakeLoot = {
    dropPile: (items, pos) => {
      const p = { items, pos, physical: false };
      dropped.push(p);
      return p;
    },
    dropPhysical: () => [],
  };
  let dmgTaken = 0;
  const host = createThrownItemsHost({
    collider: () => collider,
    foes: () => [foe],
    foeSinks: () => ({ hurt: (n) => { dmgTaken += n; foe.entity.health -= n; } }),
    entity: hero,
    camera: () => cam,
    droppedLoot: () => fakeLoot,
    rolls: () => 0.5,
  });

  host.spawnThrownItem(hammer, { origin: launch.origin, vel: launch.vel, profile });
  for (let i = 0; i < 30 && host.projectiles.length > 0; i++) host.tick(0.02);

  assert.equal(host.projectiles.length, 0, 'projectile resolved on foe impact');
  assert.equal(dmgTaken, computeThrownImpactDamage(profile.rawDamage, foe.entity, hammer));
  assert.ok(dmgTaken >= 20, `10kg warhammer deals substantial damage (${dmgTaken})`);
  assert.equal(foe.ai.isHostile, true, 'struck foe turns hostile');
  assert.equal(dropped.length, 1, 'durable warhammer drops on the ground to be retrieved');
  assert.equal(dropped[0].items[0], hammer);
  assert.ok(hammer.currentCondition < 100, 'durable item took impact wear');

  // Fragile bottle shatters on enemy hit and does NOT drop on the ground
  const bottle = mkItem('UselessItems1', TEMPLATES.Glass_Bottle, { weightInKg: 0.25, potionRecipeKey: 1 });
  const bProfile = computeThrowProfile(bottle, hero, 1.0);
  // PIN MOVED (Daggerfall Ultimate): the lob starts eight degrees over the crosshair, so a light, fast bottle thrown dead level
  // clears a man's head at three metres (the arc shows it) - aimed at the body, it breaks on him
  const level = computeThrowLaunch(cam, bProfile);
  assert.equal(predictThrowArc({ origin: level.origin, vel: level.vel, gravity: bProfile.gravity, collider, foes: [foe] }).hitFoe, null, 'level: over his head, and the arc says so');
  const bLaunch = computeThrowLaunch({ ...cam, pitch: -0.12 }, bProfile);
  assert.equal(predictThrowArc({ origin: bLaunch.origin, vel: bLaunch.vel, gravity: bProfile.gravity, collider, foes: [foe] }).hitFoe, foe, 'at the body: the arc is on him');
  foe.ai.feet = [0.3, 0, 3.0];
  const prevDrops = dropped.length;
  host.spawnThrownItem(bottle, { origin: bLaunch.origin, vel: bLaunch.vel, profile: bProfile });
  for (let i = 0; i < 30 && host.projectiles.length > 0; i++) host.tick(0.02);
  assert.equal(host.projectiles.length, 0);
  assert.equal(dropped.length, prevDrops, 'fragile bottle shattered and was not dropped');
  assert.ok(throwItemWeightKg(hammer) > throwItemWeightKg(bottle));
});

test('dedicated Throw button bridge and touchButtons ThrowItem action aim, cycle, cancel, and throw on release', () => {
  const prev = getPref(THROW_PREF_KEY);
  try {
    setPref(THROW_PREF_KEY, true);
    resetThrownItemRig();
    clearTouchHeld();

    const btn = touchButtonAction('ThrowItem');
    assert.ok(btn && btn.kind === 'hold' && TOUCH_BUTTON_ACTIONS.includes(btn));
    assert.ok(globalThis.__dffThrowTouch && globalThis.__dffThrowTouch.enabled());

    const entity = mkEntity(60);
    const dagger = mkItem(2, WEAPONS.Dagger, { weightInKg: 1.0 });
    const hammer = mkItem(2, WEAPONS.Warhammer, { weightInKg: 10.0 });
    entity.items.push(dagger, hammer);

    const thrown = [];
    const rigOpts = {
      dt: 0.05,
      entity,
      renderer: null,
      canvas: null,
      camera: { pos: [0, 1.6, 0], yaw: 0, pitch: 0 },
      collider: null,
      torches: { throwItem: (item, spec) => thrown.push({ item, spec }) },
    };

    // Hold dedicated Android Throw button -> enters aim mode
    globalThis.__dffThrowTouch.setHeld(true);
    stepThrownItemRig(rigOpts);
    assert.equal(isThrowItemAiming(), true);
    assert.equal(globalThis.__dffThrowTouch.isAiming(), true);

    // Cycle to next item (warhammer) while holding
    globalThis.__dffThrowTouch.cycle(1);
    stepThrownItemRig(rigOpts);
    assert.equal(isThrowItemAiming(), true);

    // Release -> throws the cycled item
    globalThis.__dffThrowTouch.setHeld(false);
    stepThrownItemRig(rigOpts);
    assert.equal(isThrowItemAiming(), false);
    assert.equal(thrown.length, 1);
    assert.equal(thrown[0].item.templateIndex, WEAPONS.Warhammer);

    // Cancel while holding via touchHeld -> does not throw on release
    setTouchHeld('ThrowItem', true);
    stepThrownItemRig(rigOpts);
    assert.equal(isThrowItemAiming(), true);
    globalThis.__dffThrowTouch.cancel();
    stepThrownItemRig(rigOpts);
    assert.equal(isThrowItemAiming(), false);
    setTouchHeld('ThrowItem', false);
    stepThrownItemRig(rigOpts);
    assert.equal(thrown.length, 1);
  } finally {
    clearTouchHeld();
    resetThrownItemRig();
    setPref(THROW_PREF_KEY, prev);
  }
});
