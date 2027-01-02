// @ts-check
// DATA-DRIVEN GRAND STRATEGY LOADER, STRICT SCHEMA VALIDATOR & MOD OVERRIDE LAYER (Daggerfall Ultimate):
// Loads base JSONs from `data/grand-strategy/`, validates schema with exact key/line error reporting,
// merges custom mod JSON overrides by ID, persists game rules & enabled mod packs, and applies
// CK3-style Scenario Starts & Bookmarks cleanly to headless RealmState.
import baseFactions from '../../../data/grand-strategy/factions.json' with { type: 'json' };
import baseHouses from '../../../data/grand-strategy/houses.json' with { type: 'json' };
import baseTraits from '../../../data/grand-strategy/traits.json' with { type: 'json' };
import baseGuilds from '../../../data/grand-strategy/guilds.json' with { type: 'json' };
import baseTradeRoutes from '../../../data/grand-strategy/tradeRoutes.json' with { type: 'json' };
import baseDilemmas from '../../../data/grand-strategy/dilemmas.json' with { type: 'json' };
import baseBuildings from '../../../data/grand-strategy/buildings.json' with { type: 'json' };
import baseInnovations from '../../../data/grand-strategy/innovations.json' with { type: 'json' };
import baseArtifacts from '../../../data/grand-strategy/artifacts.json' with { type: 'json' };
import baseLifestyles from '../../../data/grand-strategy/lifestyles.json' with { type: 'json' };
import baseMaaAndKnights from '../../../data/grand-strategy/maaAndKnights.json' with { type: 'json' };
import baseActivities from '../../../data/grand-strategy/activities.json' with { type: 'json' };
import baseLegacies from '../../../data/grand-strategy/legacies.json' with { type: 'json' };
import baseOutlaw from '../../../data/grand-strategy/outlaw.json' with { type: 'json' };
import { appStorage } from '../appStorage.js';
import { shiftControl } from '../realmSim/control.js';
import { shiftEstate } from '../realmSim/estates.js';
import { startNumidiumCrisis } from '../realmSim/numidium.js';
import { remember } from '../realmSim/opinions.js';
import { addSecret, blackmailSecret } from '../realmSim/secrets.js';
import { dId } from '../realmSim/titles.js';

export const MOD_CONFIG_STORAGE_KEY = 'dff.grandStrategy.modsAndRules';

export const DEFAULT_GAME_RULES = Object.freeze({
  aiAggression: 1.0,
  crisisSpeed: 1.0,
  mortalityRate: 1.0,
  ironman: false,
  bookmark: /** @type {'3E405'|'3E417'} */ ('3E405'),
  startFaction: 'daggerfall',
});

/** Computes 1-indexed line number for a key or byte offset in raw JSON text. */
function findLineForKey(/** @type {string|null} */ rawText, /** @type {string} */ key) {
  if (!rawText || !key) return null;
  const idx = rawText.indexOf(`"${key}"`);
  if (idx < 0) return null;
  return rawText.slice(0, idx).split('\n').length;
}

/** Parses raw JSON string with exact line/column error reporting instead of throwing. */
export function parseJsonWithLocation(/** @type {string} */ rawText, sourceName = 'inline.json') {
  try {
    return { ok: true, data: JSON.parse(rawText), errors: [] };
  } catch (err) {
    const msg = String(err?.message ?? err);
    const posMatch = msg.match(/position\s+(\d+)/i);
    let line = 1;
    if (posMatch) {
      const pos = Number(posMatch[1]);
      if (Number.isFinite(pos) && pos >= 0) line = rawText.slice(0, pos).split('\n').length;
    }
    return { ok: false, data: null, errors: [{ source: sourceName, path: '$', line, message: `JSON syntax error: ${msg}` }] };
  }
}

/**
 * Strict schema validator for `data/grand-strategy/*.json` and custom mod override packs.
 * Never crashes — returns `{ ok, errors: [{ source, path, line, message }], data }`.
 */
