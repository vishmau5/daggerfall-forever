// @ts-check
// DWEMER (Daggerfall Ultimate), DWEMER MODE: the bar's pages (ui/dwemerBar.js draws them) and what each press does: Ultrahand, Fuse, Ascend,
// Recall and Autobuild, the parts in the bag, the salvage of a fallen machine, and in private co-op the machines told to the friends.
import { t } from '../textManager.js';
import { coopHas, coopOnJoin, coopOnWord, coopSend, coopSendNow } from '../online/coopBus.js';
import { dwemerWorld } from '../../scenes/dwemerHost.js';
import { equipTableOf, EQUIP_SLOTS } from '../equip.js';
import { templateByIndex } from '../item/itemTemplates.js';
import { foesNear, fx, throwFoe, localFoe, bossLike } from '../../combat/bunnyfall/kits/kitCore.js';
import { turnShots } from '../../combat/mysticPowers.js';
import { ascendSpot, ASCEND } from './dwemerAscend.js';
import { blast, dwemerOn, element, shieldOf } from './dwemerFuse.js';
import * as L from './dwemerLaw.js';

const RECALL_WAIT = 8, SHOTS_S = 3;
const act = (/** @type {string} */ id, /** @type {string} */ label, /** @type {any} */ o = {}) => ({ id, label, ...o });

/**
 * `me()` the character, `say(text)`, `motor()` the player's body, `collider()`, `place()` 'street' | 'inside' | 'under', `lift(p)` the player stood at a point,
 * `look()` { yaw, pitch }, `horn()` an attack called: a line, or null, `paused()`. @param {any} o
 */
