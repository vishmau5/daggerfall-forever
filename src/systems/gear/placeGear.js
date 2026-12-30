// Daggerfall Ultimate - PLACE ANYWHERE, BUILD AND TRAP (inspired by The Long Road's placement mode, by Smackdragon; this
// is the port's own code. It draws Daggerfall's own pictures and models, and paints its traps in code - none of the
// mod's files ship here).
//
// Three kinds of piece, all bought at General Stores and Pawn Shops (or `gear` at the console) and USED from the pack:
//   - CAMP PIECES (chest, lanterns, furniture...): a container on the ground wearing the piece's own picture - open it
//     to store things, take the piece back out to pack it up. Lanterns, candles and torches give light.
//   - BUILDING PIECES (wall, window wall, doorway, floor, ceiling, post, stair): Daggerfall's own interior kit models
//     (world/interior/fabricInterior.js's kit - 3.2 m cells, 3.225 m storeys), snapped to a world grid, solid to walk on
//     and against, drawn from both sides, in nine styles. A stack is used one piece at a time.
//   - TRAPS (bear trap, spike plate, caltrops, alarm bell): set down like a camp piece; a foe that steps on one is caught,
//     cut or slowed, and an alarm rings. A sprung bear trap sets itself again after a while. They never hurt the player.
// A Builder's Hammer packs any piece up: use it, aim at the piece, Pack up.
//
// The placing: the pack closes and the piece stands where it will stand, ahead of the player (walk and turn to aim it),
// with a bar at the top of the screen (Closer / Farther, Up / Down, Turn, Style, Place, Cancel; keys [ ] - = , . s
// Enter Backspace). OUTDOORS ONLY, as The Long Road's camping gear is.
//
// THE REGISTRY IS THE TRUTH. Every piece placed lives here in native coordinates, saved with the game
// (registerModSaveData). The world host's ground piles (scenes/droppedLoot.js) show the flat pieces near the player and
// this module draws the models near it and lends them to the collider; all are stood again from here after a load, a
// fast travel or a far walk. The world's own snapshots leave the piles out (droppedLoot.js `placed`).
import { registerCustomTemplates, registerCustomItemGroup, registerItemUseHandler, registerOwnItemImage, registerTemplateLore, setItemFields, mintCondition } from '../item/itemTemplates.js';
import { registerModSaveData } from '../modSaveData.js';
import { addVendorTextures } from '../textureReplacement.js';
import { playerDoor } from '../playerDoor.js';
import { tacticsNow } from '../../ai/tacticsClock.js';
import { trs, multiply } from '../../world/mat4.js';
import { localAabb } from '../../render/frustum.js';
import { eatFood } from '../survival/items.js';   // FARM: a crop is eaten by the survival law, as Cooking's dishes are
import { registerFoods } from '../survival/food.js';
import { survivalOn, survivalRules } from '../survival/switch.js';
import { SURVIVAL_RULES } from '../survival/difficulty.js';
import { worldMinutes } from '../worldTick.js';
import { getInteractionMode, setInteractionMode, onInteractionModeChange } from '../../player/interactionMode.js';
import { isTouchDevice } from '../../ui/touch/touchDevice.js';
import { t as tr } from '../textManager.js';
import { CIRCUIT_PIECES, createCircuitNodeState, cleanCircuitNodeState } from './aetheriumCircuitLaw.js';
import {
  stepCircuitNetwork,
  collectCircuitLights,
  onCircuitEntryRemoved,
  pruneCircuitWires,
  runCircuitToolAction,
  buildCircuitTabRows,
  nodeDisplayName,
  circuitLinkFrom,
  circuitLinkPin,
  clearCircuitLink,
  grantCircuitKit,
  circuitStatusSummary,
} from './aetheriumCircuit.js';

export const GEAR_VENDOR = 'dff-place-anywhere';
/** The traps' painted pictures - a pseudo-archive of this module's own (past Daggerfall's TEXTURE.000-511). */
export const GEAR_TRAP_ARCHIVE = 38995;
export const TRAP_ART = Object.freeze({ bearOpen: 0, bearShut: 1, spikes: 2, caltrops: 3, alarm: 4 });
/** FARM: the garden plot's pictures and the crops' (same pseudo-archive). */
export const FARM_ART = Object.freeze({ soil: 10, seeded: 11, sprout: 12, growing: 13, ripe: { cabbage: 20, carrots: 21, potatoes: 22, corn: 23 }, icon: { cabbage: 30, carrots: 31, potatoes: 32, corn: 33 }, seeds: 34 });
/** FARM: the crops - days to ripen (summer), what a ripe plot gives, and the chance of a seed back. */
export const CROPS = Object.freeze({
  cabbage: Object.freeze({ name: 'Cabbage', days: 3, yield: [2, 4], seedBack: 0.5, crop: 5910, seed: 5914 }),
  carrots: Object.freeze({ name: 'Carrots', days: 2, yield: [3, 5], seedBack: 0.5, crop: 5911, seed: 5915 }),
  potatoes: Object.freeze({ name: 'Potatoes', days: 4, yield: [3, 6], seedBack: 0.6, crop: 5912, seed: 5916 }),
  corn: Object.freeze({ name: 'Corn', days: 5, yield: [2, 4], seedBack: 0.5, crop: 5913, seed: 5917 }),
});

/** The pieces. `kind` flat | trap | build | tool. A flat's picture (archive a, record r); a build piece's kit model
 *  (`kit`, + 100 x style); light range (m); how high it hangs (m). */
export const GEAR_PIECES = Object.freeze([
  { t: 5880, kind: 'flat', name: 'Portable Storage Chest', a: 205, r: 22, price: 100, w: 12 },
  { t: 5881, kind: 'flat', name: 'Standing Lantern', a: 210, r: 14, price: 12, w: 1, light: 9 },
  { t: 5882, kind: 'flat', name: 'Hanging Lantern', a: 210, r: 25, price: 12, w: 1, light: 9, hang: 2.0 },
  { t: 5883, kind: 'flat', name: 'Chair', a: 200, r: 14, price: 12, w: 4 },
  { t: 5884, kind: 'flat', name: 'Table', a: 200, r: 15, price: 18, w: 8 },
  { t: 5885, kind: 'flat', name: 'Bench', a: 200, r: 14, price: 14, w: 6 },
  { t: 5886, kind: 'flat', name: 'Carpet', a: 204, r: 6, price: 20, w: 3 },
  { t: 5887, kind: 'flat', name: 'Pot', a: 205, r: 41, price: 6, w: 1.5 },
  { t: 5888, kind: 'flat', name: 'Books', a: 216, r: 40, price: 8, w: 2 },
  { t: 5889, kind: 'flat', name: 'Skull Candle', a: 210, r: 2, price: 4, w: 0.5, light: 5 },
  { t: 5890, kind: 'flat', name: 'Candlestick', a: 210, r: 5, price: 8, w: 0.75, light: 5 },
  { t: 5891, kind: 'flat', name: 'Standing Torch', a: 210, r: 20, price: 6, w: 1.5, light: 10 },
  { t: 5892, kind: 'flat', name: 'Painting', a: 211, r: 57, price: 15, w: 2, hang: 1.4 },
  { t: 5893, kind: 'flat', name: 'Mounted Torch', a: 210, r: 16, price: 8, w: 1.5, light: 10, hang: 1.6 },
  { t: 5894, kind: 'flat', name: 'Hanging Lamp', a: 210, r: 8, price: 10, w: 1, light: 9, hang: 2.0 },
  { t: 5895, kind: 'flat', name: 'Hanging Plant', a: 213, r: 13, price: 6, w: 1, hang: 2.0 },
  { t: 5896, kind: 'trap', trap: 'bear', name: 'Bear Trap', a: GEAR_TRAP_ARCHIVE, r: TRAP_ART.bearOpen, price: 45, w: 4 },
  { t: 5897, kind: 'trap', trap: 'spikes', name: 'Spike Trap', a: GEAR_TRAP_ARCHIVE, r: TRAP_ART.spikes, price: 60, w: 6 },
  { t: 5898, kind: 'trap', trap: 'caltrops', name: 'Caltrops', a: GEAR_TRAP_ARCHIVE, r: TRAP_ART.caltrops, price: 20, w: 1 },
  { t: 5899, kind: 'trap', trap: 'alarm', name: 'Alarm Bell', a: GEAR_TRAP_ARCHIVE, r: TRAP_ART.alarm, price: 25, w: 2 },
  { t: 5900, kind: 'build', part: 'wall', name: 'Wall', kit: 3004, price: 15, w: 6, a: 209, r: 2 },
  { t: 5901, kind: 'build', part: 'wall', name: 'Window Wall', kit: 3018, price: 20, w: 6, a: 209, r: 2 },
  { t: 5902, kind: 'build', part: 'wall', name: 'Doorway', kit: 3000, price: 15, w: 5, a: 209, r: 2 },
  { t: 5903, kind: 'build', part: 'floor', name: 'Floor', kit: 1000, price: 10, w: 5, a: 209, r: 2 },
  { t: 5904, kind: 'build', part: 'ceiling', name: 'Ceiling', kit: 2000, price: 10, w: 5, a: 209, r: 2 },
  { t: 5905, kind: 'build', part: 'post', name: 'Post', kit: 4000, price: 5, w: 2, a: 209, r: 2 },
  { t: 5906, kind: 'build', part: 'stair', name: 'Stair', kit: 31023, price: 40, w: 12, a: 209, r: 2 },
  { t: 5907, kind: 'tool', name: "Builder's Hammer", a: 211, r: 29, price: 20, w: 1.5 },
  { t: 5918, kind: 'flat', farm: true, name: 'Garden Plot', a: GEAR_TRAP_ARCHIVE, r: FARM_ART.soil, price: 30, w: 10 },
  ...Object.entries(CROPS).flatMap(([id, c]) => [
    { t: c.seed, kind: 'seed', crop: id, name: `${c.name} Seeds`, a: GEAR_TRAP_ARCHIVE, r: FARM_ART.seeds, price: 3, w: 0.1 },
    { t: c.crop, kind: 'crop', crop: id, name: c.name, a: GEAR_TRAP_ARCHIVE, r: FARM_ART.icon[id], price: 4, w: 0.5 },
  ]),
  ...CIRCUIT_PIECES,
].map(Object.freeze));
const BY_T = new Map(GEAR_PIECES.map((p) => [p.t, p]));
export const gearPieceOf = (item) => BY_T.get(item?.templateIndex) ?? null;
export const isGearItem = (item) => !!gearPieceOf(item);