export function validateGrandStrategyData(/** @type {any} */ input, { sourceName = 'data.json', rawText = null } = {}) {
  let obj = input;
  if (typeof input === 'string') {
    const parsed = parseJsonWithLocation(input, sourceName);
    if (!parsed.ok) return parsed;
    obj = parsed.data;
    rawText = input;
  }
  /** @type {{ source: string, path: string, line: number|null, message: string }[]} */
  const errors = [];
  const err = (/** @type {string} */ path, /** @type {string} */ key, /** @type {string} */ message) => {
    errors.push({ source: sourceName, path, line: findLineForKey(rawText, key), message });
  };
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    err('$', '', 'Root must be a JSON object.');
    return { ok: false, errors, data: null };
  }
  if (obj.schemaVersion != null && (!Number.isInteger(obj.schemaVersion) || obj.schemaVersion < 1)) {
    err('$.schemaVersion', 'schemaVersion', 'schemaVersion must be a positive integer.');
  }

  if (obj.factions !== undefined) {
    if (!Array.isArray(obj.factions)) err('$.factions', 'factions', 'factions must be an array.');
    else obj.factions.forEach((/** @type {any} */ f, i) => {
      if (!f || typeof f !== 'object') { err(`$.factions[${i}]`, '', 'Faction entry must be an object.'); return; }
      if (typeof f.id !== 'string' || !f.id.trim()) err(`$.factions[${i}].id`, 'id', 'Faction id must be a non-empty string.');
      if (f.name !== undefined && typeof f.name !== 'string') err(`$.factions[${i}].name`, 'name', 'Faction name must be a string.');
      if (f.region !== undefined && (!Number.isInteger(f.region) || f.region < 0 || f.region >= 71)) err(`$.factions[${i}].region`, 'region', 'Faction region must be an integer 0..70.');
    });
  }
  if (obj.bookmarks !== undefined) {
    if (!Array.isArray(obj.bookmarks)) err('$.bookmarks', 'bookmarks', 'bookmarks must be an array.');
    else obj.bookmarks.forEach((/** @type {any} */ b, i) => {
      if (!b || typeof b.id !== 'string' || !b.id.trim()) err(`$.bookmarks[${i}].id`, 'id', 'Bookmark id must be a non-empty string.');
      if (b.year !== undefined && !Number.isInteger(b.year)) err(`$.bookmarks[${i}].year`, 'year', 'Bookmark year must be an integer.');
    });
  }
  if (obj.houses !== undefined) {
    if (!Array.isArray(obj.houses)) err('$.houses', 'houses', 'houses must be an array.');
    else obj.houses.forEach((/** @type {any} */ h, i) => {
      if (!h || typeof h.id !== 'string' || !h.id.trim()) err(`$.houses[${i}].id`, 'id', 'House id must be a non-empty string.');
      if (h.region !== undefined && !Number.isInteger(h.region)) err(`$.houses[${i}].region`, 'region', 'House region must be an integer.');
    });
  }
  if (obj.traits !== undefined) {
    if (!Array.isArray(obj.traits)) err('$.traits', 'traits', 'traits must be an array.');
    else obj.traits.forEach((/** @type {any} */ t, i) => {
      if (!t || typeof t.id !== 'string' || !t.id.trim()) err(`$.traits[${i}].id`, 'id', 'Trait id must be a non-empty string.');
    });
  }
  if (obj.guilds !== undefined) {
    if (!Array.isArray(obj.guilds)) err('$.guilds', 'guilds', 'guilds must be an array.');
    else obj.guilds.forEach((/** @type {any} */ g, i) => {
      if (!g || typeof g.id !== 'string' || !g.id.trim()) err(`$.guilds[${i}].id`, 'id', 'Guild id must be a non-empty string.');
    });
  }
  if (obj.tradeRoutes !== undefined) {
    if (!Array.isArray(obj.tradeRoutes)) err('$.tradeRoutes', 'tradeRoutes', 'tradeRoutes must be an array.');
    else obj.tradeRoutes.forEach((/** @type {any} */ r, i) => {
      if (!r || typeof r.id !== 'string' || !r.id.trim()) err(`$.tradeRoutes[${i}].id`, 'id', 'Trade route id must be a non-empty string.');
      if (r.volume !== undefined && (!Number.isFinite(r.volume) || r.volume < 0)) err(`$.tradeRoutes[${i}].volume`, 'volume', 'Trade route volume must be >= 0.');
    });
  }
  if (obj.dilemmas !== undefined) {
    if (!Array.isArray(obj.dilemmas)) err('$.dilemmas', 'dilemmas', 'dilemmas must be an array.');
    else obj.dilemmas.forEach((/** @type {any} */ d, i) => {
      if (!d || typeof d.id !== 'string' || !d.id.trim()) err(`$.dilemmas[${i}].id`, 'id', 'Dilemma id must be a non-empty string.');
      if (d.options !== undefined && !Array.isArray(d.options)) err(`$.dilemmas[${i}].options`, 'options', 'Dilemma options must be an array.');
    });
  }
  return { ok: errors.length === 0, errors, data: errors.length === 0 ? obj : null };
}

