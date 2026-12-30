// @ts-check
// DWEMER (Daggerfall Ultimate), THE RECORD AND ITS RULES: the devices taken from fallen Dwemer machines, the parts a player holds,
// what is glued to what, and what a part fused to a weapon, a shield or arrows does. After Tears of the Kingdom's powers.
// scenes/dwemerHost.js stands the machines, dwemerFuse.js plays the fusions, dwemerDesk.js is the bar's pages. Never on a public server.
//
// A MACHINE is parts about one point: `n` that point in metres of the whole world (as the Creator's), `y` its heading (radians), each
// part `{ k, o, r }` - its kind, its middle from that point, its turn (a column-major 3x3). A `k` of 'm:<id>' is one of the game's own models.
import { registerModSaveData } from '../modSaveData.js';
import { t } from '../textManager.js';

export const DWEMER_VENDOR = 'dff-dwemer';
export const DEVICES = Object.freeze(['ultrahand', 'fuse', 'ascend', 'recall', 'autobuild']);
/** The machine felled that gives each device: one attack beaten gives them all. */
export const DEVICE_AT = Object.freeze([1, 3, 6, 10, 15]);
export const MACHINES_MAX = 12, PARTS_MAX = 24, PLANS_MAX = 8, SCRAP_PER_PART = 3;
/** The Dwemer's machines, by their mobile: the Centurion Sphere, the Iron Golem, the Steam Centurion, and (in an attack) the spider. */
export const DWEMER_MOBILES = Object.freeze([289, 270, 290]);

/** Each part: half its size (m), its weight, how often it drops. `push` along its own up, `burn` s a rocket lasts. */
export const PARTS = Object.freeze({
  plate: Object.freeze({ h: [1.1, 0.09, 1.1], w: 1, drop: 9 }),
  beam: Object.freeze({ h: [0.16, 0.16, 1.8], w: 0.8, drop: 7 }),
  wheel: Object.freeze({ h: [0.16, 0.5, 0.5], w: 0.5, drop: 8 }),
  helm: Object.freeze({ h: [0.4, 0.55, 0.3], w: 0.4, drop: 4 }),
  fan: Object.freeze({ h: [0.6, 0.16, 0.6], w: 0.4, drop: 6, push: 17 }),
  rocket: Object.freeze({ h: [0.24, 0.6, 0.24], w: 0.4, drop: 6, push: 40, burn: 6 }),
  hover: Object.freeze({ h: [0.8, 0.14, 0.8], w: 0.5, drop: 4 }),
  flame: Object.freeze({ h: [0.28, 0.3, 0.45], w: 0.4, drop: 5 }),
  coil: Object.freeze({ h: [0.3, 0.7, 0.3], w: 0.5, drop: 4 }),
  core: Object.freeze({ h: [0.32, 0.32, 0.32], w: 0.4, drop: 3 }),
  log: Object.freeze({ h: [0.28, 0.28, 2.1], w: 1.4, drop: 0 }),
  boulder: Object.freeze({ h: [0.75, 0.62, 0.7], w: 3, drop: 0 }),
});
export const PART_IDS = Object.freeze(Object.keys(PARTS).filter((k) => /** @type {any} */ (PARTS)[k].drop > 0));
export const isPart = (/** @type {any} */ k) => typeof k === 'string' && (Object.hasOwn(PARTS, k) || /^m:\d{1,7}$/.test(k));
const NAME = /** @type {Record<string, [string, string]>} */ ({
  plate: ['Dwarven Plate', 'A floor or a wall. Glue the rest to it.'], beam: ['Dwarven Beam', 'Long and strong, for frames and bridges.'],
  wheel: ['Dwarven Wheel', 'Rolls the machine forward while it stands on the ground.'], helm: ['Steering Helm', 'Stand on the machine: it goes where you look.'],
  fan: ['Steam Fan', 'Pushes the way it points. Two lift a small machine, and a helm lets you fly it.'], rocket: ['Steam Rocket', 'A strong push for six seconds, the way it points.'],
  hover: ['Hover Stone', 'Holds the machine still in the air.'], flame: ['Flame Spout', 'Burns enemies in front of it.'],
  coil: ['Shock Coil', 'Shocks enemies near it.'], core: ['Soul Core', 'A bomb: it bursts when a machine hits hard. Good to fuse.'],
  log: ['Log', 'A tree you pulled up.'], boulder: ['Boulder', 'Torn out of the ground. Heavy.'],
});
export const partName = (/** @type {string} */ k) => (NAME[k] ? t(`dff.dw.part.${k}`, NAME[k][0]) : t('dff.dw.part.thing', 'Object'));
export const partSays = (/** @type {string} */ k) => (NAME[k] ? t(`dff.dw.say.${k}`, NAME[k][1]) : '');
const DEV = /** @type {Record<string, string>} */ ({ ultrahand: 'Ultrahand', fuse: 'Fuse', ascend: 'Ascend', recall: 'Recall', autobuild: 'Autobuild' });
export const deviceName = (/** @type {string} */ d) => t(`dff.dw.dev.${d}`, DEV[d] ?? d);

