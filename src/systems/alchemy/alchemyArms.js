// @ts-check
// ALCHEMY ARMS (Daggerfall Ultimate): what a mix becomes when it is bottled to be thrown - a THROWING FLASK, whose fire, frost, spark or
// gas stays on the ground for a while, or a BOMB, which needs a reagent that bursts. Rules and numbers alone: scenes/alchemyBurst.js
// does the bursting, alchemyEngine.js the drinking and the blade poisons.
import { getPref } from '../uiPrefs.js';
import { ownWorld } from '../online/ownWorld.js';
import { t } from '../textManager.js';
import { perkAlchemy } from '../perks/perkRegistry.js';
import { ingredientEffectsOf } from './alchemyIngredients.js';
import { discoverEffect, isEffectKnown } from './alchemyStore.js';
import { formName, elementName, isArms, armsLines } from './armsWords.js';
import { alchemyEffectById } from './alchemyEffects.js';
import { resolveActiveApparatus } from './alchemyApparatus.js';
import { alchemyBottleArt } from './alchemyArt.js';
import { computeAlchemyPotentChance, evaluateSkyrimMix, getAlchemySkillContext, resolveSkyrimMix } from './alchemyEngine.js';

/** On in your own game and in private co-op; the public servers keep the game's own numbers. */
export const armsOn = () => getPref('alchemyArms') !== false && ownWorld();

export { formName, elementName, isArms, armsLines };
/** How a mix may be bottled. */
export const FORMS = Object.freeze(['bottle', 'flask', 'bomb']);
/** `el` the game's element number, `archive` its burst's picture, `sign` the property that gives it away in a reagent. */
export const ELEMENTS = /** @type {Record<string, { el: number, archive: number, sign: string, tint: string }>} */ (Object.freeze({
  fire: Object.freeze({ el: 0, archive: 375, sign: 'resistFire', tint: 'resistFire' }),
  frost: Object.freeze({ el: 1, archive: 376, sign: 'resistFrost', tint: 'resistFrost' }),
  shock: Object.freeze({ el: 3, archive: 378, sign: 'resistShock', tint: 'resistShock' }),
  poison: Object.freeze({ el: 2, archive: 377, sign: 'lingeringPoison', tint: 'poison' }),
  force: Object.freeze({ el: 4, archive: 379, sign: '', tint: 'gold' }),
}));
/** Reagents that burst, and how hard: resin, mercury, sulphur, lich dust, ectoplasm, ichor, scales, a daedra's heart. */
export const VOLATILE = /** @type {Record<number, number>} */ (Object.freeze({ 14: 0.8, 65: 0.9, 69: 1, 39: 1, 45: 1.05, 64: 1.1, 35: 1.15, 46: 1.2, 53: 1.25 }));
/** Metals and hard things that fly as splinters. */
export const SPLINTERS = Object.freeze([66, 67, 68, 70, 71, 72, 73, 74, 75, 56, 57, 58, 34]);
export const FLASK = Object.freeze({ dmg: 26, r: 2.8, pool: 6, share: 0.2, value: 40 });
export const BOMB = Object.freeze({ dmg: 46, r: 4.5, pool: 4, share: 0.12, value: 90 });
/** How much of a bomb's blow is the blast itself (armour counts), the rest being its element. */
export const BLAST_SHARE = 0.6;
/** What of a burst of their own hurts the thrower who stands in it. */
export const SELF_SHARE = 0.35;
export const MOST_R = 9;

export const volatileOf = (/** @type {number} */ id) => VOLATILE[id] ?? 0;

/** The element a mix burns with: the one most of its reagents carry. `known`: by what the player knows alone ('' where they cannot tell). */
export function elementOf(/** @type {number[]} */ ids, { known = false } = {}) {
  let best = '', most = 0;
  for (const [name, x] of Object.entries(ELEMENTS)) {
    if (!x.sign) continue;
    const n = ids.filter((id) => { const at = (ingredientEffectsOf(id) ?? []).indexOf(x.sign); return at >= 0 && (!known || isEffectKnown(id, at)); }).length;
    if (n > most) { best = name; most = n; }
  }
  return best;
}
/** Whether every property that could decide the element is known. */
const sure = (/** @type {number[]} */ ids) => ids.every((id) => (ingredientEffectsOf(id) ?? []).every((x, i) => isEffectKnown(id, i) || !Object.values(ELEMENTS).some((e) => e.sign === x)));

