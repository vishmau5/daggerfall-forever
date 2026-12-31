// @ts-check
// WHAT A FIGHTER HAS BEEN TOLD (Daggerfall Ultimate): whom it is to fight and where it is to stand, said by the gambits (systems/squad/gambitBrain.js) and
// read by the senses (characters/enemy/enemyTargets.js) and by whoever leads it (scenes/crewAshore.js, systems/politics/townBattle.js). A leaf.
const told = /** @type {WeakMap<object, { foe?: any, calm?: boolean, go?: (() => number[]|null)|null, stop?: number, leash?: number, reach?: number, until: number }>} */ (new WeakMap());
let any = false;
const now = () => (globalThis.performance?.now?.() ?? 0) / 1000;
/** `foe` whom to fight; `calm` nobody; `go()` where to stand instead of by its leader (`stop` how near, `leash` how far from there for a foe, `reach` how far a foe it may still shoot at). For `s` seconds. */
export function tell(/** @type {any} */ rec, /** @type {any} */ what, s = 1.2) {
  if (!rec) return;
  any = true;
  told.set(rec, { ...what, until: now() + s });
}
export const untell = (/** @type {any} */ rec) => {
  told.delete(rec);
};
export function toldOf(/** @type {any} */ rec) {
  if (!any) return null;
  const x = told.get(rec);
  if (!x) return null;
  if (now() > x.until) {
    told.delete(rec);
    return null;
  }
  return x;
}
/** The senses' last word on a target: the told one while it lives. */
export function steerTarget(/** @type {any} */ self, /** @type {any} */ ai) {
  const x = toldOf(self);
  if (!x) return;
  if (x.calm) {
    ai.target = null;
    ai.secondaryTarget = null;
    ai.targetSenses = null;
  } else if (x.foe && x.foe !== self && !x.foe.dead && (x.foe.entity?.health ?? 0) > 0) {
    ai.target = x.foe;
    ai.targetSenses = x.foe.ai ? x.foe : null;
  }
}
/** The leader's handle, or the one the gambits put in its place. */
export function steerFollow(/** @type {any} */ rec, /** @type {any} */ base) {
  const x = toldOf(rec);
  if (!x || (!x.go && x.leash == null)) return base;
  const go = x.go, b = base ?? {};
  return { ...b, ...(go ? { feet: () => go() ?? b.feet?.() ?? null, stop: x.stop ?? 0.8, trail: undefined } : {}), leash: x.leash ?? b.leash, ...(x.reach != null ? { reach: x.reach } : {}) };
}