// ---- 3x3 turns, column-major
export const EYE = Object.freeze([1, 0, 0, 0, 1, 0, 0, 0, 1]);
export const mul3 = (/** @type {ArrayLike<number>} */ a, /** @type {ArrayLike<number>} */ b) => { const r = new Array(9); for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) r[c * 3 + i] = a[i] * b[c * 3] + a[3 + i] * b[c * 3 + 1] + a[6 + i] * b[c * 3 + 2]; return r; };
export const app3 = (/** @type {ArrayLike<number>} */ m, /** @type {ArrayLike<number>} */ v) => [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]];
export const inv3 = (/** @type {ArrayLike<number>} */ m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
/** The turn that carries +z to (sin a, 0, cos a), as the look does. */
export const yaw3 = (/** @type {number} */ a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 1, 0, s, 0, c]; };
/** A turn of `a` about a unit axis. */
export function axis3(/** @type {number[]} */ [x, y, z], /** @type {number} */ a) {
  const c = Math.cos(a), s = Math.sin(a), k = 1 - c;
  return [c + x * x * k, y * x * k + z * s, z * x * k - y * s, x * y * k - z * s, c + y * y * k, z * y * k + x * s, x * z * k + y * s, y * z * k - x * s, c + z * z * k];
}

/** @typedef {{ k: string, o: number[], r: number[], h?: number[], s?: number }} Part */
/** @typedef {{ i: number, n: number[], y: number, parts: Part[], on?: boolean }} Machine */
export const halfOf = (/** @type {Part} */ p) => p.h ?? /** @type {any} */ (PARTS)[p.k]?.h ?? [0.5, 0.5, 0.5];
export const weightOf = (/** @type {Part[]} */ parts) => parts.reduce((n, p) => n + (/** @type {any} */ (PARTS)[p.k]?.w ?? Math.max(0.3, Math.min(8, halfOf(p)[0] * halfOf(p)[1] * halfOf(p)[2] * 5))), 0);
export const has = (/** @type {Part[]} */ parts, /** @type {string} */ k) => parts.some((p) => p.k === k);
/** How far a machine's farthest corner is from its point. */
export const radiusOf = (/** @type {Part[]} */ parts) => parts.reduce((r, p) => Math.max(r, Math.hypot(...p.o) + Math.hypot(...halfOf(p))), 0.2);
/** The parts turned about the machine's point. */
export const turnParts = (/** @type {Part[]} */ parts, /** @type {number[]} */ m) => { for (const p of parts) { p.o = app3(m, p.o); p.r = mul3(m, p.r); } };
/** The machine's point put in the middle of its parts; answers how far it moved, in its own frame. */
export function recentre(/** @type {Part[]} */ parts) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) { const h = halfOf(p); for (let k = 0; k < 3; k++) { const e = Math.abs(p.r[k]) * h[0] + Math.abs(p.r[3 + k]) * h[1] + Math.abs(p.r[6 + k]) * h[2]; lo[k] = Math.min(lo[k], p.o[k] - e); hi[k] = Math.max(hi[k], p.o[k] + e); } }
  const c = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2);
  for (const p of parts) p.o = p.o.map((v, k) => v - c[k]);
  return c;
}
/** Where a part takes glue, in its own frame: the middle of each side, and the corners of a flat one's edges. */
export function socketsOf(/** @type {Part} */ p) {
  const [x, y, z] = halfOf(p), out = [[0, y, 0], [0, -y, 0], [x, 0, 0], [-x, 0, 0], [0, 0, z], [0, 0, -z]];
  if (x > 0.7 && z > 0.7) for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) for (const c of [y, -y]) out.push([a * x, c, b * z]);
  if (z > 1.2) for (const b of [-0.8, 0.8]) for (const c of [y, -y]) out.push([0, c, b * z]);
  return out;
}
/** The nearest two sockets of two machines, `[here, there, gap]` in the world, or null past `reach`. `A`, `B`: { at, R, parts }. */
export function glueSpot(/** @type {any} */ A, /** @type {any} */ B, reach = 1.7) {
  const pts = (/** @type {any} */ M) => M.parts.flatMap((/** @type {Part} */ p) => socketsOf(p).map((s) => { const q = app3(p.r, s), w = app3(M.R, [p.o[0] + q[0], p.o[1] + q[1], p.o[2] + q[2]]); return [M.at[0] + w[0], M.at[1] + w[1], M.at[2] + w[2]]; }));
  const a = pts(A), b = pts(B);
  let best = null, d = reach;
  for (const p of a) for (const q of b) { const g = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (g < d) { d = g; best = [p, q, g]; } }
  return best;
}
/** Machine A's parts as parts of B, A moved by `by`. */
export function joined(/** @type {any} */ A, /** @type {any} */ B, by = [0, 0, 0]) {
  const back = inv3(B.R), r = mul3(back, A.R);
  return A.parts.map((/** @type {Part} */ p) => { const w = app3(A.R, p.o), o = app3(back, [A.at[0] + by[0] + w[0] - B.at[0], A.at[1] + by[1] + w[1] - B.at[1], A.at[2] + by[2] + w[2] - B.at[2]]); return { ...p, o, r: mul3(r, p.r) }; });
}

