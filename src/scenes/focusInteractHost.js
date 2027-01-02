// @ts-check
// FOCUS-TARGET & WITNESS INTERACTION HOST (Daggerfall Ultimate):
// Thin scene-level coordinator bridging focusInteract.js, focusInteractHud.js,
// radiantStreet.js (interceptable witnesses), and streetGrudges.js into world.js.

import { createFocusInteract, pickFocusTarget } from '../systems/livingWorld/focusInteract.js';
import { createFocusInteractHud } from '../ui/focusInteractHud.js';

/**
 * Create the scene host for Focus-Target quick interactions and Witness Interception.
 * @param {{
 *   on: () => boolean,
 *   ready: () => boolean,
 *   playerPos: () => number[]|Float32Array|null,
 *   yaw: () => number,
 *   day: () => number,
 *   gold: () => number,
 *   addGold: (n: number) => void,
 *   deductGold: (n: number) => void,
 *   personality: () => number,
 *   streetwise: () => number,
 *   etiquette: () => number,
 *   dread: () => number,
 *   bounty: () => number,
 *   clearMinorBounty: () => void,
 *   candidates: () => Array<any>,
 *   activeWitness: () => { town: any, id: string }|null,
 *   stopWitness: (town: any, id: string) => boolean,
 *   triggerWitness: (town: any, witnessId: string) => boolean,
 *   noteRegard: (id: string, delta: number) => void,
 *   provoke: (target: any) => void,
 *   say: (text: string, secs?: number) => void,
 *   crime: () => void,
 *   grantArtifact?: (artifact: any) => void,
 *   squadDesk?: () => any,
 *   weaponName?: () => string,
 *   townKey?: () => string,
 * }} deps
 */
export function createFocusInteractHost(deps) {
  let acc = 0;
  const logic = createFocusInteract({
    day: deps.day,
    gold: deps.gold,
    personality: deps.personality,
    streetwise: deps.streetwise,
    etiquette: deps.etiquette,
    dread: deps.dread,
    bounty: deps.bounty,
    weaponName: deps.weaponName,
    townKey: deps.townKey,
    townResidents: deps.candidates,
    squadDesk: deps.squadDesk,
    bystanders: (target) => {
      const all = deps.candidates?.() ?? [];
      let count = 0;
      for (let i = 0; i < all.length; i++) {
        const c = all[i];
        if (!c || c.id === target.id || !c.pos || !target.pos) continue;
        if (Math.hypot(c.pos[0] - target.pos[0], c.pos[2] - target.pos[2]) < 14) count++;
      }
      return count;
    },
  });

  function handleAction(/** @type {any} */ target, /** @type {any} */ action) {
    if (!deps.ready() || !target) return;
    const res = /** @type {any} */ (logic.act(target, action));
    if (res.inspectSheet) {
      hud.showInspect(res.inspectSheet);
      return;
    }
    if (res.line) deps.say(`${target.name || 'Townsperson'}: "${res.line}"`, res.loud ? 5.5 : 4.2);
    if (res.regardDelta) deps.noteRegard(target.id, res.regardDelta);
    if (res.goldDelta > 0) deps.addGold(res.goldDelta);
    else if (res.goldDelta < 0) deps.deductGold(-res.goldDelta);
    if (res.artifact) deps.grantArtifact?.(res.artifact);
    if (res.clearMinorBounty) deps.clearMinorBounty();
    if (res.witnessStopped && target.town) {
      deps.stopWitness(target.town, target.id);
      if (target.person) target.person.witnessing = false;
      hud.update(null, deps.day());
    }
    if (res.triggerWitness && target.town) {
      const all = deps.candidates?.() ?? [];
      const saw = all.find((c) => c && c.id !== target.id && !c.child && !c.guard && c.pos && target.pos && Math.hypot(c.pos[0] - target.pos[0], c.pos[2] - target.pos[2]) < 14);
      if (saw) deps.triggerWitness(target.town, saw.id);
    }
    if (res.crime) deps.crime();
    if (res.provoke) deps.provoke(target);
  }

  const hud = createFocusInteractHud({ onAction: handleAction });

  /** Tick at ~10 Hz to refresh focus target without per-frame DOM thrash. */
  function frame(/** @type {number} */ dt) {
    if (!deps.on() || !deps.ready()) {
      hud.update(null, deps.day());
      return;
    }
    acc += dt;
    if (acc < 0.1) return;
    acc = 0;
    const playerPos = deps.playerPos();
    if (!playerPos) { hud.update(null, deps.day()); return; }
    const w = deps.activeWitness?.() ?? null;
    const raw = deps.candidates?.() ?? [];
    const list = w
      ? raw.map((c) => (c.id === w.id ? { ...c, witness: true, town: w.town } : c))
      : raw;
    const target = pickFocusTarget({ playerPos, yaw: deps.yaw(), candidates: list });
    hud.update(target, deps.day(), { gold: deps.gold(), personality: deps.personality() });
  }

  /** Optional Alt+1..8 quick-trigger while a target is focused. */
  function onKey(/** @type {KeyboardEvent} */ e) {
    if (!e.altKey || e.repeat || !deps.on() || !deps.ready()) return;
    const m = /^Digit([1-8])$/.exec(e.code);
    if (!m) return;
    if (hud.triggerKey(Number(m[1]))) e.preventDefault();
  }

  function reset() {
    logic.clear();
    hud.update(null, 0);
  }

  function dispose() {
    hud.dispose();
  }

  return { frame, onKey, reset, dispose, target: hud.target };
}