/** The building kit's nine styles (world/interior/fabricInteriorKit.js KIT_SET_ARCHIVES' order). */
export const GEAR_STYLES = Object.freeze(['City', 'Farm', 'Mages', 'Manor', 'Merchant', 'Tavern', 'Temple', 'Village', 'Castle']);
const CELL = 3.2, STOREY = 3.225;

registerCustomTemplates(GEAR_PIECES.map((p) => ({
  group: 'MiscItems',   // the item law reads it (item/itemLaw.js templateGroups): without it a friend's game refused every piece, and the chest or shelf it lay in
  index: p.t, name: p.name, baseWeight: p.w, hitPoints: 100, basePrice: p.price, rarity: 1, stackable: p.kind === 'build' || p.kind === 'seed' || p.kind === 'crop' || p.kind === 'circuit',
  worldTextureArchive: p.a, worldTextureRecord: p.r, playerTextureArchive: 0, playerTextureRecord: 0,
})));
const LORE = {
  flat: (p) => `Use it outdoors to set it down where you choose. Open it there to store things, or take the ${p.name.toLowerCase()} back to pack it up.`,
  trap: (p) => `Use it outdoors to set it down. A foe that steps on it is ${p.trap === 'bear' ? 'caught and held' : p.trap === 'spikes' ? 'cut' : p.trap === 'caltrops' ? 'slowed and cut' : 'heard: the bell rings'}. Wire it into an Aetherium circuit to arm or disarm it remotely. It never harms you.`,
  build: (p) => `A ${p.name.toLowerCase()} of the realm's building kit. Use it outdoors: it snaps to a grid of 3.2 m cells, one storey or more up. Style picks its look.`,
  tool: () => 'Use it, aim at anything you have set down, and pack it up - with whatever it holds.',
  seed: (p) => `Stand by an empty Garden Plot and use them to sow. ${CROPS[p.crop].name} ripen in about ${CROPS[p.crop].days} days - slower in winter.`,
  crop: (p) => `Fresh from the garden. Use it to eat.`,
  circuit: (p) => `Dwemer tonal engineering component (${p.name}). Place outdoors and wire with a Dwemer Tonal Wrench to open, close, and gate Aetherium circuits and traps.`,
  ctool: (p) => (p.tool === 'wrench'
    ? 'Use outdoors to wire Aetherium conduits between sources, logic gates, and traps, or to open and close tonal switches.'
    : p.tool === 'fork'
      ? 'Use outdoors to retune Dwemer logic gates (AND, OR, NOT, XOR, NAND, LATCH, DELAY), resonator channels, and oscillator timing.'
      : 'Use outdoors to inspect any placed Aetherium device, logic gate, or wired trap.'),
};
/** FARM: the crops as food (survival/food.js registerFoods) - Apples' and Bread's kind of keeping. */
registerFoods({
  5910: { name: 'Cabbage', satiety: 90, keeps: 85, raw: false, thirst: 10, stale: 'Wilted', stack: true },
  5911: { name: 'Carrots', satiety: 60, keeps: 90, raw: false, thirst: 5, stale: 'Soft', stack: true },
  5912: { name: 'Potatoes', satiety: 120, keeps: 100, raw: false, thirst: 0, stale: 'Soft', stack: true },
  5913: { name: 'Corn', satiety: 90, keeps: 90, raw: false, thirst: 5, stale: 'Dry', stack: true },
});
function eatCrop(item, collection, ctx = {}) {
  const now = Number.isFinite(ctx.nowMinute) ? ctx.nowMinute : worldMinutes();
  if (survivalOn()) {
    const out = eatFood(item, collection, { entity: ctx.entity ?? null, now, rolls: ctx.rolls ?? Math.random, currentDay: Math.trunc(now / 1440), rules: survivalRules() ?? SURVIVAL_RULES.casual });
    return out ?? { kind: 'none' };
  }
  const n = item.stackCount ?? 1;
  if (n > 1) item.stackCount = n - 1;
  else { const i = Array.isArray(collection) ? collection.indexOf(item) : -1; if (i >= 0) collection.splice(i, 1); }
  return { kind: 'ate', text: `You eat the ${BY_T.get(item.templateIndex)?.name?.toLowerCase() ?? 'food'}.` };
}
for (const p of GEAR_PIECES) {
  registerCustomItemGroup(p.t, 'MiscItems');
  registerOwnItemImage(p.t, (_item, { forPaperDoll = false } = {}) => (forPaperDoll ? null : { archive: p.a, record: p.r }));
  registerTemplateLore(p.t, LORE[p.kind](p));
  // the pack's Use: the camping gear's own door ('pitchCamp' closes the pack and hands the item to the host's ground -
  // scenes/camps.js placeItem, where the placing begins)
  if (p.kind === 'crop') registerItemUseHandler(p.t, (item, collection, ctx) => eatCrop(item, collection, ctx));
  else registerItemUseHandler(p.t, (item) => ({ kind: 'pitchCamp', item }));
}

export function createGearItem(t, n = 1) {
  const p = BY_T.get(t);
  if (!p) return null;
  return mintCondition(setItemFields({ group: 'MiscItems', templateIndex: p.t, shortName: p.name, longName: p.name, value: p.price, stackCount: Math.max(1, n | 0) }));
}

/** A General Store shelf's pieces: a few of each kind, by the roll. */
export function gearShelfStock(rolls = Math.random, n = 5) {
  const out = [];
  const pick = (list, k) => { const pool = list.slice(); for (let i = 0; i < k && pool.length; i++) out.push(pool.splice(Math.floor(rolls() * pool.length), 1)[0]); };
  const camp = [], trap = [], build = [];
  for (const p of GEAR_PIECES) (p.kind === 'trap' ? trap : p.kind === 'build' ? build : p.kind === 'flat' ? camp : []).push(p);
  const chosen = [];
  pick(camp, Math.max(1, n - 3)); chosen.push(...out.splice(0));
  pick(trap, 1); chosen.push(...out.splice(0));
  pick(build, 2); chosen.push(...out.splice(0));
  const items = chosen.map((p) => createGearItem(p.t, p.kind === 'build' ? 5 + Math.floor(rolls() * 6) : 1));
  if (rolls() < 0.5) items.push(createGearItem(5907));
  if (rolls() < 0.6) items.push(createGearItem(5918));   // FARM: a plot, and seeds for it
  const seeds = Object.values(CROPS);
  for (let i = 0; i < 2; i++) items.push(createGearItem(seeds[Math.floor(rolls() * seeds.length)].seed, 3 + Math.floor(rolls() * 6)));
  if (rolls() < 0.45) {
    const circuits = CIRCUIT_PIECES.filter((p) => p.kind === 'circuit');
    if (circuits.length) {
      const cPick = circuits[Math.floor(rolls() * circuits.length)];
      items.push(createGearItem(cPick.t, 1 + Math.floor(rolls() * 2)));
    }
    if (rolls() < 0.5) items.push(createGearItem(5978));
  }
  return items;
}

