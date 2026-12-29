// @ts-check
// POSTURE (Daggerfall Ultimate): block and parry as a duel of two bars. A raised guard turns the whole blow and pays in posture, never in
// health or fatigue; the guard raised just before a blow lands DEFLECTS it - almost free for the player, dear for the foe. A foe whose bar
// fills is open: the next blow is a deathblow. A player whose bar fills is thrown open. Both bars drain when the fight lets go, faster with
// a guard held, slower for the badly hurt. Presses in a hurry earn a shorter and shorter deflect. A world of the player's own only.
import { getPref } from '../systems/uiPrefs.js';
import { ownWorld } from '../systems/online/ownWorld.js';
import { tacticsNow } from '../ai/tacticsClock.js';
import { liveStat } from '../systems/statMods.js';

export const POSTURE = Object.freeze({
  windows: Object.freeze([0.30, 0.22, 0.15, 0.10]),   // s: the deflect of a first press, and of the presses that follow it in a hurry
  hurryS: 0.55,                                       // s without a press, and the next is a first one again
  tapS: 0.32,                                         // s a tapped guard stays up
  guardMin: 0.08, guardShare: 1.05, guardMost: 0.45,  // of the player's bar, by the blow's share of their health
  deflectShare: 0.2, struckShare: 0.5,                // what a deflect costs beside a block, and a blow taken unguarded
  heavyGuard: 0.42,                                   // a blow no guard stops, met with a guard
  foeDeflect: 0.36, foeHeavy: 1.8, foeHit: 0.04, foeHitShare: 0.7, foeShove: 0.1,
  drainWait: 1.1, foeDrainWait: 4, drain: 0.13, foeDrain: 0.05, guardDrain: 2.2,   // s, and shares of the bar a second
  openS: 3.2, after: 0.3,                             // s a broken foe stands open, and its bar after nobody struck
  bossShare: 0.3,                                     // of its whole health, a deathblow on a great foe
});
/** What stands behind the guard: how much of a blow's weight reaches the bar. */
const GEAR = /** @type {Record<string, number>} */ (Object.freeze({ heavyShield: 0.55, round: 0.65, buckler: 0.75, twoHanded: 0.8, dualWield: 0.9, oneHanded: 1, unarmed: 1.3 }));

let _own = ownWorld;
/** Whether these rules are on now. */
export const postureOn = () => getPref('postureGuard') !== false && getPref('activeBlock') !== false && !!_own();
export function _setPostureWorldForTests(/** @type {(() => boolean)|null} */ fn) { _own = fn ?? ownWorld; }

const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, v));
const healthShare = (/** @type {any} */ e) => (e?.maxHealth > 0 ? clamp((Number(e.health) || 0) / e.maxHealth, 0, 1) : 1);
/** The bar at `now`: it waits, then drains. */
const drained = (/** @type {{ v: number, at: number }} */ r, /** @type {number} */ now, /** @type {number} */ wait, /** @type {number} */ rate) => Math.max(0, r.v - Math.max(0, now - r.at - wait) * rate);

// ---- the player's
const me = { v: 0, at: 0, guard: false, entity: /** @type {any} */ (null) };
const myRate = () => POSTURE.drain * (0.35 + 0.65 * healthShare(me.entity)) * (me.guard ? POSTURE.guardDrain : 1);
export const myPosture = (now = tacticsNow()) => drained(me, now, POSTURE.drainWait, myRate());
function mine(/** @type {number} */ add, /** @type {number} */ most = 1) { const now = tacticsNow(), was = myPosture(now); me.v = Math.max(was, Math.min(most, was + add)); me.at = now; return me.v >= 1; }
/** Once a frame: who the player is, whether the guard is up. The drain so far is kept when the guard goes up or down. */
export function stepPosture(/** @type {any} */ entity, /** @type {boolean} */ guard) {
  if (entity !== me.entity) { me.entity = entity; me.v = 0; }
  if (guard === me.guard) return;
  const now = tacticsNow(), v = myPosture(now), waited = Math.min(now - me.at, POSTURE.drainWait);
  me.v = v; me.at = now - waited; me.guard = guard;
}
/** What a blow asks of the bar, by its share of the player's health, the guard's gear and Endurance. */
export function guardCost(/** @type {number} */ damage, /** @type {any} */ entity, /** @type {string} */ kind) {
  const hp = Math.max(15, Number(entity?.maxHealth) || 60), end = (() => { try { return Number(liveStat(entity, 'endurance')) || 50; } catch { return 50; } })();
  return clamp(POSTURE.guardMin + POSTURE.guardShare * Math.max(0, damage) / hp, POSTURE.guardMin, POSTURE.guardMost) * (GEAR[kind] ?? 1) * clamp(1.25 - end / 200, 0.7, 1.25);
}
/** A blow met by the guard: whether it broke it. */
export function tookGuard(/** @type {number} */ damage, /** @type {any} */ entity, /** @type {string} */ kind, rear = false) {
  const broke = mine(guardCost(damage, entity, kind) * (rear ? 2 : 1));
  if (broke) me.v = 0;
  return broke;
}
/** A deflect: it wears the arm a little and never breaks it. */
export const tookDeflect = (/** @type {number} */ damage, /** @type {any} */ entity, /** @type {string} */ kind) => { mine(guardCost(damage, entity, kind) * POSTURE.deflectShare, 0.97); };
export const tookBlow = (/** @type {number} */ damage, /** @type {any} */ entity) => { if (damage > 0) mine(POSTURE.struckShare * damage / Math.max(15, Number(entity?.maxHealth) || 60), 0.97); };
export const tookHeavy = () => { mine(POSTURE.heavyGuard, 0.97); };

