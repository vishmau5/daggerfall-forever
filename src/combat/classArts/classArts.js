// @ts-check
// CLASS ARTS (Daggerfall Ultimate), THE PLAY: the three abilities of the player's own class (classArtsLaw.js), on the keys and the wheel the
// weapon abilities had (Ability 1-3). A strike goes to the technique runner as its own hand; everything else is done here, through the doors the
// perks and the sets already use. One clock of play, held under a window. Asleep on the public servers and in a refereed duel.
import { getPref } from '../../systems/uiPrefs.js';
import { appStorage } from '../../systems/appStorage.js';
import { ownWorld } from '../../systems/online/ownWorld.js';
import { sigilDueling } from '../../systems/sigil/sigil.js';
import { pendingPlayerBlow } from '../../systems/sigil/sigilSetPowers.js';
import { computeEntityMods, newMods, registerEntityFold, registerWeaponBlowMod } from '../../systems/entityMods.js';
import { registerBlowTakenMod } from '../../systems/blowTaken.js';
import { registerPlayerBlowEvasion, registerPlayerDamageMod, registerPlayerDeathSave } from '../../characters/playerEntity.js';
import { registerPlayerStrikeListener, registerPlayerStruckListener, damageModifier } from '../formulas.js';
import { registerSwingPaceMod } from '../../characters/weaponStates.js';
import { weaponMinDamage, weaponMaxDamage } from '../../characters/weapons.js';
import { PLAYER_TARGET } from '../../characters/enemy/enemyTargets.js';
import { registerRunSpeedMod } from '../../player/motor.js';
import { registerSpellPowerMod, registerSpellPierceMod, registerSpellLandedListener } from '../../systems/spell/spellPower.js';
import { registerSpellCostMod } from '../../systems/spellcost.js';
import { registerCastSpeedMod } from '../../systems/castSpeed.js';
import { registerPlayerCastListener } from '../../systems/playerCasts.js';
import { registerBlockParryListener } from '../activeBlock.js';
import { aimFor } from '../techniques.js';
import { registerTechniqueLandedListener, registerTechniqueUsedListener } from '../technique/techniqueBlow.js';
import { cureAllOfKind, entityIsParalyzed } from '../../systems/effects.js';
import { healMine, manaMine } from '../../systems/playerHeal.js';
import { liveStat, maxFatigue, FATIGUE_MULTIPLIER } from '../../systems/statMods.js';
import { addGoldPieces, addItem } from '../../systems/inventory.js';
import { isPotion } from '../../systems/item/itemKinds.js';
import { equipTableOf, unequipItem, EQUIP_SLOTS } from '../../systems/equip.js';
import { isShieldTemplate } from '../../systems/armorMaterials.js';
import { playerDoor } from '../../systems/playerDoor.js';
import { restoresSoFar } from '../../systems/save/save.js';
import { hudText } from '../../systems/notify.js';
import { t } from '../../systems/textManager.js';
import { breakWindup } from '../../ai/tactics.js';
import { tacticsNow } from '../../ai/tacticsClock.js';
import { tell } from '../../ai/gambitSteer.js';
import { staggerFoe } from '../mysticForms.js';
import { bossLike, foeOf, foesNear, fx, groundDir, holdFoe, hurt, kitFamily, localFoe, localPlayer, throwFoe } from '../bunnyfall/kits/kitCore.js';
import { kitCutWaits } from '../bunnyfall/kits/kitHooks.js';
import { vanishAround } from '../bunnyfall/kits/vanish.js';
import { afterimagesLeft, grantAfterimages } from '../bunnyfall/abilities/bfAfterimages.js';
import { bindClassAbilities } from '../bunnyfall/abilities/bfAbilities.js';
import { setHandsShare, spellLanding } from './classLeaf.js';
import { CLASS_ARTS, CLASS_NAMES_18, CLASS_TECHNIQUES, CLASS_TECH_IDS, CRIT, TECH, aimMult, artName, artOf, artText, catchChance, classOf, className, isOwnClass, might, modeName, shieldDrain, siphonBoost, level } from './classArtsLaw.js';

export const CLASS_ARTS_KEY = 'dffClassArts';
let _rand = Math.random;
const fresh = () => ({ t: 0, ready: /** @type {Record<string, number>} */ ({}), until: /** @type {Record<string, number>} */ ({}), on: /** @type {Record<string, boolean>} */ ({}), mode: /** @type {Record<string, string>} */ ({}),
  prev: [false, false, false], held: [0, 0, 0], fight: -Infinity, spent: false, opened: false, next: /** @type {{ mult: number, until: number }|null} */ (null), lastHit: /** @type {{ foe: any, at: number }|null} */ (null),
  drunk: 0, owed: 0, tick: 0, pulse: 0, movedAt: 0, feet: /** @type {number[]|null} */ (null), snares: /** @type {any[]} */ ([]), bleeds: /** @type {any[]} */ ([]), later: /** @type {{ at: number, run: () => void }[]} */ ([]),
  inside: false, said: -Infinity, vault: /** @type {any} */ (null), diving: false, rise: false, casts: 0, twin: false, seen: new WeakSet(), robbed: new WeakSet(), cls: /** @type {string|null} */ (null) });
let S = fresh();
let _loads = /** @type {number|null} */ (null);
let me = /** @type {any} */ (null), pw = /** @type {any} */ (null), cam = /** @type {any} */ (null), motor = /** @type {any} */ (null), door = /** @type {any} */ (null), wall = /** @type {any} */ (null);
/** What is laid on a body, foe or friend: by its entity, each thing by its name - `take` more from weapons, `weak` less harm done, `pierce` off its saves. */
let laid = /** @type {WeakMap<object, Record<string, any>>} */ (new WeakMap());
let scene = /** @type {{ allies?: () => any[], night?: () => boolean, inside?: () => boolean }} */ ({});
export function setClassScene(/** @type {any} */ s) { scene = s ?? {}; }