const NAMES = /** @type {Record<string, () => string>} */ ({
  'flask.fire': () => t('alch.arms.fFire', 'Fire Flask'), 'flask.frost': () => t('alch.arms.fFrost', 'Frost Flask'), 'flask.shock': () => t('alch.arms.fShock', 'Spark Flask'), 'flask.poison': () => t('alch.arms.fPoison', 'Gas Flask'),
  'bomb.fire': () => t('alch.arms.bFire', 'Fire Bomb'), 'bomb.frost': () => t('alch.arms.bFrost', 'Frost Bomb'), 'bomb.shock': () => t('alch.arms.bShock', 'Spark Bomb'), 'bomb.poison': () => t('alch.arms.bPoison', 'Gas Bomb'), 'bomb.force': () => t('alch.arms.bForce', 'Blast Bomb') });
/**
 * What these reagents make as a flask or a bomb. Answers as evaluateSkyrimMix does: 'mixed', or 'failed' with why
 * ('needTwo', 'tooMany', 'duplicate', 'noElement', 'noVolatile').
 * @param {number[]} ids @param {'flask'|'bomb'} form
 * @param {{ playerEntity?: any, atStation?: boolean, onlyKnown?: boolean, apparatusOverrides?: any, potent?: number }} [o]
 */
export function evaluateArms(ids, form, { playerEntity = null, atStation = false, onlyKnown = false, apparatusOverrides = null, potent = 0 } = {}) {
  const raw = (ids ?? []).filter(Number.isInteger), list = [...new Set(raw)];
  if (!raw.length) return { kind: 'empty' };
  if (list.length < 2) return { kind: 'failed', reason: list.length < raw.length ? 'duplicate' : 'needTwo' };
  if (list.length > 3) return { kind: 'failed', reason: 'tooMany' };
  const ctx = getAlchemySkillContext(playerEntity), tools = resolveActiveApparatus(playerEntity, { atStation, overrides: apparatusOverrides });
  const mix = /** @type {any} */ (evaluateSkyrimMix(list, { playerEntity, atStation, onlyKnown, apparatusOverrides, potentPctOverride: potent }));
  const effects = mix.kind === 'mixed' ? mix.effects.filter((/** @type {any} */ e) => alchemyEffectById(e.id)?.polarity === 'negative').slice(0, 3) : [];
  const burst = Math.max(0, ...list.map(volatileOf));
  if (form === 'bomb' && !burst) return { kind: 'failed', reason: 'noVolatile' };
  let el = elementOf(list, { known: onlyKnown });
  if (!el && effects.length) el = 'poison';
  if (!el && form === 'bomb') el = 'force';
  if (!el) return { kind: 'failed', reason: 'noElement' };
  const base = form === 'bomb' ? BOMB : FLASK, shards = form === 'bomb' ? list.filter((id) => SPLINTERS.includes(id)).length : 0;
  const perk = (/** @type {string} */ k) => perkAlchemy(playerEntity, k) / 100, toolK = 1 + perk('tools');
  const power = (0.6 + 0.4 * ctx.skillPower) * (1 + ((tools.mortar?.powerBonus ?? 0) + (tools.calcinator?.allBonus ?? 0)) * toolK) * (1 + perk('brew') + perk(form)) * (1 + potent / 100);
  const dmg = Math.max(1, Math.round(base.dmg * power * (form === 'bomb' ? burst * (1 + 0.15 * shards) : 1)));
  const r = Math.min(MOST_R, Math.round(base.r * (1 + perk('blast')) * 10) / 10);
  const pool = el === 'force' || (form === 'bomb' && el !== 'fire' && el !== 'poison') ? 0 : Math.round(base.pool * (1 + perk('linger')) * (1 + (tools.alembic?.poisonDurBonus ?? 0) * toolK));
  const count = (form === 'bomb' ? 1 + (ctx.rank >= 50 ? 1 : 0) : 2 + (ctx.rank >= 75 ? 1 : 0)) + perkAlchemy(playerEntity, 'extra');
  const potentOdds = Math.min(100, computeAlchemyPotentChance(ctx, { atStation, apparatus: tools }));
  const name = `${potent > 0 ? `${t('alch.potent', 'Potent')} ` : ''}${NAMES[`${form}.${el}`]()}`;
  const sig = `${form === 'bomb' ? 'b' : 'f'}:${el}:${dmg}:${r}:${pool}${effects.map((/** @type {any} */ e) => `|${e.id}:${e.mag}:${e.dur}${Number.isInteger(e.chance) ? `:c${e.chance}` : ''}`).join('')}`;
  return {
    kind: 'mixed', form, el, sure: !onlyKnown || sure(list), dmg, r, pool, shards, burst, bottleKind: 'poison', name, sig, effects, durationS: 0, potent, potentOdds, count,
    value: Math.round(base.value * (1 + Math.min(100, ctx.rank) * 0.0055) * (1 + potent / 100) + effects.length * 12),
    reagentSaveChance: Math.min(60, ctx.reagentSaveChance), art: alchemyBottleArt(/** @type {any} */ (ELEMENTS[el].tint)), ctx, apparatus: tools };
}

