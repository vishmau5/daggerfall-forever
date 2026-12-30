// @ts-check
// MYSTIC-ARTS RIG: 4-host per-frame controller stepped from weaponRig.js.
// Reads ONLY canonical registry actions (MysticArt, MysticWheel) for full KB1 Law 5 compliance.
// Bridges live scene foes (playerDoor + torches), ground loot (activeLootForRenderer),
// pointer lock, audio cues, floating hit numbers, and WWM-styled Daggerfall UI.

import {
  mysticArtsEnabled,
  MYSTIC_ART_ACTION,
  MYSTIC_WHEEL_ACTION,
  MERIDIAN_ACUPOINTS,
  mysticArtById,
  acupointById,
  pickMysticTarget,
  computeMeridianProfile,
  computeSeizeProfile,
  executeMeridianTouch,
  executeCelestialSeize,
  mysticCrowd,
  canPayMysticCost,
  payMysticCost,
  isValidMysticFoe,
  MERIDIAN_RANGE,
  SEIZE_RANGE,
  isMysticBossOrSpecial,
} from './mysticArts.js';
import { stepWhirl, MIST, TAI_CHI } from './mysticForms.js';   // MYSTIC-FORMS
import { isMysticPower, powerIsSelf, stepPowers, resetPowers, wingsLive } from './mysticPowers.js';   // MYSTIC-POWERS
import { reachOut, pressFar, farSeen, mysticStreet, mysticPlace, statueHolds, statueKey } from './mysticReach.js';   // THE LONG HAND, the street, the statues
import { openMeridian, closeMeridian, isMeridianOpen, meridianTime, ORBS } from '../ui/meridianView.js';
import { focusTime, endFocus, combatSimScale as timeNow } from './combatFeel.js';
import { ownWorld } from '../systems/online/ownWorld.js';
import { getPref, setPref } from '../systems/uiPrefs.js';
import { cureAllOfKind } from '../systems/effects.js';
import { addGoldPieces, unitWeightInKg } from '../systems/inventory.js';
import { isPlayerAllyFoe } from '../systems/living/sparSurrender.js';
import { parleyFoeName } from '../systems/parley/parleyCore.js';
import { resetAir } from './airCombat.js';
import { foeUnaware } from './playerWeapon.js';
import {
  MENU_ARTS,
  TOOL_ARTS,
  mysticItemId,
  mysticEntryById,
  wheelItemCopy,
  updateMysticHud,
  hideMysticHud,
  openMysticWheel,
  commitMysticWheel,
  closeMysticWheel,
  isMysticWheelOpen,
  bindMysticAimListeners,
  unbindMysticAimListeners,
  drawMysticOverlay,
  hideMysticOverlay,
  triggerMysticCastFx,
  triggerMysticMist,
  triggerTaiChiWave,
  resetMysticArtsUi,
} from '../ui/mysticArtsUi.js';
import { playerDoor } from '../systems/playerDoor.js';
import { activeLootForRenderer } from '../scenes/droppedLoot.js';
import { restoresSoFar } from '../systems/save/save.js';
import { releaseLook, requestLook } from '../player/pointerLock.js';
import { audio } from '../systems/audio.js';
import { SOUND } from '../systems/soundClips.js';
import { showFollowUp } from '../ui/hitNumbers.js';
import { touchHeld } from '../ui/touch/touchHeld.js';
import { t } from '../systems/textManager.js';
import { castHook, pullPlan, grappleCooldownTotal, grappleCooldownLeft, triggerMysticGrapple } from './bunnyfall/heavyGear/grapple.js';
import { GRAPPLE_RANGE } from './bunnyfall/heavyGear/heavyGearIds.js';

const WHEEL_HOLD_S = 0.22;

const S = {
  /** @type {'meridian-touch' | 'celestial-seize'} */
  activeArt: 'meridian-touch',
  acupointIndex: MERIDIAN_ACUPOINTS.findIndex((a) => a.id === MENU_ARTS[0].acuId),
  /** SHOUT-RECHARGE: as a shout's - every Akaviri Art waits on one recharge, as long as the art last used asks; the seize has its own. */
  cooldowns: { 'meridian-touch': 0, 'celestial-seize': 0, 'tai-chi': 0 },
  /** @type {any} Meridian Touch's moment: { target, left, whole, picked } while its three points are open */
  touch: null,
  /** @type {any} a foe's weapon on the wing: { foe, weapon, damage, drop, strike, u, at, length } */
  flight: null,
  /** @type {any} a press sent by the long hand, till the ray says what it met: { kind, profile, left } */
  far: null,
  /** @type {any} Tai Chi's foe, on its way in or out */
  whirl: null,
  /** SHOUT-RECHARGE: how long the wait running now was in whole, for the widget's fill. */
  totals: { 'meridian-touch': 14, 'celestial-seize': 6 },
  aiming: false,
  aimCancelled: false,
  castWasDown: false,
  wheelWasDown: false,
  wheelHoldTime: 0,
  wheelOpenedByHold: false,
  wheelOpenedByClick: false,
  /** @type {Element | null} */
  lockEl: null,
  lastRestoreGen: -1,
  touchCastDown: false,
  touchWheelDown: false,
  pendingCycle: 0,
  pendingSwitchArt: false,
  pendingCancel: false,
  pendingClickSlot: false,
  pendingClickWheel: false,
  /** @type {string | null} the tool row's art asked for */
  tool: null,
  quick: false,
};

