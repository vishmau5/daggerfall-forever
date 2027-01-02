// @ts-check
// CREATION KIT PRO — 1-CLICK WIZARDS, ROOM PREFABS, CONFLICT CHECKER & BUNDLE EXPORT (Daggerfall Ultimate):
// 1. 1-Click Quest Wizards (Fetch Item, Bounty Hunt, Escort NPC, Dungeon Delve)
// 2. Procedural 3-5 Room Dungeon Generator (editable in kitView.js)
// 3. Group Prefabs / Stamps (save & stamp reusable room layouts)
// 4. Multi-Mod Conflict & Overlap Checker
// 5. Mod Bundle Exporter (JSON + thumbnail + changelog)

import { newId, newThing, cleanMod } from '../../systems/kit/kitLaw.js';
import { itemBases } from '../../systems/kit/kitMake.js';

const PREFAB_KEY = 'dff-kit-prefabs-v1';

/**
 * 1-Click Quest Wizard: generates NPC, Dialogue, Quest, and optional Item/Creature/Dungeon in one step.
 * @param {any} mod
 * @param {'fetch'|'bounty'|'escort'|'delve'} template
 * @param {{ foes?: () => Array<{ b: number, name: string }>, people?: () => Array<{ f: number[] }> }} [ctx]
 */
export function runQuestWizard(mod, template, ctx = {}) {
  const foes = ctx.foes?.() ?? [{ b: 0, name: 'Rat' }];
  const face = ctx.people?.()?.[0]?.f ?? [182, 0];
  const n = (mod.quests?.length ?? 0) + 1;

  const npc = newThing('people', `Patron ${n}`, { f: [...face] });
  const talk = newThing('talks', `Patron ${n} Talk`, { nodes: [] });
  npc.talk = talk.id;

  const s1 = newId(), s2 = newId();
  const nOffer = newId(), nActive = newId(), nDone = newId();
  let quest = null;

  if (template === 'fetch') {
    const base = itemBases('thing')[0] ?? { t: 247, g: 'MiscItems' };
    const item = newThing('items', `Lost Relic ${n}`, { sort: 'thing', t: base.t, g: base.g, value: 120, kg: 0.5 });
    mod.items.push(item);
    quest = newThing('quests', `Fetch Relic ${n}`, {
      about: `Recover ${item.name} and return it to ${npc.name}.`,
      gold: 180,
      stages: [
        { id: s1, log: `Find ${item.name}.`, goal: { k: 'fetch', item: item.id, n: 1 }, do: [], to: '' },
        { id: s2, log: `Return ${item.name} to ${npc.name}.`, goal: { k: 'bring', item: item.id, n: 1, who: npc.id }, do: [], to: '' },
      ],
    });
  } else if (template === 'bounty') {
    const baseFoe = foes.find((f) => /bandit|orc|wolf|skeleton/i.test(f.name)) ?? foes[0];
    const boss = newThing('creatures', `Bounty Target ${n}`, { b: baseFoe.b, hp: 1.6, dmg: 1.2, gold: 90 });
    mod.creatures.push(boss);
    quest = newThing('quests', `Bounty: ${boss.name}`, {
      about: `Hunt down ${boss.name} terrorizing the road.`,
      gold: 250,
      stages: [
        { id: s1, log: `Slay ${boss.name}.`, goal: { k: 'kill', foe: { c: boss.id }, n: 1 }, do: [], to: '' },
        { id: s2, log: `Report back to ${npc.name}.`, goal: { k: 'talk', who: npc.id }, do: [], to: '' },
      ],
    });
  } else if (template === 'escort') {
    quest = newThing('quests', `Escort ${npc.name}`, {
      about: `Safely escort ${npc.name} to the destination.`,
      gold: 200,
      stages: [
        { id: s1, log: `Escort ${npc.name} safely.`, goal: { k: 'escort', who: npc.id, at: { k: 'any' } }, do: [{ k: 'follow', who: npc.id }], to: '' },
      ],
    });
  } else {
    const dg = generateProceduralDungeon(`Delve Crypt ${n}`, 4, foes[0]?.b ?? 0);
    mod.dungeons.push(dg);
    quest = newThing('quests', `Delve: ${dg.name}`, {
      about: `Explore ${dg.name} and clear its depths.`,
      gold: 320,
      stages: [
        { id: s1, log: `Enter ${dg.name}.`, goal: { k: 'reach', at: { k: 'dun', d: dg.id } }, do: [], to: '' },
        { id: s2, log: `Return to ${npc.name}.`, goal: { k: 'talk', who: npc.id }, do: [], to: '' },
      ],
    });
  }

  talk.nodes = [
    { id: nDone, say: 'Well done! Take your reward with my thanks.', if: [{ k: 'done', quest: quest.id }], do: [], x: 0, y: 0, opts: [] },
    { id: nActive, say: 'Have you finished the task yet?', if: [{ k: 'on', quest: quest.id }], do: [], x: 0, y: 0, opts: [] },
    {
      id: nOffer,
      say: `${quest.about} Will you take the job?`,
      if: [],
      do: [],
      x: 0,
      y: 0,
      opts: [
        { say: 'I accept.', if: [], do: [{ k: 'start', quest: quest.id }], to: '' },
        { say: 'Not right now.', if: [], do: [], to: '' },
      ],
    },
  ];

  mod.people.push(npc);
  mod.talks.push(talk);
  mod.quests.push(quest);
  return { quest, npc, talk };
}