export const classArtsOn = () => getPref('classArts') !== false && ownWorld();
const awake = () => classArtsOn() && !sigilDueling();
const PICK = 'dff.classArtsAs';
const picked = (/** @type {any} */ e) => { try { return appStorage()?.getItem(`${PICK}.${e?.name ?? ''}`) ?? null; } catch { return null; } };
let _cls = { career: /** @type {any} */ (null), name: '', as: /** @type {string|null} */ (null) };
/** The class whose abilities this character has. */
export function classFor(/** @type {any} */ e) {
  if (!e?.career) return null;
  if (_cls.career !== e.career || _cls.name !== e.name) _cls = { career: e.career, name: e.name, as: classOf(e.career, picked(e)) };
  return _cls.as;
}
const mine = (/** @type {any} */ e) => (localPlayer(e) && awake() ? classFor(e) : null);
const has = (/** @type {string} */ id, e = me) => !!e && mine(e) === artOf(id)?.cls;
const up = (/** @type {string} */ k) => S.t < (S.until[k] ?? 0);
const rest = (/** @type {string} */ id) => Math.max(0, (S.ready[id] ?? 0) - S.t);
const fighting = () => S.t - S.fight < 9;
const chance = (/** @type {number} */ pct) => _rand() * 100 < pct;
const word = (/** @type {string} */ s, gap = 0) => { if (gap && S.t - S.said < gap) return; S.said = S.t; hudText(s); };
const after = (/** @type {number} */ s, /** @type {() => void} */ run) => { S.later.push({ at: S.t + s, run }); };
const arr = (/** @type {any} */ p) => [p[0], p[1], p[2]];
const flat = (/** @type {any} */ a, /** @type {any} */ b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const feet = () => (cam?.feet ? arr(cam.feet) : arr(playerDoor()?.feet?.() ?? [0, 0, 0]));

// ---- what is laid on a body
function lay(/** @type {any} */ e, /** @type {string} */ key, /** @type {any} */ what, /** @type {number} */ s) { if (!e) return; const m = laid.get(e) ?? {}; m[key] = { ...what, until: S.t + s }; laid.set(e, m); }
const laidOn = (/** @type {any} */ e, /** @type {string} */ key) => { const x = e ? laid.get(e)?.[key] : null; return x && S.t < x.until ? x : null; };
function sumOf(/** @type {any} */ e, /** @type {string} */ what) { const m = e ? laid.get(e) : null; if (!m) return 0; let n = 0; for (const x of Object.values(m)) if (S.t < x.until) n += x[what] ?? 0; return n; }
const down = (/** @type {any} */ e) => { const f = foeOf(e); return entityIsParalyzed(e) || !!laidOn(e, 'prone') || (!!f && !f.puppet && (Number(f.ai?.staggerUntil) || 0) > tacticsNow()); };
const held = (/** @type {any} */ e) => entityIsParalyzed(e);
function knock(/** @type {any} */ f, s = 2.5) { staggerFoe(f, bossLike(f.entity) ? s * 0.4 : s); lay(f.entity, 'prone', {}, s); fx('daze-stars', arr(f.ai.feet), {}); }
const bundle = (/** @type {string} */ name, /** @type {number} */ type, /** @type {number} */ rounds) => ({ name, rangeType: 1, element: 4, effects: [{ type, subType: 255, durationBase: rounds, durationMod: 0, durationPerLevel: 1, chanceBase: 100, chanceMod: 0, chancePerLevel: 1, magnitudeBaseLow: 1, magnitudeBaseHigh: 1, magnitudeLevelBase: 0, magnitudeLevelHigh: 0, magnitudePerLevel: 1 }] });
const hush = (/** @type {any} */ f, rounds = 2) => { try { playerDoor()?.castOnFoe?.(f.entity, bundle('Silence', 19, rounds)); computeEntityMods(f.entity); } catch { /* it keeps its tongue */ } };
/** My harm that is no swing's: never read again as a blow of mine. */
function strikeAt(/** @type {any} */ f, /** @type {number} */ n) { if (!f || f.dead || !(n > 0)) return; const was = S.inside; S.inside = true; try { f.ai?.makeEnemyHostileToAttacker?.(me, feet()); hurt(f, n); } catch { /* it is gone */ } finally { S.inside = was; } S.fight = S.t; }
/** A blow with what is in hand, as a number. */
export function handBlow(/** @type {any} */ e, /** @type {any} */ w, mult = 1) {
  let lo = 0, hi = 0;
  try { if (w && !w.werecreatureClaws) { lo = weaponMinDamage(w) || 0; hi = weaponMaxDamage(w) || 0; } } catch { /* bare hands */ }
  if (!(hi > 0)) { const s = Number(e?.skills?.[30]) || 0; lo = s / 10 + 1; hi = s / 5 + 1; }
  let more = 0; try { more = damageModifier(liveStat(e, 'strength')); } catch { /* no strength to read */ }
  return Math.max(2, ((lo + hi) / 2 + more + 2 + level(e) * 0.6) * mult);
}
const myWeapon = () => pw?.restingWeapon ?? pw?.weapon ?? null;
const bowInHand = () => kitFamily(myWeapon()) === 'bow';
const blowOf = (/** @type {number} */ m) => handBlow(me, bowInHand() ? null : myWeapon(), m);
/** The foe looked at within `range`: the nearest the look, in sight; null for none. */
function looked(/** @type {number} */ range, /** @type {any[]} */ list = playerDoor()?.foes?.() ?? [], cone = 0.93) {
  if (!cam?.pos) return null;
  const y = cam.yaw ?? 0, p = cam.pitch ?? 0, look = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)];
  let best = null, most = -Infinity;
  for (const f of list) {
    if (!f?.ai?.feet || f.dead || !(f.entity?.health > 0)) continue;
    const v = [f.ai.feet[0] - cam.pos[0], f.ai.feet[1] + (f.ai.height ?? 1.8) * 0.55 - cam.pos[1], f.ai.feet[2] - cam.pos[2]], d = Math.hypot(v[0], v[1], v[2]);
    if (d > range + 1 || !(d > 0.05)) continue;
    const dot = (v[0] * look[0] + v[1] * look[1] + v[2] * look[2]) / d;
    if (dot < (d < 3 ? cone - 0.18 : cone) || !clear(cam.pos, [v[0] / d, v[1] / d, v[2] / d], d)) continue;
    const s = dot * 20 - d * 0.1;
    if (s > most) { most = s; best = f; }
  }
  return best;
}
const clear = (/** @type {any} */ from, /** @type {number[]} */ dir, /** @type {number} */ d) => { try { const h = wall?.raycast?.(arr(from), dir, d); return !Number.isFinite(h) || h > d - 0.6; } catch { return true; } };
const friends = (r = 15) => { const at = feet(); try { return (scene.allies?.() ?? []).filter((f) => f?.ai?.feet && !f.dead && f.entity?.health > 0 && flat(f.ai.feet, at) <= r); } catch { return []; } };
const mend = (/** @type {any} */ e, /** @type {number} */ n) => { if (e?.health > 0) e.health = Math.min(e.maxHealth ?? e.health, Math.round(e.health + n)); };
const tire = (/** @type {any} */ e, /** @type {number} */ share) => { const most = maxFatigue(e); if (most > 0 && Number.isFinite(e.fatigue)) e.fatigue = Math.max(0, Math.min(most, Math.round(e.fatigue + most * share))); };
const behind = (/** @type {any} */ f) => { const at = feet(), y = f?.ai?.yaw ?? 0, d = f?.ai?.feet ? groundDir(arr(f.ai.feet), at) : [0, 0, 0]; return d[0] * Math.sin(y) + d[2] * Math.cos(y) < -0.25; };
function bleed(/** @type {any} */ f, /** @type {number} */ all, /** @type {number} */ s) { const had = S.bleeds.find((b) => b.f === f); if (had) { had.each = Math.max(had.each, all / s); had.left = Math.max(had.left, s); } else S.bleeds.push({ f, each: all / s, left: s, next: S.t + 1 }); }
/** An element set off in a body: what it does beside its harm. */
function element(/** @type {any} */ f, /** @type {string} */ mode, /** @type {number} */ n) {
  if (mode === 'fire') { strikeAt(f, n * 0.6); bleed(f, n, 3); fx('flare', arr(f.ai.feet), {}); return; }
  strikeAt(f, n);
  if (mode === 'frost') { if (!bossLike(f.entity) && chance(30)) staggerFoe(f, 0.8); lay(f.entity, 'frost', { weak: 0.15 }, 4); } else if (mode === 'shock') { if (Number.isFinite(f.entity.magicka)) f.entity.magicka = Math.max(0, f.entity.magicka - Math.round(n)); } else if (mode === 'drain') healMine(me, n * 0.5);
  else if (mode === 'break') { const b = laidOn(f.entity, 'break'); lay(f.entity, 'break', { take: Math.min(0.3, (b?.take ?? 0) + 0.06) }, 12); }
}
const bladeOf = () => (S.on.spellblade ? S.mode.spellblade ?? 'fire' : null);

