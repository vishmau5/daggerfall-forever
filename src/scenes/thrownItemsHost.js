// @ts-check
// THROW-ITEMS: Live 3D thrown item projectiles, spinning item billboard rendering,
// enemy weight-based impact damage/stagger/shatter/potion/toxic splash/ignite, wall & solid-prop collision,
// bouncing, and ground pickup.

import { pickFoeHit } from '../player/activate.js';
import {
  THROW_FIXED_DT,
  THROW_MAX_FLIGHT_S,
  THROW_MAX_BOUNCES,
  THROW_SHATTER_SPEED,
  classifyThrownBottle,
  computeThrownImpactDamage,
  applyThrownConditionWear,
  filterThrowableFoes,
} from '../combat/thrownItems.js';
import { solidCoverDistance, solidOn } from '../combat/bunnyfall/solidProps.js';
import { SOUND } from '../systems/soundClips.js';
import { t } from '../systems/textManager.js';
import { itemLongName } from '../systems/item/itemInfo.js';
import { itemIconColor32 } from '../ui/item/itemIconColor32.js';
import {
  visibleBox,
  hasVisible,
  cropTo,
  bleedEdges,
  artworkSize,
  worldHeight,
} from '../systems/physicalItems.js';
import { applySpell } from '../systems/effects.js';
import { computeEntityMods } from '../systems/entityMods.js';
import { maxFatigue } from '../systems/statMods.js';
import { isTargetImmuneToAlchemyPoison } from '../systems/alchemy/weaponPoison.js';
import { showFollowUp } from '../ui/hitNumbers.js';
import { activeLootForRenderer } from './droppedLoot.js';
import { activeHitEffectsForRenderer } from './hitEffects.js';
import { bloodHit } from '../combat/blood/bloodDecals.js';
import { armsOn, isArms } from '../systems/alchemy/alchemyArms.js';
import { createAlchemyBursts } from './alchemyBurst.js';
import { perkAlchemy } from '../systems/perks/perkRegistry.js';

/** Dedicated pseudo-archive for in-flight thrown item sprites (past PI_ICON_ARCHIVE 38161). */
export const THROW_ICON_ARCHIVE = 38162;
const SPIN_RATE = 15;
const DOWN = Object.freeze([0, -1, 0]);

/**
 * Create a per-host thrown item flight pool.
 * Designed to mount cleanly beside `droppedTorches` so all four scene hosts
 * (`world.js`, `exterior.js`, `worldModes.js`, `dungeonContext.js`) share one pool lifecycle.
 */