/**
 * Procedural 3-5 room dungeon skeleton generator (ready for 3D hand-editing in kitView.js).
 * @param {string} name
 * @param {number} [rooms]
 * @param {number} [foeBase]
 */
export function generateProceduralDungeon(name = 'Procedural Crypt', rooms = 4, foeBase = 0) {
  const count = Math.max(3, Math.min(5, Math.round(rooms)));
  let idx = 1;
  const objs = [];
  const step = 12;

  for (let r = 0; r < count; r++) {
    const z = r * step;
    // Floor/chamber architecture piece + Torch/Light in every room
    objs.push({ i: idx++, k: 'm', m: 53000, at: [0, 0, z], r: [0, 0, 0], s: 1 });
    objs.push({ i: idx++, k: 'l', at: [0, 3.2, z], r: [0, 0, 0], s: 1, rad: 11 });
    if (r === 0) {
      objs.push({ i: idx++, k: 's', at: [0, 0.2, z - 2], r: [0, 0, 0], s: 1 });
      objs.push({ i: idx++, k: 'x', at: [0, 0, z - 4.5], r: [0, 0, 0], s: 1 });
    } else if (r === count - 1) {
      // Boss / Treasure chamber
      objs.push({ i: idx++, k: 'e', at: [0, 1.0, z + 1], r: [0, 180, 0], s: 1, foe: { b: foeBase } });
      objs.push({ i: idx++, k: 't', at: [0, 0.2, z + 3.5], r: [0, 0, 0], s: 1, g: [] });
      objs.push({ i: idx++, k: 'l', at: [2.5, 2.6, z + 3.5], r: [0, 0, 0], s: 1, rad: 9 });
      objs.push({ i: idx++, k: 'l', at: [-2.5, 2.6, z + 3.5], r: [0, 0, 0], s: 1, rad: 9 });
    } else {
      const side = r % 2 === 0 ? 3 : -3;
      objs.push({ i: idx++, k: 'e', at: [side, 1.0, z], r: [0, 180, 0], s: 1, foe: { b: foeBase } });
      if (r === 1) objs.push({ i: idx++, k: 't', at: [-side, 0.2, z], r: [0, 0, 0], s: 1, g: [] });
    }
  }

  return newThing('dungeons', name, { objs, clime: 2, look: 100 + count });
}

