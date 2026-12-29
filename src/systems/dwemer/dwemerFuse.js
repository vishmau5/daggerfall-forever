// @ts-check
// DWEMER (Daggerfall Ultimate), FUSE IN A FIGHT: what a part, a gem or a monster's piece fused to the player's weapon, shield or arrows does
// when it lands, is struck or flies (dwemerLaw.js FUSIONS says what). In the player's own world alone, and never on a player's body.
import { getPref } from '../uiPrefs.js';
import { ownWorld } from '../online/ownWorld.js';
import { playerDoor } from '../playerDoor.js';
import { equipTableOf, EQUIP_SLOTS } from '../equip.js';
import { isShieldTemplate } from '../armorMaterials.js';
import { bossLike, foeOf, foesNear, fx, groundDir, later, localFoe, throwFoe } from '../../combat/bunnyfall/kits/kitCore.js';
import { vanishAround } from '../../combat/bunnyfall/kits/vanish.js';
import { forceStaggerFoe } from '../../ai/tactics.js';
import { bladeFusion, dwemer, gearKey, shieldFusion, useFusion } from './dwemerLaw.js';
import { t } from '../textManager.js';
import { airborne } from '../../combat/airCombat.js';

const PUSH = 25, MUDDLE_S = 12;
export const dwemerOn = () => getPref('dwemer') !== false && ownWorld();
const hurt = (/** @type {any} */ f, /** @type {number} */ n) => { if (f && !f.dead && n > 0) playerDoor()?.hurtFoe?.(f, Math.max(1, Math.round(n))); };
const stagger = (/** @type {any} */ f, /** @type {number} */ s) => { if (localFoe(f) && !f.dead) forceStaggerFoe(f.ai, f.entity, bossLike(f.entity) ? s * 0.3 : s, { source: 'parry' }); };
const at = (/** @type {any} */ f, up = 0) => [f.ai.feet[0], f.ai.feet[1] + up, f.ai.feet[2]];
const tell = (/** @type {any} */ e) => { if (e?.last) playerDoor()?.say?.(t('dff.dw.worn', 'What you fused has worn out.')); };
export const shieldOf = (/** @type {any} */ e) => { const it = e ? equipTableOf(e)?.[EQUIP_SLOTS.LeftHand] : null; return it && isShieldTemplate(it.templateIndex) ? it : null; };

/** Fire that burns on, frost that slows, shock that jumps to the next, poison that works slowly: `n` the blow it rides. */
export function element(/** @type {string} */ el, /** @type {any} */ f, /** @type {number} */ n) {
  if (!f?.ai?.feet || f.dead) return;
  const each = Math.max(1, n * 0.2);
  if (el === 'fire') { fx('flare', at(f, 0.8), { r: 0.8 }); for (let i = 1; i <= 3; i++) later(i * 0.7, () => hurt(f, each)); }
  else if (el === 'poison') { for (let i = 1; i <= 6; i++) later(i, () => hurt(f, each * 0.7)); }
  else if (el === 'frost') { fx('daze-stars', at(f), {}); stagger(f, 0.9); later(0.05, () => hurt(f, each * 1.2)); }
  else { fx('shock', at(f), { r: 1.2 }); stagger(f, 0.35); later(0.05, () => { hurt(f, each); for (const o of foesNear(at(f), 4, f).slice(0, 2)) if (o.ai?.isHostile !== false && !o.entity?.allied) { fx('shock', at(o), { r: 0.8 }); hurt(o, each); } }); }
}
/** A burst: `n` at its heart, less at its edge. Whoever is no enemy is spared. */
export function blast(/** @type {number[]} */ p, /** @type {number} */ n, /** @type {number} */ r, but = null) {
  fx('ground-crack', p, { r }); fx('shock', p, { r });
  for (const f of foesNear(p, r, but)) { if (f.dead || f.entity?.allied || f.ai?.isHostile === false) continue; if (localFoe(f) && !bossLike(f.entity)) throwFoe(f, groundDir(p, f.ai.feet), PUSH * 0.7); stagger(f, 1); hurt(f, n * (1 - 0.5 * Math.min(1, Math.hypot(f.ai.feet[0] - p[0], f.ai.feet[2] - p[2]) / r))); }
}
const mayHit = (/** @type {any} */ f) => !!f?.ai?.feet && !f.dead && !f.duel && !f.peer && !f.entity?.isPlayer;