export function createThrownItemsHost({
  renderer = null,
  audio = null,
  collider = () => null,
  foes = () => [],
  allFoes = null,
  foeSinks = null,
  makeEnemiesHostile = null,
  entity = null,
  camera = () => null,
  pixelKeyAt = () => null,
  say = () => {},
  igniteFoe = null,
  droppedLoot = null,
  hitEffects = null,
  rolls = Math.random,
} = {}) {
  /** @type {any[]} */
  const projectiles = [];
  const uploadedPics = new Map(); // key -> { record, vw, vh }
  let _time = 0;

  const lootPool = () => (typeof droppedLoot === 'function' ? droppedLoot() : droppedLoot) ?? activeLootForRenderer(renderer);
  const fxPool = () => (typeof hitEffects === 'function' ? hitEffects() : hitEffects) ?? activeHitEffectsForRenderer(renderer);
  const npcPool = (includeAllies) => ((includeAllies ? (allFoes ?? foes) : foes)?.() ?? []);

  /** Resolve a cropped RGBA icon texture for the flying item billboard (cached per icon key). */
  function attachVisual(p) {
    if (!renderer?.createBillboardBatch) return;
    Promise.resolve()
      .then(() => itemIconColor32(p.item, { identity: entity }))
      .then((img) => {
        if (p.dead || !img?.colors || !(img.width > 0) || !(img.height > 0) || !hasVisible(img.colors)) return;
        const key = String(img.key ?? `${p.item.group}:${p.item.templateIndex}:${p.item.material ?? 0}`);
        let pic = uploadedPics.get(key);
        if (!pic) {
          const box = visibleBox(img.colors, img.width, img.height);
          const cut = bleedEdges(cropTo(img.colors, img.width, box), box.w, box.h);
          const record = `ti:${key}@${box.x},${box.y},${box.w},${box.h}`;
          renderer.uploadTexture?.(THROW_ICON_ARCHIVE, record, { width: box.w, height: box.h, colors: cut });
          pic = { record, vw: box.w, vh: box.h };
          uploadedPics.set(key, pic);
        }
        const hWorld = Math.max(0.28, Math.min(1.1, worldHeight(p.item) * 0.85));
        const size = artworkSize(pic.vw, pic.vh, hWorld);
        p.base = { w: size.w, h: size.h };
        p.size = { w: size.w, h: size.h };
        p.batch = renderer.createBillboardBatch(THROW_ICON_ARCHIVE, pic.record, p.size, [[0, 0, 0]]);
        if (p.batch) {
          p.batch.noShadow = true;
          p.batch.frame = 0;
          p.batch.origin = flightOrigin(p);
        }
      })
      .catch(() => {});
  }

  function flightOrigin(p) {
    const halfH = Math.abs(p.base?.h ?? 0.35) * 0.5;
    return [p.pos[0], p.pos[1] - halfH, p.pos[2]];
  }

  /** Find a safe floor position beneath `at` so durable items never hover in mid-air or sink below terrain. */
  function findGroundBelow(at, col) {
    const px = Number.isFinite(at[0]) ? at[0] : 0;
    const py = Number.isFinite(at[1]) ? at[1] : 0;
    const pz = Number.isFinite(at[2]) ? at[2] : 0;
    if (col?.raycastHit) {
      const h = col.raycastHit([px, py + 0.25, pz], DOWN, 32);
      if (h && Number.isFinite(h.dist)) return [px, py + 0.25 - h.dist, pz];
    }
    if (col?.heightAt) {
      const h = col.heightAt(px, pz);
      if (Number.isFinite(h)) return [px, h, pz];
    }
    return [px, py, pz];
  }

  /** Drop a surviving durable item into the active host's ground-loot pool so the player can retrieve it. */
  function landItemOnGround(p, at) {
    const col = collider?.();
    const groundPos = findGroundBelow(at, col);
    const pool = lootPool();
    const pk = pixelKeyAt?.(groundPos) ?? null;
    if (pool?.dropPile) {
      const pile = pool.dropPile([p.item], groundPos, pk);
      if (pile && pool.dropPhysical) pile.physical = true;
      return pile;
    }
    // Headless/fallback safety: return item to player pack if no loot pool exists
    if (Array.isArray(entity?.items)) entity.items.push(p.item);
    return null;
  }

  /** Line-of-sight check from splash origin `a` to NPC torso `b` honoring walls and solid props. */
  function splashLosClear(col, a, b) {
    if (!col) return true;
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
    const d = Math.hypot(dx, dy, dz);
    if (!(d > 0.2)) return true;
    const dir = [dx / d, dy / d, dz / d];
    if (col.raycast) {
      const hit = col.raycast(a, dir, d);
      if (Number.isFinite(hit) && hit < d - 0.25) return false;
    }
    if (solidOn() && solidCoverDistance(col, a, dir, d, true) < d - 0.25) return false;
    return true;
  }

  /** Collect direct-hit NPC plus all live NPCs inside `radius` with clear LOS. */
  function collectSplashTargets(point, radius, directFoe, includeAllies, col) {
    const out = [];
    const seen = new Set();
    if (directFoe && !directFoe.dead && directFoe.entity) {
      out.push(directFoe);
      seen.add(directFoe);
    }
    if (!(radius > 0)) return out;
    const pool = filterThrowableFoes(npcPool(includeAllies), { includeAllies });
    const origin = [point[0], point[1] + 0.25, point[2]];
    const reach = radius + 0.45;
    const reachSq = reach * reach;
    for (let i = 0; i < pool.length; i++) {
      const f = pool[i];
      if (seen.has(f)) continue;
      const feet = f.ai?.feet;
      if (!feet || !Number.isFinite(feet[0]) || !Number.isFinite(feet[1]) || !Number.isFinite(feet[2])) continue;
      const h = Number.isFinite(f.ai?.height) ? f.ai.height : 1.8;
      const cy = point[1] < feet[1] ? feet[1] : point[1] > feet[1] + h ? feet[1] + h : point[1];
      const dx = feet[0] - point[0], dy = cy - point[1], dz = feet[2] - point[2];
      if (dx * dx + dy * dy + dz * dz > reachSq) continue;
      const mid = [feet[0], feet[1] + h * 0.5, feet[2]];
      if (!splashLosClear(col, origin, mid)) continue;
      seen.add(f);
      out.push(f);
    }
    return out;
  }

  /** Whoever a flask catches knows who threw it. */
  function provoke(foe) {
    if (foe.ai && foe.ai.isHostile === false) makeEnemiesHostile?.();
    foe.ai?.makeEnemyHostileToAttacker?.(entity, camera?.()?.feet ?? null);
  }
  /** ALCHEMY ARMS: flasks and bombs, what they do and what they leave (scenes/alchemyBurst.js). */
  const bursts = createAlchemyBursts({
    entity, audio, fx: fxPool, collider: () => collider?.() ?? null, camera: () => camera?.() ?? null, rolls, say: (s) => say?.(s),
    inReach: collectSplashTargets, sinksOf: buildFoeSinks, provoke, igniteFoe,
  });
  /** ALCHEMY ARMS: a poison thrown in the player's own world does half as much again, and what the perks add to a flask. */
  const keen = (effects) => {
    const k = armsOn() ? 1.5 * (1 + perkAlchemy(entity, 'flask') / 100) : 1;
    return k === 1 ? effects : effects.map((e) => (e.type === 4 || e.type === 1 ? { ...e, magnitudeBaseLow: Math.round(e.magnitudeBaseLow * k), magnitudeBaseHigh: Math.round(e.magnitudeBaseHigh * k) } : e));
  };

  /** Build a complete effect sink bag for `foe` (with safe defaults when host sinks omit a method). */
  function buildFoeSinks(foe, element = null) {
    const target = foe.entity;
    const base = foeSinks?.(foe) ?? null;
    return {
      hurt: (n, o) => {
        if (!(n > 0)) return;
        if (base?.hurt) base.hurt(n, { ...(o ?? {}), fromPlayer: true, ...(element != null ? { element } : {}) });
        else target.health = Math.max(0, (target.health ?? 0) - n);
      },
      heal: (n) => {
        if (!(n > 0)) return;
        if (base?.heal) base.heal(n);
        else target.health = Math.min(target.maxHealth ?? Infinity, (target.health ?? 0) + n);
      },
      drainMagicka: (n) => {
        if (!(n > 0)) return;
        if (base?.drainMagicka) base.drainMagicka(n);
        else target.magicka = Math.max(0, (target.magicka ?? 0) - n);
      },
      restoreMagicka: (n) => {
        if (!(n > 0)) return;
        if (base?.restoreMagicka) base.restoreMagicka(n);
        else target.magicka = Math.min(target.maxMagicka ?? Infinity, (target.magicka ?? 0) + n);
      },
      drainFatigue: (n) => {
        if (!(n > 0)) return;
        if (base?.drainFatigue) base.drainFatigue(n);
        else target.fatigue = Math.max(0, (target.fatigue ?? 0) - n);
      },
      restoreFatigue: (n) => {
        if (!(n > 0)) return;
        if (base?.restoreFatigue) base.restoreFatigue(n);
        else target.fatigue = Math.min(maxFatigue(target), (target.fatigue ?? 0) + n);
      },
    };
  }

  /**
   * Apply shattered potion, elixir, tonic, poison, or Toxic Poison Flask effects to directly struck
   * and splash-radius NPCs.
   */
  function applyShatteredBottleEffects(p, point, directFoe) {
    const bottle = classifyThrownBottle(p.item);
    if (!bottle.isBottle) return { affected: 0, immune: 0, bottleKind: 'none' };

    const col = collider?.();
    const includeAllies = bottle.bottleKind === 'beneficial';
    const targets = collectSplashTargets(point, bottle.splashRadius, directFoe, includeAllies, col);
    if (!targets.length) return { affected: 0, immune: 0, bottleKind: bottle.bottleKind };

    const fx = fxPool();
    const casterLevel = entity?.level ?? 1;
    let affected = 0;
    let immune = 0;

    for (let i = 0; i < targets.length; i++) {
      const foe = targets[i];
      const target = foe?.entity;
      if (!target || foe.dead) continue;
      const feet = foe.ai?.feet;
      const mid = feet ? [feet[0], feet[1] + 1.0, feet[2]] : point;

      // 1) Restorative Tonic (restores 40% max fatigue to splashed allies/NPCs)
      if (bottle.isTonic) {
        const sinks = buildFoeSinks(foe);
        const gain = Math.max(1, Math.round(maxFatigue(target) * 0.4));
        sinks.restoreFatigue(gain);
        fx?.showMagicSparkles?.(mid);
        showFollowUp(gain, t('throw.tag.potion', 'POTION'), target);
        affected++;
        continue;
      }

      // 2) Purely beneficial potions & elixirs (Healing, Heal True, Stamina, Orc Strength, Resists, Invisibility, etc.)
      if (bottle.bottleKind === 'beneficial') {
        const sinks = buildFoeSinks(foe);
        const res = applySpell(bottle.bundle, casterLevel, target, sinks, rolls, { entity }, { bypassSavingThrows: true });
        try { computeEntityMods(target); } catch { /* ignore headless entity */ }
        fx?.showMagicSparkles?.(mid);
        if (res.healed > 0) showFollowUp(res.healed, t('throw.tag.potion', 'POTION'), target);
        affected++;
        continue;
      }

      // 3) Toxic Poison Flask, Alchemy Poisons/Venoms, and mixed harmful brews
      if (foe.ai && foe.ai.isHostile === false) makeEnemiesHostile?.();
      foe.ai?.makeEnemyHostileToAttacker?.(entity, camera?.()?.feet ?? null);

      const isPurePoison = bottle.bottleKind === 'toxic' || bottle.bottleKind === 'harmful';
      if (isPurePoison && isTargetImmuneToAlchemyPoison(target)) {
        immune++;
        continue;
      }

      const sinks = buildFoeSinks(foe, 2);
      const spellPayload = {
        name: bottle.bundle.name || itemLongName(p.item),
        effects: keen(bottle.bundle.effects),
        element: 2, // ElementTypes.Poison -> EFFECT_FLAGS.Poison
        rangeType: 1, // Touch/SingleTarget saving throw
        bundleType: 'poison',
      };
      const res = applySpell(spellPayload, casterLevel, target, sinks, rolls, { entity });
      try { computeEntityMods(target); } catch { /* ignore headless entity */ }
      fx?.showMagicSparkles?.(mid);
      if (res.damage > 0) {
        const tag = bottle.bottleKind === 'toxic' ? t('throw.tag.toxic', 'TOXIC') : t('throw.tag.poison', 'POISON');
        showFollowUp(res.damage, tag, target);
      }
      affected++;
    }

    return { affected, immune, bottleKind: bottle.bottleKind };
  }

  /** Shatter a fragile bottle on impact (NPC, enemy, wall, tree, rock, or ground) with splash effects. */
  function shatterProjectile(p, point, foe = null) {
    if (isArms(p.item) && armsOn()) {
      retire(p);   // first: what it does may end the one who threw it
      bursts.breakItem(p.item, [point[0], point[1], point[2]], foe, itemLongName(p.item));
      return;
    }
    const isBeneficial = p.profile.bottleKind === 'beneficial';
    const isToxic = p.profile.bottleKind === 'toxic';
    audio?.play3d?.(SOUND.SplashLarge, point, 0.9, { maxDistance: 20, pitch: isToxic ? 1.05 : 1.25 });
    audio?.play3d?.(isBeneficial ? SOUND.CastSpell5 : SOUND.Parry6, point, 0.6, { maxDistance: 18, pitch: isBeneficial ? 1.15 : 1.35 });
    const fx = fxPool();
    fx?.showMagicSparkles?.(point);
    const res = applyShatteredBottleEffects(p, point, foe);
    const itemName = itemLongName(p.item);
    if (res.affected > 0) {
      if (res.bottleKind === 'toxic') {
        say?.(t('throw.msg.toxicSplash', 'The {item} shatters in a toxic cloud, poisoning {count}!', { item: itemName, count: res.affected }));
      } else if (res.bottleKind === 'harmful' || res.bottleKind === 'mixed') {
        say?.(t('throw.msg.poisonSplash', 'The {item} shatters, drenching your foe in poison!', { item: itemName }));
      } else if (res.bottleKind === 'beneficial') {
        say?.(t('throw.msg.potionSplash', 'The {item} shatters, splashing {count} with its effect!', { item: itemName, count: res.affected }));
      }
    } else if (res.immune > 0) {
      say?.(t('throw.msg.immune', 'The {item} shatters, but the target is immune to poison.', { item: itemName }));
    } else if (!foe) {
      say?.(t('throw.msg.shattered', 'The {item} shatters on impact.', { item: itemName }));
    }
    retire(p);
  }

  /** Resolve direct collision with an enemy or friendly NPC. */
  function onHitFoe(p, foe, point, dir, speed) {
    const target = foe?.entity;
    if (!target) {
      retire(p);
      return;
    }

    // Purely beneficial potions shatter cleanly on NPCs/allies with zero physical damage and zero aggro
    if (p.profile.bottleKind === 'beneficial') {
      shatterProjectile(p, point, foe);
      return;
    }

    // Turn target & area hostile using standard combat seam
    if (foe.ai && foe.ai.isHostile === false) makeEnemiesHostile?.();
    foe.ai?.makeEnemyHostileToAttacker?.(entity, camera?.()?.feet ?? null);

    // Weight-based damage scaled by armor mitigation
    const dmg = computeThrownImpactDamage(p.profile.rawDamage, target, p.item);
    const sinks = foeSinks?.(foe);
    if (sinks?.hurt) sinks.hurt(dmg, { fromPlayer: true });
    else target.health = Math.max(0, (target.health ?? 0) - dmg);

    // Hit feedback: audio, blood splash, floating damage number
    const heavy = p.profile.staggerPower > 0;
    audio?.play3d?.(heavy ? SOUND.PlayerDoorBash : SOUND.Hit1, point, heavy ? 1.0 : 0.85, {
      maxDistance: 20,
      pitch: heavy ? 0.82 : 1.05,
    });
    const fx = fxPool();
    fx?.showBloodSplash?.(target.bloodIndex ?? 0, point, [-dir[0], 0, -dir[2]], bloodHit(dmg, target, { fromPlayer: true, weapon: p.item, forward: dir }));   // BLOOD1b: the blow whole - a bare number read as a graze
    const tag = p.profile.fragile
      ? t('throw.hitTag.shatter', 'Shatter')
      : heavy
        ? t('throw.hitTag.heavy', 'Heavy')
        : t('throw.hitTag.thrown', 'Thrown');
    showFollowUp(dmg, tag, target);

    // Heavy item stagger / knockback (in sync with ai.feet motor seam)
    if (heavy && foe.ai?.feet && !foe.dead) {
      const col = collider?.();
      const push = 0.45 + p.profile.staggerPower * 0.75;
      const hx = dir[0], hz = dir[2];
      const hl = Math.hypot(hx, hz);
      if (hl > 1e-4) {
        const ux = hx / hl, uz = hz / hl;
        const feet = foe.ai.feet;
        const blocked = col?.raycast ? col.raycast([feet[0], feet[1] + 0.5, feet[2]], [ux, 0, uz], push + 0.35) : Infinity;
        const step = Number.isFinite(blocked) ? Math.max(0, blocked - 0.35) : push;
        if (step > 0.05 && Number.isFinite(feet[0] + ux * step) && Number.isFinite(feet[2] + uz * step)) {
          feet[0] += ux * step;
          feet[2] += uz * step;
        }
      }
      if (typeof foe.ai.stagger === 'function') {
        try { foe.ai.stagger(0.45 + p.profile.staggerPower * 0.55); } catch { /* ignore */ }
      }
    }

    // Lit torch thrown via ThrowItem still ignites foes!
    if (p.wasLitTorch && igniteFoe) {
      igniteFoe(foe);
      audio?.play3d?.(SOUND.Ignite, point, 0.9, { maxDistance: 18 });
    }

    // Item fate: fragile shatters (with splash), durable takes wear and drops on the ground
    if (p.profile.fragile) {
      shatterProjectile(p, point, foe);
      return;
    }

    applyThrownConditionWear(p.item, speed);
    const dropAt = [
      point[0] - dir[0] * 0.35,
      point[1],
      point[2] - dir[2] * 0.35,
    ];
    landItemOnGround(p, dropAt);
    retire(p);
  }

  function stepProjectile(p) {
    const dt = THROW_FIXED_DT;
    p.age += dt;
    p.vel[1] -= p.gravity * dt;

    const dx = p.vel[0] * dt;
    const dy = p.vel[1] * dt;
    const dz = p.vel[2] * dt;
    const len = Math.hypot(dx, dy, dz);
    const speed = Math.hypot(p.vel[0], p.vel[1], p.vel[2]);

    if (p.base) {
      const spin = Math.cos(_time * SPIN_RATE + p.spinPhase);
      p.size = { w: p.base.w * (Math.abs(spin) < 0.2 ? (spin < 0 ? -0.2 : 0.2) : spin), h: p.base.h };
    }

    if (p.age >= THROW_MAX_FLIGHT_S) {
      if (p.profile.fragile) shatterProjectile(p, p.pos);
      else {
        landItemOnGround(p, p.pos);
        retire(p);
      }
      return;
    }

    if (!(len > 1e-6)) return;
    const dir = [dx / len, dy / len, dz / len];
    const col = collider?.();

    // Mesh geometry + solid trees/rocks/props check
    let wallD = Infinity;
    /** @type {number[] | null} */
    let wallN = null;
    if (col?.raycastHit) {
      const h = col.raycastHit(p.pos, dir, len);
      if (h && Number.isFinite(h.dist) && h.dist <= len) {
        wallD = h.dist;
        wallN = h.normal ? [h.normal[0], h.normal[1], h.normal[2]] : [0, 1, 0];
      }
    }

    // Foe / NPC hit check along the swept segment
    const includeAllies = p.profile.bottleKind === 'beneficial';
    const validFoes = filterThrowableFoes(npcPool(includeAllies), { includeAllies });
    if (validFoes.length) {
      const foeHit = pickFoeHit(p.pos, dir, validFoes, col, Math.min(len, wallD));
      if (foeHit && Number.isFinite(foeHit.distance) && foeHit.distance <= wallD) {
        const hitPt = [
          p.pos[0] + dir[0] * foeHit.distance,
          p.pos[1] + dir[1] * foeHit.distance,
          p.pos[2] + dir[2] * foeHit.distance,
        ];
        onHitFoe(p, foeHit.foe, hitPt, dir, speed);
        return;
      }
    }

    // Wall / solid prop impact
    if (Number.isFinite(wallD)) {
      const hitPt = [
        p.pos[0] + dir[0] * wallD,
        p.pos[1] + dir[1] * wallD,
        p.pos[2] + dir[2] * wallD,
      ];
      handleSurfaceImpact(p, hitPt, wallN ?? [0, 1, 0], speed);
      return;
    }

    // Advance position and check bare terrain floor
    const nx = p.pos[0] + dx;
    const ny = p.pos[1] + dy;
    const nz = p.pos[2] + dz;

    if (col?.heightAt) {
      const floorY = col.heightAt(nx, nz);
      if (Number.isFinite(floorY) && ny <= floorY) {
        const n = col.groundNormal ? col.groundNormal(nx, nz) : [0, 1, 0];
        handleSurfaceImpact(p, [nx, floorY + 0.02, nz], n, speed);
        return;
      }
    }

    p.pos[0] = nx;
    p.pos[1] = ny;
    p.pos[2] = nz;
    if (p.batch) {
      p.batch.origin = flightOrigin(p);
      if (p.size) p.batch.size = p.size;
    }
  }

  function handleSurfaceImpact(p, point, normal, speed) {
    // Potions, poisons, and Toxic Poison Flasks shatter reliably on impact (even on short lobs)
    const shatterSpeed = p.profile.bottleKind && p.profile.bottleKind !== 'none' ? 2.5 : THROW_SHATTER_SPEED;
    if (p.profile.fragile && speed >= shatterSpeed) {
      shatterProjectile(p, point, null);
      return;
    }

    const landClip = p.profile.kg >= 8 ? SOUND.BodyFall : SOUND.EquipStaff;
    if (_time - p.lastAudio > 0.14) {
      audio?.play3d?.(landClip, point, Math.min(1, 0.45 + speed * 0.03), {
        maxDistance: 16,
        pitch: p.profile.kg >= 8 ? 0.8 : 1.05,
      });
      p.lastAudio = _time;
    }

    // Bounce if fast enough and under bounce limit
    if (p.bounces < THROW_MAX_BOUNCES && speed >= 3.2) {
      p.bounces++;
      const nl = Math.hypot(normal[0], normal[1], normal[2]) || 1;
      const nx = normal[0] / nl, ny = normal[1] / nl, nz = normal[2] / nl;
      const vn = p.vel[0] * nx + p.vel[1] * ny + p.vel[2] * nz;
      const b = p.profile.bounciness;
      p.vel[0] = (p.vel[0] - 2 * vn * nx) * b;
      p.vel[1] = (p.vel[1] - 2 * vn * ny) * b;
      p.vel[2] = (p.vel[2] - 2 * vn * nz) * b;
      p.pos[0] = point[0] + nx * 0.06;
      p.pos[1] = point[1] + ny * 0.06;
      p.pos[2] = point[2] + nz * 0.06;
      if (speed >= 8 && !p.profile.fragile) applyThrownConditionWear(p.item, speed * 0.5);
      if (p.batch) p.batch.origin = flightOrigin(p);
      return;
    }

    // Settled on surface: durable items take slight wear if fast, then land in droppedLoot
    if (!p.profile.fragile && speed >= 6) applyThrownConditionWear(p.item, speed * 0.6);
    landItemOnGround(p, point);
    retire(p);
  }

  function retire(p) {
    if (p.dead) return;
    p.dead = true;
    if (p.batch) {
      renderer?.destroyBillboardBatch?.(p.batch);
      p.batch = null;
    }
    const i = projectiles.indexOf(p);
    if (i >= 0) projectiles.splice(i, 1);
  }

  /**
   * Launch a thrown item into 3D flight.
   * @param {any} item - Single-unit item already extracted from inventory
   * @param {{ origin: number[], vel: number[], profile: any, wasLitTorch?: boolean }} launch
   */
  function spawnThrownItem(item, { origin, vel, profile, wasLitTorch = false }) {
    if (!item || !origin || !vel || !profile) return null;
    if (!Number.isFinite(origin[0]) || !Number.isFinite(origin[1]) || !Number.isFinite(origin[2])) return null;
    if (!Number.isFinite(vel[0]) || !Number.isFinite(vel[1]) || !Number.isFinite(vel[2])) return null;

    const p = {
      item,
      profile,
      wasLitTorch: !!wasLitTorch,
      pos: [origin[0], origin[1], origin[2]],
      vel: [vel[0], vel[1], vel[2]],
      gravity: Number.isFinite(profile.gravity) ? profile.gravity : 9.81,
      bounces: 0,
      age: 0,
      acc: 0,
      lastAudio: -Infinity,
      spinPhase: rolls() * Math.PI * 2,
      base: null,
      size: null,
      batch: null,
      dead: false,
    };
    projectiles.push(p);
    attachVisual(p);

    // Throw whoosh audio scaled by item weight class
    const clip =
      profile.weightClass === 'light'
        ? SOUND.SwingHighPitch
        : profile.weightClass === 'medium'
          ? SOUND.SwingMediumPitch
          : SOUND.SwingLowPitch;
    audio?.playOneShot?.(clip, 0.85, profile.weightClass === 'massive' ? 0.78 : 1.0);
    return p;
  }

  function tick(dt) {
    bursts.tick(Math.max(0, Math.min(0.25, dt)));
    if (!projectiles.length) return;
    const clampedDt = Math.max(0, Math.min(0.25, dt));
    _time += clampedDt;
    for (const p of [...projectiles]) {
      p.acc += clampedDt;
      while (p.acc >= THROW_FIXED_DT && !p.dead) {
        p.acc -= THROW_FIXED_DT;
        stepProjectile(p);
      }
    }
  }

  function batches() {
    if (!projectiles.length) return [];
    const out = [];
    for (let i = 0; i < projectiles.length; i++) {
      const b = projectiles[i].batch;
      if (b) out.push(b);
    }
    return out;
  }

  function offsetAll(offset) {
    bursts.offsetAll(offset);
    if (!projectiles.length) return;
    const [dx, dy, dz] = offset;
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      p.pos[0] += dx;
      p.pos[1] += dy;
      p.pos[2] += dz;
      if (p.batch) p.batch.origin = flightOrigin(p);
    }
  }

  function destroyAll() {
    bursts.clear();
    for (const p of [...projectiles]) {
      // If transitioning scenes mid-flight, safely drop or return durable items instead of vanishing them
      if (!p.profile?.fragile && Array.isArray(entity?.items)) {
        entity.items.push(p.item);
      }
      retire(p);
    }
  }

  return {
    spawnThrownItem,
    tick,
    batches,
    offsetAll,
    destroyAll,
    get projectiles() {
      return projectiles;
    },
  };
}
