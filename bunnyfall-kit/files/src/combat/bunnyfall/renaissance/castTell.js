// @ts-check
// dff-bunnyfall kit (BF-REN1): Bunnyfall 0.2.239's ENEMY SPELL WIND-UPS (Killbow/bunnyfall src/ai/castTell.js +
// tactics.js beginCastTell / castTurn + characters/enemyCasting.js, AGPL-3.0). With Enhanced AI on, an enemy's decision
// to cast a missile or touch spell starts a short wind-up drawn on the ground as a line from the caster to its target
// (Daggerfall Forever's aimed-shot lane, marked `bfCast`, so the telegraph renderer and co-op peers draw it as they
// draw an aimed shot). The spell is cast when the wind-up lands. A stagger, a knockback or a lost target breaks the
// wind-up: nothing is cast and no magicka spent. A touch spell whose target stepped out of reach misses. A spell on the
// caster itself casts at once. Off with the Controls switch "Bunnyfall spell wind-ups".
import { getPref } from '../../../systems/uiPrefs.js';
import { makeBlow, fitBlowToGround, setLiveBlow, BLOW_COLOR } from '../../../ai/foeBlows.js';
import { windupSeconds } from '../../../ai/tells.js';
import { tacticsSwitchOn, targetKey } from '../../../ai/tactics.js';
import { tacticsNow } from '../../../ai/tacticsClock.js';

export const CAST_TELL = Object.freeze({ windup: 0.8, touch: 0.5, halfW: 0.3 });
export const castTellOn = () => getPref('bfSpellTells') !== false;

/** Whether a spell winds up first: anything but a spell on the caster itself (rangeType 0). */
export const castTells = (/** @type {any} */ spell) => !!spell && spell.rangeType !== 0;
/** The wind-up's length: a touch spell is quicker; young and elite foes scale as their blows do. */
export const castWindup = (/** @type {boolean} */ touch, /** @type {any} */ ent) => windupSeconds(touch ? CAST_TELL.touch : CAST_TELL.windup, ent, { roll: null });

/** Begins the wind-up for a cast decision, or null when the spell goes at once (classic AI, a puppet, a foe busy). */
export function startCastTell(/** @type {any} */ ai, /** @type {{ spell: any, touch: boolean }} */ decision, /** @type {number[]} */ targetFeet) {
  if (!castTellOn() || !castTells(decision?.spell) || !ai?.feet || !targetFeet) return null;
  const s = ai._tac;
  if (!s || s.puppet || !tacticsSwitchOn() || !['wait', 'engage', 'recover'].includes(s.state)) return null;
  const now = tacticsNow();
  const dx = targetFeet[0] - ai.feet[0], dz = targetFeet[2] - ai.feet[2];
  const b = /** @type {any} */ (makeBlow('aimed', ai.feet, Math.atan2(dx, dz), now, BLOW_COLOR, 'poise', castWindup(decision.touch, ai.vitals?.())));
  b.bfCast = true; b.chain = 0; b.trackedAt = now; b.ahead = Math.hypot(dx, dz); b.halfW = CAST_TELL.halfW;
  b.n = ai._blowN = ((ai._blowN ?? 0) + 1) & 255;
  b.key = targetKey(ai);
  fitBlowToGround(b, ai.collider);
  s.blow = b; s.state = 'windup';
  setLiveBlow(ai, b);
  ai._blowHold = false; ai._blowWind = false;
  return b;
}

/** The held decision's fate: 'cast' once its wind-up landed, 'drop' when it broke (or a touch target stepped out of
 *  reach), 'hold' while it winds up. */
export function castTellState(/** @type {any} */ ai, /** @type {{ blow: any, touch: boolean }} */ held, /** @type {number} */ reach) {
  if (held.blow.castAt != null) return !held.touch || ai._dist <= reach ? 'cast' : 'drop';
  return ai._tac?.blow === held.blow ? 'hold' : 'drop';
}