/** How much farther the weapon in hand reaches (m). */
export const fusedReach = (/** @type {any} */ weapon) => { if (!weapon || !dwemerOn()) return 0; const f = bladeFusion(weapon); return f ? REACH[f.id] ?? 0 : 0; };
const REACH = /** @type {Record<string, number>} */ ({ log: 1.1, beam: 1.4, unicorn: 0.9 });
/** The player's blow of `damage` on `foe` with `weapon`: what it does with what is fused to it. */
export function fusedStrike(/** @type {any} */ foe, /** @type {number} */ damage, /** @type {any} */ weapon) {
  if (!(damage > 0) || !weapon || !mayHit(foe) || !dwemerOn() || !bladeFusion(weapon)) return damage;
  const e = useFusion('blades', gearKey(weapon)), feet = playerDoor()?.feet?.();
  if (!e) return damage;
  const n = Math.max(1, Math.round(damage * (e.mul ?? 1)));
  if (e.slam && localFoe(foe) && !bossLike(foe.entity) && feet) { throwFoe(foe, groundDir(feet, foe.ai.feet), PUSH); stagger(foe, 0.7); }
  if (e.el) element(e.el, foe, damage);
  if (e.blast) { const p = at(foe); later(0.02, () => blast(p, damage * e.blast, 3, foe)); }
  tell(e);
  return n;
}

/** The guard meets a blow (`turned`: deflected): what the shield does to who struck. */
export function fusedGuard(/** @type {any} */ player, /** @type {any} */ foeEntity) {
  const sh = dwemerOn() ? shieldOf(player) : null, f = sh && shieldFusion(sh);
  if (!f || (f.id !== 'flame' && f.id !== 'coil' && f.id !== 'dscale')) return;
  const foe = foeEntity ? foeOf(foeEntity) : null;
  if (!mayHit(foe)) return;
  const e = useFusion('shields', gearKey(sh));
  element(e.el, foe, 6 + (player.level ?? 1) * 1.5);
  stagger(foe, 0.6);
  tell(e);
}
/** Whether a shield has a leap or a launch of its own fused to it. */
export const shieldLeaps = (/** @type {any} */ sh) => { const id = sh && dwemerOn() ? shieldFusion(sh)?.id : null; return id === 'core'; };
let raised = false, wasDown = true, slide = 0;
/** Once a frame while the game runs: the shield raised, and what is fused to it. `motor` the player's body. @param {any} o */
export function stepFusedShield({ player, blocking, motor, yaw = 0, pitch = 0 }) {
  const edge = blocking && !raised, down = motor?.grounded !== false;
  raised = !!blocking;
  const left = wasDown && !down; wasDown = down;
  if (!blocking || !motor || !dwemerOn()) { slide = 0; return; }
  const sh = shieldOf(player), f = sh && shieldFusion(sh);
  if (!f) return;
  const ahead = [Math.sin(yaw), 0, Math.cos(yaw)], key = gearKey(sh), feet = motor.pos;
  if (f.id === 'rocket' && edge && pitch > 0.3) { if (motor.techniqueLaunch?.(ahead, 2, 17)) { tell(useFusion('shields', key)); fx('ground-crack', [...feet], { r: 1.6 }); } }
  else if (f.id === 'core' && left && motor.velY > 1) { if (motor.techniqueLaunch?.(ahead, 5, 15)) { tell(useFusion('shields', key)); blast([...feet], 8 + (player.level ?? 1) * 2, 4); } }
  else if (f.id === 'fan' && edge) { tell(useFusion('shields', key)); for (const o of foesNear(feet, 7)) { if (!mayHit(o) || o.entity?.allied || o.ai.isHostile === false || !localFoe(o) || bossLike(o.entity)) continue; const g = groundDir(feet, o.ai.feet); if (g[0] * ahead[0] + g[2] * ahead[2] > 0.5) { throwFoe(o, g, PUSH); stagger(o, 0.6); } } fx('shock', [feet[0] + ahead[0] * 2, feet[1], feet[2] + ahead[2] * 2], { r: 2.5 }); }
  else if (f.id === 'plate' && down && Number.isFinite(motor._pushX)) {   // the slide: along the ground, stopped by a wall or an edge as a push is
    if (!slide) { slide = 1; tell(useFusion('shields', key)); }
    motor._pushX = ahead[0] * 9; motor._pushZ = ahead[2] * 9;
  }
}