// ---- a press
const NO = { mp: () => t('dff.ca.noMana', 'Not enough Magicka.'), ft: () => t('dff.ca.tired', 'You are too tired.'), foe: () => t('dff.ca.noFoe', 'Look at an enemy first.'), none: () => t('dff.ca.none', 'No enemy is near enough.') };
const cost = (/** @type {any} */ x) => ({ mp: Math.round((x.mp ?? 0) * (1 + level(me) * 0.03)), ft: Math.round((x.ft ?? 0) * FATIGUE_MULTIPLIER) });
/** Why this one cannot be used now, or null. */
function refuses(/** @type {any} */ x) {
  if (x.how === 'passive') return t('dff.ca.passive', '{name} is always at work: no need to press it.', { name: artName(x) });
  if (x.id === 'action-surge' && S.spent && fighting()) return t('dff.ca.once', 'Once in a fight.');
  const c = cost(x), w = x.how === 'tech' ? 0 : rest(x.id);
  if (w > 0) return t('dff.ca.wait', '{name}: ready in {s} s.', { name: artName(x), s: Math.ceil(w) });
  if (x.bow && !bowInHand()) return t('dff.ca.bow', '{name} needs a bow in hand.', { name: artName(x) });
  if (!x.bow && x.how === 'tech' && bowInHand()) return t('dff.ca.melee', '{name} needs a melee weapon or bare hands.', { name: artName(x) });
  if (c.mp > 0 && !(x.how === 'cycle' && S.on[x.id]) && (me.magicka ?? 0) < c.mp) return NO.mp();
  if (x.how !== 'tech' && c.ft > 0 && (me.fatigue ?? 0) <= c.ft) return NO.ft();
  return null;
}
/** The three in their slots. */
export const artsOf = (/** @type {any} */ e) => { const c = mine(e); return c ? CLASS_ARTS[c] : null; };
function press(/** @type {any} */ x) {
  if ((x.how === 'toggle') && S.on[x.id]) { S.on[x.id] = false; S.ready[x.id] = S.t + x.cd; word(t('dff.ca.off', '{name} ends.', { name: artName(x) })); return true; }
  const no = refuses(x);
  if (no) { word(no); return false; }
  const free = x.how === 'cycle' && S.on[x.id];
  const said = DO[x.id]?.(x);
  if (typeof said === 'string') { word(said); return false; }
  const c = cost(x);
  if (!free) { if (c.mp) me.magicka = Math.max(0, (me.magicka ?? 0) - c.mp); if (c.ft) me.fatigue = Math.max(1, (me.fatigue ?? 0) - c.ft); }
  if (x.cd && x.how === 'act') S.ready[x.id] = S.t + x.cd;
  word(x.modes ? `${artName(x)}: ${modeName(S.mode[x.id])}` : artName(x));
  return true;
}
const forS = (/** @type {string} */ k, /** @type {number} */ s) => { S.until[k] = S.t + s; };
const cycle = (/** @type {number} */ s) => (/** @type {any} */ x) => { const i = S.on[x.id] ? (x.modes.indexOf(S.mode[x.id]) + 1) % x.modes.length : 0; S.mode[x.id] = x.modes[i]; S.on[x.id] = true; forS(x.id, s); fx('edge-line', feet(), { yaw: cam?.yaw ?? 0 }); };
/** What each press does; a line for an answer means it did nothing, and costs nothing. */
const DO = /** @type {Record<string, (x: any) => any>} */ ({
  'action-surge': () => { forS('surge', 4); S.spent = true; if (pw?.machine && Number.isFinite(pw.machine.cooldownUntil)) pw.machine.cooldownUntil = Math.min(pw.machine.cooldownUntil, pw.machine.now ?? pw.machine.cooldownUntil); for (const y of CLASS_ARTS.Warrior) if (y.id !== 'action-surge') S.ready[y.id] = 0; kitCutWaits([TECH + 'sunder-armor'], 999); tire(me, 0.15); fx('dragon-rise', feet(), { r: 2 }); },
  counterstance: () => { forS('counter', 3); fx('edge-line', feet(), { yaw: cam?.yaw ?? 0 }); },
  'holy-sword': () => {
    const at = feet(), y = cam?.yaw ?? 0, dir = [Math.sin(y), 0, Math.cos(y)];
    let len = 14; try { const h = wall?.raycast?.([at[0], at[1] + 1, at[2]], dir, 14); if (Number.isFinite(h)) len = Math.max(1, h); } catch { /* open ground */ }
    fx('tracer', [at[0] + dir[0], at[1] + 1.1, at[2] + dir[2]], { dir, len }); for (const d of [3, 7, 11]) if (d < len) after(d / 40, () => fx('edge-line', [at[0] + dir[0] * d, at[1], at[2] + dir[2] * d], { yaw: y }));
    for (const f of foesNear(at, 15)) { const vx = f.ai.feet[0] - at[0], vz = f.ai.feet[2] - at[2], along = vx * dir[0] + vz * dir[2], off = Math.abs(vx * dir[2] - vz * dir[0]); if (along > 0 && along <= len + 0.5 && off <= 1.6 && Math.abs(f.ai.feet[1] - at[1]) < 3) { strikeAt(f, Math.max(blowOf(1.2), might(me, 1.3))); if (chance(40)) hush(f); } } },
  'shield-wall': () => { const l = foesNear(feet(), 12); if (!l.length) return NO.none(); forS('wall', 10); fx('shock', feet(), { r: 6 }); taunt(l); },
  'enraged-throw': () => {
    const at = feet(), to = looked(16), near = foesNear(at, 2.6, to).find((f) => down(f.entity) && localFoe(f) && !bossLike(f.entity)) ?? null;
    if (!to) return NO.foe();
    const dir = groundDir(at, arr(to.ai.feet)), far = flat(at, to.ai.feet);
    if (near) { throwFoe(near, [dir[0], 0.18, dir[2]], 26); after(Math.min(0.6, far / 26), () => { strikeAt(near, blowOf(1)); if (!near.dead) knock(near, 2); }); } else fx('tracer', [at[0], at[1] + 1.4, at[2]], { dir: [dir[0], 0, dir[2]], len: far });
    after(Math.min(0.6, far / 26), () => { if (to.dead) return; strikeAt(to, blowOf(near ? 2.1 : 1.7)); if (!to.dead) knock(to, 2.8); }); },
  'undying-rage': () => { forS('rage', 10); fx('dragon-rise', feet(), { r: 3 }); after(10, () => { forS('worn', 6); tire(me, -0.25); word(t('dff.ca.worn', 'Your rage is spent. You are worn out.')); }); },
  earthshaker: () => { const at = feet(); fx('ground-crack', at, { r: 6 }); fx('shock', at, { r: 6 }); for (const f of foesNear(at, 6)) { const ice = held(f.entity); strikeAt(f, Math.max(blowOf(1), might(me, 0.9)) * (ice ? 3.5 : 1)); if (!f.dead) { staggerFoe(f, 1.7); throwFoe(f, [...groundDir(at, arr(f.ai.feet))].map((v, i) => (i === 1 ? 0.2 : v)), 9); } } },
  chakra: () => { healMine(me, Math.max(might(me, 1), me.maxHealth * 0.3)); tire(me, 0.35); for (const k of ['poison', 'paralyze']) try { cureAllOfKind(me, k); } catch { /* none to cure */ } fx('seal-burst', feet(), {}); },
  'twinned-spell': () => { S.twin = true; forS('twin', 12); },
  'spell-shatter': () => { const f = looked(22); if (!f) return NO.foe(); const ice = held(f.entity), n = might(me, 1.3); fx('ground-crack', arr(f.ai.feet), { r: 3 });
    if (ice && !bossLike(f.entity)) { strikeAt(f, Math.max(n * 6, (f.entity.health ?? 0) + 1)); word(t('dff.ca.shatter', 'Shattered!')); } else { strikeAt(f, n * (ice ? 5 : 1)); if (!f.dead) staggerFoe(f, 0.8); }
    for (const g of foesNear(arr(f.ai.feet), 3, f)) strikeAt(g, n * (ice ? 1.5 : 0.5)); },
  dualcast: () => { S.casts = 2; forS('dual', 10); },
  'mana-clash': () => { let n = 0; const at = feet(); for (const f of foesNear(at, 9)) { const m = Math.floor(Number(f.entity.magicka) || 0); if (!(m > 0)) continue; n++; f.entity.magicka = 0; strikeAt(f, bossLike(f.entity) ? Math.min(m, (f.entity.maxHealth ?? m) * 0.2) : Math.min(m, might(me, 3))); manaMine(me, m * 0.15); fx('seal-burst', arr(f.ai.feet), {}); } if (!n) return t('dff.ca.noMagic', 'No enemy near you has any Magicka.'); fx('shock', at, { r: 9 }); },
  'destructive-wrath': () => { if (!(S.drunk > 0)) return t('dff.ca.dry', 'Drink a spell with Arcane Siphon first.'); S.mode.wrath = String(siphonBoost(S.drunk, me)); S.drunk = 0; forS('wrath', 15); fx('dragon-rise', feet(), { r: 2 }); },
  'arcane-siphon': () => { forS('siphon', 5); fx('seal-burst', feet(), {}); },
  'force-field': () => { const list = scene.allies?.() ?? [], f = looked(18, [...list, ...(playerDoor()?.foes?.() ?? [])]); if (!f) return t('dff.ca.noOne', 'Look at a friend or an enemy first.');
    lay(f.entity, 'field', {}, 6); if (list.includes(f)) tell(f, { calm: true }, 6); else holdFoe(f, 6); fx('shock', arr(f.ai.feet), { r: 1.6 }); },
  reraise: () => { forS('reraise', 180); fx('dragon-rise', feet(), { r: 2 }); },
  'vitality-warden': () => { forS('vitality', 10.1); S.pulse = 0; },
  'shadow-step': () => {
    const f = looked(12.5); if (!f) return NO.foe();
    const spot = aimFor({ mech: 'swing', aim: 'foe', range: [0, 14], behind: 1.3 }, cam, wall, [f]);
    if (!spot?.ok || !spot.point || !motor?.spawn || motor.riding) return t('dff.ca.noRoom', 'There is no room behind it.');
    fx('vanish', feet(), {}); vanishAround(playerDoor()?.foes?.() ?? [], feet(), 14, 1.5);
    motor.spawn(spot.point[0], spot.point[1] + 0.05, spot.point[2]); door?.face?.(arr(f.ai.feet), spot.point);
    fx('vanish', arr(spot.point), {}); S.next = { mult: CRIT, until: S.t + 5 };
  },
  'mirror-image': () => { grantAfterimages(me, 3, 30); fx('vanish', feet(), {}); },
  spellblade: cycle(180), 'venom-coat': cycle(60),
  smite: () => { const h = S.lastHit; if (!h || S.t - h.at > 3 || h.foe.dead) return t('dff.ca.smite', 'Land a blow first, then set it off.'); element(h.foe, bladeOf() ?? 'fire', Math.max(blowOf(1.3), might(me, 1.5))); if (!h.foe.dead) fx('seal-burst', arr(h.foe.ai.feet), {}); S.lastHit = null; },
  'mark-of-death': () => { const f = looked(30); if (!f) return NO.foe(); lay(f.entity, 'mark', { take: 0.3, all: true }, 15); fx('daze-stars', arr(f.ai.feet), {}); },
  vanish: () => { const at = feet(); fx('smoke', at, { r: 3 }); vanishAround(playerDoor()?.foes?.() ?? [], at, 60, 5); S.next = { mult: CRIT, until: S.t + 7 }; },
  'cutting-words': () => { const f = looked(18) ?? foesNear(feet(), 8)[0]; if (!f) return NO.none(); lay(f.entity, 'words', { weak: 0.33, pierce: 25 }, 10); if (localFoe(f)) try { breakWindup(f.ai); } catch { /* it was winding nothing */ } staggerFoe(f, 0.5); fx('daze-stars', arr(f.ai.feet), {}); },
  'song-courage': (x) => { S.on[x.id] = true; fx('dragon-rise', feet(), { r: 3 }); },
  'shimmering-shield': (x) => { if ((me.magicka ?? 0) < shieldDrain(me) * 2) return NO.mp(); S.on[x.id] = true; fx('shock', feet(), { r: 1.6 }); },
  'mighty-guard': () => { forS('guard', 15); fx('shock', feet(), { r: 8 }); },
  'instant-snare': () => { S.snares.push({ at: feet(), until: S.t + 25, had: new Set(), show: 0 }); if (S.snares.length > 3) S.snares.shift(); },
  sabotage: () => { const f = looked(3.2, undefined, 0.8); if (!f) return NO.foe(); if (f.ai.detected !== false && !behind(f)) return t('dff.ca.seen', 'It sees you. Go round behind it, or unseen.'); lay(f.entity, 'sabotage', { take: 0.4, weak: 0.4 }, 60); fx('daze-stars', arr(f.ai.feet), {}); },
  'shadow-meld': (x) => { if (!dark()) return t('dff.ca.light', 'There is too much light here.'); S.on[x.id] = true; S.movedAt = S.t; },
});
const dark = () => { try { return !!scene.night?.() || !!scene.inside?.(); } catch { return false; } };
const taunt = (/** @type {any[]} */ l) => { for (const f of l) if (localFoe(f)) { f.ai.makeEnemyHostileToAttacker?.(me, feet()); f.ai.target = PLAYER_TARGET; } };

