// Unit tests for Bunnyfall 0.2.245-0.2.247 offline combat & feel merge
// Covers: directional click attacks, charged heavy swings + non-boss stagger,
// procedural weapon swing/charge pose, dodge i-frames, edge-of-capsule melee sight
// + DFU MeleeAttackDetection Quality mode, MoveFeel landing dip & sprint FOV,
// Weapon Widget hit-frame alignment & duplicate miss-swing suppression, and settings contract.
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { intentStrike, heavyStrike } from '../../src/combat/bunnyfall/swingIntent.js';
import { HEAVY, chargeLevel, chargeDraw, heavyMult, heavyHoldS, heavySwingsOn } from '../../src/combat/bunnyfall/heavySwing.js';
import { strikeMotionKind, strikePose, poseStrikeRect } from '../../src/combat/bunnyfall/strikeMotion.js';
import { basicPose, resetBasicPose, PLAIN_SWING_SHARE } from '../../src/combat/bunnyfall/basicPose.js';
import {
  DODGE_WINDOW,
  dodgeIframes,
  dodgeIframesOn,
  noteDodge,
  dodgeEvades,
  dodgeWindowState,
  resetDodgeWindow,
} from '../../src/combat/bunnyfall/dodgeWindow.js';
import { FOE_RADIUS, meleeQuality, capsuleRayDistance, meleeSight } from '../../src/combat/meleeSight.js';
import { MOVE_FEEL, landingDip, MoveFeel, moveFeelEnabled } from '../../src/player/moveFeel.js';
import { PlayerWeapon } from '../../src/combat/playerWeapon.js';
import { playMissSwing } from '../../src/scenes/hostCombat.js';
import { setPref, resetPrefs } from '../../src/systems/uiPrefs.js';
import { setValue, resetToDefaults } from '../../src/systems/settings/settings.js';
import { FEATURES, checkFeature } from '../../src/systems/features.js';
import { whereIs } from '../../src/ui/settings/settingsMap.js';
import { playerEntity } from '../../src/characters/playerEntity.js';

