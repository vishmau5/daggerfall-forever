// @ts-check
// THE REALM SIMULATION, WHAT THE GAME TELLS IT (Daggerfall Ultimate): each word is plain data. Pure.
import { alive, isPlayer } from './characters.js';
import { remember } from './opinions.js';
import { grant } from './schemes.js';
import { die } from './succession.js';
import { settle } from './wars.js';
import { cId, dId } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Command} Command @typedef {import('./types.d.ts').Event} Event */
/** A person by id, or by the seed the towns know them by. */
export const find = (/** @type {RealmState} */ s, /** @type {string|number} */ who) => (typeof who === 'string' ? s.chars[who] ?? null : Object.values(s.chars).find((c) => c.seed === who && alive(c)) ?? null);
export function apply(/** @type {RealmState} */ s, /** @type {Command} */ c, /** @type {Event[]} */ out) {
  if (c.t === 'opinion') { const x = find(s, c.on); if (x) remember(s, x.id, c.of, c.why, c.value, c.days); }
  else if (c.t === 'region') {
    const h = s.titles[dId(c.region)]?.holder; if (h && !isPlayer(h)) remember(s, h, c.of, c.why, c.value, c.days);
    if (c.lords) for (const t of Object.values(s.titles)) if (t.tier === 'county' && t.region === c.region && t.holder && t.holder !== h && !isPlayer(t.holder)) remember(s, t.holder, c.of, c.why, c.value / 2, c.days);
  } else if (c.t === 'hook') { const x = find(s, c.on); if (x) grant(s, c.by, x.id, !!c.strong); }
  else if (c.t === 'died') { const x = find(s, c.seed); if (x) die(s, x, c.cause, undefined, out); }
  else if (c.t === 'warBegan') { const a = s.titles[dId(c.a)], b = s.titles[dId(c.b)]; if (a && b && !s.wars.some((w) => [w.a, w.b].includes(a.id) || [w.a, w.b].includes(b.id))) { s.wars.push({ a: a.id, b: b.id, cause: c.cause, since: s.day, by: a.holder ?? '' }); if (a.holder && b.holder) remember(s, b.holder, a.holder, 'war', -35); } }
  else if (c.t === 'warOver') { const w = s.wars.find((y) => (y.a === dId(c.a) && y.b === dId(c.b)) || (y.a === dId(c.b) && y.b === dId(c.a))); if (w) settle(s, w, c.won == null ? null : (w.a === dId(c.a)) === (c.won === 'a') ? 'a' : 'b', out); }
}
export { cId, dId };