/** Merges an array of items by `id`, shallow-merging fields (and deep-merging `modifiers`). */
function mergeById(/** @type {any[]} */ baseList, /** @type {any[]} */ overrideList) {
  const map = new Map(baseList.map((x) => [x.id, structuredClone(x)]));
  for (const ov of overrideList ?? []) {
    if (!ov || typeof ov.id !== 'string') continue;
    const prev = map.get(ov.id);
    if (!prev) {
      map.set(ov.id, structuredClone(ov));
    } else {
      const merged = { ...prev, ...structuredClone(ov) };
      if (prev.modifiers && ov.modifiers && typeof ov.modifiers === 'object') {
        merged.modifiers = { ...prev.modifiers, ...ov.modifiers };
      }
      map.set(ov.id, merged);
    }
  }
  return [...map.values()];
}

/** Returns a fresh clone of the base Grand Strategy dataset. */
export function getBaseGrandStrategyData() {
  return {
    factions: structuredClone(baseFactions.factions),
    bookmarks: structuredClone(baseFactions.bookmarks),
    houses: structuredClone(baseHouses.houses),
    traits: structuredClone(baseTraits.traits),
    guilds: structuredClone(baseGuilds.guilds),
    tradeRoutes: structuredClone(baseTradeRoutes.tradeRoutes),
    dilemmas: structuredClone(baseDilemmas.dilemmas),
    buildings: structuredClone(baseBuildings.buildings),
    innovations: structuredClone(baseInnovations.innovations),
    artifacts: structuredClone(baseArtifacts.artifacts),
    lifestyles: structuredClone(baseLifestyles.tracks),
    maaRegiments: structuredClone(baseMaaAndKnights.regiments),
    activities: structuredClone(baseActivities.activities),
    legacies: structuredClone(baseLegacies.tracks),
    outlaw: structuredClone(baseOutlaw),
  };
}

/** Active runtime dataset, enabled mod packs, and game rules. */
let _activeData = getBaseGrandStrategyData();
/** @type {{ id: string, name: string, enabled: boolean, data: any }[]} */
let _modPacks = [];
let _gameRules = { ...DEFAULT_GAME_RULES };

/** Merges all enabled mod packs onto the base dataset, returning `{ data, errors }`. */
export function rebuildGrandStrategyData(/** @type {{ id: string, name: string, enabled: boolean, data: any }[]} */ packs = _modPacks) {
  let merged = getBaseGrandStrategyData();
  /** @type {any[]} */
  const errors = [];
  for (const pack of packs) {
    if (!pack || !pack.enabled) continue;
    const res = validateGrandStrategyData(pack.data, { sourceName: pack.name || pack.id });
    if (!res.ok) { errors.push(...res.errors); continue; }
    const d = res.data;
    if (d.factions) merged.factions = mergeById(merged.factions, d.factions);
    if (d.bookmarks) merged.bookmarks = mergeById(merged.bookmarks, d.bookmarks);
    if (d.houses) merged.houses = mergeById(merged.houses, d.houses);
    if (d.traits) merged.traits = mergeById(merged.traits, d.traits);
    if (d.guilds) merged.guilds = mergeById(merged.guilds, d.guilds);
    if (d.tradeRoutes) merged.tradeRoutes = mergeById(merged.tradeRoutes, d.tradeRoutes);
    if (d.dilemmas) merged.dilemmas = mergeById(merged.dilemmas, d.dilemmas);
    if (d.buildings) merged.buildings = mergeById(merged.buildings, d.buildings);
    if (d.innovations) merged.innovations = mergeById(merged.innovations, d.innovations);
    if (d.artifacts) merged.artifacts = mergeById(merged.artifacts, d.artifacts);
    if (d.lifestyles) merged.lifestyles = mergeById(merged.lifestyles, d.lifestyles);
    if (d.maaRegiments) merged.maaRegiments = mergeById(merged.maaRegiments, d.maaRegiments);
    if (d.activities) merged.activities = mergeById(merged.activities, d.activities);
    if (d.legacies) merged.legacies = mergeById(merged.legacies, d.legacies);
    if (d.outlaw && typeof d.outlaw === 'object') {
      merged.outlaw = {
        ...merged.outlaw,
        ...structuredClone(d.outlaw),
        upgrades: d.outlaw.upgrades ? mergeById(merged.outlaw.upgrades, d.outlaw.upgrades) : merged.outlaw.upgrades,
        contracts: d.outlaw.contracts ? mergeById(merged.outlaw.contracts, d.outlaw.contracts) : merged.outlaw.contracts,
      };
    }
  }
  _activeData = merged;
  return { data: _activeData, errors };
}