// ---- the record
const r3 = (/** @type {number} */ v) => Math.round(v * 1000) / 1000;
const nums = (/** @type {any} */ a, /** @type {number} */ n, /** @type {number} */ most) => Array.isArray(a) && a.length === n && a.every((v) => Number.isFinite(v) && Math.abs(v) <= most);
const count = (/** @type {any} */ v) => (Number.isSafeInteger(v) && v > 0 ? Math.min(v, 9999) : 0);
/** @returns {Part|null} */
export function cleanPart(/** @type {any} */ p) {
  if (!isPart(p?.k) || !nums(p.o, 3, 40) || !nums(p.r, 9, 1.01)) return null;
  return { k: p.k, o: p.o.map(r3), r: p.r.map((/** @type {number} */ v) => Math.round(v * 1e5) / 1e5), ...(p.k.startsWith('m:') && nums(p.h, 3, 12) ? { h: p.h.map(r3) } : {}), ...(Number.isFinite(p.s) ? { s: Math.max(0.2, Math.min(5, p.s)) } : {}) };
}
export const cleanParts = (/** @type {any} */ a) => (Array.isArray(a) ? a : []).slice(0, PARTS_MAX).map(cleanPart).filter((p) => p !== null);
/** @returns {Machine|null} */
export function cleanMachine(/** @type {any} */ m) {
  const parts = cleanParts(m?.parts);
  return parts.length && Number.isSafeInteger(m.i) && nums(m.n, 3, 1e8) && Number.isFinite(m.y) ? { i: m.i, n: m.n.map(r3), y: r3(m.y), parts, ...(m.on ? { on: true } : {}) } : null;
}
const fuseRow = (/** @type {any} */ f) => (f && typeof f.id === 'string' && Object.hasOwn(FUSIONS, f.id) && count(f.n) ? { id: f.id, n: count(f.n) } : null);
export function cleanRecord(/** @type {any} */ d) {
  const parts = /** @type {Record<string, number>} */ ({}), blades = /** @type {Record<string, any>} */ ({}), shields = /** @type {Record<string, any>} */ ({});
  for (const k of [...PART_IDS, 'log', 'boulder']) { const n = count(d?.parts?.[k]); if (n) parts[k] = n; }
  for (const [to, from] of [[blades, d?.blades], [shields, d?.shields]]) for (const [k, f] of Object.entries(from ?? {}).slice(0, 60)) { const c = fuseRow(f); if (c && k.length < 120) to[k] = c; }
  return { v: 1, kills: count(d?.kills), devices: DEVICES.filter((x) => d?.devices?.includes?.(x)), parts, scrap: count(d?.scrap), blades, shields, arrows: fuseRow(d?.arrows),
    plans: (Array.isArray(d?.plans) ? d.plans : []).slice(0, PLANS_MAX).map((/** @type {any} */ p) => ({ name: String(p?.name ?? '').slice(0, 32), parts: cleanParts(p?.parts) })).filter((/** @type {any} */ p) => p.parts.length),
    machines: /** @type {Machine[]} */ ((Array.isArray(d?.machines) ? d.machines : []).slice(0, MACHINES_MAX).map(cleanMachine).filter(Boolean)) };
}
let R = cleanRecord({}), rev = 0;
export const dwemer = () => R;
export const dwemerRev = () => rev;
export const setDwemer = (/** @type {any} */ d) => { R = cleanRecord(d); rev++; };
export const owns = (/** @type {string} */ dev) => R.devices.includes(dev);
registerModSaveData(DWEMER_VENDOR, { newSaveData: () => ({ v: 1 }), getSaveData: () => JSON.parse(JSON.stringify(cleanRecord(R))), restoreSaveData: setDwemer });