// ── THE TRAPS' PICTURES ─────────────────────────────────────────────────────────────────────────────────────────────
function paint(w, h, fn) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = fn(x, y);
    if (!c) continue;
    const i = (y * w + x) * 4;
    data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = 255;
  }
  return { width: w, height: h, data };
}
const IRON = [[44, 44, 48], [78, 78, 84], [118, 118, 124], [160, 160, 166]];
const WOOD = [[58, 36, 20], [92, 60, 34], [124, 86, 50]];
const shade = (ramp, k) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(k * (ramp.length - 1))))];
const TRAP_PAINTERS = {
  [TRAP_ART.bearOpen]: () => paint(36, 12, (x, y) => {
    const cx = 17.5, dx = Math.abs(x - cx);
    if (y >= 9 && dx < 16) return shade(IRON, 0.35 + (y === 9 ? 0.4 : 0));           // the jaws lying open, flat
    if (y >= 5 && y < 9 && (dx > 13 && dx < 16)) return shade(IRON, 0.6);            // the rims' ends
    if (y >= 6 && y < 9 && x % 3 === 0 && dx < 15) return shade(IRON, 0.95);          // the teeth, up
    if (y >= 8 && dx < 3) return shade(IRON, 0.15);                                   // the plate
    return null;
  }),
  [TRAP_ART.bearShut]: () => paint(24, 16, (x, y) => {
    const cx = 11.5, dx = Math.abs(x - cx), r = Math.hypot(x - cx, (y - 15) * 1.3);
    if (r > 8.5 && r < 11) return shade(IRON, 0.5 + (y < 8 ? 0.3 : 0));              // the jaws, shut together
    if (y < 15 && dx < 1 && y > 4) return shade(IRON, 0.9);
    if (y >= 14 && dx < 11) return shade(IRON, 0.25);
    return null;
  }),
  [TRAP_ART.spikes]: () => paint(36, 10, (x, y) => {
    if (y >= 7) return shade(WOOD, ((x * 5 + y) % 7) / 7);                              // the plank
    const col = x % 5;
    if (col === 2 && y >= 1) return shade(IRON, 0.8 - y * 0.04);                         // a spike
    if ((col === 1 || col === 3) && y >= 4) return shade(IRON, 0.45);
    return null;
  }),
  [TRAP_ART.caltrops]: () => paint(36, 8, (x, y) => {
    const s = (x * 7 + 3) % 9;
    if (s === 0 && y >= 3) return shade(IRON, 0.85 - (7 - y) * 0.05);
    if ((s === 1 || s === 8) && y >= 6) return shade(IRON, 0.5);
    if (y === 7 && x % 9 < 3) return shade(IRON, 0.3);
    return null;
  }),
  [TRAP_ART.alarm]: () => paint(14, 30, (x, y) => {
    if (x === 6 || x === 7) return shade(WOOD, 0.6);                                    // the post
    if (y >= 2 && y <= 9) { const r = Math.abs(x - 6.5); if (r < 1.2 + (y - 2) * 0.55) return shade([[120, 84, 20], [190, 142, 40], [236, 196, 84]], 1 - (y - 2) / 9); }   // the bell
    if (y === 10 && Math.abs(x - 6.5) < 1) return [60, 44, 12];
    if (y === 14 && x >= 0 && x < 14) return shade(WOOD, 0.3);                           // the cord's arm
    return null;
  }),
};
// FARM: the plot and its crops - a bed of tilled earth (seen from the path, a low mound with its rows), and what grows in it
const SOIL = [[48, 32, 20], [72, 48, 28], [98, 68, 40]];
const LEAF = [[28, 70, 24], [52, 112, 36], [96, 160, 60]];
const bed = (x, y, w, h) => (y >= h - 6 ? shade(SOIL, ((x * 3 + y * 5) % 5) / 5 * 0.6 + (y === h - 6 ? 0.35 : 0)) : null);
const plant = (w, h, top, color) => paint(w, h, (x, y) => {
  const soil = bed(x, y, w, h);
  if (soil) return soil;
  return color(x, y, h - 6 - top);
});
Object.assign(TRAP_PAINTERS, {
  [FARM_ART.soil]: () => paint(40, 8, (x, y) => bed(x, y, 40, 8) ?? (y >= 2 && (x + y) % 6 === 0 ? shade(SOIL, 0.2) : null)),
  [FARM_ART.seeded]: () => paint(40, 8, (x, y) => bed(x, y, 40, 8) ?? (y === 2 && x % 4 === 1 ? [200, 182, 120] : null)),
  [FARM_ART.sprout]: () => plant(40, 12, 4, (x, y, top) => (x % 8 === 3 && y >= top ? shade(LEAF, 0.8) : x % 8 === 2 && y === top + 1 ? shade(LEAF, 1) : null)),
  [FARM_ART.growing]: () => plant(40, 18, 10, (x, y, top) => { const c = x % 8; return (c >= 2 && c <= 4 && y >= top + Math.abs(c - 3) * 3) ? shade(LEAF, 0.5 + (c === 3 ? 0.3 : 0)) : null; }),
  [FARM_ART.ripe.cabbage]: () => plant(40, 18, 10, (x, y, top) => { const c = x % 10, r = Math.hypot(c - 4.5, (y - (top + 6)) * 1.2); return r < 5 ? shade([[40, 96, 34], [96, 160, 72], [170, 214, 128]], 1 - r / 6) : null; }),
  [FARM_ART.ripe.carrots]: () => plant(40, 18, 10, (x, y, top) => { const c = x % 6; return c === 2 && y >= top ? shade(LEAF, 0.9) : (c === 1 || c === 3) && y >= top + 3 ? shade(LEAF, 0.6) : c === 2 && y === 17 ? [220, 120, 30] : null; }),
  [FARM_ART.ripe.potatoes]: () => plant(40, 18, 8, (x, y, top) => { const c = x % 10, r = Math.hypot(c - 4.5, (y - (top + 5)) * 1.6); return r < 5.5 ? shade(LEAF, 0.4 + (r < 2 ? 0.4 : 0)) : (y === top + 9 && c % 3 === 0 ? [176, 140, 90] : null); }),
  [FARM_ART.ripe.corn]: () => plant(40, 30, 24, (x, y, top) => { const c = x % 8; if (c === 3 && y >= top) return shade(LEAF, 0.7); if ((c === 4) && y >= top + 4 && y < top + 10) return [232, 196, 72]; if ((c === 2 || c === 5) && y >= top + 8 && (y + c) % 4 === 0) return shade(LEAF, 0.9); return null; }),
  [FARM_ART.icon.cabbage]: () => paint(16, 14, (x, y) => { const r = Math.hypot(x - 7.5, (y - 7.5) * 1.1); return r < 6.8 ? shade([[40, 96, 34], [96, 160, 72], [170, 214, 128]], 1 - r / 7.5) : null; }),
  [FARM_ART.icon.carrots]: () => paint(16, 16, (x, y) => (y < 5 && (x === 5 || x === 8 || x === 11) ? shade(LEAF, 0.9) : (y >= 5 && Math.abs(x - 8) <= Math.max(0, 3 - (y - 5) / 3.5) ? [224, 124 + (y % 3) * 8, 32] : null))),
  [FARM_ART.icon.potatoes]: () => paint(16, 12, (x, y) => { const a = Math.hypot(x - 5, (y - 6) * 1.3) < 4.6, b = Math.hypot(x - 11, (y - 7) * 1.4) < 4; return a || b ? [150 + ((x * 7 + y) % 4) * 10, 116 + ((x + y) % 3) * 8, 70] : null; }),
  [FARM_ART.icon.corn]: () => paint(10, 18, (x, y) => (y >= 2 && y <= 15 && Math.abs(x - 4.5) < 2.6 ? ((x + y) % 2 ? [236, 200, 76] : [214, 172, 52]) : (y > 13 && (x < 2 || x > 7) ? shade(LEAF, 0.6) : null))),
  [FARM_ART.seeds]: () => paint(14, 14, (x, y) => { const sack = y >= 3 && Math.abs(x - 6.5) < 5.5 - Math.max(0, 6 - y) * 0.4; return y < 3 && Math.abs(x - 6.5) < 1.5 ? [120, 90, 50] : sack ? shade([[120, 92, 56], [168, 134, 86], [206, 176, 122]], 1 - y / 14) : null; }),
});
try {
  addVendorTextures(Object.entries(TRAP_PAINTERS).map(([record, fn]) => ({
    archive: GEAR_TRAP_ARCHIVE, record: Number(record), frame: 0, standIn: true, fileName: `gear-trap-${GEAR_TRAP_ARCHIVE}_${record}`,
    build: async () => fn(),
  })));
} catch (e) { console.warn('[gear] trap pictures', e?.message ?? e); }

// ── THE REGISTRY ────────────────────────────────────────────────────────────────────────────────────────────────────
/** @type {any[]} - { id, t, n: natives of the piece's foot (flat/trap) or its model's matrix origin (build), a, r, items,
 *  build: { m: model id, yaw: deg } for a building piece, trap: { kind, armedAt } for a trap } */
let entries = [];
let _nextId = 1;
export const GEAR_STAND_M = 250;
const GEAR_DROP_M = 400;
const GEAR_LIGHT_M = 48;
const GEAR_LIGHTS_MAX = 4;
export const GEAR_MAX = 600;
let lastStyle = 0;

const cleanEntry = (e) => ({
  id: e.id,
  t: e.t,
  n: [...e.n],
  a: e.a,
  r: e.r,
  items: e.items.map((it) => ({ ...it })),
  ...(e.build ? { build: { ...e.build } } : {}),
  ...(e.trap ? { trap: { kind: e.trap.kind } } : {}),
  ...(e.farm ? { farm: { ...e.farm } } : {}),
  ...(e.circuit ? { circuit: cleanCircuitNodeState(e.circuit, BY_T.get(e.t)) } : {}),
});
registerModSaveData(GEAR_VENDOR, {
  newSaveData: () => ({ v: 2, e: [], style: 0 }),
  getSaveData: () => ({ v: 2, e: entries.filter((e) => e.items.length).map(cleanEntry), style: lastStyle }),
  restoreSaveData: (data) => {
    for (const e of entries) dropCollider(e);
    entries = Array.isArray(data?.e) ? data.e.filter((e) => e && Array.isArray(e.n) && e.n.length === 3 && Array.isArray(e.items) && e.items.length).map(cleanEntry) : [];
    for (const e of entries) {
      const k = Number(String(e.id).split(':')[1]);
      if (k >= _nextId) _nextId = k + 1;
      if (e.trap) {
        e.trap.armedAt = 0;
        const p = BY_T.get(e.t);
        if (p) e.r = p.r;
      }
    }
    pruneCircuitWires(entries);
    lastStyle = Number.isInteger(data?.style) ? data.style : 0;
  },
});
export const gearEntries = () => entries;

// ── THE MODELS ──────────────────────────────────────────────────────────────────────────────────────────────────────
const models = new Map();   // id -> { gpu, cpu, box } once up, or { loading: true }
function modelOf(meshes, id) {
  const m = models.get(id);
  if (m) return m.gpu ? m : null;
  if (!meshes?.getGpuMesh) return null;
  models.set(id, { loading: true });
  Promise.resolve(meshes.getGpuMesh(id)).then((gpu) => {
    const cpu = meshes.cpuModels?.get?.(id) ?? null;
    if (!gpu || !cpu?.positions) { models.delete(id); return; }
    models.set(id, { gpu, cpu, box: localAabb(cpu.positions) });
  }).catch(() => models.delete(id));
  return null;
}
/** The yaw's turn of a local point (mat4.js trs's Ry). */
const turn = (yawDeg, x, z) => { const a = yawDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return [c * x + s * z, -s * x + c * z]; };
/** The model's box turned by a multiple of 90 degrees: [minX, minY, minZ, maxX, maxY, maxZ] about its own origin. */
function turnedBox(box, yawDeg) {
  const xs = [], zs = [];
  for (const x of [box[0], box[3]]) for (const z of [box[2], box[5]]) { const [tx, tz] = turn(yawDeg, x, z); xs.push(tx); zs.push(tz); }
  return [Math.min(...xs), box[1], Math.min(...zs), Math.max(...xs), box[4], Math.max(...zs)];
}
/** A building piece's matrices: the model, and its mirror across its own thin axis so a wall, a floor or a ceiling shows
 *  from both sides (the kit's faces look one way - into a room). */
