// @ts-check
// THE CREATOR (Daggerfall Ultimate): what a player makes in their own world - buildings and things stood where they like,
// people with a name and words of their own, and followers. This is the record and its rules; scenes/creatorHost.js stands it,
// systems/creator/creatorDesk.js is its window. Never on a public server: the desk is only made where the world is the player's.
//
// A point `n` is in metres of the whole world (scenes/creatorHost.js turns it into the world's natives) and is the middle of a piece's FOOT, whatever its model's own origin, so a
// piece turns and grows where it stands.
import { registerModSaveData } from '../modSaveData.js';
import { cleanSquad } from '../squad/squadLaw.js';

export const CREATOR_VENDOR = 'dff-creator';
export const PIECES_MAX = 300, FOLK_MAX = 40, CREW_MAX = 12, DESIGNS_MAX = 20, DESIGN_PARTS = 60, WORDS_MAX = 4;
export const SIZE_MIN = 0.2, SIZE_MAX = 5;
export const DOES = Object.freeze(['stand', 'walk', 'guard']);
export const REST_MINUTES = 360;     // a follower knocked out is back after six hours
export const BACK_MINUTES = 1440;    // a made fighter struck down stands again the next day

/** @typedef {{ i: number, m?: number, f?: number[], n: number[], y: number, s: number, k?: 0|1 }} Piece */
/** @typedef {{ i: number, name: string, f?: number[], c?: number, g?: 0|1, p?: number, n: number[], y: number, do: string, say: string[], gone?: number }} Person */
/** @typedef {{ i: number, name: string, c: number, g: 0|1, p: number, pow: number, st: 'with'|'wait'|'home'|'rest', say: string[], until?: number, hp?: number, max?: number }} Follower */

const num = (/** @type {any} */ v, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ or) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or);
const int = (/** @type {any} */ v) => Number.isSafeInteger(v) && v >= 0;
const text = (/** @type {any} */ v, /** @type {number} */ n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, n);
const words = (/** @type {any} */ v) => (Array.isArray(v) ? v : []).map((x) => text(x, 160)).filter(Boolean).slice(0, WORDS_MAX);
const flat = (/** @type {any} */ f) => (Array.isArray(f) && int(f[0]) && int(f[1]) && f[0] < 100000 && f[1] < 1000 ? [f[0], f[1]] : null);
const point = (/** @type {any} */ n) => (Array.isArray(n) && n.length >= 3 && n.slice(0, 3).every((x) => Number.isFinite(x) && Math.abs(x) < 1e8) ? [n[0], n[1], n[2]] : null);
export const wrap = (/** @type {number} */ d) => ((d % 360) + 360) % 360;
const cm = (/** @type {number} */ v) => Math.round(v * 100) / 100;

