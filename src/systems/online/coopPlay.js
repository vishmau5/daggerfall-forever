// CO-OP PLAY: the features of the single-player game two friends share on a private server - one pause, one slowed
// moment, each other's homes. (The small dungeons are scenes/miniDungeons/coopMini.js, the star systems/starfall/coopStar.js.)
import { coopGame, coopHas, coopNameOf, coopOn, coopOnJoin, coopOnWord, coopPeers, coopPump, coopSend, coopSendNow, coopStale } from './coopBus.js';
import { endPauseMirror, enterTacticalPause, isPauseMirror, isTacticalHeldHere, isTacticalPaused, isTacticalSimPaused, localPauseHeld, releaseLocalPause, releaseTactical, setRemotePauseHold, setWindowHold, takeResumeWish } from '../../player/tacticalPause.js';
import { applySharedSlowMo, onSlowMo } from '../../combat/combatFeel.js';
import { dropFriendHomesBut, sharedHomes, takeFriendHome } from '../offlineHomes.js';

const PAUSE_BEAT_MS = 2000;
const WINDOW_MS = 250;         // a box that comes and goes stops nobody else
const STALE_MS = [6000, 45000];
const PAUSE_LAPSE_MS = 6500;   // a phone put away or a dropped line never holds the game longer than this
const HOMES_MS = 2500;

/**
 * @param {{ say?: (t: string) => void, room?: () => (string|null), homesChanged?: () => void, windowUp?: () => boolean, windowHolds?: () => boolean }} host
 */
export function createCoopPlay({ say = () => {}, room = () => null, homesChanged = () => {}, windowUp = () => false, windowHolds = () => false } = {}) {
  // ── the pause ──
  const holds = new Map();      // who holds the game still: when they last said so, and whether it is the tactical pause
  const passed = new Set();     // the holds I pressed on through, until each is let go
  let mineWas = false, tacWas = false, beatAt = -Infinity;
  const letGo = () => {
    setRemotePauseHold(holds.size > 0);
    if (![...holds.values()].some((h) => h.tac)) endPauseMirror();
    if (!isTacticalSimPaused()) say('The game goes on.');
  };
  /** I press on: every hold ends - or, my own tactical pause over, the friend's call of it alone, never the window they are in. */
  const pressOn = (tacOnly = false) => {
    const ends = [...holds].filter(([, h]) => !tacOnly || h.tac).map(([id]) => id);
    if (!ends.length) return;
    for (const id of ends) {
      passed.add(id);
      holds.delete(id);
    }
    coopSendNow('pause', { go: 1, ...(tacOnly ? { t: 1 } : {}) });
    letGo();
  };
  coopOnWord('pause', (id, d) => {
    if (d?.go) {   // a friend pressed on: every hold ends, mine too
      if (d.t) releaseTactical();
      else if (localPauseHeld()) releaseLocalPause();
      const ends = [...holds].filter(([, h]) => !d.t || h.tac).map(([h]) => h);
      for (const h of ends) {
        if (h !== id) passed.add(h);
        holds.delete(h);
      }
      if (ends.length) letGo();
      return;
    }
    if (!d?.on) {
      passed.delete(id);
      if (holds.delete(id)) letGo();
      return;
    }
    if (passed.has(id)) return;
    const fresh = !holds.has(id);
    const tac = !!d.t;
    if (holds.get(id)?.tac && !tac) {
      holds.delete(id);
      letGo();
    }   // out of the tactical pause into their menu
    holds.set(id, { at: performance.now(), tac });
    setRemotePauseHold(true);
    if (!fresh) return;
    if (tac) say(`${coopNameOf(id)} called a tactical pause. Tap an enemy to mark it for both of you.`);
    else say(`${coopNameOf(id)} has a menu open. The game waits - press the menu button to go on.`);
  });
  let heldAt = null, staleAt = null, warned = 0;
  function pauseFrame(now) {
    // every window that stops the single-player game stops this one: at once here, and for the friends once it stays up
    setWindowHold(coopGame() && windowHolds());
    if (!coopStale()) staleAt = null;
    else {
      staleAt ??= now;
      if (now - staleAt > (STALE_MS[warned] ?? Infinity)) {
        warned++;
        say('The host has an older version of the game than yours. Update the game on the host phone.');
      }
    }
    const on = coopOn();
    let lapsed = false;
    for (const [id, h] of holds) {
      if (!on || !coopHas(id) || now - h.at > PAUSE_LAPSE_MS) {
        holds.delete(id);
        lapsed = true;
      }
    }
    for (const id of passed) if (!coopHas(id)) passed.delete(id);
    if (lapsed) letGo();
    if (!on) {
      mineWas = false;
      return;
    }
    if (takeResumeWish()) pressOn();
    // a friend's tactical pause is mine to use as well: the same bar, the same enemies to mark and look over
    if (!mineWas && !isTacticalPaused() && !localPauseHeld() && !windowUp() && [...holds.values()].some((h) => h.tac)) enterTacticalPause({ mirror: true });
    const held = localPauseHeld();
    heldAt = held ? (heldAt ?? now) : null;
    const mine = held && (mineWas || isTacticalHeldHere() || now - heldAt >= WINDOW_MS);
    if (mineWas && !mine) {
      coopSendNow('pause', { on: 0 });
      if (tacWas && !isPauseMirror()) pressOn(true);   // my tactical pause over is everyone's over
    } else if (mine && (!mineWas || tacWas !== isTacticalHeldHere() || now - beatAt >= PAUSE_BEAT_MS)) {
      beatAt = now;
      tacWas = isTacticalHeldHere();
      coopSendNow('pause', { on: 1, ...(tacWas ? { t: 1 } : {}) });
    }
    mineWas = mine;
  }

  // ── the slowed moment ──
  onSlowMo((s) => {
    if (coopOn() && room()) coopSendNow('slow', { ...s, r: room() });
  });
  coopOnWord('slow', (_id, s) => {
    if (s?.r && s.r === room()) applySharedSlowMo(s);
  });

  // ── the homes ──
  let homesAt = -Infinity, listWas = '';
  const said = new Map();
  coopOnJoin(() => {
    said.clear();
    listWas = '';
  });
  coopOnWord('home', (id, h) => {
    if (takeFriendHome(id, h)) homesChanged();
  });
  coopOnWord('homes', (id, keys) => {
    if (Array.isArray(keys) && dropFriendHomesBut(id, keys)) homesChanged();
  });
  function homesFrame(now) {
    if (!coopOn() || now - homesAt < HOMES_MS || !coopPeers().length) return;
    homesAt = now;
    const mine = sharedHomes();
    const list = mine.map((h) => `${h.mapId}:${h.buildingKey}`);
    if (list.join() !== listWas) {
      listWas = list.join();
      coopSend('homes', list);
    }
    for (const h of mine) {
      const key = `${h.mapId}:${h.buildingKey}`;
      const text = JSON.stringify(h);
      if (said.get(key) === text) continue;
      said.set(key, text);
      coopSend('home', h);
      return;   // one home a turn
    }
  }

  return function frame(now = performance.now()) {
    pauseFrame(now);
    globalThis.__dffCoopLive = coopOn() && coopPeers().length > 0 && !isTacticalSimPaused();   // the phone's menu saver asks: is anyone playing on beside me
    homesFrame(now);
    coopPump(now);
  };
}