/** Mix it: the same roll for a potent one, the same learning and the same saving of a reagent as any other mix. */
export function resolveArms(/** @type {number[]} */ ids, /** @type {'flask'|'bomb'} */ form, /** @type {any} */ o = {}) {
  const rolls = o.rolls ?? Math.random, pre = /** @type {any} */ (evaluateArms(ids, form, { ...o, onlyKnown: false }));
  if (pre.kind !== 'mixed') return pre;
  const potent = pre.potentOdds > 0 && rolls() * 100 < pre.potentOdds ? (pre.ctx.rank >= 100 || pre.ctx.masterAlchemist ? 40 : 25) : 0;
  const out = potent ? /** @type {any} */ (evaluateArms(ids, form, { ...o, onlyKnown: false, potent })) : pre;
  // what the reagents share is learned here too, and so is what makes them burn
  const mix = /** @type {any} */ (resolveSkyrimMix(ids, { playerEntity: o.playerEntity, atStation: o.atStation, apparatusOverrides: o.apparatusOverrides, rolls: () => 0.999 }));
  let learned = mix.newlyDiscovered ?? 0;
  const sign = ELEMENTS[out.el]?.sign;
  if (sign) for (const id of new Set(ids)) { const at = (ingredientEffectsOf(id) ?? []).indexOf(/** @type {any} */ (sign)); if (at >= 0 && !isEffectKnown(id, at)) { discoverEffect(id, at); learned += 1; } }
  const saved = out.reagentSaveChance > 0 && rolls() * 100 < out.reagentSaveChance ? Math.min(ids.length - 1, Math.floor(rolls() * ids.length)) : -1;
  return { ...out, savedIndex: saved, newlyDiscovered: learned };
}

/** What of a burst is left at `d` metres from its middle: whole within a third of it, two fifths at its rim, nothing past it. */
export function falloff(/** @type {number} */ d, /** @type {number} */ r) {
  if (!(r > 0) || d > r + 0.5) return 0;
  const k = Math.max(0, Math.min(1, (d / r - 1 / 3) / (2 / 3)));
  return 1 - 0.6 * k;
}
/** Why it could not be made, for the window. */
export const armsWhy = (/** @type {string} */ reason) => (reason === 'noVolatile' ? t('alch.arms.noVolatile', 'A bomb needs a reagent that bursts: pine branch, mercury, sulphur, ectoplasm, lich dust, ichor, dragon scales or a daedra\'s heart.')
  : reason === 'noElement' ? t('alch.arms.noElement', 'Nothing here burns, freezes, sparks or poisons. A reagent that resists fire, frost or shock carries it.') : t('alch.ui.previewEmpty', 'Add 2 or 3 different reagents to brew.'));