/** What a piece is, without where: null when it is nothing. */
function thing(/** @type {any} */ p) {
  const f = flat(p?.f), m = int(p?.m) && p.m > 0 ? p.m : null;
  if (!f && m == null) return null;
  return { ...(m != null ? { m } : { f }), y: cm(wrap(num(p.y, -1e6, 1e6, 0))), s: cm(num(p.s, SIZE_MIN, SIZE_MAX, 1)), ...(p.k === 0 ? { k: 0 } : {}) };
}
/** @returns {Piece|null} */
export function cleanPiece(/** @type {any} */ p) {
  const n = point(p?.n), a = thing(p);
  return n && a && int(p.i) ? /** @type {any} */ ({ i: p.i, ...a, n: n.map(cm) }) : null;
}
/** @returns {Person|null} */
export function cleanPerson(/** @type {any} */ p) {
  const n = point(p?.n), f = flat(p?.f), c = int(p?.c) ? p.c : null;
  if (!n || !int(p.i) || (!f && c == null)) return null;
  return /** @type {any} */ ({
    i: p.i, name: text(p.name, 32) || 'Someone', n: n.map(cm), y: cm(wrap(num(p.y, -1e6, 1e6, 0))), do: f ? 'stand' : DOES.includes(p.do) ? p.do : 'stand', say: words(p.say),
    ...(f ? { f } : { c, g: p.g ? 1 : 0, p: int(p.p) ? p.p >>> 0 : 0, ...(Number.isFinite(p.gone) ? { gone: p.gone } : {}) }),
  });
}
/** @returns {Follower|null} */
export function cleanFollower(/** @type {any} */ p) {
  if (!int(p?.i) || !int(p.c)) return null;
  const st = ['with', 'wait', 'home', 'rest'].includes(p.st) ? p.st : 'home', max = num(p.max, 1, 1e5, 0);
  return /** @type {any} */ ({
    i: p.i, name: text(p.name, 32) || 'Follower', c: p.c, g: p.g ? 1 : 0, p: int(p.p) ? p.p >>> 0 : 0, pow: Math.round(num(p.pow, -1, 1, 0)), st, say: words(p.say),
    ...(st === 'rest' ? { until: num(p.until, 0, 1e12, 0) } : {}), ...(max ? { max, hp: num(p.hp, 1, max, max) } : {}), ...cleanSquad(p),   // THE SQUAD (systems/squad/): what they can do, their job and their arms
  });
}
function cleanDesign(/** @type {any} */ d) {
  const parts = (Array.isArray(d?.parts) ? d.parts : []).slice(0, DESIGN_PARTS).map((/** @type {any} */ p) => { const a = thing(p), o = point(p?.o); return a && o ? { ...a, o: o.map(cm) } : null; }).filter(Boolean);
  return parts.length ? { name: text(d.name, 32) || 'Design', parts } : null;
}
const list = (/** @type {any} */ v, /** @type {(x: any) => any} */ clean, /** @type {number} */ max) => {
  const seen = new Set(), out = [];
  for (const x of Array.isArray(v) ? v : []) { const c = clean(x); if (!c || (c.i != null && seen.has(c.i))) continue; seen.add(c.i); out.push(c); if (out.length >= max) break; }
  return out;
};
export function cleanWorld(/** @type {any} */ d) {
  const w = { v: 1, pieces: list(d?.pieces, cleanPiece, PIECES_MAX), folk: list(d?.folk, cleanPerson, FOLK_MAX), crew: list(d?.crew, cleanFollower, CREW_MAX), designs: (Array.isArray(d?.designs) ? d.designs : []).map(cleanDesign).filter(Boolean).slice(0, DESIGNS_MAX), next: 1 };
  w.next = 1 + [...w.pieces, ...w.folk, ...w.crew].reduce((m, x) => Math.max(m, x.i), 0);
  return w;
}

let _w = cleanWorld(null), _rev = 0;
const _undo = /** @type {string[]} */ ([]);
const _told = /** @type {Set<(loaded: boolean) => void>} */ (new Set());
/** The player's own making, live. */
export const creation = () => _w;
export const creationRev = () => _rev;
export const onCreation = (/** @type {(loaded: boolean) => void} */ fn) => { _told.add(fn); return () => _told.delete(fn); };
/** Something in it changed. */
export function touched(loaded = false) { _rev++; for (const fn of _told) { try { fn(loaded); } catch (e) { console.warn('[creator]', /** @type {any} */ (e)?.message ?? e); } } }
export const nextId = () => _w.next++;

let _held = /** @type {{ p: any, person: boolean }|null} */ (null);
/** What was taken up to be moved, until it is set down again. */
export const holding = (/** @type {{ p: any, person: boolean }|null} */ h) => { _held = h; };
const setWorld = (/** @type {any} */ d) => { _w = cleanWorld(d); _undo.length = 0; _held = null; touched(true); };
registerModSaveData(CREATOR_VENDOR, {
  newSaveData: () => ({ v: 1 }),
  getSaveData: () => { const d = JSON.parse(JSON.stringify(_w)), h = _held; if (h) d[h.person ? 'folk' : 'pieces'].push(h.p); const { next, ...w } = cleanWorld(d); return w; },   // one being moved is saved where it stood
  restoreSaveData: setWorld,
});