/** The player's own shaft as it leaves the bow: what is fused to it, stamped on it. `meta` the shot's record. */
export function fusedShaft(/** @type {any} */ meta) {
  if (!dwemer().arrows || !dwemerOn()) return meta;
  const e = useFusion('arrows');
  tell(e);
  if ((e.home || e.far) && airborne()) e.orbit = 1.5;   // AIR COMBAT: loosed in the air it circles its mark first
  return { ...meta, dwHead: e, ...(e.far ? { speedScale: (meta.speedScale ?? 1) * e.far } : {}) };
}
/** ORBITING: round the foe nearest its line, wherever it was loosed, then in: half as hard again. A feather's asks that the foe be before it. */
function orbitShaft(/** @type {any} */ m, /** @type {number} */ dt) {
  const h = m.dwHead;
  if (!h.mark || h.mark.dead) {
    let most = h.home ? -1.1 : 0.7; h.mark = null;
    for (const f of foesNear(m.pos, 45)) { if (!mayHit(f) || f.entity?.allied || f.ai.isHostile === false) continue; const d = [f.ai.feet[0] - m.pos[0], f.ai.feet[1] + 1 - m.pos[1], f.ai.feet[2] - m.pos[2]], l = Math.hypot(...d) || 1, c = (d[0] * m.dir[0] + d[1] * m.dir[1] + d[2] * m.dir[2]) / l - l * 0.01; if (c > most) { most = c; h.mark = f; } }
    if (!h.mark) { h.orbit = 0; h.orbiting = false; return; }
  }
  const p = h.mark.ai.feet, to = [p[0] - m.pos[0], p[1] + (h.mark.ai.height ?? 1.8) * 0.6 - m.pos[1], p[2] - m.pos[2]], flat = Math.hypot(to[0], to[2]) || 1e-3, r = ORBIT_M + (h.mark.ai.radius ?? 0.4);
  let want = to;
  if (!h.orbiting && flat < r + 1.5) { h.orbiting = true; h.way = m.dir[0] * to[2] - m.dir[2] * to[0] > 0 ? 1 : -1; h.pace = m.speedScale ?? 1; m.speedScale = ORBIT_PACE; }
  if (h.orbiting && h.orbit > 0) {
    h.orbit -= dt;
    const n = [to[0] / flat, to[2] / flat], k = Math.max(-1, Math.min(1, (flat - r) * 1.2));   // round it, held to the ring
    want = [n[0] * k + n[1] * h.way, Math.max(-0.6, Math.min(0.6, (to[1] + 0.4) * 0.8)), n[1] * k - n[0] * h.way];
  } else if (h.orbiting) { h.orbiting = false; h.orbit = 0; h.home = true; h.mul = (h.mul ?? 1) * 1.5; m.speedScale = h.pace; }
  const l = Math.hypot(...want) || 1, s = h.orbit > 0 ? Math.min(1, dt * 14) : 1, d = m.dir.map((/** @type {number} */ v, /** @type {number} */ i) => v + (want[i] / l - v) * s), q = Math.hypot(...d) || 1;
  m.dir = d.map((/** @type {number} */ v) => v / q);
}
const ORBIT_M = 2.8, ORBIT_PACE = 0.45;
/** A seeking shaft bent toward the foe nearest its line. */
export function bendShaft(/** @type {any} */ m, /** @type {number} */ dt) {
  if (m.dwHead?.orbit > 0 || m.dwHead?.orbiting) { orbitShaft(m, dt); return; }
  if (!m.dwHead?.home || m.age < 0.05) return;
  let best = null, most = 0.8;
  for (const f of foesNear(m.pos, 45)) { if (!mayHit(f) || f.entity?.allied || f.ai.isHostile === false) continue; const d = [f.ai.feet[0] - m.pos[0], f.ai.feet[1] + (f.ai.height ?? 1.8) * 0.55 - m.pos[1], f.ai.feet[2] - m.pos[2]], l = Math.hypot(...d) || 1, c = (d[0] * m.dir[0] + d[1] * m.dir[1] + d[2] * m.dir[2]) / l; if (c > most) { most = c; best = d.map((v) => v / l); } }
  if (!best) return;
  const k = Math.min(1, dt * 9), d = m.dir.map((/** @type {number} */ v, /** @type {number} */ i) => v + (best[i] - v) * k), l = Math.hypot(...d) || 1;
  m.dir = d.map((/** @type {number} */ v) => v / l);
}
/** A fused shaft that struck: the damage it does. */
export function fusedArrow(/** @type {any} */ m, /** @type {any} */ foe, /** @type {number} */ damage) {
  const e = m?.dwHead;
  if (!e || !mayHit(foe)) return damage;
  const base = Math.max(damage, 3);
  if (e.el) element(e.el, foe, base);
  if (e.blast) { const p = at(foe); later(0.02, () => blast(p, base * e.blast, 4, foe)); }
  if (e.smoke) { fx('smoke', at(foe), { r: 3 }); vanishAround(foesNear(at(foe), 6).filter(localFoe), at(foe), 6, 5); }
  if (e.muddle) muddle(foe);
  return damage > 0 ? Math.max(1, Math.round(damage * (e.mul ?? 1))) : damage;
}
/** Muddled: it and those near it turn on each other a while. */
export function muddle(/** @type {any} */ foe) {
  const pack = foesNear(at(foe), 14).filter((f) => localFoe(f) && !f.dead && f.ai.isHostile !== false && !f.entity?.allied && !bossLike(f.entity));
  if (!pack.includes(foe) || pack.length < 2) { stagger(foe, 1.6); return; }
  const other = pack.filter((f) => f !== foe).sort((a, b) => Math.hypot(a.ai.feet[0] - foe.ai.feet[0], a.ai.feet[2] - foe.ai.feet[2]) - Math.hypot(b.ai.feet[0] - foe.ai.feet[0], b.ai.feet[2] - foe.ai.feet[2]))[0];
  fx('daze-stars', at(foe), {}); fx('daze-stars', at(other), {});
  const until = MUDDLE_S;
  for (const [a, b] of [[foe, other], [other, foe]]) { a.entity._muddle ??= { team: a.entity.team, was: !!a.entity.skirmishForceInfighting, camp: a.entity.campId }; a.entity.campId = undefined; a.entity.team = `muddled${a === foe ? 1 : 2}`; a.entity.skirmishForceInfighting = true; a.ai.target = b; later(until, () => { const w = a.entity._muddle; if (!w) return; delete a.entity._muddle; a.entity.team = w.team; a.entity.campId = w.camp; a.entity.skirmishForceInfighting = w.was; if (a.ai) a.ai.target = null; }); }
  // a blow each, at once, so the fight is on whatever their kinds
  later(0.4, () => { stagger(other, 0.4); hurt(other, 4); }); later(0.9, () => hurt(foe, 4));
}
