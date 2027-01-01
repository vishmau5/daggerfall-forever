// @ts-check
// THE REALM SIMULATION, FACTIONS AND THEIR RISINGS (Daggerfall Ultimate): those who serve somebody they cannot bear find each other. A player's own lords are
// not here: politics/realmWar.js plays them, face to face. Pure.
import { dice, isPlayer } from './characters.js';
import { isExcludedPowerfulVassal } from './council.js';
import { opinion, remember } from './opinions.js';
import { hookOn } from './schemes.js';
import { die } from './succession.js';
import { pass } from './state.js';
import { heldBy, index, levyOf, primary, vassalsOf } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState @typedef {import('./types.d.ts').Faction} Faction @typedef {import('./types.d.ts').Event} Event @typedef {import('./types.d.ts').Snapshot} Snapshot */
export const JOINS_AT = -22, LEAVES_AT = -8, DARES_AT = 0.8, HOT_DAYS = 60, RISING_DAYS = 45, FACTIONS_MOST = 60;
/** What a member brings: of a person who holds a region, all it can call; of a county, its own. */
const force = (/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {string} */ id) => { const t = primary(s, id); return t ? levyOf(s, snap.men, t.id) : 0; };
export function might(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Faction} */ f) {
  const theirs = f.members.reduce((n, m) => n + force(s, snap, m), 0), all = force(s, snap, f.against), owed = f.members.reduce((n, m) => n + force(s, snap, m) * (primary(s, m)?.contract.levy ?? 0.5), 0);
  return theirs / Math.max(1, all - owed);
}
/** A liege's month: who joins against them, who leaves, and whether they dare. */
export function weigh(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {string} */ liege, /** @type {Event[]} */ out) {
  const L = s.chars[liege]; if (!L) return;
  const serve = vassalsOf(s, liege).filter((v) => !isPlayer(v)), top = primary(s, liege); if (!top || serve.length < 2) return;
  let f = s.factions.find((x) => x.against === liege) ?? null;
  const at = L.dread / 4;   // dread keeps them home
  if (f) { f.members = f.members.filter((m) => serve.includes(m) && opinion(s, m, liege) < LEAVES_AT - at && !hookOn(s, liege, m)); if (!f.members.length) { s.factions = s.factions.filter((x) => x !== f); f = null; } }
  for (const v of serve) {
    const snubbed = isExcludedPowerfulVassal(s, liege, v, snap);
    if (f?.members.includes(v) || opinion(s, v, liege) >= JOINS_AT - at || hookOn(s, liege, v)) continue;
    if (!snubbed && dice(s, s.chars[v].seed, 0xfa, 3)) continue;
    if (!f) {
      if (s.factions.length >= FACTIONS_MOST) return;
      const tr = s.chars[v].traits;
      const aim = snubbed ? (tr.includes(10) ? 'claim' : 'dues') : (tr.includes(10) ? 'claim' : tr.includes(3) ? 'dues' : 'free');
      f = { id: s.next++, against: liege, title: top.id, aim, members: [], since: s.day };
      s.factions.push(f);
    }
    f.members.push(v);
  }
  if (!f) return;
  const n = might(s, snap, f); if (n < DARES_AT || (f.members.length < 2 && n < 1.3)) { delete f.hot; return; }
  f.hot ??= s.day; if (s.day - f.hot < HOT_DAYS) return;
  rise(s, snap, f, out);
}
function rise(/** @type {RealmState} */ s, /** @type {Snapshot} */ snap, /** @type {Faction} */ f, /** @type {Event[]} */ out) {
  const lead = f.claimant && f.members.includes(f.claimant) ? f.claimant : [...f.members].sort((a, b) => force(s, snap, b) - force(s, snap, a))[0], t = s.titles[f.title];
  s.factions = s.factions.filter((x) => x !== f);
  if (f.aim === 'dues') { for (const m of f.members) { const p = primary(s, m); if (p) p.contract.tax = Math.max(0.05, p.contract.tax / 2); remember(s, m, f.against, 'freed', 25); } out.push({ t: 'duesCut', day: s.day, region: t.region, liege: s.chars[f.against].seed, liegeName: s.chars[f.against].name }); return; }
  if (s.risings?.some((r) => r.liege === f.against)) return;
  (s.risings ??= []).push({ liege: f.against, title: f.title, lead, members: f.members, aim: f.aim, due: s.day + RISING_DAYS, n: might(s, snap, f), ...(f.claimant ? { claimant: f.claimant } : {}) });
  for (const m of f.members) remember(s, f.against, m, 'war', -40);
  out.push({ t: 'rising', day: s.day, region: t.region, aim: f.aim, seat: t.place, lead: s.chars[lead].seed, leadName: s.chars[lead].name, leadAt: primary(s, lead)?.place, liege: s.chars[f.against].seed, liegeName: s.chars[f.against].name, n: f.members.length });
}
/** Risings that have run their course. */
export function day(/** @type {RealmState} */ s, /** @type {Event[]} */ out) {
  for (const r of [...(s.risings ?? [])]) {
    const L = s.chars[r.liege], lead = s.chars[r.lead], t = s.titles[r.title];
    if (!t || t.holder !== r.liege || !L || L.died || !lead || lead.died) { s.risings = (s.risings ?? []).filter((x) => x !== r); continue; }
    if (s.day < r.due) continue;
    s.risings = (s.risings ?? []).filter((x) => x !== r);
    const won = dice(s, lead.seed, 0x715, 100) < Math.max(12, Math.min(88, 50 * r.n + (lead.skills.martial - L.skills.martial) * 2)), m = r.members.filter((x) => s.chars[x] && !s.chars[x].died);
    if (won && r.aim === 'free') for (const x of m) for (const u of heldBy(s, x)) if (u.liege && s.titles[u.liege]?.holder === r.liege) { u.liege = null; }
    if (won && r.aim === 'claim' && !L.kept) { pass(s, t, lead.id, out); index(s); t.claims.push({ by: L.id, kind: 'taken', since: s.day }); for (const x of m) if (x !== lead.id) remember(s, x, lead.id, 'freed', 25); remember(s, L.id, lead.id, 'seized', -70); }
    if (!won) { L.dread = Math.min(100, L.dread + 15); for (const x of m) { remember(s, x, L.id, 'war', -12); const p = primary(s, x); if (p) p.contract.tax = Math.min(0.5, p.contract.tax + 0.05); } if (L.traits.includes(15) || L.traits.includes(9)) die(s, lead, 'executed', undefined, out); else remember(s, lead.id, L.id, 'freed', 15); }
    index(s);
    out.push({ t: 'risingOver', day: s.day, region: t.region, aim: r.aim, won, seat: t.place, lead: lead.seed, leadName: lead.name, liege: L.seed, liegeName: L.name });
  }
}