// ---- UNDO: what stands in the world, as it stood before each change
const UNDO_MAX = 20;
export function remember() { _undo.push(JSON.stringify({ pieces: _w.pieces, folk: _w.folk })); if (_undo.length > UNDO_MAX) _undo.shift(); }
export const forgetUndo = () => { _undo.length = 0; };
export const undoCount = () => _undo.length;
export function undo() {
  const was = _undo.pop();
  if (!was) return false;
  const d = JSON.parse(was);
  _w.pieces = list(d.pieces, cleanPiece, PIECES_MAX); _w.folk = list(d.folk, cleanPerson, FOLK_MAX);
  touched();
  return true;
}

// ---- the deeds
/** @returns {Piece|null} */
export function addPiece(/** @type {any} */ p) {
  if (_w.pieces.length >= PIECES_MAX) return null;
  const c = cleanPiece({ ...p, i: nextId() });
  if (c) _w.pieces.push(c);
  return c;
}
/** @returns {Person|null} */
export function addPerson(/** @type {any} */ p) {
  if (_w.folk.length >= FOLK_MAX) return null;
  const c = cleanPerson({ ...p, i: nextId() });
  if (c) _w.folk.push(c);
  return c;
}
/** @returns {Follower|null} */
export function addFollower(/** @type {any} */ p) {
  if (_w.crew.length >= CREW_MAX) return null;
  const c = cleanFollower({ ...p, i: nextId() });
  if (c) _w.crew.push(c);
  return c;
}
export const pieceOf = (/** @type {number} */ i) => _w.pieces.find((p) => p.i === i) ?? null;
export const personOf = (/** @type {number} */ i) => _w.folk.find((p) => p.i === i) ?? null;
export const followerOf = (/** @type {number} */ i) => _w.crew.find((p) => p.i === i) ?? null;
export function dropThing(/** @type {number} */ i) {
  for (const k of /** @type {const} */ (['pieces', 'folk', 'crew'])) { const at = _w[k].findIndex((/** @type {any} */ p) => p.i === i); if (at >= 0) return _w[k].splice(at, 1)[0]; }
  return null;
}
/** A point's offset turned by `deg` about up, as trs turns a model. */
export function spun(/** @type {number} */ deg, /** @type {number} */ x, /** @type {number} */ z) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  return [c * x + s * z, -s * x + c * z];
}
/** Pieces kept as one design: their places told from the middle of them, on the lowest one's foot. */
export function designOf(/** @type {string} */ name, /** @type {Piece[]} */ pieces) {
  const ps = pieces.slice(0, DESIGN_PARTS);
  if (!ps.length) return null;
  const mid = [0, 2].map((k) => (Math.min(...ps.map((p) => p.n[k])) + Math.max(...ps.map((p) => p.n[k]))) / 2), low = Math.min(...ps.map((p) => p.n[1]));
  return cleanDesign({ name, parts: ps.map(({ i, n, ...p }) => ({ ...p, o: [n[0] - mid[0], n[1] - low, n[2] - mid[1]] })) });
}
/** A design's parts as pieces, its middle at `n`, turned `yaw` and grown `s`. */
export function designAt(/** @type {any} */ d, /** @type {number[]} */ n, yaw = 0, s = 1) {
  return d.parts.map((/** @type {any} */ { o, ...p }) => { const [x, z] = spun(yaw, o[0] * s, o[2] * s); return { ...p, n: [n[0] + x, n[1] + o[1] * s, n[2] + z], y: wrap(p.y + yaw), s: num(p.s * s, SIZE_MIN, SIZE_MAX, 1) }; });
}

// ---- CO-OP: what a friend made is seen, stood on and talked to, and only its maker changes it
export const wordOf = () => ({ v: 1, p: _w.pieces, f: _w.folk.filter((p) => p.f) });   // a made fighter is a body, and rides with the bodies
export function readWord(/** @type {any} */ d) { return { pieces: list(d?.p, cleanPiece, PIECES_MAX), folk: list(d?.f, cleanPerson, FOLK_MAX).filter((p) => p.f) }; }