function buildMatrices(pos, b, box) {
  const m = trs(pos[0], pos[1], pos[2], 0, b.yaw, 0);
  if (!box) return [m];
  const ext = [box[3] - box[0], box[4] - box[1], box[5] - box[2]];
  const thin = ext.indexOf(Math.min(...ext));
  if (ext[thin] > 0.6) return [m];   // a stair or a post: solid all round
  const c = [(box[0] + box[3]) / 2, (box[1] + box[4]) / 2, (box[2] + box[5]) / 2];
  const sc = [1, 1, 1]; sc[thin] = -1;
  // about the box's own middle plane: T(c) S T(-c) in the model's frame, then the piece's own matrix
  const mirror = multiply(trs(c[0], c[1], c[2], 0, 0, 0), multiply(trs(0, 0, 0, 0, 0, 0, sc[0], sc[1], sc[2]), trs(-c[0], -c[1], -c[2], 0, 0, 0)));
  return [m, multiply(m, mirror)];
}

// ── THE PLACEMENT ───────────────────────────────────────────────────────────────────────────────────────────────────
let session = null;
const DIST_MIN = 1, DIST_MAX = 8, DIST_STEP = 0.5, RAISE_STEP = 0.25, RAISE_MAX = 3;
const TEXT = Object.freeze({
  indoors: 'You can only set this down outdoors.',
  water: 'You cannot set this down in the water.',
  full: 'You have set down as much as you can. Pack some of it up first.',
  start: (n) => `[Placement Mode] ${n}: walk and turn to aim. Place or Cancel at the top.`,
  hammer: '[Hammer] Aim at something you set down, then Pack up.',
  placed: (p) => (p.kind === 'build' ? `[Building] Placed ${p.name}.` : p.kind === 'trap' ? `[Trap] Set the ${p.name}. Foes that step on it will regret it.` : `[Camping] Placed ${p.name}. Open it to store things, or take it back to pack it up.`),
  cancelled: '[Camping] Placement cancelled.',
  gone: '[Camping] The piece is no longer in your pack.',
  packed: (n) => `[Hammer] Packed up the ${n}.`,
  nothing: '[Hammer] Nothing of yours there.',
  notReady: '[Building] The piece is still being fetched - a moment.',
  noPlot: '[Farming] Stand by an empty Garden Plot of yours to sow.',
  sown: (c) => `[Farming] You sow the ${c.toLowerCase()}.`,
  ripe: (c) => `[Farming] Your ${c.toLowerCase()} ${c.endsWith('s') ? 'are' : 'is'} ripe - open the plot to harvest.`,
});

/**
 * The host's ground for the placing - `ctx` (scenes/camps.js hands it): `host` the world host's gear door
 * ({ pool(), toNatives(pos), fromNatives(n), collider(), meshes }) or null where nothing may be set down, `camera()` ->
 * { feet, yaw }, `probe` (origin, dir, max) -> distance, `place()` -> { insideBuilding, insideDungeon, inWater }, `say`.
 */
export function beginGearPlacement(item, list, ctx) {
  const piece = gearPieceOf(item);
  if (!piece) return false;
  if (piece.kind === 'build' && getInteractionMode() === 'build') {
    ctx.say?.(tr('dff.circuit.buildRestricted', '[Build] Build mode only allows camp gear, traps, and Dwemer Aetherium circuits.'));
    return false;
  }
  const where = ctx.place?.() ?? {};
  if (!ctx.host || where.insideBuilding || where.insideDungeon) { ctx.say?.(TEXT.indoors); return false; }
  if (piece.kind === 'seed') return sow(item, list, ctx, piece);
  const isToolLike = piece.kind === 'tool' || piece.kind === 'ctool';
  if (!isToolLike && where.inWater) { ctx.say?.(TEXT.water); return false; }
  if (!isToolLike && entries.length >= GEAR_MAX) { ctx.say?.(TEXT.full); return false; }
  endSession(false);
  session = { item, list, piece, ctx, dist: piece.kind === 'build' ? 3 : 2.5, raise: piece.hang ?? 0, storey: 0, edge: -1, turn: 0, style: lastStyle, ghost: null, ghostAt: null, bar: null, pose: null, target: null };
  session.bar = makeBar(session);
  ctx.say?.(piece.kind === 'tool'
    ? TEXT.hammer
    : piece.kind === 'ctool'
      ? tr('dff.circuit.toolAim', '[{tool}] Aim at a circuit node or trap, then use the top bar.', { tool: piece.name })
      : TEXT.start(piece.name));
  return true;
}
export const placingGear = () => !!session;

function aimOf(s) {
  const cam = s.ctx.camera?.();
  if (!cam?.feet) return null;
  const f = cam.feet, yaw = cam.yaw ?? 0;
  return { feet: f, yaw, x: f[0] + Math.sin(yaw) * s.dist, z: f[2] + Math.cos(yaw) * s.dist };
}
function groundAt(s, x, z, fromY) {
  const from = [x, fromY + 1.5, z];
  try { const d = s.ctx.probe?.(from, [0, -1, 0], 8); if (Number.isFinite(d)) return from[1] - d; } catch { /* the feet's height */ }
  return fromY;
}
function spotOf(s) {
  const a = aimOf(s);
  if (!a) return null;
  return [a.x, groundAt(s, a.x, a.z, a.feet[1]) + s.raise, a.z];
}

/** A building piece's pose: its model, its yaw, its matrix origin (scene) - snapped to the grid of the natives. */
function buildPose(s) {
  const a = aimOf(s);
  const host = s.ctx.host;
  if (!a || !host) return null;
  const p = s.piece, model = p.kit + 100 * s.style;
  const mod = modelOf(host.meshes, model);
  if (!mod) return { model, loading: true };
  const n = host.toNatives([a.x, a.feet[1], a.z]);
  const ci = Math.floor(n[0] / CELL), ck = Math.floor(n[2] / CELL);
  let cx = (ci + 0.5) * CELL, cz = (ck + 0.5) * CELL, yaw = 0;
  const fx = Math.sin(a.yaw), fz = Math.cos(a.yaw);
  if (p.part === 'wall') {
    // the cell's edge nearest the player, or the one Turn has chosen - a wall's long side runs along it
    const near = Math.abs(fx) > Math.abs(fz) ? (fx > 0 ? 3 : 1) : (fz > 0 ? 2 : 0);   // 0 +z side, 1 +x, 2 -z, 3 -x (the side facing the player)
    const edge = (near + s.turn) % 4;
    const long = modelLongAxis(mod.box);   // 'x' or 'z' in the model's own frame
    if (edge === 0 || edge === 2) { cz += (edge === 0 ? 0.5 : -0.5) * CELL; yaw = long === 'x' ? 0 : 90; }
    else { cx += (edge === 1 ? 0.5 : -0.5) * CELL; yaw = long === 'z' ? 0 : 90; }
  } else if (p.part === 'post') {
    cx = Math.round(n[0] / CELL) * CELL; cz = Math.round(n[2] / CELL) * CELL;
  } else yaw = (s.turn % 4) * 90;
  // the base: a storey's floor near another building piece, else the ground at the cell
  const scene = host.fromNatives([cx, 0, cz]);
  let base = groundAt(s, scene[0], scene[2], a.feet[1]);
  const near = nearestBuild(cx, cz, 9);
  if (near) { const lv = host.fromNatives([near.cx, near.base, near.cz])[1]; base = lv + Math.round((base - lv) / STOREY) * STOREY; }
  base = Math.round(base * 100) / 100 + s.storey * STOREY;
  const box = turnedBox(mod.box, yaw);
  const want = [scene[0], p.part === 'ceiling' ? base + STOREY - (box[4] - box[1]) : base, scene[2]];
  // the box's foot-middle on `want`: origin = want - (box middle x/z, box bottom)
  const origin = [want[0] - (box[0] + box[3]) / 2, want[1] - box[1], want[2] - (box[2] + box[5]) / 2];
  return { model, yaw, origin, box: mod.box, base, mod };
}
function modelLongAxis(box) { return (box[3] - box[0]) >= (box[5] - box[2]) ? 'x' : 'z'; }
function nearestBuild(nx, nz, r) {
  let best = null, bd = r;
  for (const e of entries) {
    if (!e.build) continue;
    const d = Math.hypot(e.build.cx - nx, e.build.cz - nz);
    if (d < bd) { bd = d; best = e.build; }
  }
  return best;
}

/** HOMESTEAD (gear/homestead.js): one piece set down by the game itself, at natives `n` - the player's own from then on, as a
 *  piece they placed is (opened, taken back, packed up by the hammer). */
export function addGearAt(t, n) {
  const p = BY_T.get(t);
  const allowed = p && (p.kind === 'flat' || p.kind === 'trap' || p.kind === 'circuit');
  const item = allowed ? createGearItem(t) : null;
  if (!item || !n?.every?.(Number.isFinite)) return null;
  const entry = {
    id: `gear:${_nextId++}`,
    t,
    n: [n[0], n[1], n[2]],
    a: p.a,
    r: p.r,
    items: [item],
    ...(p.farm ? { farm: { crop: null } } : {}),
    ...(p.kind === 'trap' ? { trap: { kind: p.trap, armedAt: 0 } } : {}),
    ...(p.kind === 'circuit' ? { circuit: createCircuitNodeState(p) } : {}),
  };
  entries.push(entry);
  syncAt = -Infinity;
  return entry;
}

/** The ground moved under placed pieces: each rides by `by(pos, entry)` metres. A flat's pile is taken up, its things kept,
 *  and stands again at the next sync. */
export function moveGear(host, by) {
  const pool = host?.pool?.();
  for (const e of entries) {
    let dy = 0;
    try { dy = by(host.fromNatives(e.n), e); } catch { continue; }
    if (!dy || !Number.isFinite(dy)) continue;
    e.n[1] += dy;
    if (e.build) { e.build.base += dy; continue; }
    const pile = pool?._piles?.find((p) => p.gearId === e.id && !p.dead);
    if (pile) { e.items = pile.items; pool.removePile(pile); }
  }
  syncAt = -Infinity;
}

function moveGhost(s, at) {
  const pool = s.ctx.host?.pool?.();
  if (!pool || !at) return;
  if (s.ghost && s.ghostAt && Math.hypot(at[0] - s.ghostAt[0], at[1] - s.ghostAt[1], at[2] - s.ghostAt[2]) < 0.08) return;
  if (s.ghost) pool.removePile(s.ghost);
  s.ghost = pool.seedPile([], at, { archive: s.piece.a, record: s.piece.r }, null, null, { unsaved: true, owner: 'gear-ghost' });
  s.ghost.ghost = true;
  s.ghostAt = at;
}

