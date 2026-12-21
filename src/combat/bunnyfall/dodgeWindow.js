// @ts-check
// Bunnyfall 0.2.245-0.247 (Killbow/bunnyfall src/combat/dodgeWindow.js):
// Invulnerability frames for the player's dodge dash, scaling with the dodge's distance
// (0.13 s per metre, capped at 0.35 s). Registered on playerEntity's blow-evasion hook
// so incoming enemy melee blows inside the window deal zero damage and report "Dodged!".
// Cooldown and stamina cost remain governed by DFF's existing dodgeCost.js.
import { registerPlayerBlowEvasion } from '../../characters/playerEntity.js';
import { localPlayer } from './kits/kitCore.js';
import { playerDoor } from '../../systems/playerDoor.js';
import { t } from '../../systems/textManager.js';
import { getPref } from '../../systems/uiPrefs.js';
import { restoresSoFar } from '../../systems/save/save.js';

export const DODGE_WINDOW = Object.freeze({
  iframeSPerM: 0.13,
  iframeMaxS: 0.35,
});

const nowS = () => (globalThis.performance?.now?.() ?? Date.now()) / 1000;

/** @returns {{ at: number, until: number, evaded: number }} */
const fresh = () => ({ at: -Infinity, until: -Infinity, evaded: 0 });
let S = fresh();
let _restores = restoresSoFar();

function syncLoad() {
  const cur = restoresSoFar();
  if (cur !== _restores) {
    _restores = cur;
    S = fresh();
  }
}

export const dodgeWindowState = () => {
  syncLoad();
  return S;
};

export function resetDodgeWindow() {
  _restores = restoresSoFar();
  S = fresh();
}

/** Live runtime toggle for dodge invulnerability frames. */
export const dodgeIframesOn = () => getPref('bfDodgeIframes') !== false;

/**
 * Seconds of invulnerability for a dodge of `distance` metres.
 * @param {number} distance
 */
export function dodgeIframes(distance) {
  const d = Number.isFinite(distance) && distance > 0 ? distance : 0;
  return Math.min(DODGE_WINDOW.iframeMaxS, d * DODGE_WINDOW.iframeSPerM);
}

/**
 * Open the invulnerability window when a dodge begins.
 * @param {number} distance
 * @param {number} [now]
 */
export function noteDodge(distance, now = nowS()) {
  syncLoad();
  const dur = dodgeIframesOn() ? dodgeIframes(distance) : 0;
  S.at = now;
  S.until = dur > 0 ? now + dur : -Infinity;
  return S;
}

/**
 * Player blow-evasion hook: returns true when a foe blow arrives inside active dodge i-frames.
 * @param {any} entity
 * @param {number} [now]
 */
export function dodgeEvades(entity, now = nowS()) {
  syncLoad();
  if (!dodgeIframesOn() || !localPlayer(entity) || !(now < S.until)) return false;
  S.evaded += 1;
  playerDoor()?.say?.(t('combat.dodgedBlow', 'Dodged!'));
  return true;
}

registerPlayerBlowEvasion('bf-dodge-window', (entity) => dodgeEvades(entity));