export const partCount = (/** @type {string} */ k) => R.parts[k] ?? 0;
export function givePart(/** @type {string} */ k, n = 1) { const v = partCount(k) + n; if (v > 0) R.parts[k] = v; else delete R.parts[k]; }

/** What a felled machine leaves: `{ devices, parts, scrap }`, put in the record. A boss gives every device left and a great deal more. */
export function loot(/** @type {{ boss?: boolean, rand?: () => number }} */ { boss = false, rand = Math.random } = {}) {
  R.kills++;
  const devices = DEVICES.filter((d, i) => !owns(d) && (boss || R.kills >= DEVICE_AT[i]));
  R.devices = DEVICES.filter((d) => owns(d) || devices.includes(d));
  const got = /** @type {Record<string, number>} */ ({}), all = PART_IDS.reduce((n, k) => n + /** @type {any} */ (PARTS)[k].drop, 0);
  const one = () => { let at = rand() * all; for (const k of PART_IDS) { at -= /** @type {any} */ (PARTS)[k].drop; if (at < 0) return k; } return PART_IDS[0]; };
  if (devices.includes('ultrahand')) Object.assign(got, { plate: 2, wheel: 4, helm: 1, fan: 2 });   // enough to build with at once
  for (let i = 0, n = boss ? 14 : 1 + (rand() < 0.35 ? 1 : 0); i < n; i++) { const k = one(); got[k] = (got[k] ?? 0) + 1; }
  for (const [k, n] of Object.entries(got)) givePart(k, n);
  const scrap = boss ? 40 : 1 + Math.floor(rand() * 3);
  R.scrap += scrap;
  return { devices, parts: got, scrap };
}
/** The console's `dwemer`: every device, at least `each` of every part, and scrap to build with. */
export function giveAll(each = 20, scrap = 500) {
  R.devices = [...DEVICES];
  for (const k of [...PART_IDS, 'log', 'boulder']) R.parts[k] = Math.max(partCount(k), each);
  R.scrap = Math.max(R.scrap, scrap);
}
export function lootSays(/** @type {any} */ l) {
  const parts = Object.entries(l.parts).map(([k, n]) => `${partName(k)}${n > 1 ? ` x${n}` : ''}`).join(', ');
  const got = t('dff.dw.got', 'Dwemer salvage: {parts}, {n} scrap.', { parts, n: l.scrap });
  return l.devices.length ? `${t('dff.dw.gotDev', 'You take a Dwemer device: {d}! Open Menu, Actions, Dwemer Mode.', { d: l.devices.map(deviceName).join(', ') })} ${got}` : got;
}