// ---- the deflect's window
let _hurry = 0, _pressed = -1e9;
/** The guard pressed: how long it deflects. */
export function deflectWindow(now = tacticsNow()) {
  _hurry = now - _pressed < POSTURE.hurryS ? _hurry + 1 : 0;
  _pressed = now;
  return POSTURE.windows[Math.min(_hurry, POSTURE.windows.length - 1)];
}
/** A deflect made is no hurry: the next press is a first one. */
export const deflected = () => { _hurry = 0; _pressed = -1e9; };

// ---- the foes'
/** @type {WeakMap<object, { v: number, at: number, open: number, firm: number }>} */
let foes = new WeakMap();
let last = /** @type {{ ai: any, entity: any, at: number }|null} */ (null);
const recOf = (/** @type {any} */ e) => { let r = foes.get(e); if (!r) foes.set(e, r = { v: 0, at: 0, open: 0, firm: 1 }); return r; };
/** How hard a foe is to wear down, by its health: a rat 0.8, a knight about 1.5, a lord of Oblivion 3. */
export const firmness = (/** @type {any} */ e) => clamp(Math.sqrt((Number(e?.maxHealth) || 60) / 60), 0.8, 3) * (e?.eliteFoe ? 1.3 : 1);
export function foePosture(/** @type {any} */ e, now = tacticsNow()) {
  const r = e && foes.get(e);
  if (!r) return 0;
  if (r.open) { if (now < r.open) return 1; r.open = 0; r.v = POSTURE.after; r.at = now; }
  return drained(r, now, POSTURE.foeDrainWait, POSTURE.foeDrain * (0.25 + 0.75 * healthShare(e)));
}
export const foeOpen = (/** @type {any} */ e, now = tacticsNow()) => { const r = e && foes.get(e); return !!r?.open && now < r.open; };
/** Weight on a foe's bar. `stagger(ai, entity, s)` throws it open: false for one that cannot be. Answers whether it broke now. */
export function pressFoe(/** @type {any} */ ai, /** @type {any} */ entity, /** @type {number} */ add, /** @type {(ai: any, e: any, s: number) => boolean} */ stagger) {
  if (!entity || !(entity.health > 0) || foeOpen(entity)) return false;
  const now = tacticsNow(), r = recOf(entity);
  r.v = Math.min(1, foePosture(entity, now) + add / (firmness(entity) * r.firm));
  r.at = now;
  last = { ai, entity, at: now };
  if (r.v < 1) return false;
  if (!stagger(ai, entity, POSTURE.openS)) { r.v = 0.9; return false; }
  r.open = now + POSTURE.openS;
  return true;
}
/** A blow of the player's hand on a foe: { damage, deathblow, broke }. */
export function strikeFoe(/** @type {any} */ foe, /** @type {number} */ damage, /** @type {{ great: boolean, stagger: (ai: any, e: any, s: number) => boolean }} */ o) {
  const e = foe?.entity;
  if (!e || !(damage > 0)) return { damage, deathblow: false, broke: false };
  if (foeOpen(e)) {
    const r = recOf(e);
    r.open = 0; r.v = 0; r.at = tacticsNow(); r.firm = Math.min(2, r.firm * 1.2);   // one who lives through it is warier
    e.staggerUntil = 0; if (foe.ai) foe.ai.staggerUntil = Math.min(Number(foe.ai.staggerUntil) || 0, tacticsNow() + 0.6);
    me.v = Math.max(0, myPosture() - 0.5); me.at = tacticsNow();
    return { damage: Math.max(damage, Math.ceil(o.great ? damage * 1.5 + e.maxHealth * POSTURE.bossShare : e.health + e.maxHealth * 0.1)), deathblow: true, broke: false };
  }
  return { damage, deathblow: false, broke: pressFoe(foe.ai, e, POSTURE.foeHit + POSTURE.foeHitShare * damage / Math.max(20, e.maxHealth || 60), o.stagger) };
}
/** The foe whose bar the screen shows, or null: the one last pressed, while the fight is on. */
export function shownFoe(now = tacticsNow()) {
  if (!last || !(last.entity.health > 0) || last.ai?.dead) { last = null; return null; }
  const v = foePosture(last.entity, now);
  return v > 0.01 && now - last.at < 9 ? { v, open: foeOpen(last.entity, now), feet: last.ai?.feet ?? null } : null;
}
/** Whether an open foe stands within `reach` of `feet`: the attack key is the deathblow's, not the shove's. */
export function openFoeNear(/** @type {number[]|null|undefined} */ feet, reach = 4.5) {
  const f = shownFoe();
  return !!f?.open && (!feet || !f.feet || Math.hypot(f.feet[0] - feet[0], f.feet[2] - feet[2]) <= reach);
}