function endSession(say = true) {
  const s = session;
  if (!s) return;
  session = null;
  if (s.piece?.kind === 'ctool') clearCircuitLink();
  try { if (s.ghost) s.ctx.host?.pool?.()?.removePile(s.ghost); } catch { /* gone with the scene */ }
  try { s.bar?.remove(); } catch { /* no DOM */ }
  try { removeEventListener('keydown', onKey, true); } catch { /* no DOM */ }
  try { removeEventListener('wheel', onPlaceWheel, true); } catch { /* no DOM */ }
  if (say) s.ctx.say?.(TEXT.cancelled);
  if (getInteractionMode() === 'build') refreshBuildBar();
}

/** One out of the pack: a stack gives one of its number, a single piece itself. */
function takeOne(list, item) {
  const i = list?.indexOf?.(item) ?? -1;
  if (i < 0) return null;
  const n = item.stackCount ?? 1;
  if (n > 1) { item.stackCount = n - 1; return { ...item, stackCount: 1 }; }
  list.splice(i, 1);
  return item;
}

function placeNow() {
  const s = session;
  if (!s) return;
  if (s.piece.kind === 'tool') return packTarget();
  if (s.piece.kind === 'ctool') {
    runCircuitToolAction(s.piece.tool, 'primary', hammerTarget(s), entries, s.ctx.say);
    syncAt = -Infinity;
    paintBar(s);
    return;
  }
  const host = s.ctx.host;
  let entry;
  if (s.piece.kind === 'build') {
    const pose = buildPose(s);
    if (!pose || pose.loading) { s.ctx.say?.(TEXT.notReady); return; }
    if (!s.list?.includes?.(s.item)) { s.ctx.say?.(TEXT.gone); endSession(false); return; }
    const one = takeOne(s.list, s.item);
    const tb = turnedBox(pose.box, pose.yaw);
    const n = host.toNatives(pose.origin), cn = host.toNatives([pose.origin[0] + (tb[0] + tb[3]) / 2, pose.base, pose.origin[2] + (tb[2] + tb[5]) / 2]);
    // the piece's middle and its storey's floor kept in natives, as its origin is (a recentre moves neither)
    entry = { id: `gear:${_nextId++}`, t: s.piece.t, n: [n[0], n[1], n[2]], a: s.piece.a, r: s.piece.r, items: [one], build: { m: pose.model, yaw: pose.yaw, cx: cn[0], cz: cn[2], base: cn[1] } };
    lastStyle = s.style;
    entries.push(entry);
    s.ctx.say?.(TEXT.placed(s.piece));
    if (!s.list.includes(s.item)) endSession(false);   // the stack is spent; else the next piece goes on
    else paintBar(s);
    syncAt = -Infinity;
    return;
  }
  const at = spotOf(s);
  if (!at) return;
  const one = takeOne(s.list, s.item);
  if (!one) { s.ctx.say?.(TEXT.gone); endSession(false); return; }
  const n = host.toNatives(at);
  entry = {
    id: `gear:${_nextId++}`,
    t: s.piece.t,
    n: [n[0], n[1], n[2]],
    a: s.piece.a,
    r: s.piece.r,
    items: [one],
    ...(s.piece.kind === 'trap' ? { trap: { kind: s.piece.trap, armedAt: 0 } } : {}),
    ...(s.piece.farm ? { farm: { crop: null } } : {}),
    ...(s.piece.kind === 'circuit' ? { circuit: createCircuitNodeState(s.piece) } : {}),
  };
  entries.push(entry);
  const ctx = s.ctx;
  const piece = s.piece;
  if (piece.kind === 'circuit' && s.list?.includes?.(s.item)) {
    ctx.say?.(tr('dff.circuit.placed', '[Aetherium] Placed {name}. Wire it with a Tonal Wrench.', { name: piece.name }));
    paintBar(s);
    syncAt = -Infinity;
    return;
  }
  endSession(false);
  ctx.say?.(piece.kind === 'circuit'
    ? tr('dff.circuit.placed', '[Aetherium] Placed {name}. Wire it with a Tonal Wrench.', { name: piece.name })
    : TEXT.placed(piece));
  syncAt = -Infinity;
}

// ── FARMING ─────────────────────────────────────────────────────────────────────────────────────────────────────────
/** The month (0 Morning Star .. 11 Evening Star) a classic minute falls in - DFU's 360-day year of twelve 30-day months. */
const monthOf = (min) => Math.floor((Math.floor(min / 1440) % 360) / 30);
const WINTER = new Set([11, 0, 1]);
/** How far a plot's crop has grown, 0..1+: winter's days count half. Walked day by day from the sowing (a long rest is
 *  a few hundred steps at most). */
export function growthOf(farm, now = worldMinutes()) {
  const c = CROPS[farm?.crop];
  if (!c || !Number.isFinite(farm.at)) return 0;
  let grown = 0;
  for (let t = farm.at; t < now; t += 1440) {
    const step = Math.min(1440, now - t);
    grown += (step / 1440) * (WINTER.has(monthOf(t)) ? 0.5 : 1);
    if (grown >= c.days) break;
  }
  return grown / c.days;
}
function farmPicture(farm, g) {
  if (!farm?.crop) return FARM_ART.soil;
  if (farm.ripe || g >= 1) return FARM_ART.ripe[farm.crop];
  return g < 0.15 ? FARM_ART.seeded : g < 0.5 ? FARM_ART.sprout : FARM_ART.growing;
}
function sow(item, list, ctx, piece) {
  const host = ctx.host, feet = ctx.camera?.()?.feet;
  if (!feet) { ctx.say?.(TEXT.noPlot); return false; }
  let best = null, bd = 3.5;
  for (const e of entries) {
    if (!e.farm || e.farm.crop) continue;
    const p = scenePosOf(host, e);
    if (!p) continue;
    const d = Math.hypot(p[0] - feet[0], p[2] - feet[2]);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) { ctx.say?.(TEXT.noPlot); return false; }
  if (!takeOne(list, item)) { ctx.say?.(TEXT.gone); return false; }
  best.farm = { crop: piece.crop, at: worldMinutes(), ripe: false };
  best.r = farmPicture(best.farm, 0);
  syncAt = -Infinity;
  ctx.say?.(TEXT.sown(CROPS[piece.crop].name));
  return true;
}
/** A plot's beat: ripe, its harvest laid in it (the plot is a container - open it and take it); harvested, its earth
 *  bare again. Answers whether its picture changed. */
function stepFarm(e, items, now, say) {
  const f = e.farm;
  if (!f?.crop) { const r = FARM_ART.soil; if (e.r !== r) { e.r = r; return true; } return false; }
  const c = CROPS[f.crop];
  if (!f.ripe && growthOf(f, now) >= 1) {
    f.ripe = true;
    const n = c.yield[0] + Math.floor(Math.random() * (c.yield[1] - c.yield[0] + 1));
    items.push(createGearItem(c.crop, n));
    if (Math.random() < c.seedBack) items.push(createGearItem(c.seed, 1 + (Math.random() < 0.3 ? 1 : 0)));
    say?.(TEXT.ripe(c.name));
  } else if (f.ripe && !items.some((it) => it?.templateIndex === c.crop)) {
    e.farm = { crop: null };   // harvested: the earth bare for the next sowing
  }
  const r = farmPicture(e.farm, e.farm.crop ? growthOf(e.farm, now) : 0);
  if (e.r !== r) { e.r = r; return true; }
  return false;
}