describe('Bunnyfall 0.2.245-0.2.247 merge', () => {
  beforeEach(() => {
    resetPrefs();
    resetToDefaults();
    resetBasicPose();
    resetDodgeWindow();
  });

  afterEach(() => {
    resetPrefs();
    resetToDefaults();
    resetBasicPose();
    resetDodgeWindow();
  });

  it('intentStrike & heavyStrike map WASD movement keys to deterministic swings', () => {
    assert.deepEqual(intentStrike({ forwards: true, left: true }), { strike: 'StrikeDownLeft', chosen: true });
    assert.deepEqual(intentStrike({ forwards: true, right: true }), { strike: 'StrikeDownRight', chosen: true });
    assert.deepEqual(intentStrike({ left: true }), { strike: 'StrikeLeft', chosen: true });
    assert.deepEqual(intentStrike({ right: true }), { strike: 'StrikeRight', chosen: true });
    assert.deepEqual(intentStrike({ forwards: true }), { strike: 'StrikeDown', chosen: true });
    assert.deepEqual(intentStrike({ backwards: true }), { strike: 'StrikeUp', chosen: true });

    // Neutral plain clicks alternate horizontal swings and mark chosen: false
    const first = intentStrike({}, null);
    assert.equal(first.chosen, false);
    assert.equal(first.strike, 'StrikeRight');
    const second = intentStrike({}, first.strike);
    assert.equal(second.chosen, false);
    assert.equal(second.strike, 'StrikeLeft');

    // Heavy strike defaults to overhead chop when neutral, respects direction when held
    assert.equal(heavyStrike({}), 'StrikeDown');
    assert.equal(heavyStrike({ backwards: true }), 'StrikeUp');
    assert.equal(heavyStrike({ left: true }), 'StrikeLeft');
  });

  it('heavySwing charge math scales smoothly from minS to fullS and respects bfHeavySwings pref', () => {
    assert.equal(heavySwingsOn(), true);
    setPref('bfHeavySwings', false);
    assert.equal(heavySwingsOn(), false);
    setPref('bfHeavySwings', true);

    assert.equal(chargeLevel(0.1), null);
    assert.equal(chargeLevel(HEAVY.minS), 0);
    assert.equal(chargeLevel(HEAVY.fullS), 1);
    assert.ok(chargeDraw(0.5) > 0 && chargeDraw(0.5) < 1);
    assert.equal(chargeDraw(HEAVY.fullS * 2), 1);
    assert.equal(heavyMult(0), HEAVY.multMin);
    assert.equal(heavyMult(1), HEAVY.multFull);
    assert.equal(heavyHoldS(0), HEAVY.holdMinS);
    assert.equal(heavyHoldS(1), HEAVY.holdFullS);
  });

  it('PlayerWeapon click mode supports directional swings, heavy charge/release, and neutral plain-click mods', () => {
    const pw = new PlayerWeapon();
    // Neutral plain click in Hold/Click mode (swingMode = 1)
    const dir1 = pw.gesture(0, 0, true, 0.016, 1000, { swingMode: 1, pressed: true, moveKeys: {} });
    assert.equal(dir1, 'StrikeRight');
    assert.equal(pw.swingChosen, false);
    assert.equal(pw.heavy, null);
    assert.equal(pw.swingTempo, 1);

    // Advance until swing returns to Idle while releasing button
    for (let i = 0; i < 60; i++) pw.update(0.05);
    assert.equal(pw.machine.state, 'Idle');
    pw.gesture(0, 0, false, 0.016, 1000, { swingMode: 1, pressed: false, moveKeys: {} });

    // Directional click: holding W selects StrikeDown with chosen: true
    const dir2 = pw.gesture(0, 0, true, 0.016, 1000, { swingMode: 1, pressed: true, moveKeys: { forwards: true } });
    assert.equal(dir2, 'StrikeDown');
    assert.equal(pw.swingChosen, true);

    // Finish swing while keeping button held -> begins heavy charge
    for (let i = 0; i < 60; i++) pw.update(0.05);
    assert.equal(pw.machine.state, 'Idle');
    pw.gesture(0, 0, true, 0.4, 1000, { swingMode: 1, pressed: false, moveKeys: { left: true } });
    assert.ok(pw.charge && pw.charge.held >= 0.4);
    pw.gesture(0, 0, true, 0.7, 1000, { swingMode: 1, pressed: false, moveKeys: { left: true } });
    // Release past HEAVY.minS -> launches heavy swing in held direction
    const heavyDir = pw.gesture(0, 0, false, 0.016, 1000, { swingMode: 1, pressed: false, moveKeys: { left: true } });
    assert.equal(heavyDir, 'StrikeLeft');
    assert.ok(pw.heavy != null && pw.heavy >= 0.99);
    assert.equal(pw.swingTempo, HEAVY.tempo);
  });

  it('strikeMotion & basicPose produce finite procedural poses for swings and heavy charge', () => {
    assert.equal(strikeMotionKind('StrikeDown'), 'chop');
    assert.equal(strikeMotionKind('StrikeUp'), 'thrust');
    assert.equal(strikeMotionKind('StrikeLeft'), 'slashL');
    assert.equal(strikeMotionKind('StrikeRight'), 'slashR');

    const out = { x: 0, y: 0, scale: 1 };
    const mid = strikePose('chop', 0.5, 1, out);
    assert.equal(mid, out);
    assert.ok(Number.isFinite(mid.x) && Number.isFinite(mid.y) && Number.isFinite(mid.scale));
    assert.ok(mid.scale > 1);

    const rect = { x: 100, y: 200, w: 120, h: 120, rotate: { angle: 0.2, px: 160, py: 260 } };
    const posed = poseStrikeRect(rect, { x: 0.1, y: 0.1, scale: 1.1 }, 600, false);
    assert.ok(posed.w > rect.w && posed.h > rect.h);
    assert.ok(posed.rotate.px > rect.rotate.px);
    assert.ok(posed.rotate.py < rect.rotate.py);

    // basicPose on charging weapon produces pullback pose
    const mockPw = {
      sheathed: false,
      machine: { state: 'Idle', isBow: false, ranged: false, now: 0 },
      charge: { held: HEAVY.fullS },
      heavy: null,
      swingTempo: 1,
    };
    const chPose = basicPose(mockPw, { strength: 1, nowS: 1.23 });
    assert.ok(chPose && chPose.y < 0 && chPose.scale > 1);
    assert.equal(PLAIN_SWING_SHARE, 0.4);
  });

  it('dodgeWindow grants distance-scaled i-frames and respects bfDodgeIframes pref', () => {
    assert.equal(dodgeIframes(0), 0);
    assert.ok(Math.abs(dodgeIframes(2) - 2 * DODGE_WINDOW.iframeSPerM) < 1e-6);
    assert.equal(dodgeIframes(10), DODGE_WINDOW.iframeMaxS);

    noteDodge(2.5, 10.0);
    assert.equal(dodgeEvades(playerEntity, 10.1), true);
    assert.equal(dodgeWindowState().evaded, 1);
    assert.equal(dodgeEvades(playerEntity, 10.5), false);

    // Non-local entity is never evaded by player's dodge window
    noteDodge(2.5, 20.0);
    assert.equal(dodgeEvades({ name: 'other-foe' }, 20.05), false);

    // Disabling pref immediately disables dodge i-frames
    setPref('bfDodgeIframes', false);
    assert.equal(dodgeIframesOn(), false);
    assert.equal(dodgeEvades(playerEntity, 20.05), false);
  });

  it('meleeSight measures capsule surface distance (Float32Array safe) and honours MeleeAttackDetection Quality mode', () => {
    const eye = new Float32Array([0, 1.6, 0]);
    const centre = new Float32Array([0, 1.0, 2.5]);
    const surf = capsuleRayDistance(eye, centre, 1.8, FOE_RADIUS);
    const centerDist = Math.hypot(0, 1.0 - 1.6, 2.5);
    assert.ok(surf < centerDist - 0.3, `expected surface dist (${surf}) < centre dist (${centerDist})`);

    // Classic mode (MeleeAttackDetection = 0): centre blocked fails LOS
    setValue('MeleeAttacks', 'MeleeAttackDetection', 0);
    assert.equal(meleeQuality(), false);
    const classic = meleeSight(eye, centre, {
      inView: () => true,
      raycast: (_o, dir) => (Math.abs(dir[0]) < 0.05 && Math.abs(dir[1] - (1.0 - 1.6) / centerDist) < 0.05 ? 1.0 : Infinity),
    });
    assert.equal(classic.losClear, false);

    // Quality mode (MeleeAttackDetection = 1): flank/head probes clear LOS
    setValue('MeleeAttacks', 'MeleeAttackDetection', 1);
    assert.equal(meleeQuality(), true);
    const qual = meleeSight(eye, centre, {
      inView: () => true,
      raycast: (_o, dir) => (Math.abs(dir[0]) < 0.05 && Math.abs(dir[1] - (1.0 - 1.6) / centerDist) < 0.05 ? 1.0 : Infinity),
    });
    assert.equal(qual.inView, true);
    assert.equal(qual.losClear, true);
  });

  it('MoveFeel applies landing eye dip + pitch kick and sprint FOV widen, respecting HeadBobbing & bfMoveFeel', () => {
    assert.equal(landingDip(0.1, 2), 0);
    assert.ok(landingDip(0.4, 2) > MOVE_FEEL.LAND_BASE_M);
    assert.equal(landingDip(1.0, 50), MOVE_FEEL.LAND_MAX_M);

    const mf = new MoveFeel();
    const motor = { grounded: true, riding: false, swimming: false, levitating: false, isRunning: false, standing: true, moveSpeed: 0, pos: new Float32Array([0, 5, 0]) };
    mf.update(0.016, motor, { enabled: true });

    // Airborne for 0.5 s and drop 2 m
    motor.grounded = false;
    mf.update(0.25, motor, { enabled: true });
    motor.pos[1] = 3;
    mf.update(0.25, motor, { enabled: true });

    // Touchdown triggers downward eye dip and negative pitch kick
    motor.grounded = true;
    const fxLand = mf.update(0.05, motor, { enabled: true });
    assert.ok(fxLand.eye[1] < -0.01, `expected landing eye dip < 0, got ${fxLand.eye[1]}`);
    assert.ok(fxLand.pitch < 0, `expected landing pitch < 0, got ${fxLand.pitch}`);

    // Sprint widens FOV smoothly toward RUN_FOV_DEG
    motor.isRunning = true;
    motor.standing = false;
    motor.moveSpeed = 8.0;
    let fxRun = fxLand;
    for (let i = 0; i < 40; i++) fxRun = mf.update(0.05, motor, { enabled: true });
    assert.ok(fxRun.fov > MOVE_FEEL.RUN_FOV_DEG * 0.9);

    // Pref toggle disables moveFeelEnabled live
    setValue('Controls', 'HeadBobbing', true);
    assert.equal(moveFeelEnabled(), true);
    setPref('bfMoveFeel', false);
    assert.equal(moveFeelEnabled(), false);
  });

  it('playMissSwing suppresses duplicate miss whoosh when widget recently played swing sound', () => {
    const played = [];
    const fakeAudio = { playOneShot: (clip, vol) => played.push({ clip, vol }) };
    const rigWithWidgetSound = { swingSoundTaken: () => true };
    const rigSilent = { swingSoundTaken: () => false };

    playMissSwing(fakeAudio, rigWithWidgetSound, null);
    assert.equal(played.length, 0);

    playMissSwing(fakeAudio, rigSilent, null);
    assert.equal(played.length, 1);
    assert.equal(played[0].vol, 1.1);
  });

  it('registers all 3 Bunnyfall feel features cleanly in FEATURES and settingsMap', () => {
    for (const id of ['bf-heavy-swings', 'bf-dodge-iframes', 'bf-move-feel']) {
      const feat = FEATURES.find((f) => f.id === id);
      assert.ok(feat, `missing FEATURES entry ${id}`);
      assert.deepEqual(checkFeature(feat), []);
      assert.ok(whereIs(`feat:${id}`), `missing settingsMap placement for feat:${id}`);
    }
  });
});