export function createDwemerDesk(o) {
  let page = 'main', pick = 0, slot = 0, open = false, ascendAt = -Infinity, recallAt = -Infinity, now = 0, land = /** @type {any} */ (null), landAt = -1, note = '', noteUntil = 0;
  const world = () => dwemerWorld();
  const tell = (/** @type {string} */ text) => { note = text; noteUntil = now + 4; if (!open) o.say(text); };   // on the bar while it is up
  const go = (/** @type {string} */ p) => { page = p; pick = 0; };
  const power = () => 4 + (o.me()?.level ?? 1) * 1.6;

  // ---- what may be fused now: { id, name, have, spend() }
  const ings = (/** @type {number} */ tpl) => (o.me()?.items ?? []).filter((/** @type {any} */ it) => it.templateIndex === tpl && !it.questItem && !it.locked);
  function materials(/** @type {'w'|'s'|'a'} */ s) {
    const out = [];
    for (const [id, f] of Object.entries(L.FUSIONS)) {
      if (!f[s]) continue;
      const have = f.part ? L.partCount(f.part) : ings(f.ing).reduce((/** @type {number} */ n, /** @type {any} */ it) => n + (it.stackCount ?? 1), 0);
      if (have > 0) out.push({ id, have, e: f[s], name: f.part ? L.partName(f.part) : templateByIndex(f.ing)?.name ?? id });
    }
    return out;
  }
  function spend(/** @type {string} */ id) {
    const f = L.FUSIONS[id];
    if (f.part) { if (!L.partCount(f.part)) return false; L.givePart(f.part, -1); return true; }
    const it = ings(f.ing)[0], items = o.me()?.items;
    if (!it) return false;
    if ((it.stackCount ?? 1) > 1) it.stackCount--; else items.splice(items.indexOf(it), 1);
    return true;
  }
  const gear = () => { const me = o.me(), eq = me ? equipTableOf(me) : null, r = eq?.[EQUIP_SLOTS.RightHand] ?? null, l = eq?.[EQUIP_SLOTS.LeftHand] ?? null, sh = shieldOf(me); return { w: r ?? (l && l !== sh ? l : null), s: sh, a: true }; };
  const SLOT = () => [t('dff.dw.weapon', 'Weapon'), t('dff.dw.shield', 'Shield'), t('dff.dw.arrows', 'Arrows')];
  const fusedNow = (/** @type {any} */ g) => (slot === 0 ? L.bladeFusion(g.w) : slot === 1 ? L.shieldFusion(g.s) : L.dwemer().arrows);
  const fuseName = (/** @type {any} */ f) => { const x = L.FUSIONS[f.id]; return x.part ? L.partName(x.part) : templateByIndex(x.ing)?.name ?? f.id; };
  function fuse() {
    const g = /** @type {any} */ (gear()), s = L.SLOTS[slot], it = g[s], list = materials(/** @type {any} */ (s)), m = list[pick % Math.max(1, list.length)];
    if (!it) return tell(slot === 0 ? t('dff.dw.noWeapon', 'Hold a weapon to fuse something to it.') : t('dff.dw.noShield', 'Carry a shield to fuse something to it.'));
    if (!m || !spend(m.id)) return tell(t('dff.dw.noStuff', 'You have nothing that fits.'));
    const row = { id: m.id, n: m.e.n }, R = L.dwemer();
    if (slot === 2) R.arrows = row; else (slot === 0 ? R.blades : R.shields)[L.gearKey(it)] = row;
    if (slot < 2 && Number.isFinite(it.maxCondition) && Number.isFinite(it.currentCondition)) it.currentCondition = Math.min(it.maxCondition, Math.round(it.currentCondition + it.maxCondition * 0.3));
    tell(t('dff.dw.fused', '{part} fused: {what}.', { part: m.name, what: L.fusionSays(m.e) }));
  }
  function unfuse() {
    const g = gear(), R = L.dwemer();
    if (!fusedNow(g)) return tell(t('dff.dw.noFuse', 'Nothing is fused there.'));
    if (slot === 2) R.arrows = null; else delete (slot === 0 ? R.blades : R.shields)[L.gearKey(slot === 0 ? g.w : g.s)];
    tell(t('dff.dw.unfused', 'You break it off.'));
  }

  // ---- ASCEND and RECALL
  function ascend() {
    const m = o.motor(), col = o.collider();
    if (!m?.pos || !col) return;
    if (now - ascendAt < ASCEND.wait) return tell(t('dff.dw.wait', 'Not ready yet.'));
    if (m.swimming || m.riding || m.climb?.isClimbing) return tell(t('dff.dw.ascendFoot', 'Stand on your own feet to Ascend.'));
    const r = ascendSpot(col, m.pos, { sky: o.place() === 'street' });
    if ('no' in r) return tell(r.no === 'open' ? t('dff.dw.ascendOpen', 'There is no ceiling over you to rise through.') : t('dff.dw.ascendSolid', 'There is no floor above this ceiling.'));
    ascendAt = now;
    fx('flare', [...m.pos], { r: 1.4 });
    o.lift(r.to);
    fx('ground-crack', r.to, { r: 1.6 }); fx('flare', r.to, { r: 1.4 });
    tell(t('dff.dw.ascended', 'You rise through the stone.'));
  }
  function recall() {
    if (now - recallAt < RECALL_WAIT) return tell(t('dff.dw.wait', 'Not ready yet.'));
    const got = o.place() === 'street' ? world()?.recall() ?? null : null;
    if (got === 'still') return tell(t('dff.dw.recallStill', 'That has not moved yet.'));
    recallAt = now;
    if (got === 'back') return tell(t('dff.dw.recallBack', 'It goes back the way it came.'));
    turnShots(SHOTS_S, power());
    tell(t('dff.dw.recallShots', 'For a moment arrows and spells turn back on who sent them.'));
  }

  // ---- AUTOBUILD
  function build() {
    const w = world(), plan = L.dwemer().plans[pick];
    if (!plan || !w || o.place() !== 'street') return tell(t('dff.dw.outside', 'Build under the open sky.'));
    const c = L.planCost(plan.parts, w.lying());
    if (c.scrap > L.dwemer().scrap) return tell(t('dff.dw.noScrap', 'You need {n} more scrap for the missing parts.', { n: c.scrap - L.dwemer().scrap }));
    w.lying({ ...c.lying });
    if (!w.make(plan.parts)) return tell(t('dff.dw.full', 'You have {n} machines standing. Pack one up first.', { n: L.MACHINES_MAX }));
    for (const [k, n] of Object.entries(c.bag)) L.givePart(k, -n);
    L.dwemer().scrap -= c.scrap;
    go('hold');
  }

  const strength = { ram: 1, flame: 0.7, coil: 0.55 };
  function wire(/** @type {any} */ w) {
    w.foes = () => { const at = o.motor()?.pos; return at ? foesNear(at, 140).filter((/** @type {any} */ f) => !f.dead && f.ai?.isHostile !== false && !f.entity?.allied) : []; };
    w.strike = (/** @type {any} */ f, /** @type {number} */ n, /** @type {any} */ v, /** @type {'ram'|'flame'|'coil'} */ how) => {
      const hit = power() * n * strength[how] * (how === 'ram' ? 1 : 2);
      if (how === 'ram') { if (localFoe(f) && !bossLike(f.entity)) throwFoe(f, [v[0], 0, v[2]], 22); fx('punch', [...f.ai.feet], {}); o.hurt(f, hit); } else { o.hurt(f, hit); if (Math.random() < 0.3) element(how === 'flame' ? 'fire' : 'shock', f, hit); }
    };
    w.show = (/** @type {string} */ what, /** @type {number[]} */ at) => fx(what === 'flame' ? 'flare' : 'shock', at, { r: 1 });
    w.blast = (/** @type {number[]} */ at, /** @type {number} */ r, /** @type {number} */ x) => blast(at, power() * x, r);
    w.changed = () => { told = ''; };
  }

  // ---- the pages
  function acts() {
    const w = world(), out = /** @type {Record<string, any>} */ ({}), own = (/** @type {string} */ d) => L.owns(d), street = o.place() === 'street', held = w?.held;
    if (held) {
      Object.assign(out, { Left: act('turn:left', t('dff.dw.a.left', 'Turn left'), { short: t('dff.dw.s.turn', 'Turn') }), Right: act('turn:right', t('dff.dw.a.right', 'Turn right'), { short: t('dff.dw.s.turn', 'Turn') }), Up: act('turn:up', t('dff.dw.a.tiltUp', 'Tilt away'), { short: t('dff.dw.s.tilt', 'Tilt') }), Down: act('turn:down', t('dff.dw.a.tiltDown', 'Tilt to you'), { short: t('dff.dw.s.tilt', 'Tilt') }),
        A: act('release', held.near ? t('dff.dw.a.glue', 'Glue') : t('dff.dw.a.put', 'Let go'), { on: !!held.near }), B: act('loose', t('dff.dw.a.loose', 'Let go'), { off: !held.near }), X: act('far', t('dff.dw.a.far', 'Farther')), Y: act('near', t('dff.dw.a.near', 'Nearer')) });
      return out;
    }
    if (page === 'parts') {
      const list = L.PART_IDS.concat('log', 'boulder').filter((k) => L.partCount(k) > 0);
      return { Left: act('prev', t('dff.dw.a.prev', 'Before')), Right: act('next', t('dff.dw.a.next', 'Next')), A: act('take', t('dff.dw.a.take', 'Take it out'), { short: t('dff.dw.s.take', 'Take'), off: !list.length || !street || !own('ultrahand') }), X: act('pack', t('dff.dw.a.pack', 'Pack up machine'), { short: t('dff.dw.s.pack', 'Pack up'), off: !w?.looked }), Y: act('horn', t('dff.dw.a.horn', 'Call an attack'), { short: t('dff.dw.s.horn', 'Call') }), B: act('back', t('dff.dw.a.back', 'Back')) };
    }
    if (page === 'fuse') return { Up: act('slot:-1', t('dff.dw.a.slot', 'Other gear'), { short: SLOT()[(slot + 2) % 3] }), Down: act('slot:1', t('dff.dw.a.slot', 'Other gear'), { short: SLOT()[(slot + 1) % 3] }), Left: act('prev', t('dff.dw.a.prev', 'Before')), Right: act('next', t('dff.dw.a.next', 'Next')), A: act('fuse', t('dff.dw.dev.fuse', 'Fuse')), Y: act('unfuse', t('dff.dw.a.unfuse', 'Break off'), { off: !fusedNow(gear()) }), B: act('back', t('dff.dw.a.back', 'Back')) };
    if (page === 'plans') { const n = L.dwemer().plans.length; return { Left: act('prev', t('dff.dw.a.prev', 'Before')), Right: act('next', t('dff.dw.a.next', 'Next')), A: act('build', t('dff.dw.a.build', 'Build'), { off: !n || !street }), X: act('save', t('dff.dw.a.save', 'Save this machine'), { short: t('dff.dw.s.save', 'Save'), off: !w?.looked }), Y: act('forget', t('dff.dw.a.forget', 'Delete'), { off: !n }), B: act('back', t('dff.dw.a.back', 'Back')) }; }
    const look = w?.looked, ride = w?.riding(), m = ride?.from === '' ? ride : look?.r;
    return { A: act('grab', t('dff.dw.dev.ultrahand', 'Ultrahand'), { short: t('dff.dw.s.lift', 'Lift'), on: !!(look || land), off: !own('ultrahand') || !street }), X: act('toggle', m?.m.on ? t('dff.dw.a.stop', 'Stop machine') : t('dff.dw.a.start', 'Start machine'), { short: m?.m.on ? t('dff.dw.s.stop', 'Stop') : t('dff.dw.s.start', 'Start'), off: !m }), B: act('split', t('dff.dw.a.split', 'Break a part off'), { short: t('dff.dw.s.split', 'Break off'), off: !look || look.r.m.parts.length < 2 || !own('ultrahand') }), Y: act('page:parts', t('dff.dw.a.parts', 'Parts')),
      Up: act('ascend', t('dff.dw.dev.ascend', 'Ascend'), { off: !own('ascend') }), Left: act('recall', t('dff.dw.dev.recall', 'Recall'), { off: !own('recall') }), Right: act('page:fuse', t('dff.dw.dev.fuse', 'Fuse'), { off: !own('fuse') }), Down: act('page:plans', t('dff.dw.dev.autobuild', 'Autobuild'), { short: t('dff.dw.s.build', 'Autobuild'), off: !own('autobuild') }) };
  }
  function line() {
    if (now < noteUntil) return note;
    const w = world(), R = L.dwemer();
    if (w?.held) return w.held.near ? t('dff.dw.l.glue', 'Close enough to glue.') : t('dff.dw.l.hold', 'Look to move it. Bring it near another part to glue.');
    if (page === 'parts') { const list = L.PART_IDS.concat('log', 'boulder').filter((k) => L.partCount(k) > 0), k = list[pick % Math.max(1, list.length)]; return k ? `${L.partName(k)} x${L.partCount(k)}: ${L.partSays(k)}` : t('dff.dw.l.noParts', 'No parts yet. Dwemer machines drop them.'); }
    if (page === 'fuse') { const g = /** @type {any} */ (gear()), f = fusedNow(g), list = materials(/** @type {any} */ (L.SLOTS[slot])), m = list[pick % Math.max(1, list.length)]; return `${SLOT()[slot]}${f ? ` (${fuseName(f)}, ${f.n})` : ''}: ${m ? `${m.name} x${m.have}, ${L.fusionSays(m.e)}` : t('dff.dw.noStuff', 'You have nothing that fits.')}`; }
    if (page === 'plans') { const p = R.plans[pick]; if (!p) return t('dff.dw.l.noPlans', 'No schematics yet. Look at a machine you built and save it.'); const c = L.planCost(p.parts, w?.lying() ?? {}); return c.scrap ? t('dff.dw.l.planCost', '{name}: {n} parts, {s} scrap for what is missing (you have {h}).', { name: p.name, n: p.parts.length, s: c.scrap, h: R.scrap }) : t('dff.dw.l.plan', '{name}: {n} parts, you have them all.', { name: p.name, n: p.parts.length }); }
    if (!R.devices.length) return t('dff.dw.l.none', 'No device yet. Beat Dwemer machines: open Parts and call an attack.');
    const s = w?.looked;
    if (s) return s.r.m.parts.length > 1 ? t('dff.dw.l.machine', 'Machine of {n} parts', { n: s.r.m.parts.length }) : L.partName(s.r.m.parts[0].k);
    if (land) return L.partName(land);
    return o.place() === 'street' ? t('dff.dw.l.look', 'Look at a tree, a part or the ground at your feet to lift it.') : t('dff.dw.l.inside', 'In here: Ascend, Recall and Fuse.');
  }
  function press(/** @type {string} */ id) {
    const w = world(), [what, arg] = id.split(':');
    noteUntil = 0;
    if (what === 'turn') w?.turn(arg); else if (what === 'far') w?.reach(1); else if (what === 'near') w?.reach(-1);
    else if (what === 'release') { const r = w?.release(); if (r === 'glued') tell(t('dff.dw.glued', 'Glued.')); if (page === 'hold') go('main'); } else if (what === 'loose') { w?.release(false); if (page === 'hold') go('main'); }
    else if (what === 'grab') { if (!w?.grab()) tell(t('dff.dw.nothing', 'There is nothing here to lift. Look at a tree, a part or the ground at your feet.')); }
    else if (what === 'toggle') { const on = w?.toggle(); if (on != null) tell(on ? t('dff.dw.on', 'The machine starts.') : t('dff.dw.off', 'The machine stops.')); }
    else if (what === 'split') w?.split(); else if (what === 'ascend') ascend(); else if (what === 'recall') recall();
    else if (what === 'page') go(arg); else if (what === 'back') go('main'); else if (what === 'prev' || what === 'next') { const n = page === 'plans' ? L.dwemer().plans.length : page === 'fuse' ? materials(/** @type {any} */ (L.SLOTS[slot])).length : L.PART_IDS.concat('log', 'boulder').filter((k) => L.partCount(k) > 0).length; pick = n ? (pick + (what === 'next' ? 1 : n - 1)) % n : 0; }
    else if (what === 'take') { const list = L.PART_IDS.concat('log', 'boulder').filter((k) => L.partCount(k) > 0), k = list[pick % Math.max(1, list.length)]; if (k && w?.take(k)) L.givePart(k, -1); else tell(t('dff.dw.full', 'You have {n} machines standing. Pack one up first.', { n: L.MACHINES_MAX })); }
    else if (what === 'pack') { const n = w?.pack(); if (n) tell(t('dff.dw.packed', '{n} parts back in your bag.', { n })); }
    else if (what === 'horn') tell(o.horn() ?? t('dff.dw.hornNo', 'No attack can be called here: go outside, within reach of a city, with no other world event running.'));
    else if (what === 'slot') { slot = (slot + Number(arg) + 3) % 3; pick = 0; } else if (what === 'fuse') fuse(); else if (what === 'unfuse') unfuse();
    else if (what === 'build') build(); else if (what === 'save') { const s = w?.looked, p = s && L.savePlan(s.r.m.parts); tell(p ? t('dff.dw.saved', 'Saved as {name}.', { name: p.name }) : t('dff.dw.notSaved', 'Look at a machine of two parts or more; you can keep {n} schematics.', { n: L.PLANS_MAX })); }
    else if (what === 'forget') { L.dwemer().plans.splice(pick, 1); pick = 0; }
  }

  // ---- private co-op: my machines told, the friends' stood
  let told = '', sentAt = 0;
  const theirs = /** @type {Map<string, any>} */ (new Map());
  let lent = /** @type {any} */ (null);
  coopOnWord('dwb', (/** @type {string} */ from, /** @type {any} */ d) => { theirs.set(from, Array.isArray(d) ? d : []); world()?.friend(from, theirs.get(from)); });
  coopOnWord('dwp', (/** @type {string} */ from, /** @type {any} */ d) => world()?.friendAt(from, d));
  coopOnJoin(() => { told = ''; });

  return {
    get open() { return open; }, set open(v) { open = !!v; if (!open) { world()?.release(false); go('main'); } },
    press,
    /** For the tool belt: s until Ascend or Recall is ready, how many things may be fused, whether something is held. */
    wait: (/** @type {string} */ id) => Math.max(0, id === 'ascend' ? ascendAt + ASCEND.wait - now : recallAt + RECALL_WAIT - now),
    fusable: () => new Set(L.SLOTS.flatMap((s) => materials(/** @type {any} */ (s)).map((m) => m.id))).size,
    holding: () => !!world()?.held,
    /** What the bar shows, or null. */
    view() {
      if (!open) return null;
      return { title: world()?.held ? t('dff.dw.t.hold', 'Ultrahand') : page === 'parts' ? t('dff.dw.t.parts', 'Parts, {n} scrap', { n: L.dwemer().scrap }) : page === 'fuse' ? t('dff.dw.dev.fuse', 'Fuse') : page === 'plans' ? t('dff.dw.dev.autobuild', 'Autobuild') : t('dff.dw.t.main', 'Dwemer Mode'), line: line(), acts: acts() };
    },
    /** Once a frame. */
    frame(/** @type {number} */ dt) {
      now += dt;
      const w = world();
      if (w && lent !== w) { wire(w); lent = w; for (const [id, d] of theirs) w.friend(id, d); told = ''; }
      if (open && w && now - landAt > 0.35) { landAt = now; land = w.held || w.looked || o.place() !== 'street' ? null : w.landAhead(); }
      if (!w || now - sentAt < 0.2) return;
      sentAt = now;
      for (const id of [...theirs.keys()]) if (!coopHas(id)) { theirs.delete(id); w.friend(id, null); }
      const at = w.poses(), sig = w.word().map((/** @type {any} */ m) => `${m.i}:${m.parts.length}:${m.parts.map((/** @type {any} */ p) => p.k + p.o.join()).join('')}`).join();
      if (sig !== told) { told = sig; coopSend('dwb', w.word()); } else if (at.length) coopSendNow('dwp', at);
    },
    /** A Dwemer machine fell to me: its salvage. */
    fell(boss = false) { if (!dwemerOn()) return null; const got = L.loot({ boss }); o.say(L.lootSays(got)); return got; },
  };
}