/** Registers or updates a mod pack by ID and immediately hot-reloads the merged dataset. */
export function registerGrandStrategyMod(/** @type {{ id: string, name?: string, enabled?: boolean, data: any }} */ pack) {
  const res = validateGrandStrategyData(pack.data, { sourceName: pack.name || pack.id });
  if (!res.ok) return { ok: false, errors: res.errors };
  const entry = { id: pack.id, name: pack.name || pack.id, enabled: pack.enabled !== false, data: res.data };
  const idx = _modPacks.findIndex((p) => p.id === entry.id);
  if (idx >= 0) _modPacks[idx] = entry; else _modPacks.push(entry);
  rebuildGrandStrategyData();
  saveModsAndRulesConfig();
  return { ok: true, errors: [] };
}

export const getGrandStrategyData = () => _activeData;
export const getRegisteredMods = () => _modPacks.map((p) => ({ ...p }));
export const getGameRules = () => ({ ..._gameRules });

export function setModEnabled(/** @type {string} */ id, /** @type {boolean} */ enabled) {
  const p = _modPacks.find((x) => x.id === id);
  if (!p) return false;
  p.enabled = !!enabled;
  rebuildGrandStrategyData();
  saveModsAndRulesConfig();
  return true;
}

export function setGameRules(/** @type {Partial<typeof DEFAULT_GAME_RULES>} */ patch) {
  _gameRules = {
    ..._gameRules,
    ...(Number.isFinite(Number(patch.aiAggression)) ? { aiAggression: Math.max(0.25, Math.min(2.5, Number(patch.aiAggression))) } : {}),
    ...(Number.isFinite(Number(patch.crisisSpeed)) ? { crisisSpeed: Math.max(0.25, Math.min(3.0, Number(patch.crisisSpeed))) } : {}),
    ...(Number.isFinite(Number(patch.mortalityRate)) ? { mortalityRate: Math.max(0.25, Math.min(2.5, Number(patch.mortalityRate))) } : {}),
    ...(typeof patch.ironman === 'boolean' ? { ironman: patch.ironman } : {}),
    ...(patch.bookmark === '3E405' || patch.bookmark === '3E417' ? { bookmark: patch.bookmark } : {}),
    ...(typeof patch.startFaction === 'string' ? { startFaction: patch.startFaction } : {}),
  };
  saveModsAndRulesConfig();
  return getGameRules();
}

export function saveModsAndRulesConfig() {
  try {
    const st = appStorage();
    if (st) st.setItem(MOD_CONFIG_STORAGE_KEY, JSON.stringify({ v: 1, rules: _gameRules, mods: _modPacks }));
  } catch { /* ignore */ }
}