// ---- schematics
export const partCounts = (/** @type {Part[]} */ parts) => { const c = /** @type {Record<string, number>} */ ({}); for (const p of parts) c[p.k] = (c[p.k] ?? 0) + 1; return c; };
/** What a schematic asks: from the parts lying near (`near` counts), from the bag, and the scrap the rest is made of. */
export function planCost(/** @type {Part[]} */ parts, /** @type {Record<string, number>} */ near = {}) {
  const lying = /** @type {Record<string, number>} */ ({}), bag = /** @type {Record<string, number>} */ ({});
  let missing = 0;
  for (const [k, n] of Object.entries(partCounts(parts))) { const a = Math.min(n, near[k] ?? 0), b = Math.min(n - a, partCount(k)); if (a) lying[k] = a; if (b) bag[k] = b; missing += n - a - b; }
  return { lying, bag, missing, scrap: missing * SCRAP_PER_PART };
}
export function savePlan(/** @type {Part[]} */ from) {
  if (R.plans.length >= PLANS_MAX) return null;
  const parts = cleanParts(JSON.parse(JSON.stringify(from)));
  if (parts.length < 2) return null;
  const c = partCounts(parts), what = c.wheel ? 'cart' : c.fan && c.helm ? 'flyer' : c.rocket ? 'rocket' : c.flame || c.coil ? 'trap' : 'frame';
  const NAMES = /** @type {Record<string, string>} */ ({ cart: t('dff.dw.plan.cart', 'Cart'), flyer: t('dff.dw.plan.flyer', 'Flyer'), rocket: t('dff.dw.plan.rocket', 'Rocket'), trap: t('dff.dw.plan.trap', 'Trap'), frame: t('dff.dw.plan.frame', 'Frame') });
  const n = R.plans.filter((/** @type {any} */ p) => p.name.startsWith(NAMES[what])).length + 1, plan = { name: n > 1 ? `${NAMES[what]} ${n}` : NAMES[what], parts };
  R.plans.push(plan);
  return plan;
}