// ---- GROUP PREFABS / STAMPS ----
export function listPrefabs() {
  try {
    const raw = globalThis.localStorage?.getItem(PREFAB_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch { return []; }
}

/** Save selected dungeon objects as a reusable center-normalized prefab stamp. */
export function savePrefab(/** @type {string} */ name, /** @type {any[]} */ objs) {
  if (!objs?.length) return null;
  const cx = objs.reduce((a, o) => a + (o.at?.[0] ?? 0), 0) / objs.length;
  const cy = Math.min(...objs.map((o) => o.at?.[1] ?? 0));
  const cz = objs.reduce((a, o) => a + (o.at?.[2] ?? 0), 0) / objs.length;
  const entry = {
    id: newId(),
    name: String(name || 'Room Stamp').slice(0, 40),
    objs: objs.map((o) => ({ ...structuredClone(o), at: [(o.at?.[0] ?? 0) - cx, (o.at?.[1] ?? 0) - cy, (o.at?.[2] ?? 0) - cz] })),
  };
  const all = [...listPrefabs().slice(-19), entry];
  try { globalThis.localStorage?.setItem(PREFAB_KEY, JSON.stringify(all)); } catch { /* storage full */ }
  return entry;
}

/** Stamp a prefab into a dungeon at `origin`. */
export function stampPrefab(/** @type {any} */ prefab, /** @type {any} */ dg, origin = [0, 0, 0]) {
  if (!prefab?.objs?.length || !dg) return [];
  let nextId = Math.max(0, ...(dg.objs ?? []).map((/** @type {any} */ o) => o.i ?? 0));
  const placed = [];
  for (const src of prefab.objs) {
    const copy = {
      ...structuredClone(src),
      i: ++nextId,
      at: [(src.at?.[0] ?? 0) + origin[0], (src.at?.[1] ?? 0) + origin[1], (src.at?.[2] ?? 0) + origin[2]],
    };
    dg.objs.push(copy);
    placed.push(copy);
  }
  return placed;
}

// ---- MULTI-MOD CONFLICT CHECKER ----
/**
 * Detect overlapping dungeon doors or town placements across enabled Creation Kit mods.
 * @param {any[]} mods
 * @returns {Array<{ kind: 'door'|'build', modA: string, modB: string, where: string }>}
 */
export function checkModConflicts(mods) {
  const conflicts = /** @type {Array<{ kind: 'door'|'build', modA: string, modB: string, where: string }>} */ ([]);
  const doorSpots = new Map();
  const buildSpots = new Map();

  for (const m of mods ?? []) {
    if (!m) continue;
    for (const d of m.dungeons ?? []) {
      if (d.door?.k === 'map' && Array.isArray(d.door.p)) {
        const key = `${d.door.p[0]},${d.door.p[1]}`;
        const prev = doorSpots.get(key);
        if (prev && prev !== m.name) conflicts.push({ kind: 'door', modA: prev, modB: m.name, where: d.door.name || key });
        else doorSpots.set(key, m.name);
      }
    }
    for (const b of m.builds ?? []) {
      if (b.at?.k === 'map' && Array.isArray(b.at.p)) {
        const key = `${b.at.p[0]},${b.at.p[1]}`;
        const prev = buildSpots.get(key);
        if (prev && prev !== m.name) conflicts.push({ kind: 'build', modA: prev, modB: m.name, where: b.at.name || key });
        else buildSpots.set(key, m.name);
      }
    }
  }
  return conflicts;
}

// ---- MOD BUNDLE EXPORT ----
/** Package a mod + cover thumbnail + changelog into a shareable bundle JSON. */
export function buildModBundle(/** @type {any} */ mod, /** @type {{ thumbnail?: string|null, changelog?: string }} */ meta = {}) {
  return JSON.stringify({
    format: 'dff-kit-bundle-v1',
    exportedAt: new Date().toISOString(),
    changelog: String(meta.changelog ?? '').slice(0, 1000),
    thumbnail: meta.thumbnail ?? null,
    mod: cleanMod(mod),
  }, null, 2);
}