export function loadModsAndRulesConfig() {
  try {
    const st = appStorage();
    const raw = st?.getItem(MOD_CONFIG_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    if (parsed?.rules) _gameRules = { ...DEFAULT_GAME_RULES, ...parsed.rules };
    if (Array.isArray(parsed?.mods)) _modPacks = parsed.mods;
    rebuildGrandStrategyData();
    return true;
  } catch {
    return false;
  }
}

export function clearGrandStrategyMods() {
  _modPacks = [];
  _gameRules = { ...DEFAULT_GAME_RULES };
  rebuildGrandStrategyData();
}

/** Hot-reloads base + mod JSON data at runtime (console debug helper). */
export function hotReloadGrandStrategyData(/** @type {string|null} */ rawJsonOverride = null) {
  if (rawJsonOverride) {
    const res = registerGrandStrategyMod({ id: 'console-hotreload', name: 'Console Hot-Reload', enabled: true, data: rawJsonOverride });
    if (!res.ok) return { ok: false, message: res.errors.map((e) => `${e.path} (line ${e.line ?? '?'}): ${e.message}`).join('; ') };
  } else {
    loadModsAndRulesConfig();
    rebuildGrandStrategyData();
  }
  const d = getGrandStrategyData();
  return { ok: true, message: `Reloaded Grand Strategy JSON: ${d.factions.length} factions, ${d.houses.length} houses, ${d.dilemmas.length} dilemmas, ${d.tradeRoutes.length} trade routes (${_modPacks.filter((m) => m.enabled).length} active mods).` };
}

/**
 * Loads and merges all `*.json` mod override packs from a filesystem `mods/grand-strategy` directory
 * (used in Node/Electron desktop builds & headless tests; safe no-op in pure browser runtimes).
 */
export async function loadGrandStrategyModsFromDir(/** @type {string} */ dirPath) {
  const loaded = /** @type {string[]} */ ([]);
  const errors = /** @type {any[]} */ ([]);
  try {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const entries = await fs.readdir(dirPath);
    for (const file of entries.sort()) {
      if (!file.endsWith('.json')) continue;
      const full = path.join(dirPath, file);
      const raw = await fs.readFile(full, 'utf8');
      const parsed = validateGrandStrategyData(raw, { sourceName: file });
      if (!parsed.ok) { errors.push(...parsed.errors); continue; }
      const id = String(parsed.data.id || file.replace(/\.json$/i, ''));
      const name = String(parsed.data.name || id);
      const reg = registerGrandStrategyMod({ id, name, enabled: true, data: parsed.data });
      if (reg.ok) loaded.push(id); else errors.push(...reg.errors);
    }
  } catch (err) {
    errors.push({ source: dirPath, path: '$', line: null, message: String(err?.message ?? err) });
  }
  return { ok: errors.length === 0, loaded, errors };
}

/**
 * Applies a selected CK3 Scenario Start (`factionId`, `bookmarkId`, `rules`) cleanly onto a headless `RealmState`.
 */
export function applyScenarioStart(
  /** @type {import('../realmSim/types.d.ts').RealmState} */ s,
  { factionId = _gameRules.startFaction, bookmarkId = _gameRules.bookmark, rules = _gameRules } = {},
) {
  const data = getGrandStrategyData();
  const fac = data.factions.find((f) => f.id === factionId) ?? data.factions[0];
  const bm = data.bookmarks.find((b) => b.id === bookmarkId) ?? data.bookmarks[0];

  s.rules = {
    aiAggression: rules.aiAggression ?? bm.aiAggression ?? 1.0,
    crisisSpeed: rules.crisisSpeed ?? bm.crisisSpeed ?? 1.0,
    mortalityRate: rules.mortalityRate ?? 1.0,
    ironman: !!rules.ironman,
    bookmark: /** @type {'3E405'|'3E417'} */ (bm.id),
    startFaction: fac.id,
  };

  // Apply bookmark Numidium pacing
  if (bm.id === '3E417' || (bm.numidiumTension ?? 0) > 0) {
    const nm = startNumidiumCrisis(s);
    nm.tension = Math.max(nm.tension, bm.numidiumTension ?? 35);
    if (nm.tension >= 35) nm.phase = 'totem_hunt';
  }

  // Apply asymmetric faction modifiers
  const reg = fac.region;
  const duchy = s.titles[dId(reg)];
  const ruler = duchy?.holder ? s.chars[duchy.holder] : null;
  const mods = fac.modifiers ?? {};

  if (ruler && !mods.landless) {
    if (Number.isFinite(fac.startingGold)) ruler.gold = fac.startingGold;
    if (Number.isFinite(fac.startingDread)) ruler.dread = fac.startingDread;
    if (fac.startingAE > 0) (s.ae ??= {})[ruler.id] = fac.startingAE;
    if (mods.intrigueBonus) ruler.skills.intrigue = Math.min(25, ruler.skills.intrigue + mods.intrigueBonus);
    if (mods.martialBonus) ruler.skills.martial = Math.min(25, ruler.skills.martial + mods.martialBonus);
    if (mods.magesLoyalty != null) shiftEstate(s, reg, 'mages', mods.magesLoyalty - 55, 10);
    if (mods.controlPenalty) shiftControl(s, reg, mods.controlPenalty);
    if (mods.navalControl != null) {
      s.control ??= {};
      s.control[reg] = mods.navalControl;
    }
    if (mods.startingHooks > 0) {
      const targets = Object.values(s.chars).filter((c) => c.id !== ruler.id && c.region !== reg).slice(0, mods.startingHooks);
      for (const tgt of targets) {
        const sec = addSecret(s, 'daedric_pact', tgt.id);
        sec.knownBy.push(ruler.id);
        blackmailSecret(s, ruler.id, sec.id, []);
      }
    }
    if (mods.neighborOpinion) {
      for (const t of Object.values(s.titles)) {
        if (t.tier === 'duchy' && t.region !== reg && t.holder && s.chars[t.holder]) {
          remember(s, t.holder, ruler.id, 'distrust', mods.neighborOpinion, 720);
        }
      }
    }
    if (mods.orsiniumHostility) {
      const orsHolder = s.titles[dId(26)]?.holder;
      if (orsHolder && s.chars[orsHolder]) remember(s, orsHolder, ruler.id, 'rivalry', mods.orsiniumHostility, 1440);
    }
    if (mods.noInitialAlliances && s.alliances) {
      s.alliances = s.alliances.filter((a) => a.a !== ruler.id && a.b !== ruler.id);
    }
  }

  return { faction: fac, bookmark: bm, rules: s.rules };
}