function selectEntry(entry) {
  if (!entry) return;
  S.activeArt = entry.artId;
  if (entry.acuId) {
    const idx = MERIDIAN_ACUPOINTS.findIndex((a) => a.id === entry.acuId);
    if (idx >= 0) S.acupointIndex = idx;
  }
}

const inHandName = () => wheelItemCopy(mysticEntryById(currentEntryId())).title;
const currentEntryId = () => mysticItemId(S.activeArt, MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize');

/** The art `by` places on in the menu taken in hand. */
function stepArt(by) {
  const n = MENU_ARTS.length, i = Math.max(0, MENU_ARTS.findIndex((x) => x.id === currentEntryId()));
  selectEntry(MENU_ARTS[((i + by) % n + n) % n]);
}

function entryCooldown(entryId) {
  const entry = mysticEntryById(entryId);
  if (entry.id === 'grapple') {
    return { cd: grappleCooldownLeft(), total: grappleCooldownTotal() || 6, waitKey: 'grapple' };
  }
  const wk = waitKey(entry.artId, entry.acuId);
  return { cd: S.cooldowns[wk] ?? 0, total: S.totals[wk] ?? 1, waitKey: wk };
}

if (typeof globalThis !== 'undefined') {
  globalThis.__dffMysticArts = {
    enabled: () => mysticArtsEnabled(),
    isAiming: () => S.aiming,
    isWheelOpen: () => isMysticWheelOpen(),
    activeArt: () => S.activeArt,
    acupoint: () => MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    cooldowns: () => ({ ...S.cooldowns }),
    cooldownFor: (id) => entryCooldown(id).cd,
    arts: () => MENU_ARTS.map((row) => { const { id, artId, acuId } = row, a = wheelItemCopy(row); return { id, artId, acuId, name: a.title, tag: a.tag, desc: a.desc, cd: entryCooldown(id).cd }; }),
    setCastHeld: (down) => { S.touchCastDown = !!down; },
    setWheelHeld: (down) => { S.touchWheelDown = !!down; },
    openWheel: () => { S.pendingClickWheel = true; },
    selectArt: (artId, acuId = null) => {
      const id = mysticItemId(artId, acuId);
      selectEntry(mysticEntryById(id));
    },
    cycleAcupoint: (delta = 1) => { S.pendingCycle += delta > 0 ? 1 : -1; },
    cancel: () => { S.pendingCancel = true; },
  };
}

/** True while aiming a Mystic Art or choosing from the Mystic Wheel (suppresses weapon swings). */
export const isMysticArtsActive = () => S.aiming || !!S.touch || isMysticWheelOpen();

const clearWaits = () => { for (const k of Object.keys(S.cooldowns)) S.cooldowns[k] = 0; S.whirl = null; S.far = null; endTouch(); landFlight(false); resetPowers(); resetAir(); };
/** Whose recharge an art waits on: the touches and the forms share one, the seize has its own, and so has each of the powers. */
const waitKey = (art, acu) => (art === 'meridian-touch' && (acu === 'tai-chi' || isMysticPower(acu)) ? acu : art);

/** The three points put away, and the world let go. */
function endTouch() {
  if (!S.touch) return;
  S.touch = null;
  closeMeridian();
  endFocus();
  const el = S.lockEl; S.lockEl = null;
  if (el) try { requestLook(el); } catch { /* ignore */ }
}
/** A weapon on the wing comes down: at its owner (`hit`), or merely at their feet. */
function landFlight(/** @type {boolean} */ hit) {
  const f = S.flight; if (!f) return; S.flight = null;
  try { f.drop(); } catch (e) { console.warn('[mystic-arts] a weapon', e); }
  if (hit && isValidMysticFoe(f.foe)) { f.strike(); showFollowUp(f.damage, mysticArtById('celestial-seize').shortName, f.foe.entity); audio.playOneShot(SOUND.SwingHighPitch, 0.8); }
}
const TOUCH_S = 7;   // how long the points stay open
const FLY_IN = 0.34, FLY_BACK = 0.24;
/** What is not a foe and may be aimed at: a townsperson, a statue, a held friend. The nearest the middle of the view, by the foes' own measure. */
function pickOther(cam, spots, range, minDot, col, rival) {
  if (!cam?.pos) return rival;
  const y = cam.yaw || 0, p = cam.pitch || 0, dir = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  const score = (at) => { const d = [at[0] - cam.pos[0], at[1] - cam.pos[1], at[2] - cam.pos[2]], len = Math.hypot(d[0], d[1], d[2]), dot = len ? (d[0] * dir[0] + d[1] * dir[1] + d[2] * dir[2]) / len : 0; return { len, dot, d, s: (1 - dot) * 28 + len * 0.12 }; };
  let best = rival, bs = rival ? score(rival.pos).s : Infinity;
  for (const x of spots) {
    const m = score(x.pos);
    if (!(m.len > 0.4 && m.len <= range) || m.dot < minDot || m.s >= bs) continue;
    if (col?.raycast) { const hit = col.raycast(cam.pos, m.d.map((v) => v / m.len), m.len - 0.25); if (Number.isFinite(hit) && hit < m.len - 0.6) continue; }
    best = { ...x, distance: m.len }; bs = m.s;
  }
  return best;
}
const folkSpots = (kind) => (mysticStreet()?.list() ?? []).map((x) => ({ kind, person: x.person, foe: null, name: x.name || t('mystic.target.person', 'Townsperson'), feet: x.pos, height: 1.75, hostile: false, pos: [x.pos[0], x.pos[1] + 0.96, x.pos[2]] }));
function otherTargets(entity, touch, foes) {
  const out = folkSpots(touch ? 'person' : 'purse');
  if (!touch) return out;
  const place = ownWorld() ? mysticPlace() : null;
  if (place) for (const st of place.statues) out.push({ kind: 'statue', place, statue: st, foe: null, feet: st.at, height: st.h, pos: [st.at[0], st.at[1] + st.h * 0.55, st.at[2]],
    name: touchedStatues().includes(statueKey(String(entity?.name ?? ''), place.id, st.k ?? st.at)) ? t('mystic.target.statueDone', 'Statue (touched)') : statueHolds(place.id, st.k ?? st.at) === 'petrified' ? t('mystic.target.petrified', 'Statue: a heart beats in it') : t('mystic.target.statue', 'Statue') });
  for (const f of foes) if (!f?.puppet && isPlayerAllyFoe(f) && !f.dead && (f.entity?.activeEffects ?? []).some((e) => e.kind === 'paralyze')) out.push({ kind: 'friend', foe: null, friend: f, name: parleyFoeName(f), feet: f.ai.feet, height: f.height || 1.75, pos: [f.ai.feet[0], f.ai.feet[1] + 0.95, f.ai.feet[2]] });
  return out;
}
const touchedStatues = () => { const l = getPref('mysticStatues'); return Array.isArray(l) ? l : []; };
/** A statue touched: what it holds, once for each character. */
function touchStatue(target, entity, say) {
  const { place, statue } = target, key = statueKey(String(entity?.name ?? ''), place.id, statue.k ?? statue.at), done = touchedStatues(), holds = statueHolds(place.id, statue.k ?? statue.at);
  if (done.includes(key) || holds === 'stone') { say?.(done.includes(key) ? t('mystic.statue.again', 'The stone is cold now. It has given what it had.') : t('mystic.statue.none', 'The stone does not answer.')); if (done.includes(key)) return; }
  setPref('mysticStatues', [...done, key].slice(-400));
  if (holds === 'stone') return;
  audio.playOneShot(SOUND.ActivateLockUnlock ?? SOUND.ButtonClick, 0.8);
  const gold = () => { const n = Math.round(12 + (Number(entity.level) || 1) * 5 + Math.random() * 30); addGoldPieces(entity, n); return n; };
  if (holds === 'drawer' || !place.free) { say?.(holds === 'drawer' ? t('mystic.statue.drawer', 'Something turns inside the statue. A drawer slides out: {n} gold.', { n: gold() }) : t('mystic.statue.thanks', 'The stone breaks. Someone draws breath, presses {n} gold on you and is gone.', { n: gold() })); return; }
  Promise.resolve(place.free(statue.at)).then((f) => say?.(f ? t('mystic.statue.free', 'The stone falls away: {name} breathes again, and will fight at your side here.', { name: parleyFoeName(f) }) : t('mystic.statue.thanks', 'The stone breaks. Someone draws breath, presses {n} gold on you and is gone.', { n: gold() }))).catch((e) => console.warn('[mystic-arts] a statue', e));
}
/** A body's three points opened: the world slows, and the player chooses. */
function openTouch(target, entity, say) {
  const rows = {};
  for (const o of ORBS) {
    const a = acupointById(o.id), p = target.foe ? computeMeridianProfile(entity, o.id, target.foe) : null;
    rows[o.id] = { name: a.name, sub: !p ? a.tag : o.id === 'immobilize' ? (p.boss ? t('mystic.touch.boss', 'STAGGERS') : `${a.tag} \u00b7 ${p.successChance}%`) : a.tag };
  }
  const el = globalThis.document?.pointerLockElement ?? null;
  if (!openMeridian({ name: target.name, rows, pick: (id) => { if (S.touch) S.touch.picked = id; }, cancel: () => { if (S.touch) S.touch.picked = ''; } })) return;
  S.lockEl = el; if (el) releaseLook();
  S.touch = { target, left: TOUCH_S, whole: TOUCH_S, picked: null };
  focusTime(TOUCH_S + 0.5, 0.2);   // alone: with friends in the room the world keeps its pace
}
const setWait = (k, s) => { S.cooldowns[k] = s; S.totals[k] = s; };
const liveTarget = (x) => (x.foe ? isValidMysticFoe(x.foe, { shared: true }) : true);


/** Reset all Mystic Arts runtime state cleanly (on dispose, scene unload, or save/QuickLoad). */
export function resetMysticArtsRig() {
  clearWaits();
  S.aiming = false;
  S.aimCancelled = false;
  S.castWasDown = false;
  S.wheelWasDown = false;
  S.wheelHoldTime = 0;
  S.wheelOpenedByHold = false;
  S.wheelOpenedByClick = false;
  S.lockEl = null;
  S.touchCastDown = false;
  S.touchWheelDown = false;
  S.pendingCycle = 0;
  S.pendingSwitchArt = false;
  S.pendingCancel = false;
  S.pendingClickSlot = false;
  S.pendingClickWheel = false;
  S.tool = null;
  resetMysticArtsUi();
}

function collectFoes(torches) {
  const doorFoes = playerDoor()?.foes?.();
  if (Array.isArray(doorFoes) && doorFoes.length) return doorFoes;
  const pool = typeof torches === 'function' ? torches() : torches;
  const tf = pool?.foesNow?.();
  return Array.isArray(tf) ? tf : [];
}

function openWheelNow(say) {
  if (isMysticWheelOpen()) return;
  const doc = globalThis.document;
  S.lockEl = doc?.pointerLockElement ?? null;
  if (S.lockEl) releaseLook();
  openMysticWheel({
    activeArt: S.activeArt,
    acupointId: MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    cooldownOf: (id) => entryCooldown(id).cd,
    onSelect: ({ artId, acupointId }) => {
      selectEntry(mysticEntryById(mysticItemId(artId, acupointId)));
      audio.playOneShot(SOUND.ButtonClick, 0.7);
      say?.(t('mystic.msg.selectedSeize', 'Mystic Art: {art}', { art: inHandName() }));
    },
    onClose: () => {
      S.wheelOpenedByHold = false;
      S.wheelOpenedByClick = false;
      const el = S.lockEl;
      S.lockEl = null;
      if (el) {
        try { requestLook(el); } catch { /* ignore */ }
      }
    },
  });
}

/**
 * Per-frame step called from `weaponRig.frame()` across all four scene hosts.
 * @param {{
 *   dt: number,
 *   entity: any,
 *   renderer: any,
 *   canvas: any,
 *   camera: any,
 *   collider: any,
 *   actionDown?: ((action: string) => boolean) | null,
 *   torches?: (() => any) | null,
 *   drainFatigue?: ((n: number) => void) | null,
 *   say?: ((msg: string) => void) | null,
 *   paralyzed?: boolean,
 *   blocked?: boolean,
 *   climbing?: boolean,
 *   cursorActive?: boolean,
 * }} o
 */
export function stepMysticArtsRig(o) {
  const tool = S.tool;
  if (!tool) { stepArts(o); return; }
  S.tool = null;
  if (S.aiming || isMysticWheelOpen()) { stepArts(o); return; }
  // THE TOOL ROW: the art let go at once where the player looks, as a cast aimed and released; the art in hand stays in hand
  const art = S.activeArt, at = S.acupointIndex, held = S.touchCastDown;
  selectEntry(mysticEntryById(tool));
  S.quick = true; S.aiming = true; S.aimCancelled = false; S.castWasDown = true; S.touchCastDown = false;
  try { stepArts({ ...o, actionDown: null }); } finally {
    S.quick = false; S.activeArt = art; S.acupointIndex = at; S.touchCastDown = held; S.castWasDown = false;
  }
}
/** One of the tool row's arts (ui/mysticArtsUi.js TOOL_ARTS) used on the next frame; false for any other, or with the arts off. */
export function useToolArt(id) {
  if (!mysticArtsEnabled() || !TOOL_ARTS.some((x) => x.id === id)) return false;
  S.tool = id;
  return true;
}
/** Seconds until it may be used again. */
export const toolArtWait = (id) => (id === 'crow-wings' && wingsLive() ? 0 : entryCooldown(id).cd);

function stepArts(o) {
  // Pitfall 13: Reset cooldowns & transient UI cleanly across Save Load / QuickLoad
  const gen = restoresSoFar();
  if (gen !== S.lastRestoreGen) {
    S.lastRestoreGen = gen;
    clearWaits();
    if (S.aiming) {
      S.aiming = false;
      unbindMysticAimListeners();
      hideMysticOverlay();
    }
    if (isMysticWheelOpen()) closeMysticWheel(false);
  }

  const enabled = mysticArtsEnabled();
  if (!enabled) {
    if (S.aiming || isMysticWheelOpen() || S.castWasDown || S.wheelWasDown) {
      resetMysticArtsRig();
    } else {
      hideMysticHud();
      hideMysticOverlay();
    }
    return;
  }

  const dt = Math.max(0, Math.min(0.1, o.dt || 0));
  const paused = !!o.blocked;

  if (S.far) {   // THE LONG HAND: paid for once the ray has met something - which may have opened a window, and so stopped the game, in the same frame
    if (!paused) S.far.left -= dt;
    if (farSeen(60)) { payMysticCost(o.entity, S.far.price, o.drainFatigue ?? null); setWait(S.far.art, S.far.price.cooldown); audio.playOneShot(S.far.art === 'celestial-seize' ? SOUND.CastSpell3 : SOUND.CastSpell5, 0.85); S.far = null; }
    else if (S.far.left <= 0) { S.far = null; o.say?.(t('mystic.msg.noTarget', 'No valid target in sight.')); }
  }

  // Pause-safe cooldown ticks (Pitfall 6)
  if (!paused && dt > 0) {
    for (const k of Object.keys(S.cooldowns)) if (S.cooldowns[k] > 0) S.cooldowns[k] = Math.max(0, S.cooldowns[k] - dt);
    if (S.whirl) {   // MYSTIC-FORMS: Tai Chi's pull and throw
      const door = playerDoor();
      const on = stepWhirl(S.whirl, dt, { me: door?.feet?.() ?? null, wall: (at, d) => { const c = typeof o.collider === 'function' ? o.collider() : o.collider, h = c?.raycast?.([at[0], at[1] + 0.9, at[2]], d, 0.95); return Number.isFinite(h) && h < 0.95; }, boss: isMysticBossOrSpecial,
        hurt: (f, n) => { if (door?.hurtFoe) door.hurtFoe(f, n); },
        struck: (f, n) => showFollowUp(n, acupointById('tai-chi').name, f.entity) });
      if (!on) S.whirl = null;
    }
    if (S.flight) {   // CELESTIAL SEIZE: out of the hand, round the player's, and back at its owner
      const f = S.flight, c = typeof o.camera === 'function' ? o.camera() : o.camera, y = c?.yaw ?? 0, feet = f.foe?.ai?.feet;
      f.u += dt;
      if (!feet || !c?.pos || f.u >= FLY_IN + FLY_BACK) landFlight(true);
      else {
        const hand = [c.pos[0] + Math.sin(y) * 1.1 + Math.cos(y) * 0.45, c.pos[1] - 0.25, c.pos[2] + Math.cos(y) * 1.1 - Math.sin(y) * 0.45], body = [feet[0], feet[1] + 1.05, feet[2]];
        const k = f.u < FLY_IN ? Math.pow(f.u / FLY_IN, 0.7) : 1 - Math.pow((f.u - FLY_IN) / FLY_BACK, 1.4);
        for (let i = 0; i < 3; i++) f.at[i] = body[i] + (hand[i] - body[i]) * k;
      }
    }
    const door = playerDoor(), cam = typeof o.camera === 'function' ? o.camera() : o.camera, pool = collectFoes(o.torches);
    stepPowers(dt, { me: door?.feet?.() ?? cam?.feet ?? null, motor: o.motor?.() ?? null, yaw: cam?.yaw ?? 0, foes: mysticCrowd(pool, null), boss: isMysticBossOrSpecial,
      hurt: (f, n) => { if (door?.hurtFoe) door.hurtFoe(f, n); }, struck: (f, n, id) => showFollowUp(n, acupointById(id).name, f.entity) });
  }

  const curAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
  const breezeHeld = S.activeArt === 'meridian-touch' && curAcuId === 'serene-breeze';   // MYSTIC-FORMS: the one art a held body can still do
  const hardBlocked = !!(o.blocked || (o.paralyzed && !breezeHeld) || o.climbing);

  const wait = entryCooldown(currentEntryId());

  // Sync bottom-right Mystic Skill HUD cluster (dirty-checked); it never shows the tool row's art
  if (!S.quick) updateMysticHud(
    {
      enabled: true,
      hidden: paused,
      acupointId: curAcuId,
      entryId: currentEntryId(),
      cd: wait.cd,
      total: wait.total,
      waitKey: wait.waitKey,
      aiming: S.aiming,
    },
    {
      onSlotClick: () => { S.pendingClickSlot = true; },
      onWheelClick: () => { S.pendingClickWheel = true; },
      onReady: () => audio.playOneShot(SOUND.MakeItem, 0.3),
    },
  );

  // The medallion tapped: the next art in hand (free mouse / Tactical Pause / touch)
  if (S.pendingClickSlot) {
    S.pendingClickSlot = false;
    stepArt(1);
    audio.playOneShot(SOUND.ButtonClick, 0.65);
  }
  if (S.pendingClickWheel) {
    S.pendingClickWheel = false;
    if (isMysticWheelOpen()) closeMysticWheel(false);
    else if (!hardBlocked) {
      S.wheelOpenedByClick = true;
      openWheelNow(o.say);
    }
  }

  // Handle MysticWheel action (Tap = quick switch; Hold >= 0.22s = WWM Radial Wheel)
  const wheelDown = !hardBlocked && (S.touchWheelDown || !!o.actionDown?.(MYSTIC_WHEEL_ACTION) || touchHeld(MYSTIC_WHEEL_ACTION));
  const wheelJustPressed = wheelDown && !S.wheelWasDown;
  const wheelJustReleased = !wheelDown && S.wheelWasDown;
  S.wheelWasDown = wheelDown;

  if (hardBlocked && isMysticWheelOpen()) {
    closeMysticWheel(false);
  } else if (wheelJustPressed) {
    S.wheelHoldTime = 0;
    S.wheelOpenedByHold = false;
  } else if (wheelDown) {
    S.wheelHoldTime += dt;
    if (!isMysticWheelOpen() && S.wheelHoldTime >= WHEEL_HOLD_S) {
      if (S.aiming) {
        S.aiming = false;
        unbindMysticAimListeners();
        hideMysticOverlay();
      }
      S.wheelOpenedByHold = true;
      openWheelNow(o.say);
    }
  } else if (wheelJustReleased) {
    if (S.wheelOpenedByHold && isMysticWheelOpen()) {
      commitMysticWheel();
    } else if (!isMysticWheelOpen() && S.wheelHoldTime > 0 && S.wheelHoldTime < WHEEL_HOLD_S) {
      // Quick tap takes the next art
      stepArt(1);
      audio.playOneShot(SOUND.ButtonClick, 0.65);
      o.say?.(t('mystic.msg.selectedSeize', 'Mystic Art: {art}', { art: inHandName() }));
    }
    S.wheelHoldTime = 0;
  }

  // MERIDIAN TOUCH: the three points open till one is chosen, the body is gone, or the moment has passed
  if (S.touch) {
    const x = S.touch;
    x.left -= dt / Math.max(0.05, timeNow());
    if (hardBlocked || x.picked === '' || x.left <= 0 || !liveTarget(x.target)) { endTouch(); hideMysticOverlay(); return; }
    if (x.picked) {
      endTouch();
      const { target } = x, acupointId = x.picked, door = playerDoor(), c = typeof o.camera === 'function' ? o.camera() : o.camera;
      let res;
      if (target.person) {
        const price = computeMeridianProfile(o.entity, 'immobilize', null), can = canPayMysticCost(o.entity, price);
        if (can.ok) payMysticCost(o.entity, price, o.drainFatigue ?? null);
        res = can.ok ? { ok: true, cooldown: 4, damage: 0, message: mysticStreet()?.touched(target.person, acupointId) ?? '' } : { ok: false, message: can.reason };
      } else res = executeMeridianTouch({ entity: o.entity, target, acupointId, door, playerFeet: c?.feet ?? door?.feet?.() ?? null, drainFatigue: o.drainFatigue ?? null, foes: collectFoes(o.torches) });
      if (res.message) o.say?.(res.message);
      if (res.ok) {
        setWait('meridian-touch', res.cooldown);
        const f = target.feet, a = acupointById(acupointId);
        triggerMysticCastFx('meridian-touch', [f[0], f[1] + (target.height || 1.75) * a.bodyY, f[2]]);
        audio.playOneShot(SOUND.CastSpell5, 0.85);
        if (res.damage > 0 && target.foe) showFollowUp(res.damage, a.name, target.foe.entity);
      }
      return;
    }
    meridianTime(x.left / x.whole);
    if (x.target.foe) x.target.feet = x.target.foe.ai.feet;
    drawMysticOverlay({ canvas: typeof o.canvas === 'function' ? o.canvas() : o.canvas, renderer: o.renderer, aiming: false, artId: 'meridian-touch', acupointId: 'immobilize', target: x.target, profile: null });
    return;
  }

  // Handle MysticArt cast/aim action
  const aimBlocked = !!(hardBlocked || o.cursorActive || isMysticWheelOpen());
  const castDown = !aimBlocked && (S.touchCastDown || !!o.actionDown?.(MYSTIC_ART_ACTION) || touchHeld(MYSTIC_ART_ACTION));
  const castJustPressed = castDown && !S.castWasDown;
  const castJustReleased = !castDown && S.castWasDown;
  S.castWasDown = castDown;

  if (S.aiming && (aimBlocked || S.pendingCancel)) {
    S.aiming = false;
    S.aimCancelled = castDown;
    S.pendingCycle = 0;
    S.pendingSwitchArt = false;
    S.pendingCancel = false;
    unbindMysticAimListeners();
    hideMysticOverlay();
    return;
  }

  if (S.aimCancelled) {
    if (!castDown) S.aimCancelled = false;
    drawMysticOverlay({
      canvas: typeof o.canvas === 'function' ? o.canvas() : o.canvas,
      renderer: o.renderer,
      aiming: false,
      artId: S.activeArt,
      acupointId: MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
      target: null,
      profile: null,
    });
    return;
  }

  const cv = typeof o.canvas === 'function' ? o.canvas() : o.canvas;
  const cam = typeof o.camera === 'function' ? o.camera() : o.camera;
  const col = typeof o.collider === 'function' ? o.collider() : o.collider;

  const previewGrappleTarget = () => {
    if (!cam?.pos || !col) return null;
    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : 0;
    const pitch = Number.isFinite(cam.pitch) ? cam.pitch : 0;
    const cp = Math.cos(pitch);
    const dir = [Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp];
    const hit = castHook(col, cam.pos, dir, GRAPPLE_RANGE);
    if (!hit) return null;
    const hitPos = [cam.pos[0] + dir[0] * hit.dist, cam.pos[1] + dir[1] * hit.dist, cam.pos[2] + dir[2] * hit.dist];
    const feet = cam.feet ?? [cam.pos[0], cam.pos[1] - 1.5, cam.pos[2]];
    const height = Math.max(1.2, (cam.pos[1] - feet[1]) + 0.25);
    const plan = pullPlan(col, feet, height, hitPos, hit.normal, dir, hit.body ?? null);
    return {
      kind: 'grapple',
      name: plan ? t('mystic.grapple.catch', 'Grapple Anchor') : t('mystic.grapple.noHold', 'No Footing'),
      pos: hitPos,
      distance: hit.dist,
      canCatch: !!plan,
    };
  };

  /** Serene Breeze aims at no one: its card stands ahead of the player. */
  const selfTarget = () => {
    if (!cam?.pos) return null;
    const yaw = Number.isFinite(cam.yaw) ? cam.yaw : 0;
    const p = Number.isFinite(cam.pitch) ? cam.pitch : 0;
    return { kind: 'self', name: t('mystic.target.self', 'You'), foe: null, distance: 0,
      pos: [cam.pos[0] + Math.sin(yaw) * Math.cos(p) * 3, cam.pos[1] + Math.sin(p) * 3, cam.pos[2] + Math.cos(yaw) * Math.cos(p) * 3] };
  };

  /** MYSTIC-POWERS: aimed at nobody - always, or as Force Palm is when it is to lift the player. */
  const powerSelf = (id) => isMysticPower(id) && powerIsSelf(id, { pitch: cam?.pitch ?? 0, motor: o.motor?.() ?? null });

  const artCooldownRemaining = (artId, acuId) => {
    if (artId === 'meridian-touch' && acuId === 'crow-wings' && wingsLive()) return 0;   // folding active Crow Wings is always immediate
    if (artId === 'meridian-touch' && acuId === 'grapple') return grappleCooldownLeft();
    return S.cooldowns[waitKey(artId, acuId)] ?? 0;
  };
  const artLabelFor = (artId, acuId) => (
    wheelItemCopy(mysticEntryById(mysticItemId(artId, acuId))).title
  );

  if (castJustPressed) {
    const activeAcuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const cd = artCooldownRemaining(S.activeArt, activeAcuId);
    if (cd > 0.05) {
      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: artLabelFor(S.activeArt, activeAcuId), s: Math.ceil(cd) }));
      S.aimCancelled = true;
      return;
    }
    S.aiming = true;
    S.pendingCycle = 0;
    S.pendingSwitchArt = false;
    S.pendingCancel = false;
    bindMysticAimListeners({
      onCycle: (d) => { S.pendingCycle += d; },
      onSwitchArt: () => { S.pendingSwitchArt = true; },
      onCancel: () => { S.pendingCancel = true; },
    });
  }

  const lootPool = activeLootForRenderer(o.renderer);
  /** What the art in hand is aimed at: a foe or a pile, a townsperson, a statue, a held friend, and last whatever the use key would take there. */
  const aimAt = (acuId, foes, piles) => {
    const seize = S.activeArt === 'celestial-seize', touch = !seize && acuId === 'immobilize';
    const near = pickMysticTarget({ artId: S.activeArt, camera: cam, foes, lootPiles: piles, collider: col });
    if (!seize && !touch) return near;
    const range = seize ? SEIZE_RANGE : MERIDIAN_RANGE;
    reachOut(seize ? 'seize' : 'touch', range);
    const best = pickOther(cam, otherTargets(o.entity, touch, foes), range, 0.92, col, near);
    if (best && !(best.kind === 'loot' && best.pile.items.every((it) => it?.questItem))) return best;
    const seen = farSeen();
    if (!seen) return null;
    const b = seen.aabb, y = Number(cam?.yaw) || 0, p = Number(cam?.pitch) || 0;
    return { kind: 'far', foe: null, name: seize ? t('mystic.target.thing', 'Something to take') : t('mystic.target.works', 'A mechanism'), distance: seen.distance, height: 0.6,
      pos: b ? [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2] : [cam.pos[0] + Math.sin(y) * Math.cos(p) * seen.distance, cam.pos[1] + Math.sin(p) * seen.distance, cam.pos[2] + Math.cos(y) * Math.cos(p) * seen.distance] };
  };

  if (S.aiming && castDown) {
    if (S.pendingSwitchArt) {
      stepArt(1);
      S.pendingSwitchArt = false;
      audio.playOneShot(SOUND.ButtonClick, 0.55);
    }
    if (S.pendingCycle !== 0) {
      stepArt(S.pendingCycle);
      S.pendingCycle = 0;
    }

    const acuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const grappleMode = S.activeArt === 'meridian-touch' && acuId === 'grapple';
    const foes = grappleMode ? [] : collectFoes(o.torches);
    const piles = grappleMode ? [] : (lootPool?.activePiles?.() ?? []);
    const target = grappleMode
      ? previewGrappleTarget()
      : S.activeArt === 'meridian-touch' && (acuId === 'serene-breeze' || acuId === 'tai-chi' || powerSelf(acuId))
      ? selfTarget()
      : aimAt(acuId, foes, piles);
    const profile = !target?.foe && target?.kind !== 'loot' && target && S.activeArt === 'celestial-seize' ? { ...computeSeizeProfile(o.entity, null), mode: target.kind === 'purse' ? 'pickpocket' : 'loot', successChance: NaN, weaponName: null, tag: null }
      : target && acuId === 'immobilize' && S.activeArt === 'meridian-touch' ? { ...computeMeridianProfile(o.entity, acuId, target.foe ?? null), damage: 0, acupoint: { form: true, tag: target.foe || target.person ? t('mystic.menu.touchTag', '3 POINTS') : t('mystic.tag.touch', 'TOUCH') } }
      : target
      ? S.activeArt === 'meridian-touch'
        ? computeMeridianProfile(o.entity, acuId, target.foe ?? null)
        : computeSeizeProfile(o.entity, target, { witnessed: false })
      : null;

    drawMysticOverlay({
      canvas: cv,
      renderer: o.renderer,
      aiming: true,
      artId: S.activeArt,
      acupointId: acuId,
      target,
      profile,
    });
    return;
  }

  if (S.aiming && castJustReleased) {
    S.aiming = false;
    S.pendingCycle = 0;
    S.pendingSwitchArt = false;
    S.pendingCancel = false;
    unbindMysticAimListeners();

    const acuId = MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize';
    const releaseCd = artCooldownRemaining(S.activeArt, acuId);
    if (releaseCd > 0.05) {
      o.say?.(t('mystic.msg.cooldown', '{art} is not ready ({s}s).', { art: artLabelFor(S.activeArt, acuId), s: Math.ceil(releaseCd) }));
      hideMysticOverlay();
      return;
    }
    if (S.activeArt === 'meridian-touch' && acuId === 'grapple') {
      const gTarget = previewGrappleTarget();
      if (triggerMysticGrapple(o.say)) {
        audio.playOneShot(SOUND.SwingLowPitch, 0.65);
        if (gTarget?.pos) triggerMysticCastFx('meridian-touch', gTarget.pos);
      }
      drawMysticOverlay({
        canvas: cv,
        renderer: o.renderer,
        aiming: false,
        artId: S.activeArt,
        acupointId: acuId,
        target: null,
        profile: null,
      });
      return;
    }

    const foes = collectFoes(o.torches);
    const piles = lootPool?.activePiles?.() ?? [];
    const target = S.activeArt === 'meridian-touch' && (acuId === 'serene-breeze' || acuId === 'tai-chi' || powerSelf(acuId)) ? selfTarget()
      : aimAt(acuId, foes, piles);
    const door = playerDoor();
    const playerFeet = cam?.feet ?? door?.feet?.() ?? null;

    // THE LONG HAND: what the ray meets answers for itself, by the use key's own rules
    if (!target || target.kind === 'far') {
      const seize = S.activeArt === 'celestial-seize';
      if (seize || acuId === 'immobilize') {
        const price = seize ? computeSeizeProfile(o.entity, { kind: 'loot' }) : { ...computeMeridianProfile(o.entity, acuId, null), cooldown: 3 };
        const can = canPayMysticCost(o.entity, price);
        if (!can.ok) o.say?.(can.reason);
        else { pressFar(seize ? 'seize' : 'touch', seize ? SEIZE_RANGE : MERIDIAN_RANGE); S.far = { art: S.activeArt, price, left: 0.9 }; }
        hideMysticOverlay();
        return;
      }
    }
    if (target && (target.kind === 'person' || target.kind === 'foe') && acuId === 'immobilize' && S.activeArt === 'meridian-touch') {
      const can = canPayMysticCost(o.entity, computeMeridianProfile(o.entity, acuId, target.foe ?? null));
      if (!can.ok) { o.say?.(can.reason); hideMysticOverlay(); return; }
      audio.playOneShot(SOUND.MakeItem, 0.35);
      openTouch(target, o.entity, o.say);
      return;
    }
    if (target && (target.kind === 'statue' || target.kind === 'friend' || target.kind === 'purse')) {
      const seize = target.kind === 'purse', price = seize ? computeSeizeProfile(o.entity, { kind: 'pickpocket' }) : computeMeridianProfile(o.entity, 'immobilize', null), can = canPayMysticCost(o.entity, price);
      hideMysticOverlay();
      if (!can.ok) { o.say?.(can.reason); return; }
      if (seize && !mysticStreet()?.rob(target.person)) { o.say?.(t('mystic.msg.seizeEmpty', '{target} has nothing left to take.', { target: target.name })); return; }
      payMysticCost(o.entity, price, o.drainFatigue ?? null);
      setWait(S.activeArt, seize ? price.cooldown : 4);
      triggerMysticCastFx(S.activeArt, target.pos);
      audio.playOneShot(seize ? SOUND.CastSpell3 : SOUND.CastSpell5, 0.85);
      if (target.kind === 'statue') touchStatue(target, o.entity, o.say);
      else if (target.friend) { cureAllOfKind(target.friend.entity, 'paralyze'); o.say?.(t('mystic.msg.freed', '{target} can move again.', { target: target.name })); }
      return;
    }

    if (!target) {
      o.say?.(t('mystic.msg.noTarget', 'No valid target in sight.'));
      hideMysticOverlay();
      return;
    }

    const res = S.activeArt === 'meridian-touch'
      ? executeMeridianTouch({
        entity: o.entity,
        target,
        acupointId: acuId,
        door,
        playerFeet,
        drainFatigue: o.drainFatigue ?? null,
        foes,
        motor: o.motor?.() ?? null, yaw: cam?.yaw ?? 0, pitch: cam?.pitch ?? 0, unaware: (f) => foeUnaware(f),
        clear: (a, b) => { const d = Math.hypot(b[0] - a[0], b[2] - a[2]); if (!col?.raycast || d < 1) return true; const hit = col.raycast([a[0], a[1] + 1.2, a[2]], [(b[0] - a[0]) / d, (b[1] - a[1]) / d, (b[2] - a[2]) / d], d - 0.4); return !(Number.isFinite(hit) && hit < d - 0.6); },
      })
      : executeCelestialSeize({
        entity: o.entity,
        target,
        door,
        lootPool,
        playerFeet,
        drainFatigue: o.drainFatigue ?? null,
        witnessOpts: { mode: 'exterior', foes, collider: col },
        flies: true,
      });

    if (res.message) o.say?.(res.message);

    if (res.ok) {
      if (Number.isFinite(res.cooldown) && res.cooldown > 0) {
        const k = waitKey(S.activeArt, acuId);
        S.cooldowns[k] = res.cooldown;
        S.totals[k] = res.cooldown;
      }
      if (res.whirl) S.whirl = res.whirl;
      if (res.outcome === 'taichi') triggerTaiChiWave(res.struck ? TAI_CHI.pullS * 0.55 : 0.3);
      if (res.flight) { landFlight(false); S.flight = { ...res.flight, u: 0, at: [target.pos[0], target.pos[1], target.pos[2]], length: 0.55 + Math.min(1.1, (unitWeightInKg(res.flight.weapon) || 1) * 0.12) }; }
      if (res.outcome === 'mist') triggerMysticMist(target.feet, MIST.radius, MIST.seconds);
      if (S.activeArt === 'meridian-touch' && acuId === 'tai-chi') {
        audio.playOneShot(SOUND.SwingLowPitch, 0.7);
      }
      if (acuId !== 'tai-chi' || S.activeArt !== 'meridian-touch') triggerMysticCastFx(S.activeArt, target.pos);
      if (S.activeArt === 'meridian-touch') {
        audio.playOneShot(SOUND.CastSpell5, 0.85);
      } else {
        audio.playOneShot(SOUND.CastSpell3, 0.85);
      }
      if (res.damage > 0 && target.foe?.entity) {
        const tag = S.activeArt === 'meridian-touch'
          ? acupointById(acuId).name
          : mysticArtById('celestial-seize').shortName;
        showFollowUp(res.damage, tag, target.foe.entity);
      }
    }

    drawMysticOverlay({
      canvas: cv,
      renderer: o.renderer,
      aiming: false,
      artId: S.activeArt,
      acupointId: acuId,
      target: null,
      profile: null,
    });
    return;
  }

  // Keep brief post-cast Qi shockwave animating when not aiming
  drawMysticOverlay({
    canvas: cv,
    renderer: o.renderer,
    aiming: false,
    artId: S.activeArt,
    acupointId: MERIDIAN_ACUPOINTS[S.acupointIndex]?.id ?? 'immobilize',
    target: null,
    profile: null,
    flight: S.flight,
  });
}