// ── THE HAMMER ──────────────────────────────────────────────────────────────────────────────────────────────────────
function scenePosOf(host, e) {
  try {
    if (e.build) { const c = host.fromNatives([e.build.cx, e.build.base, e.build.cz]); return [c[0], c[1] + 1.2, c[2]]; }
    return host.fromNatives(e.n);
  } catch { return null; }
}
function hammerTarget(s) {
  const a = aimOf(s);
  if (!a) return null;
  const eye = [a.x, a.feet[1] + 1, a.z];
  let best = null, bd = 2.6;
  for (const e of entries) {
    const p = scenePosOf(s.ctx.host, e);
    if (!p) continue;
    const d = Math.hypot(p[0] - eye[0], (p[1] - eye[1]) * 0.5, p[2] - eye[2]);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}
function packTarget() {
  const s = session;
  const e = s ? hammerTarget(s) : null;
  if (!s) return;
  if (!e) { s.ctx.say?.(TEXT.nothing); return; }
  const pool = s.ctx.host?.pool?.();
  const pile = pool?._piles?.find((p) => p.gearId === e.id && !p.dead);
  const items = pile ? pile.items : e.items;
  const pack = s.ctx.entity?.items ?? s.list;
  for (const it of items) mergeInto(pack, it);
  if (pile) pool.removePile(pile);
  dropCollider(e);
  onCircuitEntryRemoved(e.id);
  entries = entries.filter((x) => x !== e);
  s.ctx.say?.(TEXT.packed(BY_T.get(e.t)?.name ?? 'piece'));
}
function mergeInto(list, it) {
  if (!list || !it) return;
  const p = BY_T.get(it.templateIndex);
  if (p?.kind === 'build') {
    const same = list.find((x) => x !== it && x.templateIndex === it.templateIndex);
    if (same) { same.stackCount = (same.stackCount ?? 1) + (it.stackCount ?? 1); return; }
  }
  list.push(it);
}

function nudge(what) {
  const s = session;
  if (!s) return;
  if (what === 'closer') s.dist = Math.max(DIST_MIN, s.dist - DIST_STEP);
  else if (what === 'farther') s.dist = Math.min(DIST_MAX, s.dist + DIST_STEP);
  else if (what === 'up') { if (s.piece.kind === 'build') s.storey = Math.min(3, s.storey + 1); else s.raise = Math.min(RAISE_MAX, s.raise + RAISE_STEP); }
  else if (what === 'down') { if (s.piece.kind === 'build') s.storey = Math.max(-1, s.storey - 1); else s.raise = Math.max(0, s.raise - RAISE_STEP); }
  else if (what === 'turn') s.turn = (s.turn + 1) % 4;
  else if (what === 'style') { s.style = (s.style + 1) % GEAR_STYLES.length; paintBar(s); }
}

function onPlaceWheel(e) {
  if (!session || isTouchDevice()) return;
  if (!Number.isFinite(e.deltaY) || e.deltaY === 0) return;
  e.preventDefault();
  e.stopPropagation();
  nudge(e.deltaY < 0 ? 'farther' : 'closer');
}

function onKey(e) {
  if (!session) return;
  const k = e.key;
  const lower = typeof k === 'string' ? k.toLowerCase() : '';
  const isCtool = session.piece.kind === 'ctool';
  let fn = null;
  if (k === 'Enter') fn = placeNow;
  else if (k === 'Backspace' || k === 'Escape') fn = () => endSession(session.piece.kind !== 'tool' && !isCtool);
  else if (k === '[') fn = () => nudge('closer');
  else if (k === ']') fn = () => nudge('farther');
  else if (k === '=' || k === '+') fn = () => nudge('up');
  else if (k === '-') fn = () => nudge('down');
  else if (k === ',' || k === '.') fn = () => nudge('turn');
  else if (lower === 's' && session.piece.kind === 'build') fn = () => nudge('style');
  else if (isCtool && session.piece.tool === 'wrench' && lower === 't') {
    fn = () => {
      runCircuitToolAction('wrench', 'toggle', hammerTarget(session), entries, session.ctx.say);
      syncAt = -Infinity;
      paintBar(session);
    };
  } else if (isCtool && session.piece.tool === 'wrench' && lower === 'x') {
    fn = () => {
      runCircuitToolAction('wrench', 'unlink', hammerTarget(session), entries, session.ctx.say);
      syncAt = -Infinity;
      paintBar(session);
    };
  } else if (isCtool && session.piece.tool === 'wrench' && lower === 'p') {
    fn = () => {
      runCircuitToolAction('wrench', 'pin', null, entries, session.ctx.say);
      paintBar(session);
    };
  } else if (isCtool && session.piece.tool === 'fork' && lower === 'd') {
    fn = () => {
      runCircuitToolAction('fork', 'delay', hammerTarget(session), entries, session.ctx.say);
      paintBar(session);
    };
  }
  if (!fn) return;
  e.preventDefault();
  e.stopPropagation();
  fn();
}

function makeBar(s) {
  const doc = globalThis.document;
  if (!doc?.createElement) return null;
  const pc = !isTouchDevice();
  const hint = (label, key) => (pc && key ? `${label} [${key}]` : label);
  addEventListener('keydown', onKey, true);
  if (pc) {
    try { addEventListener('wheel', onPlaceWheel, { capture: true, passive: false }); } catch { /* stub */ }
  }
  const bar = doc.createElement('div');
  bar.id = 'dff-place-bar';
  bar.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:2147483040;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;align-items:center;max-width:96vw;'
    + 'padding:6px 8px;background:rgba(14,16,19,.86);border:1px solid rgba(192,138,62,.85);border-radius:12px;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font:600 13px/1.1 system-ui,sans-serif;color:#e5d5ab;touch-action:none';
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click']) {
    bar.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  }
  hideBuildBar();
  const label = doc.createElement('span');
  label.className = 'dff-place-label';
  label.style.cssText = 'margin-right:4px;white-space:nowrap';
  bar.append(label);
  const btn = (text, fn, gold = false) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = text;
    b.style.cssText = `min-width:${pc ? '36px' : '44px'};min-height:${pc ? '30px' : '36px'};padding:4px 8px;border-radius:4px;border:1px solid ${gold ? '#c08a3e' : '#6b6b6b'};`
      + `background:${gold ? 'rgba(192,138,62,.8)' : 'rgba(60,60,60,.8)'};color:${gold ? '#0e1013' : '#e5d5ab'};font:inherit;cursor:pointer`;
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); fn(); });
    bar.append(b);
  };
  if (s.piece.kind !== 'tool' && s.piece.kind !== 'ctool') {
    btn(hint('Closer', '['), () => nudge('closer'));
    btn(hint('Farther', ']'), () => nudge('farther'));
    btn(hint('Up', '='), () => nudge('up'));
    btn(hint('Down', '-'), () => nudge('down'));
    if (s.piece.kind === 'build') { btn(hint('Turn', ','), () => nudge('turn')); btn(hint('Style', 'S'), () => nudge('style')); }
    btn(hint('Place', 'Enter'), placeNow, true);
  } else if (s.piece.kind === 'ctool') {
    btn(hint('Closer', '['), () => nudge('closer'));
    btn(hint('Farther', ']'), () => nudge('farther'));
    if (s.piece.tool === 'wrench') {
      btn(hint(tr('dff.circuit.btnLink', 'Wire'), 'Enter'), placeNow, true);
      btn(hint(tr('dff.circuit.btnToggle', 'Open/Close'), 'T'), () => {
        runCircuitToolAction('wrench', 'toggle', hammerTarget(s), entries, s.ctx.say);
        syncAt = -Infinity;
        paintBar(s);
      });
      btn(hint(tr('dff.circuit.btnUnlink', 'Unwire'), 'X'), () => {
        runCircuitToolAction('wrench', 'unlink', hammerTarget(s), entries, s.ctx.say);
        syncAt = -Infinity;
        paintBar(s);
      });
      btn(hint(tr('dff.circuit.btnPin', 'Pin A/B'), 'P'), () => {
        runCircuitToolAction('wrench', 'pin', null, entries, s.ctx.say);
        paintBar(s);
      });
    } else if (s.piece.tool === 'fork') {
      btn(hint(tr('dff.circuit.btnTune', 'Tune Gate/Ch'), 'Enter'), placeNow, true);
      btn(hint(tr('dff.circuit.btnDelay', 'Delay'), 'D'), () => {
        runCircuitToolAction('fork', 'delay', hammerTarget(s), entries, s.ctx.say);
        paintBar(s);
      });
    } else {
      btn(hint(tr('dff.circuit.btnInspect', 'Inspect'), 'Enter'), placeNow, true);
    }
  } else {
    btn(hint('Closer', '['), () => nudge('closer'));
    btn(hint('Farther', ']'), () => nudge('farther'));
    btn(hint('Pack up', 'Enter'), placeNow, true);
  }
  btn(hint((s.piece.kind === 'tool' || s.piece.kind === 'ctool') ? 'Done' : 'Cancel', 'Esc'), () => endSession(s.piece.kind !== 'tool' && s.piece.kind !== 'ctool'));
  doc.body.append(bar);
  s.bar = bar;
  paintBar(s);
  return bar;
}
function paintBar(s) {
  const label = s?.bar?.querySelector?.('.dff-place-label');
  if (!label) return;
  if (s.piece.kind === 'tool') {
    const e = s.target;
    label.textContent = e ? `Hammer: ${BY_T.get(e.t)?.name ?? 'piece'}` : 'Hammer: aim at a piece';
    return;
  }
  if (s.piece.kind === 'ctool') {
    const e = s.target;
    const fromId = circuitLinkFrom();
    const pinTag = s.piece.tool === 'wrench' ? ` [${circuitLinkPin().toUpperCase()}]` : '';
    const linkTag = fromId ? ' (linking)' : '';
    label.textContent = e
      ? `${s.piece.name}${pinTag}${linkTag}: ${nodeDisplayName(e)}`
      : `${s.piece.name}${pinTag}${linkTag}: aim at device`;
    return;
  }
  if (s.piece.kind === 'circuit') {
    label.textContent = `${s.piece.name} x${s.item.stackCount ?? 1}`;
    return;
  }
  label.textContent = s.piece.kind === 'build' ? `${s.piece.name} x${s.item.stackCount ?? 1} - ${GEAR_STYLES[s.style]}` : s.piece.name;
}

// ── COLLIDERS ───────────────────────────────────────────────────────────────────────────────────────────────────────
function dropCollider(e) {
  if (!e?._col) return;
  try { e._col.removeBucket?.(e.id); } catch { /* the collider went with its scene */ }
  e._col = null; e._colAt = null;
}
function syncCollider(host, e, pos, mod) {
  const col = host.collider?.();
  if (!col?.addMesh || !mod?.cpu?.indices) return;
  const key = `${pos[0].toFixed(3)},${pos[1].toFixed(3)},${pos[2].toFixed(3)}`;
  if (e._col === col && e._colAt === key) return;
  dropCollider(e);
  try { col.addMesh(e.id, mod.cpu.positions, mod.cpu.indices, trs(pos[0], pos[1], pos[2], 0, e.build.yaw, 0)); e._col = col; e._colAt = key; } catch { /* no collider door */ }
}

// ── EACH FRAME (scenes/camps.js tick and draw, the world host) ──────────────────────────────────────────────────────
let syncAt = -Infinity, trapAt = -Infinity;
/** The ghost follows the aim; every half second the pieces near the player are stood (or taken down far away), the
 *  building pieces lent to the collider, and a piece whose pile was emptied is packed up; ten times a second the traps
 *  look for feet. `host` the world host's gear door. */
