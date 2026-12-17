// @ts-check
// dff-bunnyfall kit (BF-REN1): Bunnyfall 0.2.239's full-draw cue (Killbow/bunnyfall src/combat/bowDraw.js
// createFullDrawCue, AGPL-3.0). A drawn bow tells when it reaches full power: the string creaks (the bow's equip sound,
// quiet and a little high) and the crosshair flashes. Full power here is Daggerfall Forever's own: Roleplay Realism's
// archery scales a shot drawn under 800 ms down (systems/roleplayRealism/rrRealism.js).
import { getPref } from '../../../systems/uiPrefs.js';
import { flashCrosshair } from './bfReticle.js';
import { CLASSIC_UPDATE_INTERVAL } from '../../../characters/weaponStates.js';
import { bowHoldDrain } from '../dodgeCost.js';   // KIT110

export const FULL_DRAW_MS = 800;
export const fullDrawCueOn = () => getPref('bfFullDrawCue') !== false;

/** True once, on the frame a draw reaches `full` ms; a draw first seen already full is not marked. */
export function createFullDrawCue(full = FULL_DRAW_MS) {
  let was = Infinity;
  return (/** @type {number} */ ms) => { const due = was < full && ms >= full; was = ms; return due; };
}

const _cue = createFullDrawCue();
/** Every frame from the weapon rig: the held draw of a drawn bow (BowDrawback on), else none. */
export function stepFullDraw(/** @type {any} */ pw, /** @type {any} */ audio) {
  const m = pw?.machine;
  bowHoldDrain(!!(m?.isBow && pw?._bowHeld));   // KIT110: a held draw drains 1 point a second
  const ms = m?.isBow && pw._bowHeld && m.state === 'StrikeUp' ? Math.trunc((m.ticks ?? 0) * (m.tick ?? CLASSIC_UPDATE_INTERVAL) * 1000) : 0;
  if (!_cue(ms) || !fullDrawCueOn()) return false;
  try { audio?.playOneShot?.(416, 0.6, 1.15); } catch { /* the flash still tells */ }   // SoundClips.EquipBow
  flashCrosshair();
  return true;
}