// ---- a strike the runner did
registerTechniqueUsedListener(CLASS_ARTS_KEY, (/** @type {any} */ { id, entity }) => {
  const x = id?.startsWith?.(TECH) ? artOf(id.slice(TECH.length))?.art : null;
  if (!x || !localPlayer(entity)) return;
  const c = cost(x); if (c.mp) entity.magicka = Math.max(0, (entity.magicka ?? 0) - c.mp);
  if (x.id === 'dragoon-dive') { S.diving = true; forS('dive', 3); } else if (x.id === 'duelists-flourish') forS('flourish', 3); else if (x.id === 'vaulting-strike') { forS('spring', 4); const f = looked(9), at = feet(); S.vault = f ? { f, dir: groundDir(at, arr(f.ai.feet)) } : null; }
});
registerTechniqueLandedListener(CLASS_ARTS_KEY, (/** @type {any} */ { blow, foe, damage }) => {
  const id = blow?.id?.startsWith?.(TECH) ? blow.id.slice(TECH.length) : null, e = foe?.entity;
  if (!id || !e || foe.dead || !me) return;
  if (!(damage > 0)) after(0, () => strikeAt(foe, handBlow(me, myWeapon(), CLASS_TECHNIQUES[blow.id].base * (CLASS_TECHNIQUES[blow.id].bf.shares?.[0] ?? 1))));   // these do not miss
  const L = /** @type {Record<string, () => void>} */ ({
    'sunder-armor': () => { const n = Math.min(3, (laidOn(e, 'sunder')?.n ?? 0) + 1); lay(e, 'sunder', { n, take: 0.12 * n }, 120); word(t('dff.ca.sundered', 'Armor broken: {n} of 3.', { n })); },
    'pinning-shot': () => { holdFoe(foe, bossLike(e) ? 2 : 5); fx('ground-crack', arr(foe.ai.feet), { r: 1 }); },
    'shattering-shot': () => { offShield(e); if (localFoe(foe)) try { breakWindup(foe.ai); } catch { /* nothing to stop */ } hush(foe, 1); staggerFoe(foe, 0.6); lay(e, 'shattered', { take: 0.3 }, 12); },
    'flurry-topple': () => { if (chance(bossLike(e) ? 25 : blow.bfBeat === 1 ? 75 : 30)) knock(foe, 2.6); },
    'flare-strike': () => { after(0, () => strikeAt(foe, might(me, 0.9))); fx('flare', arr(foe.ai.feet), {}); },
    'silence-blade': () => { hush(foe, 3); const m = Math.min(Number(e.magicka) || 0, 15 + 3 * level(me)); if (m > 0) { e.magicka -= m; manaMine(me, m); } },
    mug: () => { if (S.robbed.has(e)) return; S.robbed.add(e); const it = (e.items ?? []).find((/** @type {any} */ i) => i && isPotion(i) && !i.questItem); if (it && !foe.puppet && Array.isArray(me.items)) { e.items.splice(e.items.indexOf(it), 1); delete it.equipSlot; addItem(me.items, it); word(t('dff.ca.mugItem', 'You take a potion.')); } else { const g = 3 + Math.floor(_rand() * 6 * level(me)); addGoldPieces(me, g); word(t('dff.ca.mugGold', 'You take {n} gold.', { n: g })); } },
    'dirty-fighting': () => { staggerFoe(foe, bossLike(e) ? 1 : 2.5); lay(e, 'dirty', {}, 4); },
    'vaulting-strike': () => { staggerFoe(foe, bossLike(e) ? 0.8 : 1.9); fx('daze-stars', arr(foe.ai.feet), {}); },
    'dragoon-dive': () => { staggerFoe(foe, 0.9); },
    'duelists-flourish': () => { throwFoe(foe, [...groundDir(feet(), arr(foe.ai.feet))].map((v, i) => (i === 1 ? 0.15 : v)), 14); },
  });
  L[id]?.();
});
function offShield(/** @type {any} */ e) { try { const s = equipTableOf(e)?.[EQUIP_SLOTS.LeftHand]; if (!s || s.questItem || !isShieldTemplate(s.templateIndex)) return; unequipItem(e, s); const l = equipTableOf(e); if (l[EQUIP_SLOTS.LeftHand] === s) l[EQUIP_SLOTS.LeftHand] = null; delete s.equipSlot; computeEntityMods(e); } catch { /* its shield holds */ } }