export function tickGear(host, camera, nowMs = Date.now()) {
  if (session && session.ctx.host === host) {
    if (session.piece.kind === 'build') session.pose = buildPose(session);
    else if (session.piece.kind === 'tool' || session.piece.kind === 'ctool') {
      const t = hammerTarget(session);
      if (t !== session.target) {
        session.target = t;
        paintBar(session);
      }
    } else {
      const at = spotOf(session);
      if (at) moveGhost(session, at);
    }
  }
  if (!host) return;
  if (nowMs - trapAt >= 100) { trapAt = nowMs; try { stepTraps(host, nowMs); } catch (e) { console.warn('[gear] traps', e?.message ?? e); } }
  if (nowMs - syncAt < 500) return;
  syncAt = nowMs;
  const pool = host.pool?.();
  const feet = camera?.()?.feet;
  if (!pool || !feet) return;
  const live = new Map();
  for (const p of pool._piles ?? []) if (p.gearId && !p.dead) live.set(p.gearId, p);
  const keep = [];
  for (const e of entries) {
    if (e.build) {
      keep.push(e);
      let pos;
      try { pos = host.fromNatives(e.n); } catch { continue; }
      const far = !pos || Math.hypot(pos[0] - feet[0], pos[2] - feet[2]) > GEAR_STAND_M;
      if (far) { dropCollider(e); continue; }
      const mod = modelOf(host.meshes, e.build.m);
      if (mod) syncCollider(host, e, pos, mod);
      continue;
    }
    const p = live.get(e.id);
    if (p) {
      live.delete(e.id);
      e.items = p.items;
      if (!e.items.length) {
        onCircuitEntryRemoved(e.id);
        continue;
      }
      if (e.farm) stepFarm(e, e.items, worldMinutes(), (l) => playerDoor()?.say?.(l));
      if (p.record !== e.r) { pool.removePile(p); keep.push(e); standPile(host, pool, e, feet); continue; }   // a trap's picture changed
      if (Math.hypot(p.pos[0] - feet[0], p.pos[2] - feet[2]) > GEAR_DROP_M) pool.removePile(p);
      keep.push(e);
      continue;
    }
    if (!e.items.length) {
      onCircuitEntryRemoved(e.id);
      continue;
    }
    if (e.farm) stepFarm(e, e.items, worldMinutes(), null);   // growing out of sight: ripe or not, it waits in the plot
    keep.push(e);
    standPile(host, pool, e, feet);
  }
  entries = keep;
  for (const p of live.values()) pool.removePile(p);   // a pile whose entry is gone (a load, the hammer) leaves with it
}
function standPile(host, pool, e, feet) {
  let pos;
  try { pos = host.fromNatives(e.n); } catch { return; }
  if (!pos || Math.hypot(pos[0] - feet[0], pos[2] - feet[2]) > GEAR_STAND_M) return;
  const pile = pool.dropPile(e.items, pos, null, { archive: e.a, record: e.r });
  if (pile) { pile.placed = true; pile.gearId = e.id; }
}

/** The building pieces near the eye, and the placing's ghost, in the host's world pass. */
export function drawGear(host, r, feet) {
  if (!host || !r?.drawMesh) return 0;
  let n = 0;
  for (const e of entries) {
    if (!e.build) continue;
    let pos;
    try { pos = host.fromNatives(e.n); } catch { continue; }
    if (!pos || (feet && Math.hypot(pos[0] - feet[0], pos[2] - feet[2]) > GEAR_STAND_M)) continue;
    const mod = modelOf(host.meshes, e.build.m);
    if (!mod) continue;
    for (const m of buildMatrices(pos, e.build, mod.box)) { r.drawMesh(mod.gpu, m, null); n++; }
  }
  const s = session;
  if (s && s.ctx.host === host && s.piece.kind === 'build' && s.pose && !s.pose.loading) {
    for (const m of buildMatrices(s.pose.origin, { yaw: s.pose.yaw }, s.pose.box)) { r.drawMesh(s.pose.mod.gpu, m, null); n++; }
  }
  return n;
}

// ── THE TRAPS ───────────────────────────────────────────────────────────────────────────────────────────────────────
const TRAP = Object.freeze({
  bear: { r: 0.9, hold: 4, dmg: [8, 16], rearm: 20000 },
  spikes: { r: 1.0, hold: 0, dmg: [10, 22], cool: 3000 },
  caltrops: { r: 1.4, hold: 1.5, dmg: [2, 5], cool: 2000 },
  alarm: { r: 7, cool: 15000 },
});
const _hitAt = new WeakMap();   // foe -> { [entry id]: ms }
function stepTraps(host, nowMs) {
  const door = playerDoor();
  const foes = door?.foes?.() ?? [];
  const circuitRes = stepCircuitNetwork(entries, host, foes, nowMs, door);
  if (circuitRes.changedArt.size > 0) syncAt = -Infinity;
  const pool = host.pool?.();
  for (const e of entries) {
    if (!e.trap) continue;
    const pile = pool?._piles?.find((p) => p.gearId === e.id && !p.dead);
    if (!pile) continue;   // not stood (far away)
    const law = TRAP[e.trap.kind];
    if (!law) continue;
    // Wired classic traps obey their Aetherium circuit: OPEN = disarmed, CLOSED = armed!
    if (e.trap.circuitGated && !e.trap.circuitOn) continue;
    if (e.trap.kind === 'alarm' && e.trap.circuitGated && circuitRes.rising?.has(e.id)) {
      door?.say?.('[Alarm] Your circuit-wired bell rings!');
      door?.sfx?.(28, pile.pos);
    }
    if (!foes.length) continue;
    if (e.trap.kind === 'bear' && e.trap.armedAt > nowMs) continue;   // sprung, setting itself again
    if (e.trap.kind === 'bear' && e.r !== TRAP_ART.bearOpen) { e.r = TRAP_ART.bearOpen; syncAt = -Infinity; }
    for (const f of foes) {
      const feet = f?.ai?.feet;
      if (!feet || f.dead || !(f.entity?.health > 0)) continue;
      if (door.isPuppet?.(f)) continue;
      if (Math.hypot(feet[0] - pile.pos[0], feet[2] - pile.pos[2]) > law.r || Math.abs(feet[1] - pile.pos[1]) > 2) continue;
      const seen = _hitAt.get(f) ?? {};
      if (law.cool && nowMs - (seen[e.id] ?? -Infinity) < law.cool) continue;
      seen[e.id] = nowMs; _hitAt.set(f, seen);
      if (e.trap.kind === 'alarm') { door.say?.('[Alarm] Your bell rings - something is at your camp!'); door.sfx?.(28, pile.pos); continue; }
      const lv = Math.max(1, door.player?.()?.level ?? 1);
      const dmg = Math.round(law.dmg[0] + Math.random() * (law.dmg[1] - law.dmg[0]) + lv * 0.6);
      try { door.hurtFoe?.(f, dmg); } catch { /* the host's own door */ }
      if (law.hold && f.ai) f.ai.staggerUntil = Math.max(Number.isFinite(f.ai.staggerUntil) ? f.ai.staggerUntil : 0, tacticsNow() + law.hold);
      if (e.trap.kind === 'bear') {
        e.trap.armedAt = nowMs + law.rearm; e.r = TRAP_ART.bearShut; syncAt = -Infinity;
        door.say?.('[Trap] Your bear trap snaps shut on a foe!');
        break;
      }
    }
  }
}

/** The lit pieces nearest the feet, for the host's light list. */
/** The pieces that give light, by their picture: asked for every pile every frame. */
const LIGHT_PIECES = new Map(GEAR_PIECES.filter((g) => g.light).map((g) => [g.a * 1000 + g.r, g]));
export function gearLights(host, feet) {
  const pool = host?.pool?.();
  if (!pool || !feet) return [];
  const out = [];
  for (const p of pool._piles ?? []) {
    if (!p.gearId || p.dead || !p.items.length) continue;
    const piece = LIGHT_PIECES.get(p.archive * 1000 + p.record);
    if (!piece) continue;
    const d = Math.hypot(p.pos[0] - feet[0], p.pos[1] - feet[1], p.pos[2] - feet[2]);
    if (d <= GEAR_LIGHT_M) out.push([d, { x: p.pos[0], y: p.pos[1] + 0.8, z: p.pos[2], range: piece.light, key: p }]);
  }
  collectCircuitLights(entries, pool, feet, GEAR_LIGHT_M, out);
  return out.sort((a, b) => a[0] - b[0]).slice(0, GEAR_LIGHTS_MAX).map((x) => x[1]);
}

// `gear` at the console: one of every piece into the pack (building pieces ten at a time)
queueMicrotask(() => {
  Promise.all([import('../consoleCommands.js'), import('../../characters/playerEntity.js')]).then(([m, pe]) => {
    m.registerCommand?.('gear', 'Add one of every placeable piece to your pack (camp, traps, building, hammer): gear', 'gear', () => {
      const ent = pe.playerEntity;
      if (!ent) return 'No character.';
      ent.items ??= [];
      for (const p of GEAR_PIECES) ent.items.push(createGearItem(p.t, p.kind === 'build' ? 10 : p.kind === 'seed' ? 5 : p.kind === 'circuit' ? 2 : 1));
      try { pe.surfacePlayer?.(); } catch { /* the pack shows it next time */ }
      return `Added ${GEAR_PIECES.length} kinds of placeable pieces to your pack. Use one outdoors to set it down.`;
    });
    m.registerCommand?.('circuit', 'Aetherium & Dwemer Tonal circuits: circuit [kit|status|toggle <id>|tab]', 'circuit kit', (args) => {
      const sub = String(args?.[0] ?? 'status').toLowerCase();
      if (sub === 'kit') {
        const ent = pe.playerEntity;
        if (!ent) return 'No character.';
        const added = grantCircuitKit(ent, createGearItem);
        try { pe.surfacePlayer?.(); } catch { /* pack refreshes next open */ }
        return `Granted ${added} Aetherium & Dwemer Tonal engineering items/tools to your pack. Open Build Mode -> Circuits outdoors.`;
      }
      if (sub === 'tab') {
        openBuildTab('circuit');
        return 'Opened Build Mode -> Circuits tab.';
      }
      if (sub === 'toggle') {
        const id = args?.[1];
        const target = id ? entries.find((e) => e.id === id) : entries.find((e) => e.circuit?.ctype === 'tonal_lever' || e.circuit?.ctype === 'aetherium_core');
        if (!target) return 'No switch or Aetherium Power Core placed yet.';
        const out = runCircuitToolAction('wrench', 'toggle', target, entries);
        syncAt = -Infinity;
        return out.ok ? `${target.id} (${nodeDisplayName(target)}) is now ${out.state.toUpperCase()}.` : 'Could not toggle node.';
      }
      return circuitStatusSummary(entries);
    });
  }).catch(() => {});
});

/** The bar's words, for the tests (and any other door). */
export const gearPlaceNow = () => placeNow();
export const gearNudge = (what) => nudge(what);
export const gearCancel = () => endSession(true);
export const gearSession = () => session;

