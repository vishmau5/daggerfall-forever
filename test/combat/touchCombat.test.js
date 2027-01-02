// @ts-check
import assert from 'node:assert/strict';
import { describe, it, afterEach } from 'node:test';
import {
  createMultitouchRouter,
  createStealthModeController,
  createTapHoldAttackController,
  createTouchBowController,
  createTouchDodgeController,
  effectiveParryWindow,
  evaluateTouchMeleeCone,
  setTouchCombatOverride,
} from '../../src/combat/touchCombat.js';
import { meleeSight } from '../../src/combat/meleeSight.js';
import { formatEnemyTelegraphModel } from '../../src/ui/enemyTelegraphHud.js';
import { isRadialWheelOpen, openRadialQuickCastWheel, RADIAL_SLOWMO_SCALE, radialWheelTimeScale } from '../../src/ui/radialQuickCastWheel.js';
import { triggerTouchHitFeedback } from '../../src/ui/touchHitFeedback.js';

afterEach(() => {
  setTouchCombatOverride(null);
});

describe('Android Touch Combat System (Items 1, 3, 4, 5, 6, 7, 8, 9)', () => {
  it('#1 Tap-to-Swing (auto-alternating) + Hold-to-Power-Attack (charge ring + guaranteed stagger)', () => {
    const atk = createTapHoldAttackController();
    atk.press(1000);
    const s1 = atk.release(1120);
    assert.equal(s1?.kind, 'light');
    assert.equal(s1?.direction, 'left');
    assert.equal(s1?.guaranteedStagger, false);

    atk.press(1200);
    const s2 = atk.release(1300);
    assert.equal(s2?.direction, 'right', 'auto-alternates strike direction');

    atk.press(2000);
    assert.equal(atk.chargeProgress(2150), 0);
    assert.ok(atk.chargeProgress(2500) > 0.4);
    const heavy = atk.release(2700);
    assert.equal(heavy?.kind, 'power');
    assert.equal(heavy?.guaranteedStagger, true);
    assert.ok((heavy?.damageMult ?? 1) >= 1.65);
  });

  it('#3 Generous Timed Parry Window (250ms on touch, untouched on desktop)', () => {
    assert.equal(effectiveParryWindow(0.20, false), 0.20);
    assert.equal(effectiveParryWindow(0.20, true), 0.25);
    assert.equal(effectiveParryWindow(0.28, true), 0.28);
  });

  it('#4 Directional Swipe / Button Dodge Roll with i-frames, stamina cost & cooldown', () => {
    const dodge = createTouchDodgeController();
    const ok = dodge.checkStickFlick(0, 0, 60, 0, 120, 1000, 50);
    assert.equal(ok.ok, true);
    assert.equal(dodge.isInvulnerable(1150), true, 'i-frames active during roll');
    assert.equal(dodge.isInvulnerable(1400), false, 'i-frames expire after 280ms');
    assert.equal(dodge.tryDodge(1200, { stamina: 50 }).ok, false, 'respects cooldown');
    assert.equal(dodge.tryDodge(2000, { stamina: 5 }).ok, false, 'requires stamina');
  });

  it('#5 Hit-Stop (30-50ms), Crosshair Hitmarkers & Floating Damage Labels', () => {
    const crit = triggerTouchHitFeedback({ damage: 42, kind: 'crit' });
    assert.equal(crit.hitstopS, 0.05);
    assert.equal(crit.label, '42 CRIT!');
    assert.equal(triggerTouchHitFeedback({ kind: 'blocked' }).label, 'BLOCKED');
    assert.equal(triggerTouchHitFeedback({ kind: 'immune' }).label, 'IMMUNE');
  });

  it('#6 Smart Melee Reach & 18-degree Cone Magnetism on Touch', () => {
    const cone = evaluateTouchMeleeCone([0, 1.6, 0], [0, 0, 1], [0.5, 1.6, 2.3], { maxReach: 2.25 });
    assert.equal(cone.inCone, true);
    assert.ok(cone.lungeStep > 0, 'grants step-in lunge on edge of reach');

    setTouchCombatOverride(false);
    const pcDist = meleeSight([0, 1.6, 0], [0, 1.6, 2.5], { inView: () => true }).dist;
    setTouchCombatOverride(true);
    const touchDist = meleeSight([0, 1.6, 0], [0, 1.6, 2.5], { inView: () => true }).dist;
    assert.ok(touchDist < pcDist, 'touch melee assist improves effective reach');
  });

  it('#7 Radial Quick-Cast & Potion Wheel activates 0.2x slow-motion and restores 1.0x on pick', () => {
    let picked = null;
    const handle = openRadialQuickCastWheel({ onSelect: (s) => { picked = s; } });
    assert.equal(isRadialWheelOpen(), true);
    assert.equal(radialWheelTimeScale(), RADIAL_SLOWMO_SCALE);
    handle.select('heal');
    assert.equal(isRadialWheelOpen(), false);
    assert.equal(radialWheelTimeScale(), 1.0);
    assert.equal(picked?.id, 'heal');
  });

  it('#8 Bow Auto-Aim, Draw Zoom, Release-to-Fire & Drag-to-Cancel', () => {
    const bow = createTouchBowController();
    bow.beginDraw(1000, 100, 100);
    const st = bow.drawState(1700);
    assert.equal(st.draw, 1);
    assert.equal(st.zoomDeltaDeg, -10);

    const assist = bow.computeAimAssist(0, 0, [0, 1.6, 0], [{ pos: [1.0, 0.8, 12], height: 1.8 }]);
    assert.ok(assist && assist.dYaw !== 0, 'gentle torso aim-assist computed within 12 deg cone');

    const fired = bow.release(1700);
    assert.equal(fired.fired, true);

    bow.beginDraw(2000, 100, 100);
    assert.equal(bow.moveThumb(180, 100), true, 'dragging >=64px cancels draw');
    assert.equal(bow.release(2500).cancelled, true);
  });

  it('#9 Clear Enemy Telegraphing & Posture/Stagger HUD model', () => {
    const m = formatEnemyTelegraphModel({ name: 'Orc Warlord', hp: 75, maxHp: 150, posture: 80, maxPosture: 100, telegraph: 'parryable' });
    assert.equal(m?.hpPct, 50);
    assert.equal(m?.posturePct, 80);
    assert.equal(m?.badgeText, 'PARRY!');
    assert.equal(formatEnemyTelegraphModel({ name: 'Mage', hp: 40, maxHp: 40, telegraph: 'spell' })?.badgeText, 'SPELL!');
    assert.equal(formatEnemyTelegraphModel({ name: 'Dead', hp: 0, maxHp: 50 }), null);
  });

  it('supports simultaneous Multitouch chords (Move + Jump + Attack + Crouch) independently by pointerId', () => {
    const mt = createMultitouchRouter();
    mt.down(1, 'move', 40, 300, 100);
    mt.down(2, 'jump', 320, 260, 110);
    mt.down(3, 'attack', 350, 320, 120);
    assert.equal(mt.count, 3);
    assert.equal(mt.isZoneHeld('move'), true);
    assert.equal(mt.isZoneHeld('jump'), true);
    assert.equal(mt.isZoneHeld('attack'), true);

    const delta = mt.move(1, 65, 280);
    assert.deepEqual(delta, { zone: 'move', dx: 25, dy: -20, totalX: 25, totalY: -20 });
    mt.up(2);
    assert.equal(mt.isZoneHeld('jump'), false);
    assert.equal(mt.isZoneHeld('move'), true, 'releasing jump does not drop move stick');
    assert.equal(mt.isZoneHeld('attack'), true, 'releasing jump does not drop attack button');
  });

  it('enables Jump Attacks (airborne plunge) and Skyrim-style Crouch Stealth Mode + Sneak Attacks', () => {
    const stealth = createStealthModeController();

    // Jump attack while airborne
    const jumpAtk = stealth.resolveAttackContext({ grounded: false, weaponKind: 'melee' });
    assert.equal(jumpAtk.attackStyle, 'jump_attack');
    assert.equal(jumpAtk.damageMult, 1.35);
    assert.equal(jumpAtk.guaranteedStagger, true);

    // Toggle Crouch -> enters Skyrim-style Stealth Mode (HIDDEN)
    assert.equal(stealth.toggleCrouch(), true);
    assert.equal(stealth.status().state, 'hidden');

    // Undetected melee sneak attack = 2x, stays crouched
    const sneakMelee = stealth.resolveAttackContext({ grounded: true, weaponKind: 'melee' });
    assert.equal(sneakMelee.attackStyle, 'sneak_attack');
    assert.equal(sneakMelee.damageMult, 2.0);
    assert.equal(sneakMelee.isSneakCrit, true);
    assert.equal(sneakMelee.stayCrouched, true);

    // Undetected dagger/bow sneak attack = 3x
    const sneakDagger = stealth.resolveAttackContext({ grounded: true, weaponKind: 'dagger' });
    assert.equal(sneakDagger.damageMult, 3.0);

    // Detected crouch attack still works while staying crouched
    stealth.updateAwareness(1.0, 2.0);
    assert.equal(stealth.status().state, 'detected');
    const crouchAtk = stealth.resolveAttackContext({ grounded: true, weaponKind: 'melee' });
    assert.equal(crouchAtk.attackStyle, 'crouch_attack');
    assert.equal(crouchAtk.stayCrouched, true);
  });
});