// ---- my blows
const foeOnly = (/** @type {any} */ x) => !!x && !x.isPlayer;
registerWeaponBlowMod(CLASS_ARTS_KEY, (/** @type {any} */ weapon, /** @type {number} */ damage, /** @type {any} */ who, /** @type {any} */ x, /** @type {any} */ info) => {
  if (S.inside || !foeOnly(x) || !(damage > 0) || !mine(who)) return damage;
  const f = foeOf(x), melee = kitFamily(weapon ?? null) !== 'bow', unseen = info && typeof info.unaware === 'boolean' ? info.unaware : f?.ai?.detected === false;
  let k = 1;
  // one critical, however many reasons there are for it
  if ((S.next && S.t < S.next.until) || (has('assassinate', who) && unseen) || (melee && (laidOn(x, 'prone') || (has('coup-de-grace', who) && down(x)) || (laidOn(x, 'dirty') && f && behind(f))))) k = CRIT;
  if (melee && up('warmagic')) k *= 1.5;
  if (S.on['song-courage'] && has('song-courage', who)) k *= 1.15;
  return damage * k;
});
registerPlayerStrikeListener(CLASS_ARTS_KEY, (/** @type {any} */ who, /** @type {any} */ x, /** @type {number} */ damage, /** @type {any} */ weapon, /** @type {any} */ info) => {
  if (S.inside || !foeOnly(x) || !(damage > 0) || !mine(who)) return;
  const f = foeOf(x), opening = !fighting();
  S.fight = S.t; if (opening) S.spent = false;
  if (S.on['shadow-meld']) S.on['shadow-meld'] = false;
  if (S.next) S.next = null;
  if (kitFamily(weapon ?? null) !== 'bow') { if (up('warmagic')) S.until.warmagic = 0; if (f) S.lastHit = { foe: f, at: S.t }; }
  if (!f) return;
  if (has('assassinate', who) && (info?.unaware ?? f.ai?.detected === false)) tire(who, 0.12);
  if (has('dread-ambusher', who) && opening) { forS('ambush', 5); after(0.18, () => { strikeAt(f, damage); if (!f.dead) fx('edge-line', arr(f.ai.feet), { yaw: cam?.yaw ?? 0 }); }); word(artName(/** @type {any} */ (artOf('dread-ambusher')).art)); }
  if (has('spellblade', who) && bladeOf()) { const m = /** @type {string} */ (bladeOf()); after(0, () => { if (!f.dead) element(f, m, Math.max(2, damage * 0.3)); }); }
  if (has('venom-coat', who) && S.on['venom-coat']) venom(f);
});
function venom(/** @type {any} */ f) {
  const m = S.mode['venom-coat'];
  if (m === 'numbing') lay(f.entity, 'numb', { weak: 0.25 }, 6);
  else if (m === 'acid') lay(f.entity, 'acid', { take: Math.min(0.32, (laidOn(f.entity, 'acid')?.take ?? 0) + 0.08) }, 12);
  else if (m === 'leech') { if (Number.isFinite(f.entity.fatigue)) f.entity.fatigue = Math.max(0, f.entity.fatigue - 6 * FATIGUE_MULTIPLIER); tire(me, 0.02); lay(f.entity, 'leech', { weak: 0.1 }, 6); }
}
registerSwingPaceMod(CLASS_ARTS_KEY, (/** @type {any} */ ctx) => { if (!mine(ctx?.entity)) return 0; return (up('surge') || up('rage') ? 100 : 0) + (up('warmagic') ? 90 : 0) + (up('guard') ? 25 : 0) + (has('fast-hands', ctx.entity) ? 12 : 0) - (up('worn') ? 25 : 0); });
registerRunSpeedMod(CLASS_ARTS_KEY, () => (!me || !awake() ? 1 : (up('ambush') || up('spring') ? 1.3 : 1) * (up('guard') ? 1.2 : 1) * (up('wall') ? 0.72 : 1) * (up('worn') ? 0.8 : 1)));