// ── BUILD INTERACTION MODE BAR ──────────────────────────────────────────────────────────────────────────────────────
let buildCtx = null;
let buildBar = null;
/** Build Mode strictly allows Camp gear (`flat`), Traps (`trap`), and Dwemer Aetherium logic (`circuit`). */
const BUILD_MODE_TABS = Object.freeze(new Set(['flat', 'trap', 'circuit']));
let buildTab = 'flat';
/** Explicit external tab opened programmatically (e.g. Homestead Drafting Table); never shown on the regular Build Mode bar. */
let explicitExternalTab = null;
/** Another system's tab on the Build bar: { id, name(), on(), rows() -> [{ text, run?, gold? }] } - a row with no `run` only tells. */
const extraTabs = [];
export function registerBuildTab(tab) { if (!extraTabs.some((x) => x.id === tab.id)) extraTabs.push(tab); }
/** Build mode opened at a tab. */
export function openBuildTab(id) {
  buildTab = id;
  explicitExternalTab = BUILD_MODE_TABS.has(id) ? null : id;
  if (getInteractionMode() === 'build') refreshBuildBar();
  else setInteractionMode('build', { source: 'build-tab' });
}

/** Register the active host's outdoor build context (called by scenes/camps.js). */
export function setGearBuildContext(ctx) {
  buildCtx = ctx ?? null;
  if (getInteractionMode() === 'build') refreshBuildBar();
}
export function clearGearBuildContext(ctx) {
  if (!ctx || buildCtx === ctx) {
    buildCtx = null;
    hideBuildBar();
    if (session) endSession(false);
  }
}

function onBuildBarKey(e) {
  if (!buildBar || session || getInteractionMode() !== 'build') return;
  if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    setInteractionMode('grab', { source: 'build-esc' });
  }
}

function hideBuildBar() {
  if (buildBar) {
    try { removeEventListener('keydown', onBuildBarKey, true); } catch { /* no DOM */ }
    try { buildBar.remove(); } catch { /* no DOM */ }
    buildBar = null;
  }
}

function resolveBuildCtx() {
  if (!buildCtx) return null;
  const probe = typeof buildCtx.probe === 'function' && buildCtx.probe.length === 0 ? buildCtx.probe() : buildCtx.probe;
  return { ...buildCtx, probe };
}

function startVirtualHammer(ctx) {
  return startVirtualTool(ctx, 5907);
}
function startVirtualTool(ctx, templateIndex) {
  const toolPiece = BY_T.get(templateIndex);
  if (!toolPiece || !ctx) return;
  const where = ctx.place?.() ?? {};
  if (!ctx.host || where.insideBuilding || where.insideDungeon) { ctx.say?.(TEXT.indoors); return; }
  endSession(false);
  const virtualTool = { templateIndex, shortName: toolPiece.name, stackCount: 1 };
  session = {
    item: virtualTool, list: ctx.entity?.items ?? [], piece: toolPiece, ctx,
    dist: 2.5, raise: 0, storey: 0, edge: -1, turn: 0, style: lastStyle,
    ghost: null, ghostAt: null, bar: null, pose: null, target: null,
  };
  session.bar = makeBar(session);
  ctx.say?.(toolPiece.kind === 'tool'
    ? TEXT.hammer
    : tr('dff.circuit.toolAim', '[{tool}] Aim at a circuit node or trap, then use the top bar.', { tool: toolPiece.name }));
}

registerBuildTab({
  id: 'circuit',
  name: () => tr('dff.circuit.tabName', 'Circuits'),
  on: () => !!buildCtx,
  rows: () => {
    const ctx = resolveBuildCtx();
    if (!ctx) return [];
    return buildCircuitTabRows({
      ctx,
      entries,
      startPlacement: beginGearPlacement,
      startTool: (tId) => startVirtualTool(ctx, tId),
      createItem: createGearItem,
      refreshSync: () => { syncAt = -Infinity; },
    });
  },
});

function refreshBuildBar() {
  if (getInteractionMode() !== 'build' || session) { hideBuildBar(); return; }
  const doc = globalThis.document;
  if (!doc?.createElement || !doc.body) return;
  hideBuildBar();

  const bar = doc.createElement('div');
  bar.id = 'dff-build-bar';
  bar.style.cssText = 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);left:50%;transform:translateX(-50%);z-index:2147483035;'
    + 'display:flex;flex-direction:column;gap:6px;max-width:min(94vw,560px);padding:6px 8px;border-radius:12px;'
    + 'background:rgba(14,16,19,.86);border:1px solid rgba(192,138,62,.8);box-shadow:0 4px 16px rgba(0,0,0,.55);'
    + '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);color:#e9e4d9;font:600 12px/1.15 system-ui,sans-serif;'
    + '-webkit-user-select:none;user-select:none;touch-action:none';
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'touchend', 'mousedown', 'click']) {
    bar.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  }

  const hd = doc.createElement('div');
  hd.style.cssText = 'display:flex;align-items:center;gap:4px;flex-wrap:wrap';
  const title = doc.createElement('span');
  title.textContent = 'BUILD';
  title.style.cssText = 'color:#e6c07b;font:700 11px/1 system-ui,sans-serif;letter-spacing:.14em;margin-right:4px';
  hd.append(title);

  const mkBtn = (label, onClick, { active = false, accent = false } = {}) => {
    const b = doc.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = `min-height:30px;padding:3px 9px;border-radius:8px;border:1px solid ${active || accent ? '#c08a3e' : 'rgba(255,255,255,.2)'};`
      + `background:${active ? '#c08a3e' : accent ? 'rgba(192,138,62,.24)' : 'rgba(255,255,255,.07)'};`
      + `color:${active ? '#0e1013' : '#eee'};font:600 12px/1 system-ui,sans-serif;white-space:nowrap;touch-action:none`;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onClick(); });
    return b;
  };

  for (const [id, name] of [['flat', 'Camp'], ['trap', 'Traps']]) {
    hd.append(mkBtn(name, () => { buildTab = id; explicitExternalTab = null; refreshBuildBar(); }, { active: buildTab === id }));
  }
  const tabs = extraTabs.filter((x) => x.on() && (BUILD_MODE_TABS.has(x.id) || x.id === explicitExternalTab));
  if (buildTab !== 'flat' && buildTab !== 'trap' && !tabs.some((x) => x.id === buildTab)) {
    buildTab = 'flat';
    explicitExternalTab = null;
  }
  for (const x of tabs) {
    hd.append(mkBtn(x.name(), () => {
      buildTab = x.id;
      if (BUILD_MODE_TABS.has(x.id)) explicitExternalTab = null;
      refreshBuildBar();
    }, { active: buildTab === x.id }));
  }
  const ctx = resolveBuildCtx();
  const where = ctx?.place?.() ?? {};
  const outdoorsOk = !!(ctx?.host && !where.insideBuilding && !where.insideDungeon);

  if (outdoorsOk) {
    hd.append(mkBtn('Pack up', () => startVirtualHammer(ctx), { accent: true }));
  }
  const exitBtn = mkBtn('\u2715', () => setInteractionMode('grab', { source: 'build-exit' }));
  exitBtn.style.marginLeft = 'auto';
  exitBtn.setAttribute('aria-label', 'Exit Build mode');
  hd.append(exitBtn);
  bar.append(hd);

  const row = doc.createElement('div');
  row.style.cssText = 'display:flex;align-items:center;gap:5px;overflow-x:auto;padding-bottom:2px;touch-action:pan-x';
  if (!outdoorsOk) {
    const note = doc.createElement('span');
    note.textContent = 'Build mode works outdoors — step outside to place camp gear, traps, and Dwemer Aetherium circuits.';
    note.style.cssText = 'color:#cfc8b8;font:500 11px/1.25 system-ui,sans-serif';
    row.append(note);
  } else if (tabs.some((x) => x.id === buildTab)) {
    // a list to scroll and press: its rows answer the finished tap, so a drag down the list never buys anything
    row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:5px;max-height:34vh;overflow-y:auto;padding-bottom:2px;touch-action:pan-y';
    for (const r of tabs.find((x) => x.id === buildTab).rows()) {
      const el = doc.createElement(r.run ? 'button' : 'span');
      el.textContent = r.text;
      if (r.run) {
        el.type = 'button';
        el.style.cssText = `min-height:40px;padding:5px 10px;border-radius:8px;border:1px solid ${r.gold ? '#c08a3e' : 'rgba(255,255,255,.2)'};background:rgba(255,255,255,.07);color:#eee;font:600 12px/1.2 system-ui,sans-serif;text-align:left;touch-action:pan-y`;
        el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); r.run(); const at = row.scrollTop; refreshBuildBar(); const now = buildBar?.lastChild; if (now) now.scrollTop = at; });
      } else el.style.cssText = 'flex-basis:100%;color:#cfc8b8;font:500 12px/1.3 system-ui,sans-serif';
      row.append(el);
    }
  } else {
    const items = ctx.entity?.items ?? [];
    const owned = [];
    for (const it of items) {
      const p = gearPieceOf(it);
      if (p && p.kind === buildTab) owned.push({ item: it, piece: p });
    }
    if (!owned.length) {
      const note = doc.createElement('span');
      note.textContent = `No ${buildTab === 'flat' ? 'camp' : 'trap'} pieces in pack — buy at General Store / Pawn Shop (or console: gear).`;
      note.style.cssText = 'color:#b7ae9c;font:500 11px/1.25 system-ui,sans-serif';
      row.append(note);
    } else {
      for (const { item, piece } of owned) {
        const cnt = item.stackCount ?? 1;
        const lbl = cnt > 1 ? `${piece.name} \u00d7${cnt}` : piece.name;
        row.append(mkBtn(lbl, () => beginGearPlacement(item, items, ctx)));
      }
    }
  }
  bar.append(row);
  doc.body.append(bar);
  buildBar = bar;
  try { addEventListener('keydown', onBuildBarKey, true); } catch { /* no DOM */ }
}

onInteractionModeChange(({ mode }) => {
  if (mode === 'build') {
    refreshBuildBar();
  } else {
    explicitExternalTab = null;
    if (!BUILD_MODE_TABS.has(buildTab)) buildTab = 'flat';
    hideBuildBar();
    if (session) endSession(false);
  }
});