// ---- a blow no guard stops, told once
let _dangerAt = -1e9, _dangerBlow = /** @type {any} */ (null);
export function noteDanger(/** @type {any} */ blow) { if (!blow || blow === _dangerBlow) return false; _dangerBlow = blow; _dangerAt = tacticsNow(); return true; }
export const dangerShown = (now = tacticsNow()) => now - _dangerAt < 0.7;

export function resetPosture() { me.v = 0; me.at = 0; me.guard = false; foes = new WeakMap(); last = null; deflected(); _dangerAt = -1e9; _dangerBlow = null; }

// ---- the bars
const _r = { x: 0, y: 0, w: 0, h: 0 }, _c = [0, 0, 0, 0], _b = { blend: true };
/** One bar about `cx`, filling from its middle to both ends: amber, then red. */
function bar(/** @type {any} */ renderer, /** @type {number} */ cx, /** @type {number} */ y, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ v, hot = false) {
  const q = (/** @type {number} */ x, /** @type {number} */ yy, /** @type {number} */ ww, /** @type {number} */ hh, /** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b, /** @type {number} */ a) => {
    _r.x = Math.round(x); _r.y = Math.round(yy); _r.w = Math.max(1, Math.round(ww)); _r.h = Math.max(1, Math.round(hh)); _c[0] = r; _c[1] = g; _c[2] = b; _c[3] = a;
    renderer.drawScreenQuad(null, _r, undefined, _c, _b);
  };
  q(cx - w / 2 - 2, y - 2, w + 4, h + 4, 0.72, 0.58, 0.32, 0.85);
  q(cx - w / 2 - 1, y - 1, w + 2, h + 2, 0.05, 0.05, 0.06, 0.94);
  const f = Math.max(2, w * clamp(v, 0, 1)), k = clamp((v - 0.45) / 0.5, 0, 1);
  q(cx - f / 2, y, f, h, 1, hot ? 0.95 : 0.74 - 0.56 * k, hot ? 0.8 : 0.2 - 0.08 * k, 0.96);
  q(cx - 1, y - 2, 2, h + 4, 1, 0.92, 0.7, 0.95);
}
/** The two bars about the crosshair, the mark on a foe thrown open, and the warning. `at(p)` a world point on the screen, or null. */
export function drawPosture(/** @type {any} */ renderer, /** @type {{ w: number, h: number, cy: number, s: number, flash: number, at?: (p: number[]) => { x: number, y: number }|null }} */ o) {
  const now = tacticsNow(), cx = o.w / 2, s = o.s, v = myPosture(now), foe = shownFoe(now);
  if (v > 0.01 || me.guard) bar(renderer, cx, o.cy + 30 * s, 96 * s, 6 * s, v, o.flash > 0);
  if (foe) bar(renderer, cx, o.cy - 40 * s, 124 * s, 6 * s, foe.v, foe.open && (now * 6) % 2 < 1);
  if (foe?.open) {
    const p = (foe.feet && o.at?.([foe.feet[0], foe.feet[1] + 1.15, foe.feet[2]])) || { x: cx, y: o.cy }, top = Math.min(p.y, o.cy + 14 * s), n = 5, big = (9 + 2 * Math.sin(now * 14)) * s;
    for (let i = -n; i <= n; i++) {   // a red diamond, row by row
      const half = big * (1 - Math.abs(i) / (n + 1));
      _r.x = Math.round(p.x - half); _r.y = Math.round(top + (i * big) / n); _r.w = Math.max(1, Math.round(half * 2)); _r.h = Math.max(1, Math.ceil(big / n)); _c[0] = 0.93; _c[1] = 0.1; _c[2] = 0.08; _c[3] = 0.92;
      renderer.drawScreenQuad(null, _r, undefined, _c, _b);
    }
  }
  if (dangerShown(now)) {   // "!" in red
    const x = cx, y = o.cy - 74 * s; _c[0] = 1; _c[1] = 0.12; _c[2] = 0.1; _c[3] = 0.95;
    _r.x = Math.round(x - 3 * s); _r.y = Math.round(y); _r.w = Math.round(6 * s); _r.h = Math.round(17 * s); renderer.drawScreenQuad(null, _r, undefined, _c, _b);
    _r.y = Math.round(y + 21 * s); _r.h = Math.round(6 * s); renderer.drawScreenQuad(null, _r, undefined, _c, _b);
  }
}
export const postureShown = () => me.guard || myPosture() > 0.01 || !!shownFoe() || dangerShown();