// ---- harm on its way to anyone: what is laid on the striker and the struck
registerBlowTakenMod(CLASS_ARTS_KEY, (/** @type {any} */ from, /** @type {any} */ to, /** @type {any} */ _w, /** @type {any} */ info) => {
  if (!to || !me || !awake()) return 1;
  if (laidOn(to, 'field')) return 0.001;
  const spell = info?.kind === 'spell';
  let k = 1;
  const l = laid.get(to); if (l) for (const x of Object.values(l)) if (S.t < x.until && x.take && (!spell || x.all)) k += x.take;
  if (from && from !== to) k *= 1 - Math.min(0.7, sumOf(from, 'weak'));
  const ally = (/** @type {any} */ e) => e?.team === 'PlayerAlly';
  if (ally(from) && S.on['song-courage']) k *= 1.15;
  if (ally(to)) { if (spell && has('aura-protection')) k *= 0.8; if (up('guard')) k *= 0.7; }
  return Math.max(0.001, k);
});

// ---- harm at me
const near = (/** @type {any} */ who) => { const f = foeOf(who)?.ai?.feet; return !!f && flat(f, feet()) < 4; };
registerPlayerBlowEvasion(CLASS_ARTS_KEY, (/** @type {any} */ e) => {
  if (!mine(e)) return false;
  if (S.diving && up('dive')) return true;
  const p = pendingPlayerBlow(); if (!p) return false;
  if (up('flourish') && chance(45)) { word(t('dff.ca.dodged', 'You turn the blow aside.'), 3); return true; }
  if (has('shirahadori', e) && near(p.attacker)) { let a = 50, s = 50; try { a = liveStat(e, 'agility'); s = liveStat(e, 'speed'); } catch { /* a bare body */ } if (chance(catchChance(a, s))) { word(artName(/** @type {any} */ (artOf('shirahadori')).art), 3); return true; } }
  return false;
});
registerPlayerDamageMod(CLASS_ARTS_KEY, (/** @type {any} */ e, /** @type {number} */ dmg) => {
  if (!(dmg > 0) || !mine(e)) return dmg;
  const p = pendingPlayerBlow(), spell = !p && spellLanding();
  if (spell && up('siphon')) { S.drunk += dmg; manaMine(e, dmg); word(t('dff.ca.drunk', 'You drink the spell: {n} Magicka.', { n: Math.round(dmg) }), 1); return 0; }
  let k = 1;
  if (p && up('counter') && near(p.attacker)) { const f = foeOf(p.attacker); S.until.counter = Math.min(S.until.counter, S.t + 0.6); k *= 0.2; if (f) after(0.05, () => { strikeAt(f, blowOf(CRIT)); if (!f.dead) staggerFoe(f, 0.9); fx('edge-line', feet(), { yaw: cam?.yaw ?? 0 }); }); }
  if (p && up('wall')) k *= 0.5;
  if (S.on['shimmering-shield'] && has('shimmering-shield', e)) k *= 0.55;
  if ((p || spell) && up('guard')) k *= 0.67;
  if (p && has('uncanny-dodge', e) && rest('uncanny-dodge') <= 0) { S.ready['uncanny-dodge'] = S.t + 12; k *= 0.5; const f = foeOf(p.attacker), d = f ? groundDir(arr(f.ai.feet), feet()) : [0, 0, 0]; if (f && motor?.grounded) motor.techniqueLaunch?.(d, 5, 2.2); word(artName(/** @type {any} */ (artOf('uncanny-dodge')).art), 1); }
  return dmg * k;
});
registerPlayerStruckListener(CLASS_ARTS_KEY, (/** @type {any} */ _f, /** @type {any} */ e, /** @type {number} */ n) => { if (n > 0 && localPlayer(e)) { if (!fighting()) S.spent = false; S.fight = S.t; } });
registerPlayerDeathSave(CLASS_ARTS_KEY, (/** @type {any} */ e) => {
  if (!mine(e)) return false;
  if (up('rage')) return true;
  if (!up('reraise')) return false;
  S.until.reraise = 0; S.rise = true; word(t('dff.ca.rise', 'Reraise: you stand up again.')); return true;
});
registerBlockParryListener(CLASS_ARTS_KEY, () => {
  if (!me || !has('arcane-riposte') || rest('arcane-riposte') > 0) return;
  S.ready['arcane-riposte'] = S.t + 1.5;
  after(0, () => { const at = feet(), m = bladeOf(); fx('shock', at, { r: 4 }); for (const f of foesNear(at, 4)) { if (m) element(f, m, might(me, 0.7)); else strikeAt(f, might(me, 0.7)); if (!f.dead) staggerFoe(f, 1.1); } });
});

