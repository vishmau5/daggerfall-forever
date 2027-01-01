// @ts-check
// What was said, kept with the save: the last few words exchanged with each person, the longest unseen forgotten first.
import { registerModSaveData } from '../modSaveData.js';
import { LIMITS, plain } from './aiTalkLaw.js';

export const AI_TALK_VENDOR = 'dff-ai-talk';
/** @typedef {import('./aiTalkLaw.js').Turn} Turn */
/** @type {Map<string, { d: number, t: Turn[] }>} */
let people = new Map();

/** A save's record, read with care: anything malformed is left out. @param {any} rec */
export function cleanMemory(rec) {
  /** @type {Map<string, { d: number, t: Turn[] }>} */
  const out = new Map();
  if (rec?.v !== 1 || !Array.isArray(rec.people)) return out;
  for (const row of rec.people.slice(-LIMITS.people)) {
    const [id, d, t] = Array.isArray(row) ? row : [];
    if (typeof id !== 'string' || !id || id.length > 40 || !Number.isFinite(d) || !Array.isArray(t)) continue;
    const turns = t.slice(-LIMITS.turns).map((x) => ({ q: plain(x?.[0], LIMITS.keepSaid), a: plain(x?.[1], LIMITS.keepReply) })).filter((x) => x.q && x.a);
    if (turns.length) out.set(id, { d, t: turns });
  }
  return out;
}
/** @param {string} id */
export const remembered = (id) => people.get(id) ?? null;
/** @param {string} id @param {number} day @param {string} q @param {string} a */
export function remember(id, day, q, a) {
  if (!id || id.length > 40) return;
  const t = [...(people.get(id)?.t ?? []), { q: plain(q, LIMITS.keepSaid), a: plain(a, LIMITS.keepReply) }].slice(-LIMITS.turns);
  people.delete(id);   // the newest last
  people.set(id, { d: day, t });
  for (const k of people.keys()) { if (people.size <= LIMITS.people) break; people.delete(k); }
}
export const forgetAll = () => { people = new Map(); };
export const memoryRecord = () => (people.size ? { v: 1, people: [...people].map(([id, e]) => [id, e.d, e.t.map((x) => [x.q, x.a])]) } : undefined);

registerModSaveData(AI_TALK_VENDOR, {
  newSaveData: () => ({ v: 1, people: [] }),
  getSaveData: memoryRecord,
  restoreSaveData: (/** @type {any} */ rec) => { people = cleanMemory(rec); },
});