// ---- FUSE: what each thing does. `ing` an ingredient or gem (its template), else `part`. `w` on a weapon, `s` a shield, `a` arrows; `n` how many uses.
const F = (/** @type {any} */ o) => Object.freeze(o);
export const FUSIONS = /** @type {Record<string, any>} */ (F({
  boulder: F({ part: 'boulder', w: F({ mul: 1.25, slam: true, n: 30 }) }),
  log: F({ part: 'log', w: F({ mul: 1.1, reach: 1.1, n: 30 }) }),
  beam: F({ part: 'beam', w: F({ mul: 1.2, reach: 1.4, n: 60 }) }),
  plate: F({ part: 'plate', w: F({ mul: 1.3, n: 60 }), s: F({ surf: true, n: 40 }) }),
  rocket: F({ part: 'rocket', w: F({ mul: 1.1, slam: true, blast: 0.4, n: 20 }), s: F({ launch: true, n: 5 }) }),
  fan: F({ part: 'fan', w: F({ mul: 1.1, slam: true, n: 45 }), s: F({ gust: true, n: 20 }) }),
  flame: F({ part: 'flame', w: F({ mul: 1.1, el: 'fire', n: 45 }), s: F({ el: 'fire', n: 25 }), a: F({ el: 'fire', n: 12 }) }),
  coil: F({ part: 'coil', w: F({ mul: 1.1, el: 'shock', n: 45 }), s: F({ el: 'shock', n: 25 }), a: F({ el: 'shock', n: 12 }) }),
  core: F({ part: 'core', w: F({ mul: 1.2, blast: 0.8, n: 15 }), s: F({ leap: true, n: 6 }), a: F({ blast: 1, n: 8 }) }),
  ruby: F({ ing: 0, w: F({ mul: 1.15, el: 'fire', n: 50 }), a: F({ el: 'fire', n: 10 }) }),
  sapphire: F({ ing: 2, w: F({ mul: 1.15, el: 'frost', n: 50 }), a: F({ el: 'frost', n: 10 }) }),
  amber: F({ ing: 7, w: F({ mul: 1.15, el: 'shock', n: 50 }), a: F({ el: 'shock', n: 10 }) }),
  emerald: F({ ing: 1, w: F({ mul: 1.1, el: 'poison', n: 50 }), a: F({ el: 'poison', n: 10 }) }),
  diamond: F({ ing: 3, w: F({ mul: 1.5, n: 80 }), a: F({ mul: 1.4, n: 10 }) }),
  sulphur: F({ ing: 69, a: F({ blast: 0.8, n: 6 }) }),
  tusk: F({ ing: 34, w: F({ mul: 1.3, n: 40 }) }),
  tooth: F({ ing: 56, w: F({ mul: 1.2, n: 40 }), a: F({ mul: 1.2, n: 10 }) }),
  sting: F({ ing: 47, w: F({ mul: 1.2, el: 'poison', n: 40 }), a: F({ el: 'poison', n: 10 }) }),
  unicorn: F({ ing: 37, w: F({ mul: 1.4, reach: 0.9, n: 60 }) }),
  dscale: F({ ing: 46, w: F({ mul: 1.35, el: 'fire', n: 60 }), s: F({ el: 'fire', n: 30 }) }),
  eye: F({ ing: 51, a: F({ home: true, n: 10 }) }),
  feather: F({ ing: 52, a: F({ far: 1.6, n: 12 }) }),
  poppy: F({ ing: 24, a: F({ muddle: true, n: 6 }) }),
  ecto: F({ ing: 39, a: F({ smoke: true, n: 8 }) }),
}));
const DOES = /** @type {Record<string, () => string>} */ ({ fire: () => t('dff.dw.f.fire', 'fire'), frost: () => t('dff.dw.f.frost', 'frost that slows'), shock: () => t('dff.dw.f.shock', 'shock that jumps'), poison: () => t('dff.dw.f.poison', 'poison') });
/** What a fusion does, in a few words. @param {any} e */
export function fusionSays(e) {
  const out = [];
  if (e.mul) out.push(t('dff.dw.f.mul', '+{n}% damage', { n: Math.round((e.mul - 1) * 100) }));
  if (e.reach) out.push(t('dff.dw.f.reach', 'longer reach'));
  if (e.slam) out.push(t('dff.dw.f.slam', 'knocks back'));
  if (e.el) out.push(DOES[e.el]());
  if (e.blast) out.push(t('dff.dw.f.blast', 'explodes'));
  if (e.surf) out.push(t('dff.dw.f.surf', 'raise it on the ground to slide'));
  if (e.launch) out.push(t('dff.dw.f.launch', 'look up and raise it to launch'));
  if (e.leap) out.push(t('dff.dw.f.leap', 'jump while blocking to leap high'));
  if (e.gust) out.push(t('dff.dw.f.gust', 'raise it to blow enemies back'));
  if (e.home) out.push(t('dff.dw.f.home', 'seeks its target'));
  if (e.far) out.push(t('dff.dw.f.far', 'flies faster and farther'));
  if (e.muddle) out.push(t('dff.dw.f.muddle', 'enemies fight each other'));
  if (e.smoke) out.push(t('dff.dw.f.smoke', 'smoke hides you'));
  return `${out.join(', ')} (${t('dff.dw.f.uses', '{n} uses', { n: e.n })})`;
}
export const SLOTS = Object.freeze(['w', 's', 'a']);
/** A weapon or a shield as the record knows it: its make, never a field of the item, so the item itself stays the game's own. */
export const gearKey = (/** @type {any} */ it) => (it ? `${it.templateIndex}|${it.nativeMaterialValue ?? it.material ?? ''}|${it.legendary ?? it.artifact ?? ''}|${String(it.name ?? '').slice(0, 60)}` : '');
export const bladeFusion = (/** @type {any} */ it) => (it ? R.blades[gearKey(it)] ?? null : null);
export const shieldFusion = (/** @type {any} */ it) => (it ? R.shields[gearKey(it)] ?? null : null);
/** One use spent; answers the effect, or null. `where` 'blades', 'shields' or 'arrows'. */
export function useFusion(/** @type {'blades'|'shields'|'arrows'} */ where, /** @type {string} */ key = '') {
  const f = where === 'arrows' ? R.arrows : R[where][key];
  if (!f) return null;
  const e = FUSIONS[f.id][where === 'blades' ? 'w' : where === 'shields' ? 's' : 'a'];
  if (--f.n <= 0) { if (where === 'arrows') R.arrows = null; else delete R[where][key]; }
  return { ...e, id: f.id, last: f.n <= 0 };
}
export const _resetDwemerForTests = () => { R = cleanRecord({}); rev++; };