// ---- my spells
registerSpellPowerMod(CLASS_ARTS_KEY, (/** @type {any} */ who) => (up('wrath') && mine(who) ? Number(S.mode.wrath) || 0 : 0));
registerSpellPierceMod(CLASS_ARTS_KEY, (/** @type {any} */ who, /** @type {any} */ x) => (mine(who) ? sumOf(x, 'pierce') : 0));
registerCastSpeedMod(CLASS_ARTS_KEY, (/** @type {any} */ who) => (S.casts > 0 && up('dual') && mine(who) ? 250 : 0));
registerSpellCostMod(CLASS_ARTS_KEY, (/** @type {any} */ who, /** @type {number} */ sp) => (S.casts === 1 && up('dual') && mine(who) ? sp * 0.5 : sp));
registerPlayerCastListener(CLASS_ARTS_KEY, (/** @type {any} */ who, /** @type {any} */ spell, /** @type {number} */ paid) => {
  if (!mine(who)) return;
  if (has('war-magic', who) && paid > 0) forS('warmagic', 3);
  if (S.casts > 0 && up('dual') && paid > 0) S.casts -= 1;
});
registerSpellLandedListener(CLASS_ARTS_KEY, (/** @type {any} */ { caster, target, foe, spell, self, reflected = false, took = 0, cast = null }) => {
  if (!mine(caster) || self || reflected || !foe || !cast) return;
  S.fight = S.t;
  if (took > 0 && up('wrath')) S.until.wrath = Math.min(S.until.wrath, S.t + 0.35);
  if (!S.twin || !up('twin') || S.seen.has(cast) || (spell?.rangeType !== 1 && spell?.rangeType !== 2)) return;
  S.seen.add(cast);
  const at = arr(foe.ai.feet), g = foesNear(at, 12, foe).sort((a, b) => flat(a.ai.feet, at) - flat(b.ai.feet, at))[0], c = Number(cast.cost) || 0;
  if (!g || (caster.magicka ?? 0) < c) return;
  S.twin = false; caster.magicka -= c; fx('seal-burst', arr(g.ai.feet), {});
  try { playerDoor()?.castOnFoe?.(g.entity, spell); } catch { /* it held off */ }
});

// ---- what stands on the character
registerEntityFold(CLASS_ARTS_KEY, (/** @type {any} */ e) => {
  const c = localPlayer(e) && awake() ? classFor(e) : null;
  if (c !== 'Knight' && c !== 'Thief') return null;
  const m = /** @type {any} */ (newMods());
  if (c === 'Knight') for (const k of ['fire', 'frost', 'shock', 'magic', 'poison', 'disease']) m.resist[k] = 10 + Math.floor(level(e) / 3);
  else m.skills[13] = 10 + Math.floor(level(e) / 2);
  return m;
});

/** One frame, from the weapon rig, ahead of the runner: the clock, the presses, and what lasts. Answers the keys the runner is to see. */
export function stepClassArts(/** @type {any} */ o) {
  const keys = o.held ?? [];
  me = localPlayer(o.entity) ? o.entity : null; pw = o.pw ?? null; cam = o.cam ?? cam; motor = o.motor ?? null; door = o.door ?? null; wall = o.collider ?? null;
  const c = me ? mine(me) : null;
  const loads = restoresSoFar();
  if (c !== S.cls || loads !== _loads) { S = fresh(); S.cls = c; laid = new WeakMap(); if (_loads !== loads && me && _loads != null) _cls = { career: null, name: '', as: null }; _loads = loads; if (me) computeEntityMods(me); }   // another class, or a load: nothing of the moment before it goes on
  setHandsShare(c === 'Thief' ? 0.5 : 1);
  if (!c) return classArtsOn() && me ? keys.map((/** @type {any} */ h, /** @type {number} */ i) => (i < 4 ? false : h)) : keys;
  const arts = CLASS_ARTS[c], dt = o.blocked ? 0 : Math.max(0, Math.min(0.25, Number(o.dt) || 0));
  S.t += dt;
  const out = keys.slice();
  out[3] = false;
  for (let i = 0; i < 3; i++) {
    const x = arts[i], h = !!keys[i] && !o.blocked;
    if (h && !S.prev[i]) S.held[i] = 0; else if (h) S.held[i] += dt;
    if (x.how !== 'tech') { out[i] = false; if (h && !S.prev[i] && !o.paralyzed) press(x); }
    S.prev[i] = h;
  }
  if (dt > 0) last(dt, o);
  return out;
}
/** What lasts, a frame on. */
function last(/** @type {number} */ dt, /** @type {any} */ o) {
  const at = feet();
  if (S.later.length) { const due = S.later.filter((q) => q.at <= S.t); if (due.length) { S.later = S.later.filter((q) => q.at > S.t); for (const q of due) try { q.run(); } catch (e) { console.warn('[class]', e); } } }
  if (S.rise) { S.rise = false; me.health = Math.max(me.health, Math.round((me.maxHealth ?? 2) * 0.5)); fx('dragon-rise', at, { r: 4 }); for (const f of foesNear(at, 4)) staggerFoe(f, 1); }
  if (S.diving && (!up('dive') || (motor?.grounded && S.until.dive - S.t < 2.8))) S.diving = false;
  if (S.vault) { const v = S.vault, b = v.f.ai.feet; if ((at[0] - b[0]) * v.dir[0] + (at[2] - b[2]) * v.dir[2] > 0.4) { S.vault = null; door?.face?.(arr(b), at); } else if (!up('spring')) S.vault = null; }   // over it: turned on it in the air
  if (S.feet && flat(S.feet, at) > 0.02) S.movedAt = S.t;
  S.feet = at;
  for (const k of ['spellblade', 'venom-coat']) if (S.on[k] && !up(k)) { S.on[k] = false; word(t('dff.ca.off', '{name} ends.', { name: artName(/** @type {any} */ (artOf(k)).art) })); }
  if (S.on['shimmering-shield']) { S.owed += shieldDrain(me) * dt; const n = Math.floor(S.owed); if (n > 0) { S.owed -= n; me.magicka = Math.max(0, (me.magicka ?? 0) - n); if (!(me.magicka > 0)) { S.on['shimmering-shield'] = false; word(t('dff.ca.spent', 'Your Magicka is spent: the shield falls.')); } } }
  if (S.on['shadow-meld'] && S.t - S.movedAt < 0.05 && (S.until.meld ?? 0) > 0) { S.on['shadow-meld'] = false; S.until.meld = 0; word(t('dff.ca.seenAgain', 'You move, and can be seen again.')); }
  for (const b of S.bleeds) while (S.t >= b.next && b.left > 0 && !b.f.dead) { b.next += 1; b.left -= 1; strikeAt(b.f, b.each); }
  if (S.bleeds.length) S.bleeds = S.bleeds.filter((b) => b.left > 0 && !b.f.dead);
  for (const z of S.snares) {
    if (S.t >= z.show) { z.show = S.t + 2; fx('daze-stars', [z.at[0], z.at[1] + 0.05, z.at[2]], { r: 1.5 }); }
    for (const f of foesNear(z.at, 2.2)) if (!z.had.has(f)) { z.had.add(f); holdFoe(f, bossLike(f.entity) ? 1.2 : 3.5); bleed(f, might(me, 1.4), 6); fx('blood-fountain', arr(f.ai.feet), {}); }
  }
  if (S.snares.length) S.snares = S.snares.filter((z) => S.t < z.until && z.had.size < 4);
  if (S.t - S.tick < 0.4) return;
  const gap = Math.min(1, S.t - S.tick); S.tick = S.t;
  if (up('wall')) taunt(foesNear(at, 12));
  if (S.on['song-courage']) tire(me, 0.012 * gap);
  if (S.on['shadow-meld'] && S.t - S.movedAt > 0.9) { if (!dark()) { S.on['shadow-meld'] = false; S.until.meld = 0; } else { vanishAround(playerDoor()?.foes?.() ?? [], at, 60, 0.9); if (!S.until.meld) word(t('dff.ca.melded', 'You are one with the dark.')); S.until.meld = Infinity; } }
  if (up('vitality') && S.t >= S.pulse) { S.pulse = S.t + 2; healMine(me, Math.max(3, me.maxHealth * 0.06 + level(me) * 0.4)); for (const f of friends()) { mend(f.entity, Math.max(4, (f.entity.maxHealth ?? 40) * 0.08)); fx('seal-burst', arr(f.ai.feet), {}); } fx('seal-burst', at, {}); }
}

