// @ts-check
// Shared host glue for Tactical Pause (F1), Unit Inspect (F6), 3D unit picking, and Bestiary tier-up toasts.

import {
  isTacticalPaused,
  exitTacticalPause,
  toggleTacticalPause,
  bindTacticalPauseKeys,
  pickFoeAlongRay,
  pickFoeAtScreenPoint,
  rayAtScreenPoint,
} from '../player/tacticalPause.js';
import { pinFoeTarget, foeTargetRecord } from '../ui/hud/hudFoeTarget.js';
import { openUnitInspect, isInspectModalOpen, closeUnitInspect } from '../ui/bestiary/inspectModal.js';
import { setBestiaryFocusSpecies } from '../ui/bestiary/bestiaryPane.js';
import { setBestiaryTierUpListener } from '../systems/bestiary/bestiaryStore.js';
import { t } from '../systems/textManager.js';
import { overlayOpen } from '../ui/enhanced/enhancedOverlays.js';
import { coopId, coopNameOf, coopOnWord, coopSendNow } from '../systems/online/coopBus.js';   // CO-OP

export function createBestiaryInspectHost({
  canvas = null,
  playerEntity = null,
  fetchBytes = null,
  isBlocked = () => false,
  isOnline = () => false,
  openBestiaryTab = () => {},
  getEye = () => null,
  getLookDir = () => null,
  getProjView = () => ({ proj: null, view: null }),
  getViewportRect = () => null,
  getFoes = () => [],
  getCollider = () => null,
  getRegionIndex = () => null,
  getDay = () => 0,
  say = null,
  onTap = null,
} = {}) {
  const openBestiary = (mobileType = null) => {
    if (isTacticalPaused()) exitTacticalPause({ relock: false });
    if (Number.isInteger(mobileType)) setBestiaryFocusSpecies(mobileType);
    openBestiaryTab();
  };

  const inspectFoe = (foe, { returnToTacticalPause = isTacticalPaused() } = {}) => {
    if (!foe?.entity && foe?.mobileType == null) return false;
    openUnitInspect({
      foe,
      entity: foe.entity ?? foe,
      playerEntity,
      fetchBytes,
      canvas,
      regionIndex: getRegionIndex?.() ?? playerEntity?.regionIndex ?? null,
      day: getDay?.() ?? 0,
      returnToTacticalPause,
      onOpenBestiary: openBestiary,
    });
    return true;
  };

  const inspectCrosshairOrBestiary = () => {
    const eye = getEye?.();
    const dir = getLookDir?.();
    const foes = getFoes?.() ?? [];
    const hit = (eye && dir)
      ? pickFoeAlongRay({ eye, dir, foes, collider: getCollider?.() ?? null, maxDistance: 45 })
      : null;
    const target = hit?.foe ?? foeTargetRecord();
    if (target) return inspectFoe(target, { returnToTacticalPause: isTacticalPaused() });
    openBestiary(null);
    return true;
  };

  const pickAt = (clientX, clientY) => {
    const { proj, view } = getProjView?.() ?? {};
    const eye = getEye?.();
    if (!canvas || !proj || !view || !eye) return null;
    return pickFoeAtScreenPoint(clientX, clientY, {
      canvas,
      proj,
      view,
      viewportRect: getViewportRect?.() ?? null,
      eye,
      foes: getFoes?.() ?? [],
      collider: getCollider?.() ?? null,
      maxDistance: 45,
    });
  };

  // CO-OP: an enemy marked in the tactical pause is marked for every player who can see it - by its owner's number, or in
  // a dungeon, where the whole room's foes are the host's and stand alike for all, by its kind and where it stands
  const markOf = (f) => (f?.seq != null ? { f: `${typeof f.puppet === 'string' ? f.puppet : coopId()}:${f.seq}` }
    : Array.isArray(f?.ai?.feet) || f?.ai?.feet?.length === 3 ? { m: f.mobileType ?? f.entity?.mobileType, p: Array.from(f.ai.feet) } : null);
  coopOnWord('mark', (from, d) => {
    if (!d) return;
    let foe = null, best = 4;
    for (const f of getFoes?.() ?? []) {
      const m = f.dead ? null : markOf(f);
      if (!m) continue;
      if (typeof d.f === 'string') { if (m.f === d.f) { foe = f; break; } continue; }
      if (m.f || m.m !== d.m || !Array.isArray(d.p)) continue;
      const far = Math.hypot(m.p[0] - d.p[0], m.p[1] - d.p[1], m.p[2] - d.p[2]);
      if (far < best) { best = far; foe = f; }
    }
    if (!foe || !pinFoeTarget(foe, foe.entity?.name ?? null)) return;
    say?.(`${coopNameOf(from)} marked ${foe.entity?.name ?? 'an enemy'}.`);
  });
  const onCanvasPointerDown = (e) => {
    if (!isTacticalPaused()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const hit = pickAt(e.clientX, e.clientY);
    if (e.button === 0 && onTap?.({ foe: hit?.foe ?? null, dir: rayAtScreenPoint(e.clientX, e.clientY, { canvas, ...getProjView(), viewportRect: getViewportRect?.() ?? null, eye: getEye?.() }) })) return;   // GAMBITS: an order for the player's own (ui/tacticsHud.js)
    if (!hit?.foe) return;
    if (e.button === 2) {
      inspectFoe(hit.foe, { returnToTacticalPause: true });
    } else if (e.button === 0) {
      pinFoeTarget(hit.foe, hit.foe.entity?.name ?? null);
      const mark = markOf(hit.foe);
      if (mark) coopSendNow('mark', mark);
    }
  };

  const onCanvasMouseDown = (e) => {
    if (!isTacticalPaused()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  const onCanvasContextMenu = (e) => {
    if (!isTacticalPaused()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  };

  const onCanvasDblClick = (e) => {
    if (!isTacticalPaused()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const hit = pickAt(e.clientX, e.clientY);
    if (hit?.foe) inspectFoe(hit.foe, { returnToTacticalPause: true });
  };

  const bind = () => {
    if (typeof say === 'function') {
      setBestiaryTierUpListener(({ name, tier }) => {
        say(
          tier >= 4
            ? t('bestiary.toast.mastered', 'Bestiary Mastery unlocked: {name} (Tier 4)!', { name })
            : t('bestiary.toast.tierUp', 'Bestiary updated: {name} reached Tier {tier}.', { name, tier }),
        );
      });
    }
    const unbindKeys = bindTacticalPauseKeys({
      canvas,
      isBlocked,
      isOnline,
      onInspect: inspectCrosshairOrBestiary,
    });
    canvas?.addEventListener?.('pointerdown', onCanvasPointerDown, true);
    canvas?.addEventListener?.('mousedown', onCanvasMouseDown, true);
    canvas?.addEventListener?.('contextmenu', onCanvasContextMenu, true);
    canvas?.addEventListener?.('dblclick', onCanvasDblClick, true);
    return () => {
      unbindKeys();
      canvas?.removeEventListener?.('pointerdown', onCanvasPointerDown, true);
      canvas?.removeEventListener?.('mousedown', onCanvasMouseDown, true);
      canvas?.removeEventListener?.('contextmenu', onCanvasContextMenu, true);
      canvas?.removeEventListener?.('dblclick', onCanvasDblClick, true);
    };
  };

  const handlePadAction = (act) => {
    if (act === 'TacticalPause') {
      if ((overlayOpen() || isBlocked()) && !isTacticalPaused()) return false;
      toggleTacticalPause({ online: !!isOnline(), relock: true, canvas });
      return true;
    }
    if (act === 'InspectTarget') {
      if (isInspectModalOpen()) {
        closeUnitInspect();
        return true;
      }
      if (overlayOpen() || (isBlocked() && !isTacticalPaused())) return false;
      inspectCrosshairOrBestiary();
      return true;
    }
    return false;
  };

  return {
    bind,
    inspectFoe,
    inspectCrosshairOrBestiary,
    handlePadAction,
    resume: () => exitTacticalPause({ relock: true, canvas }),
  };
}