/** The runner's hand for a strike of mine; null for one that is not ready to go. */
function handFor(/** @type {number} */ slot, /** @type {any} */ e, /** @type {any} */ w) {
  const x = artsOf(e)?.[slot - 1]; if (!x || x.how !== 'tech') return null;
  me = e; pw = w ?? pw;
  if (refuses(x)) return null;
  const id = TECH + x.id; let tech = CLASS_TECHNIQUES[id];
  if (x.id === 'focus-aim') tech = { ...tech, base: tech.base * aimMult(S.held[slot - 1]) };
  return { id, value: 0, tech, item: w?.restingWeapon ?? w?.weapon ?? null, known: true, signature: 'bunnyfall' };
}
const refusal = (/** @type {number} */ slot, /** @type {any} */ e, /** @type {any} */ w) => { const x = artsOf(e)?.[slot - 1]; me = e; pw = w ?? pw; return (x && refuses(x)) || t('dff.ca.empty', 'Your class has no ability there.'); };
/** The three as the wheel and the Abilities tab show them. */
function listFor(/** @type {any} */ e, /** @type {(id: string) => number} */ wait) {
  const l = artsOf(e); if (!l) return null;
  return l.map((x, i) => {
    const on = !!S.on[x.id] || up(LASTING[x.id] ?? '-'), id = x.how === 'tech' ? TECH + x.id : x.id;
    return { slot: i + 1, id, name: artName(x), rank: 0, learned: true, description: artText(x), passive: x.how === 'passive', on, mode: x.modes && S.on[x.id] ? modeName(S.mode[x.id]) : null,
      wait: Math.ceil(x.how === 'tech' ? wait(id) : x.id === 'action-surge' && S.spent && fighting() ? Math.max(1, rest(x.id)) : rest(x.id)), cooldown: x.how === 'passive' ? 0 : x.cd, fatigue: x.ft ?? 0, magicka: x.mp ?? 0, bow: !!x.bow, lack: x.how !== 'tech' || x.bow === undefined && !bowInHand() || !!x.bow && bowInHand() ? null : x.bow ? t('dff.ca.lackBow', 'needs a bow') : t('dff.ca.lackMelee', 'not with a bow'), skills: '', beats: 1 };
  });
}
const LASTING = /** @type {Record<string, string>} */ ({ 'action-surge': 'surge', counterstance: 'counter', 'shield-wall': 'wall', 'undying-rage': 'rage', 'twinned-spell': 'twin', dualcast: 'dual', 'destructive-wrath': 'wrath', 'arcane-siphon': 'siphon', reraise: 'reraise', 'vitality-warden': 'vitality', 'mighty-guard': 'guard' });
bindClassAbilities({
  on: (/** @type {any} */ e) => !!artsOf(e), hand: handFor, refusal, list: listFor,
  about: (/** @type {any} */ e) => { const c = mine(e); return c ? { cls: className(c), key: c, own: isOwnClass(e.career), all: isOwnClass(e.career) ? CLASS_NAMES_18.map((k) => ({ key: k, name: className(k) })) : [] } : null; },
  ids: CLASS_TECH_IDS,
});
/** A character of a class of its own: which of the eighteen it takes its abilities from. */
export function pickClass(/** @type {string} */ c) {
  if (!me || !isOwnClass(me.career) || !CLASS_ARTS[c]) return false;
  try { appStorage()?.setItem(`${PICK}.${me.name ?? ''}`, c); } catch { /* for this sitting only */ }
  _cls = { career: me.career, name: me.name, as: c };
  return true;
}
if (typeof globalThis !== 'undefined') /** @type {any} */ (globalThis).__dffClassPick = pickClass;
export function resetClassArts() { S = fresh(); laid = new WeakMap(); }
export function _testClassArts(/** @type {{ rand?: () => number, me?: any, pw?: any, cam?: any }} */ o = {}) { resetClassArts(); _cls = { career: null, name: '', as: null }; _rand = o.rand ?? Math.random; me = o.me ?? null; pw = o.pw ?? null; cam = o.cam ?? null; S.cls = me ? classFor(me) : null; return { S: () => S, lay, laidOn, DO, left: () => afterimagesLeft(me) }; }
