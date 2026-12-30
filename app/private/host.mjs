// app/lib/privateHost.mjs
import http from "node:http";
import net from "node:net";
import dgram from "node:dgram";
import os from "node:os";
import fs from "node:fs";
import path from "node:path";

// src/net/staffEvent/staffEventLaw.js
var STAFF_EVENT_KINDS_BARRED = Object.freeze([39, 146]);
var STAFF_EVENT_LONGEST_MS = 24 * 60 * 60 * 1e3;
var STAFF_EVENT_KEEP_MS = 10 * 60 * 1e3;
var STAFF_PROVINCE_REGIONS = Object.freeze([62, 70]);
var STAFF_EVENT_OUT_KINDS = Object.freeze(["ev", "end", "st", "bd", "rc"]);

// src/net/instanceRoom.js
var INSTANCE_OWNER_HEX = 16;
var INSTANCE_EPOCH_HEX = 8;
var INSTANCE_TAG_SOURCE = "\\.i[0-9a-f]{16}\\.[0-9a-f]{8}";
var BAY_CASTLE_MAP_IDS = Object.freeze([6634853, 630439035, 1291010263]);
var PROVINCE_CASTLE_MAP_IDS = Object.freeze(
  [1, 2, 3, 4, 5, 6].map((k) => (833 << 20 | 524288 | k) >>> 0)
);
var CASTLE_MAP_IDS = Object.freeze([...BAY_CASTLE_MAP_IDS, ...PROVINCE_CASTLE_MAP_IDS]);
var GUILD_ROOMS = new Set(CASTLE_MAP_IDS.map((k) => `dungeon:m${k}`));
var INSTANCE_ROOM = new RegExp(
  `^(dungeon:m[1-9]\\d{0,9}|interior:m[1-9]\\d{0,9}\\.[1-9]\\d{0,7})\\.i([0-9a-f]{${INSTANCE_OWNER_HEX}})\\.([0-9a-f]{${INSTANCE_EPOCH_HEX}})$`
);
var OWNER_RE = new RegExp(`^[0-9a-f]{${INSTANCE_OWNER_HEX}}$`);
var EPOCH_RE = new RegExp(`^[0-9a-f]{${INSTANCE_EPOCH_HEX}}$`);

// src/systems/alchemy/alchemyApparatusData.js
var APPARATUS_KINDS = Object.freeze(["mortar", "alembic", "retort", "calcinator"]);
var APPARATUS_TIERS = Object.freeze(["apprentice", "journeyman", "master", "grandmaster", "secretMaster"]);
var ALCHEMY_APPARATUS = Object.freeze([
  // Mortar and Pestle (#586 stays Apprentice Mortar for 100% save compatibility)
  Object.freeze({ templateIndex: 586, kind: "mortar", tier: "apprentice", name: "Mortar and Pestle", l10nKey: "item.mortarAndPestle", weight: 1.5, price: 120, rarity: 5, quality: 0.5, powerBonus: 0, potentBonus: 0, mwId: "apparatus_a_mortar_01" }),
  Object.freeze({ templateIndex: 740, kind: "mortar", tier: "journeyman", name: "Journeyman Mortar and Pestle", l10nKey: "item.appa.mortar.journeyman", weight: 2, price: 450, rarity: 10, quality: 1, powerBonus: 0.08, potentBonus: 4, mwId: "apparatus_j_mortar_01" }),
  Object.freeze({ templateIndex: 741, kind: "mortar", tier: "master", name: "Master Mortar and Pestle", l10nKey: "item.appa.mortar.master", weight: 1.8, price: 1600, rarity: 15, quality: 1.2, powerBonus: 0.16, potentBonus: 8, mwId: "apparatus_m_mortar_01" }),
  Object.freeze({ templateIndex: 742, kind: "mortar", tier: "grandmaster", name: "Grandmaster Mortar and Pestle", l10nKey: "item.appa.mortar.grandmaster", weight: 1.5, price: 4500, rarity: 19, quality: 1.5, powerBonus: 0.24, potentBonus: 12, mwId: "apparatus_g_mortar_01" }),
  Object.freeze({ templateIndex: 743, kind: "mortar", tier: "secretMaster", name: "Secret Master's Mortar and Pestle", l10nKey: "item.appa.mortar.secretMaster", weight: 1.2, price: 9e3, rarity: 20, quality: 2, powerBonus: 0.32, potentBonus: 16, mwId: "apparatus_sm_mortar_01" }),
  // Alembic
  Object.freeze({ templateIndex: 744, kind: "alembic", tier: "apprentice", name: "Apprentice Alembic", l10nKey: "item.appa.alembic.apprentice", weight: 3.5, price: 140, rarity: 6, quality: 0.5, sideEffectCut: 0.25, poisonDurBonus: 0.08, puritySaveBonus: 2, mwId: "apparatus_a_alembic_01" }),
  Object.freeze({ templateIndex: 745, kind: "alembic", tier: "journeyman", name: "Journeyman Alembic", l10nKey: "item.appa.alembic.journeyman", weight: 3, price: 520, rarity: 10, quality: 1, sideEffectCut: 0.5, poisonDurBonus: 0.15, puritySaveBonus: 4, mwId: "apparatus_j_alembic_01" }),
  Object.freeze({ templateIndex: 746, kind: "alembic", tier: "master", name: "Master Alembic", l10nKey: "item.appa.alembic.master", weight: 2.5, price: 1800, rarity: 15, quality: 1.2, sideEffectCut: 0.75, poisonDurBonus: 0.22, puritySaveBonus: 6, mwId: "apparatus_m_alembic_01" }),
  Object.freeze({ templateIndex: 747, kind: "alembic", tier: "grandmaster", name: "Grandmaster Alembic", l10nKey: "item.appa.alembic.grandmaster", weight: 2, price: 4800, rarity: 19, quality: 1.5, sideEffectCut: 1, poisonDurBonus: 0.3, puritySaveBonus: 9, mwId: "apparatus_g_alembic_01" }),
  Object.freeze({ templateIndex: 748, kind: "alembic", tier: "secretMaster", name: "Secret Master's Alembic", l10nKey: "item.appa.alembic.secretMaster", weight: 1.5, price: 9500, rarity: 20, quality: 2, sideEffectCut: 1, poisonDurBonus: 0.4, puritySaveBonus: 12, mwId: "apparatus_sm_alembic_01" }),
  // Retort
  Object.freeze({ templateIndex: 749, kind: "retort", tier: "apprentice", name: "Apprentice Retort", l10nKey: "item.appa.retort.apprentice", weight: 3, price: 150, rarity: 6, quality: 0.5, positiveBonus: 0.06, mwId: "apparatus_a_retort_01" }),
  Object.freeze({ templateIndex: 750, kind: "retort", tier: "journeyman", name: "Journeyman Retort", l10nKey: "item.appa.retort.journeyman", weight: 2.5, price: 550, rarity: 10, quality: 1, positiveBonus: 0.12, mwId: "apparatus_j_retort_01" }),
  Object.freeze({ templateIndex: 751, kind: "retort", tier: "master", name: "Master Retort", l10nKey: "item.appa.retort.master", weight: 2, price: 1900, rarity: 15, quality: 1.2, positiveBonus: 0.18, mwId: "apparatus_m_retort_01" }),
  Object.freeze({ templateIndex: 752, kind: "retort", tier: "grandmaster", name: "Grandmaster Retort", l10nKey: "item.appa.retort.grandmaster", weight: 1.8, price: 5e3, rarity: 19, quality: 1.5, positiveBonus: 0.25, mwId: "apparatus_g_retort_01" }),
  Object.freeze({ templateIndex: 753, kind: "retort", tier: "secretMaster", name: "Secret Master's Retort", l10nKey: "item.appa.retort.secretMaster", weight: 1.4, price: 9800, rarity: 20, quality: 2, positiveBonus: 0.32, mwId: "apparatus_sm_retort_01" }),
  // Calcinator
  Object.freeze({ templateIndex: 754, kind: "calcinator", tier: "apprentice", name: "Apprentice Calcinator", l10nKey: "item.appa.calcinator.apprentice", weight: 8, price: 160, rarity: 6, quality: 0.5, allBonus: 0.05, mwId: "apparatus_a_calcinator_01" }),
  Object.freeze({ templateIndex: 755, kind: "calcinator", tier: "journeyman", name: "Journeyman Calcinator", l10nKey: "item.appa.calcinator.journeyman", weight: 6.5, price: 600, rarity: 10, quality: 1, allBonus: 0.1, mwId: "apparatus_j_calcinator_01" }),
  Object.freeze({ templateIndex: 756, kind: "calcinator", tier: "master", name: "Master Calcinator", l10nKey: "item.appa.calcinator.master", weight: 5, price: 2100, rarity: 15, quality: 1.2, allBonus: 0.16, mwId: "apparatus_m_calcinator_01" }),
  Object.freeze({ templateIndex: 757, kind: "calcinator", tier: "grandmaster", name: "Grandmaster Calcinator", l10nKey: "item.appa.calcinator.grandmaster", weight: 4, price: 5500, rarity: 19, quality: 1.5, allBonus: 0.22, mwId: "apparatus_g_calcinator_01" }),
  Object.freeze({ templateIndex: 758, kind: "calcinator", tier: "secretMaster", name: "Secret Master's Calcinator", l10nKey: "item.appa.calcinator.secretMaster", weight: 3, price: 10500, rarity: 20, quality: 2, allBonus: 0.28, mwId: "apparatus_sm_calcinator_01" })
]);
var NEW_ALCHEMY_APPARATUS = Object.freeze(ALCHEMY_APPARATUS.filter((a) => a.templateIndex !== 586));
var APPARATUS_TEMPLATE_IDS = Object.freeze(NEW_ALCHEMY_APPARATUS.map((a) => a.templateIndex));
var APPRENTICE_APPARATUS_IDS = Object.freeze(
  ALCHEMY_APPARATUS.filter((a) => a.tier === "apprentice").map((a) => a.templateIndex)
);
var JOURNEYMAN_APPARATUS_IDS = Object.freeze(
  ALCHEMY_APPARATUS.filter((a) => a.tier === "journeyman").map((a) => a.templateIndex)
);
var MASTER_APPARATUS_IDS = Object.freeze(
  ALCHEMY_APPARATUS.filter((a) => a.tier === "master").map((a) => a.templateIndex)
);
var GRANDMASTER_APPARATUS_IDS = Object.freeze(
  ALCHEMY_APPARATUS.filter((a) => a.tier === "grandmaster").map((a) => a.templateIndex)
);
var SECRET_MASTER_APPARATUS_IDS = Object.freeze(
  ALCHEMY_APPARATUS.filter((a) => a.tier === "secretMaster").map((a) => a.templateIndex)
);
var APPARATUS_LAW_ROWS = Object.freeze(
  NEW_ALCHEMY_APPARATUS.map(
    (a) => Object.freeze({
      index: a.templateIndex,
      name: a.name,
      baseWeight: a.weight,
      hitPoints: 100,
      basePrice: a.price,
      rarity: a.rarity
    })
  )
);
var _byTemplate = new Map(ALCHEMY_APPARATUS.map((a) => [a.templateIndex, a]));

// src/systems/textManager.js
var TextCollections = Object.freeze({
  Internal: "Internal",
  TextRSC: "TextRSC",
  TextFlats: "TextFlats",
  TextQuests: "TextQuests",
  TextLocations: "TextLocations",
  TextSettings: "TextSettings",
  TextSpells: "TextSpells",
  TextItems: "TextItems",
  TextMagicItems: "TextMagicItems",
  Factions: "Factions",
  Port: "Port"
});
var DEFAULT_COLLECTION_NAMES = Object.freeze({
  Internal: "Internal_Strings",
  TextRSC: "Internal_RSC",
  TextFlats: "Internal_Flats",
  TextQuests: "Internal_Quests",
  TextLocations: "Internal_Locations",
  TextSettings: "Internal_Settings",
  TextSpells: "Internal_Spells",
  TextItems: "Internal_Items",
  TextMagicItems: "Internal_MagicItems",
  Factions: "Internal_Factions",
  Port: "Port_Strings"
});
var BASE_LOCALE = "en";
var PSEUDO_LOCALE = "qps-ploc";
var _runtime = new Map(Object.entries(DEFAULT_COLLECTION_NAMES));
function runtimeCollectionName(collection) {
  return _runtime.get(collection) ?? _runtime.get(TextCollections.Internal);
}
var _tables = /* @__PURE__ */ new Map();
var _locale = BASE_LOCALE;
function localeChain(code = _locale) {
  const out = [];
  const parts = String(code || BASE_LOCALE).split("-");
  for (let n = parts.length; n > 0; n--) out.push(parts.slice(0, n).join("-"));
  if (!out.includes(BASE_LOCALE)) out.push(BASE_LOCALE);
  return out;
}
var _modPortTables = /* @__PURE__ */ new Map();
function readTable(name, key, chain = localeChain()) {
  const k = String(key);
  if (name === DEFAULT_COLLECTION_NAMES.Port && _modPortTables.size > 0) {
    for (const loc of chain) {
      const mv = _modPortTables.get(loc)?.get(k);
      if (mv !== void 0) return mv;
    }
  }
  for (const loc of chain) {
    const v = _tables.get(loc)?.get(name)?.get(k);
    if (v !== void 0) return v;
  }
  return void 0;
}
var GrammarRules = class {
  processGrammar(text) {
    return text;
  }
  setHeroGenderGetter(getter) {
    GrammarManager.heroGender = typeof getter === "function" ? getter : null;
  }
  setNPCGenderGetter(getter) {
    GrammarManager.npcGender = typeof getter === "function" ? getter : null;
  }
};
var DefaultGrammarRules = class extends GrammarRules {
};
var DEFAULT_GRAMMAR = new DefaultGrammarRules();
var GrammarManager = { grammarProcessor: DEFAULT_GRAMMAR, heroGender: null, npcGender: null };
function t(key, en, args = null, ...rest) {
  const actualArgs = rest.length > 0 ? [args, ...rest] : args !== null && typeof args !== "object" ? [args] : args;
  const v = readTable(runtimeCollectionName(TextCollections.Port), key);
  const pattern = v ?? en;
  const pseudo = v === void 0 && _locale === PSEUDO_LOCALE;
  return formatMessage(pattern, actualArgs, { locale: intlLocale(), pseudo });
}
var intlLocale = (code = _locale) => code === PSEUDO_LOCALE ? BASE_LOCALE : code;
var _numberFormats = /* @__PURE__ */ new Map();
function formatNumber(n, options = null) {
  const loc = intlLocale();
  const key = `${loc}|${options ? JSON.stringify(options) : ""}`;
  let f = _numberFormats.get(key);
  if (!f) {
    f = new Intl.NumberFormat(loc, options ?? void 0);
    _numberFormats.set(key, f);
  }
  return f.format(n);
}
var _pluralRules = /* @__PURE__ */ new Map();
function pluralRules(locale, type) {
  const key = `${locale}|${type}`;
  let r = _pluralRules.get(key);
  if (!r) {
    r = new Intl.PluralRules(locale, { type });
    _pluralRules.set(key, r);
  }
  return r;
}
var _parsed = /* @__PURE__ */ new Map();
function parseMessage(pattern) {
  const hit = _parsed.get(pattern);
  if (hit) return hit;
  const src = String(pattern);
  let i = 0;
  const ws = () => {
    while (i < src.length && /\s/.test(src[i])) i++;
  };
  const fail = (what) => {
    throw new Error(`message pattern: ${what} at ${i} in "${src}"`);
  };
  function message(inPlural) {
    const nodes = [];
    let text = "";
    const flush = () => {
      if (text) {
        nodes.push(text);
        text = "";
      }
    };
    while (i < src.length) {
      const c = src[i];
      if (c === "}") break;
      if (c === "{") {
        flush();
        nodes.push(argument(inPlural));
        continue;
      }
      if (c === "#" && inPlural) {
        flush();
        nodes.push({ pound: true });
        i++;
        continue;
      }
      if (c === "'") {
        const next = src[i + 1];
        if (next === "'") {
          text += "'";
          i += 2;
          continue;
        }
        if (next === "{" || next === "}" || inPlural && next === "#") {
          i++;
          while (i < src.length) {
            if (src[i] === "'") {
              if (src[i + 1] === "'") {
                text += "'";
                i += 2;
                continue;
              }
              i++;
              break;
            }
            text += src[i++];
          }
          continue;
        }
      }
      text += c;
      i++;
    }
    flush();
    return nodes;
  }
  function argument(inPlural) {
    i++;
    ws();
    const start = i;
    while (i < src.length && !/[\s,}{]/.test(src[i])) i++;
    const name = src.slice(start, i);
    if (!name) fail("an argument without a name");
    ws();
    if (src[i] === "}") {
      i++;
      return { arg: name };
    }
    if (src[i] !== ",") fail(`'${src[i] ?? "end"}' after an argument name`);
    i++;
    ws();
    const ts = i;
    while (i < src.length && /[a-z]/i.test(src[i])) i++;
    const type = src.slice(ts, i);
    ws();
    if (type === "number") {
      let style = "";
      if (src[i] === ",") {
        i++;
        ws();
        const ss = i;
        while (i < src.length && src[i] !== "}") i++;
        style = src.slice(ss, i).trim();
      }
      if (src[i] !== "}") fail("an unclosed number argument");
      i++;
      return { arg: name, type, style };
    }
    if (type !== "plural" && type !== "selectordinal" && type !== "select") fail(`an unknown argument type '${type}'`);
    if (src[i] !== ",") fail(`no options for a ${type} argument`);
    i++;
    ws();
    let offset = 0;
    if (type !== "select" && src.startsWith("offset:", i)) {
      i += 7;
      ws();
      const os2 = i;
      while (i < src.length && /[0-9]/.test(src[i])) i++;
      offset = Number(src.slice(os2, i));
      ws();
    }
    const options = /* @__PURE__ */ new Map();
    while (i < src.length && src[i] !== "}") {
      const ks = i;
      while (i < src.length && !/[\s{}]/.test(src[i])) i++;
      const sel = src.slice(ks, i);
      if (!sel) fail("an option without a selector");
      ws();
      if (src[i] !== "{") fail(`option '${sel}' without a message`);
      i++;
      const branch = message(type === "select" ? inPlural : true);
      if (src[i] !== "}") fail(`option '${sel}' unclosed`);
      i++;
      ws();
      options.set(sel, branch);
    }
    if (src[i] !== "}") fail(`an unclosed ${type} argument`);
    i++;
    if (!options.has("other")) fail(`a ${type} argument without an 'other' option`);
    return { arg: name, type, offset, options };
  }
  const tree = message(false);
  if (i < src.length) fail("an unmatched '}'");
  _parsed.set(pattern, tree);
  return tree;
}
function formatMessage(pattern, args = null, { locale = BASE_LOCALE, pseudo = false } = {}) {
  let tree;
  try {
    tree = parseMessage(pattern);
  } catch (err) {
    console.error(`[text] ${err?.message ?? err}`);
    return String(pattern);
  }
  const lit = pseudo ? pseudoBody : (s2) => s2;
  const out = (nodes, pound) => {
    let s2 = "";
    for (const node of nodes) {
      if (typeof node === "string") {
        s2 += lit(node);
        continue;
      }
      if (node.pound) {
        s2 += pound ?? "#";
        continue;
      }
      const value = args?.[node.arg];
      if (!node.type) {
        s2 += value === void 0 ? `{${node.arg}}` : String(value);
        continue;
      }
      if (node.type === "number") {
        s2 += Number.isFinite(Number(value)) ? formatNumber(Number(value), node.style === "integer" ? { maximumFractionDigits: 0 } : null) : String(value);
        continue;
      }
      if (node.type === "select") {
        s2 += out(node.options.get(String(value)) ?? node.options.get("other"), pound);
        continue;
      }
      const n = Number(value);
      const exact = node.options.get(`=${n}`);
      const shown = n - node.offset;
      if (exact) {
        s2 += out(exact, String(shown));
        continue;
      }
      const cat = Number.isFinite(shown) ? pluralRules(locale, node.type === "selectordinal" ? "ordinal" : "cardinal").select(shown) : "other";
      s2 += out(node.options.get(cat) ?? node.options.get("other"), String(shown));
    }
    return s2;
  };
  const s = out(tree, null);
  return pseudo && s ? `[${s}]` : s;
}
var PSEUDO_KEEP = /%[A-Za-z][A-Za-z0-9]*|\{\d+\}|\[\/[^\]]*\]|={0,2}#?_{0,4}[A-Za-z][A-Za-z0-9.]*_(?=\W|$)|<[^>\s]{1,8}>|&[a-z]+;|&#\d+;/g;
var PSEUDO_MAP = {
  a: "\xE5",
  b: "\u0180",
  c: "\xE7",
  d: "\xF0",
  e: "\xE9",
  f: "\u0192",
  g: "\u011D",
  h: "\u0125",
  i: "\xEE",
  j: "\u0135",
  k: "\u0137",
  l: "\u013C",
  m: "\u0271",
  n: "\xF1",
  o: "\xF6",
  p: "\xFE",
  q: "\u01EB",
  r: "\u0155",
  s: "\u0161",
  t: "\u0163",
  u: "\xFB",
  v: "\u1E7D",
  w: "\u0175",
  x: "\u1E8B",
  y: "\xFD",
  z: "\u017E",
  A: "\xC5",
  B: "\u0181",
  C: "\xC7",
  D: "\xD0",
  E: "\xC9",
  F: "\u0191",
  G: "\u011C",
  H: "\u0124",
  I: "\xCE",
  J: "\u0134",
  K: "\u0136",
  L: "\u013B",
  M: "\u1E40",
  N: "\xD1",
  O: "\xD6",
  P: "\xDE",
  Q: "\u01EA",
  R: "\u0154",
  S: "\u0160",
  T: "\u0162",
  U: "\xDB",
  V: "\u1E7C",
  W: "\u0174",
  X: "\u1E8A",
  Y: "\xDD",
  Z: "\u017D"
};
var pseudoRun = (s) => s.replace(/[A-Za-z]/g, (ch) => /[aeiouAEIOU]/.test(ch) ? PSEUDO_MAP[ch] + PSEUDO_MAP[ch] : PSEUDO_MAP[ch]);
function pseudoBody(text) {
  const s = String(text ?? "");
  let out = "", last = 0;
  for (const m of s.matchAll(PSEUDO_KEEP)) {
    out += pseudoRun(s.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + pseudoRun(s.slice(last));
}

// src/net/staffTeleport.js
var STAFF_TP_ERRORS = Object.freeze([
  "offline",
  "ambiguous",
  "busy",
  "private",
  "battle",
  "unavailable",
  "denied",
  "frozen"
]);
var STAFF_TP_FALLBACKS = Object.freeze(["missing", "mismatch"]);
var STAFF_TP_ERROR_TEXT = Object.freeze({
  offline: "That player is not online.",
  ambiguous: "More than one player matches. Use their full name.",
  busy: "A player is changing locations or the server is busy. Try again.",
  private: "That private room is not ready. Both players and the server need the latest update.",
  battle: "That player is in a battle instance. Use its authorized entry.",
  unavailable: "The target location is unavailable or their client needs updating.",
  denied: "The server did not authorize this staff teleport.",
  get frozen() {
    return t("net.staffPull.frozen", "That player is frozen. Lift the freeze first.");
  }
  // STAFF-PULL
});

// src/net/relayCfg.js
var RELAY_CFG_VARS = Object.freeze({
  bossBody: "BOSS_BODY",
  gateRole: "GATE_DISCORD_ROLE",
  serpentRole: "SERPENT_DISCORD_ROLE",
  sdRole: "SD_DISCORD_ROLE",
  // HERALD-CARDS (net/herald/heraldCard.js): the thread of the world events' channel each herald posts its cards to - its
  // own when set, else the gate's, else the channel itself (a Discord id; a forum channel needs the gate's at least)
  gateThread: "GATE_DISCORD_THREAD",
  serpentThread: "SERPENT_DISCORD_THREAD",
  sdThread: "SD_DISCORD_THREAD",
  egThread: "EG_DISCORD_THREAD",
  ktRole: "KT_DISCORD_ROLE",
  // KETCH (net/ketch/ketchHerald.js): the role the Sky-Ketch's sighting pings - its own, else the gate's
  ktThread: "KT_DISCORD_THREAD",
  // KETCH: and the thread her cards post to
  egDrain: "EG_DRAIN",
  // EG-H2 (bible/11-Multiplayer/Elite-Gates.md section 22): THE DRAIN - 'on' shuts the Spire's road (no new breach) while a deploy drains it
  groundGate: "GROUND_GATE",
  // GROUND-GATE (bible/01-Overview/bugs/Field-Bugs-2026-10-17f.md): 'on' refuses a ground room's hello from a build on an older ground (net/wire.js GROUND_LAW) - off until the site serves the build that says it, since the relay deploys first
  grantMode: "GRANT_MODE",
  // GRANT2 (bible/11-Multiplayer/Spawn-Grants.md section 12): the spawn grants' law - 'measure' (and unset: net/grantLaw.js grantModeOf), 'enforce' (GRANT6), 'off'
  grantRoll: "GRANT_ROLL",
  // GRANT8 (Spawn-Grants.md section 16): 'on' - an encounter's grant rolls its species from its seed (`encr`); off unset
  grantStrip: "GRANT_STRIP",
  // GRANT9 (Spawn-Grants.md section 16): 'on' - the relay drops a record its grant does not stand (FOE-BOUNDS, section 19: and one no builder could give); off unset
  grantDoor: "GRANT_DOOR",
  // GRANT-DOOR (Spawn-Grants.md section 20): 'on' - a foes room refuses a build whose hello says no spawn grants (net/wire.js GRANT_HELLO_LAW); off unset, and off until the site serves the build that says it, since the relay deploys first
  cellSeed: "CELL_SEED",
  // COST-2 part two (net/cellTree.js cellSeedOf): the level the cell directory seeds its tree at, 1 to 4 - off unset (the tree fixed at L0), and off until the site serves the build that says `cv`, since the relay deploys first; off again is the way back
  leaseDoor: "LEASE_DOOR",
  // LEASE1 (net/roomLease.js): 'on' - a lease room refuses a hello that does not hand on its hub's lease, and hears a bound socket in nothing but its ping while it holds no live lease; off unset, and off until the site serves the build that says it, since the relay deploys first
  lootDoor: "LOOT_DOOR",
  // LOOT-DOOR (AUDIT HORIZONTAL B7, bible/06-Systems/Professions-Arc.md 57.8): 'on' - a loot room refuses a build whose hello reads less loot than the relay's law (net/wire.js LOOT_HELLO_LAW); off unset, and off until the site serves the build that says it, since the relay deploys first
  sdCollapse: "SD_COLLAPSE"
  // SD-PARTY (bible/11-Multiplayer/Super-Dungeons.md SD-PARTY): 'on' - the first party to break an Abyss Dungeon's Hour collapses it for everyone (the law before SD-PARTY); off unset - each party's win closes its own Hour, and the Hollow stands until it fades
});
var RELAY_CFG_KEYS = Object.freeze(Object.keys(RELAY_CFG_VARS));
var RELAY_CFG_KEY_MIN = Object.freeze({
  gateThread: 250,
  serpentThread: 250,
  sdThread: 250,
  egThread: 250,
  ktRole: 255,
  ktThread: 255,
  cellSeed: 260,
  lootDoor: 273,
  sdCollapse: 275
});

// src/net/hubShards.js
var HUB_SHARDS = 16;
var HUB_BUS = "chat:world";
var chatHubRoom = (k) => Number.isInteger(k) && k >= 0 && k < HUB_SHARDS ? `${HUB_BUS}.${k}` : null;
var HUB_SHARD_ROOMS = Object.freeze(
  Array.from({ length: HUB_SHARDS }, (_, k) => (
    /** @type {string} */
    chatHubRoom(k)
  ))
);
var REGION_SHARDS = 4;
var REGION_SPLIT = 62;
var regionShardRoom = (r, k) => Number.isInteger(r) && r >= 0 && r < REGION_SPLIT && Number.isInteger(k) && k >= 0 && k < REGION_SHARDS ? `chat:region.${r}.${k}` : null;
var REGION_SHARD_ROOMS = Object.freeze(
  Array.from(
    { length: REGION_SPLIT * REGION_SHARDS },
    (_, i) => (
      /** @type {string} */
      regionShardRoom(Math.floor(i / REGION_SHARDS), i % REGION_SHARDS)
    )
  )
);
var NO_REGIONS = Object.freeze(/* @__PURE__ */ new Set());
var HUB_OUTBOX_BYTES = 2 * 1024 * 1024;
var HUB_SYNC_MS = 6e4;
var HUB_BATCH_BYTES = 1024 * 1024;
var HUB_UP_QUEUE_BYTES = 8 * 1024 * 1024;
var HUB_SILENT_MS = 3 * HUB_SYNC_MS;
var SHARD_LAW_KEYS = Object.freeze(["mu", "gi", "gt", "gm", "gio", "rb", "lv", "fz", "lt"]);
var HUB_FRAME_MAX = 64 * 1024;

// src/world/mat4.js
var UP_Y = new Float32Array([0, 1, 0]);
var _mulScratch = new Float32Array(16);
var DEG2RAD = Math.PI / 180;

// src/net/nameFilter.js
var LEET = new Map(
  Object.entries({
    0: "o",
    1: "i",
    3: "e",
    4: "a",
    5: "s",
    6: "g",
    7: "t",
    8: "b",
    9: "g",
    "@": "a",
    $: "s",
    "!": "i",
    "|": "i",
    "+": "t",
    "(": "c",
    "<": "c",
    "\xA3": "l"
  })
);
var PAD = /^[x_\-0-9]*$/;
var TAILS = Object.freeze(["s", "es", "z", "er", "ers", "ed", "ing", "y", "ie", "ies"]);
function normaliseName(name) {
  const flat = String(name ?? "").normalize("NFKD").toLowerCase();
  let out = "";
  for (const ch of flat) {
    const mapped = LEET.get(ch) ?? ch;
    if (mapped >= "a" && mapped <= "z") out += mapped;
  }
  return out;
}
var collapseRuns = (flat) => String(flat ?? "").replace(/(.)\1+/g, "$1");
var CRUDE = Object.freeze([
  "anus",
  "arse",
  "arsehole",
  "ass",
  "asshole",
  "bastard",
  "bitch",
  "bollock",
  "boner",
  "boob",
  "bullshit",
  "clit",
  "cock",
  "cum",
  "cunt",
  "dick",
  "dickhead",
  "dildo",
  "dipshit",
  "dumbass",
  "fuck",
  "jizz",
  "knob",
  "minge",
  "nonce",
  "penis",
  "piss",
  "prick",
  "pussy",
  "scrotum",
  "semen",
  "shit",
  "shithead",
  "slut",
  "smegma",
  "spunk",
  "testicle",
  "tit",
  "twat",
  "vagina",
  "wank",
  "whore"
]);
var SLURS = Object.freeze([
  "chink",
  "coon",
  "dyke",
  "fag",
  "faggot",
  "gook",
  "kike",
  "nig",
  "nigga",
  "nigger",
  "paki",
  "raghead",
  "retard",
  "spic",
  "tard",
  "tranny",
  "wetback"
]);
var IMPERSONATION = Object.freeze(["admin", "moderator", "mod", "staf", "sistem", "ofical", "server"]);
var ANYWHERE = Object.freeze([
  Object.freeze({ kind: "slur", words: Object.freeze(["faggot", "nigga", "nigger"]) }),
  // NAME-WORDS (2026-10-19, Mac: "Not sure how the filter didnt catch this", over the handle PROSTITUTE_STRANGLER):
  // stage 1 drops the underscore, and in `prostitutestrangler` each word stands beside the other, never padding - so here,
  // read anywhere, as `motherfucker` is
  Object.freeze({ kind: "crude", words: Object.freeze(["cocksuck", "fuck", "prostitute", "strangler"]) })
]);
var INNOCENT = Object.freeze([
  "snigger",
  "niggard",
  "spicy",
  "spiced",
  "spices",
  "titter",
  "titters",
  "titer",
  "titers",
  "booby",
  "cocky",
  "cocked",
  "cocking",
  "dicker",
  "dickers",
  "knobby",
  "knobbed",
  "pricked",
  "pricking",
  "spunky"
]);
function anywhereIn(flat) {
  const holds = (plain) => {
    const stretched = collapseRuns(plain);
    for (const { kind, words } of ANYWHERE) {
      const word = words.find((w) => plain.includes(w) || stretched.includes(w));
      if (word) return { kind, word };
    }
    return null;
  };
  return holds(flat) && holds(INNOCENT.reduce((s, w) => s.split(w).join(" "), flat));
}
var LISTS = Object.freeze([
  { kind: "slur", words: SLURS },
  { kind: "crude", words: CRUDE },
  { kind: "impersonation", words: IMPERSONATION }
]);
function standsAlone(flat, word) {
  const strip = (s) => s.replace(/^the/, "").replace(/the$/, "");
  const tailOk = (s) => {
    if (PAD.test(s)) return true;
    for (const t2 of TAILS) if (s.startsWith(t2) && PAD.test(s.slice(t2.length))) return true;
    return false;
  };
  for (let i = flat.indexOf(word); i >= 0; i = flat.indexOf(word, i + 1)) {
    const before = strip(flat.slice(0, i));
    const after = strip(flat.slice(i + word.length));
    if (PAD.test(before) && tailOk(after)) return true;
  }
  return false;
}
function checkName(name) {
  const raw = String(name ?? "").trim();
  const flat = normaliseName(raw);
  if (!flat) return { ok: false, kind: "empty", word: "", reason: "A name needs some letters in it." };
  const stretched = collapseRuns(flat);
  const any = anywhereIn(flat);
  if (any)
    return {
      ok: false,
      kind: any.kind,
      word: any.word,
      reason: `That name reads as "${any.word}". Please pick another.`
    };
  for (const { kind, words } of LISTS) {
    for (const word of words) {
      if (!standsAlone(flat, word) && !standsAlone(stretched, word)) continue;
      return {
        ok: false,
        kind,
        word,
        reason: kind === "impersonation" ? `"${word}" is reserved. Please pick another name.` : `That name reads as "${word}". Please pick another.`
      };
    }
  }
  return { ok: true };
}
var nameAllowed = (name) => checkName(name).ok;
var TEXT_LISTS = Object.freeze([
  { kind: "slur", words: SLURS },
  { kind: "crude", words: CRUDE }
]);
var SENTENCE_WORDS = Object.freeze([...ANYWHERE.flatMap((g) => g.words), ...SLURS, ...CRUDE]);

// src/net/dice.js
var ROLL_DEFAULT = Object.freeze({ n: 1, m: 20, k: 0 });

// src/net/heraldryLaw.js
var HERALDRY_COLOURS = Object.freeze([
  Object.freeze({ key: "azure", name: "Azure", hex: "#3b6fd8" }),
  Object.freeze({ key: "crimson", name: "Crimson", hex: "#b3262e" }),
  Object.freeze({ key: "gold", name: "Gold", hex: "#d4a017" }),
  Object.freeze({ key: "argent", name: "Argent", hex: "#e6e6e6" }),
  Object.freeze({ key: "sable", name: "Sable", hex: "#1d1d1d" }),
  Object.freeze({ key: "vert", name: "Vert", hex: "#2f8f4e" }),
  Object.freeze({ key: "purpure", name: "Purpure", hex: "#7a3fa0" }),
  Object.freeze({ key: "tenne", name: "Tenn\xE9", hex: "#c46a1b" }),
  Object.freeze({ key: "sanguine", name: "Sanguine", hex: "#7d1f1f" }),
  Object.freeze({ key: "celeste", name: "Celeste", hex: "#7fb3e6" }),
  Object.freeze({ key: "murrey", name: "Murrey", hex: "#8c2f5a" }),
  Object.freeze({ key: "ochre", name: "Ochre", hex: "#b88a2e" }),
  Object.freeze({ key: "teal", name: "Teal", hex: "#1f7f7f" }),
  Object.freeze({ key: "rose", name: "Rose", hex: "#d98aa0" }),
  Object.freeze({ key: "ash", name: "Ash", hex: "#8a8a8a" }),
  Object.freeze({ key: "umber", name: "Umber", hex: "#5a3e22" })
]);
var HERALDRY_DEVICES = Object.freeze([
  "wolf",
  "bear",
  "boar",
  "stag",
  "lion",
  "eagle",
  "raven",
  "dragon",
  "serpent",
  "fish",
  "tower",
  "gate",
  "crown",
  "sword",
  "axe",
  "hammer",
  "bow",
  "shield",
  "sun",
  "moon",
  "star",
  "eye",
  "rose",
  "tree",
  "skull",
  "key",
  "anchor",
  "ship",
  "horse",
  "spider",
  "hand",
  "flame",
  "scales",
  "book",
  "chalice",
  "dagger",
  "owl",
  "bat",
  "swords",
  "anvil"
]);
var HERALDRY_DIVISIONS = Object.freeze([
  "plain",
  "pale",
  "fess",
  "bend",
  "bend-sinister",
  "quarterly",
  "chevron",
  "saltire"
]);
var HERALDRY_DIVISION_NAMES = Object.freeze({
  plain: "Plain",
  pale: "Per pale",
  fess: "Per fess",
  bend: "Per bend",
  "bend-sinister": "Per bend sinister",
  quarterly: "Quarterly",
  chevron: "Per chevron",
  saltire: "Per saltire"
});
var COLOUR = new Map(HERALDRY_COLOURS.map((c) => [c.key, c]));
var DEVICE = new Set(HERALDRY_DEVICES);
var DIVISION = new Set(HERALDRY_DIVISIONS);
var DEVICE_NAMES = Object.freeze({ swords: "Pair of Swords", scales: "Pair of Scales" });
var RIBBON_PLAIN = Object.freeze({ field: "argent", border: "ash" });
function ribbonClaimOk(rb) {
  if (!Array.isArray(rb) || rb.length !== 2) return false;
  const [f, b] = rb;
  return Number.isInteger(f) && Number.isInteger(b) && f !== b && f >= 0 && b >= 0 && f < HERALDRY_COLOURS.length && b < HERALDRY_COLOURS.length;
}

// src/net/wild/pvpVitals.js
var KIT_COSTS = Object.freeze({
  damage: 8,
  heal: 12,
  shield: 15,
  resist: 12,
  reflect: 12,
  absorb: 12,
  fortify: 10,
  regen: 10,
  jump: 6,
  speed: 6,
  resurrect: 25
});
var KIT_ORDER = Object.freeze(Object.keys(KIT_COSTS));
var KIT_COST_BY_TYPE = Object.freeze({
  10: KIT_COSTS.heal,
  35: KIT_COSTS.shield,
  8: KIT_COSTS.resist,
  21: KIT_COSTS.reflect,
  20: KIT_COSTS.absorb,
  9: KIT_COSTS.speed,
  18: KIT_COSTS.regen,
  27: KIT_COSTS.jump
});
var PVP_VITALS = Object.freeze({
  hpRegen: 10,
  mpRegen: 5,
  potionMs: 15e3,
  mpPotion: 6e3,
  fpPotion: 5e3,
  buffMs: 6e4,
  healLo: 25,
  healHi: 35,
  swing: 5,
  runPerS: 80,
  walkMps: 8.9,
  castMs: 1500,
  creditMax: 1,
  regenBank: 0.05,
  creditMs: 5e3,
  shaftMs: 250,
  shaftBurst: 2,
  swingMs: 450,
  regenKit: 4
});
var RELAY_BOW_FAST = Object.freeze({ cut: 20, most: 4, within: 1 });
var BOW_FAST_WITHIN = Object.freeze({ 129: 0.75, 130: 1.25 });
var DECLARE = Object.freeze({ hpPotion: 1, mpPotion: 2, otherPotion: 3, kit: 10 });
var DECLARE_MAX = DECLARE.kit + KIT_ORDER.length - 1;

// src/net/siege/refereeHealthShare.js
var PVP_HEAL = Object.freeze({ windowMs: 15e3, base: 0.25, top: 0.35, step: 0.01, per: 20, from: 100 });
var PVP_GUARD = Object.freeze({ min: 10, max: 150, bare: 100 });
var PVP_GUARD_KINDS = Object.freeze(["edged", "blunt", "unarmed"]);
var PVP_WARD = Object.freeze({ min: 15, max: 100, elements: 5 });
var PVP_SHIELD = Object.freeze({ melee: 75, shaft: 65, min: 10, max: 25 });
var PVP_EVADE = Object.freeze({
  perDodge: 0.05,
  dodgeMax: 25,
  perLevel: 2,
  levelMax: 20,
  max: 40,
  dodgeTop: 1e3
});

// src/net/hallLaw.js
var HALL_POWERS = Object.freeze({
  hall: Object.freeze([0]),
  heraldry: Object.freeze([0]),
  hallEntry: Object.freeze([0, 1]),
  decorate: Object.freeze([0, 1]),
  notes: Object.freeze([0, 1])
  // GUILD1e: another member's note taken down from the guild's board
});
var GUILD_HALL_ENTRIES = Object.freeze(["guild", "public"]);
var GUILD_HALL_ENTRY_WORDS = Object.freeze({ guild: "Members", public: "Anyone" });

// src/net/guild/guildLaw.js
var GUILD_TAG_RE = /^[A-Z0-9]{2,4}$/;
var GUILD_RANK_NAMES = Object.freeze(["Guildmaster", "Officer", "Member", "Recruit"]);
var GUILD_POWERS = Object.freeze({
  invite: Object.freeze([0, 1]),
  remove: Object.freeze([0, 1]),
  promote: Object.freeze([0, 1]),
  deposit: Object.freeze([0, 1, 2, 3]),
  withdraw: Object.freeze([0]),
  // Mac: "Guildmaster only"
  renameRanks: Object.freeze([0]),
  handOver: Object.freeze([0]),
  disband: Object.freeze([0]),
  rename: Object.freeze([0]),
  // GUILD2a: the guild's own name and tag - the guildmaster's, for a price
  vaultGrant: Object.freeze([0]),
  // GUILD2b: who may put in and take out of the guild's vault - the leader's to grant and revoke
  shop: Object.freeze([0]),
  // GUILD-SHOP: the hall's furniture bought from the silver treasury
  logo: Object.freeze([0])
  // GUILD-LOGO: the guild's own picture sent for review, its fee from the silver treasury
});
var GUILD_RANKS_MIN = 4;
var GUILD_RANKS_MAX = 8;
var GUILD_POWERS_EDITABLE = Object.freeze([
  "invite",
  "remove",
  "promote",
  "deposit",
  "withdraw",
  "vaultGrant",
  "shop",
  "logo",
  "hallEntry",
  "decorate",
  "notes"
]);
var GUILD_INVITE_TTL_S = 7 * 24 * 3600;
var GUILD_ID_RE = /^g[0-9a-z]{10}$/;
var GUILD_MEMBER_RE = /^m[0-9]{1,15}$/;
var guildRankOk = (r, n = GUILD_RANKS_MAX) => Number.isInteger(r) && r >= 0 && r < Math.min(GUILD_RANKS_MAX, n);
function guildPowersOf(raw, n = GUILD_RANKS_MIN) {
  let set = raw;
  if (typeof raw === "string") {
    try {
      set = JSON.parse(raw);
    } catch {
      set = null;
    }
  }
  const k = Math.max(GUILD_RANKS_MIN, Math.min(GUILD_RANKS_MAX, Number(n) || GUILD_RANKS_MIN));
  const out = {};
  for (const [p, def] of Object.entries({ ...HALL_POWERS, ...GUILD_POWERS })) {
    const given = GUILD_POWERS_EDITABLE.includes(p) && set && typeof set === "object" ? (
      /** @type {any} */
      set[p]
    ) : void 0;
    const ranks = Array.isArray(given) ? given.filter((r) => guildRankOk(r, k)) : p === "deposit" ? [...Array(k).keys()] : def.filter((r) => r < k);
    out[p] = Object.freeze([.../* @__PURE__ */ new Set([0, ...ranks])].sort((a, b) => a - b));
  }
  return Object.freeze(out);
}
var DEFAULT_POWERS = guildPowersOf(null, GUILD_RANKS_MAX);
var GUILD_RENAME_COOLDOWN_S = 14 * 24 * 3600;

// src/net/homeLaw.js
var HOME_ENTRIES = Object.freeze(["private", "party", "public", "guild"]);
var HOME_KEY_MAX = 1 << 24;
var HOME_LAYOUT_MODS = Object.freeze(["beautiful-villages", "beautiful-cities"]);
var HOME_LAYOUTS_MAX = 2e4;
var HOME_KEYS_MAX = 3 * HOME_LAYOUTS_MAX;
var HOME_ARENA_CELL = Object.freeze([4, 3]);
var RENT_DAYS = Object.freeze([1, 3, 7, 14, 30]);
var HOME_LOOK_PARTS = Object.freeze(["walls", "windows", "roof", "door"]);
var HOME_LOOK_CLIMATES = Object.freeze({ desert: 0, mountain: 100, temperate: 300, swamp: 400 });
var HOME_LOOK_SETS = Object.freeze({
  castle: 9,
  cityA: 12,
  cityB: 14,
  farm: 26,
  magesGuild: 35,
  manor: 38,
  merchant: 42,
  tavern: 58,
  temple: 61,
  village: 64
});
var HOME_LOOK_SET_NAMES = Object.freeze({
  castle: "Castle",
  cityA: "City stone",
  cityB: "City plaster",
  farm: "Farmhouse",
  magesGuild: "Mages Guild",
  manor: "Manor",
  merchant: "Merchant",
  tavern: "Tavern",
  temple: "Temple",
  village: "Village"
});
var HOME_LOOK_CLIMATE_NAMES = Object.freeze({
  desert: "Desert",
  mountain: "Mountain",
  temperate: "Temperate",
  swamp: "Swamp"
});
var HOME_LOOK_PART_NAMES = Object.freeze({ walls: "Walls", windows: "Windows", roof: "Roof", door: "Door" });

// src/net/frontLaw.js
var FRONT_PROVINCES = Object.freeze([1, 2, 3, 4, 5, 6, 7, 8]);
var FRONT_PER_DAY = 2;
var FRONT_CYCLE_DAYS = FRONT_PROVINCES.length / FRONT_PER_DAY;

// src/net/raid/raidLaw.js
var RAID_KEEP_MS = 10 * 60 * 1e3;
var RAID_LEDGER_BUSY_MS = 60 * 1e3;
var RAID_REGION_HOURS = 4;
var RAID_GAME_DAY_HOURS = 2;
var raidsPerDay = (regionCount) => Math.round(Math.max(0, regionCount | 0) * RAID_GAME_DAY_HOURS / RAID_REGION_HOURS);
var RAID_REGIONS_MAX = 64;
var RAID_SLOTS_MAX = raidsPerDay(RAID_REGIONS_MAX);
var RAID_LANES = 10;
var RAID_ZONE_LANE = 9;
var raidLaneOpen = (lane) => Number.isInteger(lane) && /** @type {number} */
lane >= 0 && /** @type {number} */
lane < RAID_LANES && lane !== RAID_ZONE_LANE;
var RAID_LANES_BEYOND = Object.freeze(
  Array.from({ length: RAID_LANES - 1 }, (_, i) => i + 1).filter(raidLaneOpen)
);
var RAID_LANE_PARTIES = Object.freeze(
  [[0, 1, 2], [0, 1, 2], [1], [1], [0, 1], [0, 1], [1, 2], [1], [1], []].map((l) => Object.freeze(l))
);
var RAID_TOWNS_BYTES_MAX = 256 * 1024;
var RAID_TOWNS_CHUNK = 12 * 1024;
var RAID_TOWNS_CHUNKS_MAX = Math.ceil(RAID_TOWNS_BYTES_MAX / RAID_TOWNS_CHUNK);

// src/net/siege/siegeRef.js
var SIEGE_VITALITY = Object.freeze({ base: 300, perLevel: 2, levelMax: 50 });
var SIEGE_REACH = Object.freeze({ melee: 2.5, shaft: 60, spell: 60, slack: 3 });
var SIEGE_HIT = Object.freeze({ Melee: 0, Shaft: 1, Spell: 2 });
var SIEGE_CASTS = Object.freeze({ max: 3, windowMs: 5e3, damageMax: 60, healMax: 40 });
var PVP_HIT = Object.freeze({ share: 0.34 });
var PVP_CASTS = Object.freeze({ max: 19, windowMs: 1e4 });
var SIEGE_SPEED = Object.freeze({ mps: 18, slackM: 0.5 });
var SIEGE_WAVE_MS = Object.freeze({ palace: 2e4, crown: 3e4 });
var SIEGE_WEAPONS = Object.freeze({
  Dagger: 113,
  Tanto: 114,
  Staff: 115,
  Shortsword: 116,
  Wakazashi: 117,
  Broadsword: 118,
  Saber: 119,
  Longsword: 120,
  Katana: 121,
  Claymore: 122,
  Dai_Katana: 123,
  Mace: 124,
  Flail: 125,
  Warhammer: 126,
  Battle_Axe: 127,
  War_Axe: 128,
  Short_Bow: 129,
  Long_Bow: 130
});
var PVP_BLUNT = /* @__PURE__ */ new Set([SIEGE_WEAPONS.Staff, SIEGE_WEAPONS.Mace, SIEGE_WEAPONS.Flail, SIEGE_WEAPONS.Warhammer]);
var SIEGE_WEAPON_MAX = Object.freeze({
  113: 6,
  114: 8,
  115: 8,
  116: 8,
  117: 10,
  118: 12,
  119: 12,
  120: 16,
  121: 16,
  122: 18,
  123: 21,
  124: 12,
  125: 14,
  126: 18,
  127: 12,
  128: 16,
  129: 17,
  130: 19
  // BAL-ARCHERY: the bows' tops one past FormulaHelper's
});
var SIEGE_THUNDERLOCK = Object.freeze({ template: 560, max: 26 });
var SIEGE_PISTOLET = Object.freeze({ template: 562, max: 15 });
var SIEGE_MATERIAL_MOD = Object.freeze([-1, 0, 0, 1, 2, 3, 3, 4, 5, 6]);
var SIEGE_BONUS = Object.freeze({ strength: 10, swing: 4, proficiency: 11, racial: 10 });
var SIEGE_BONUS_MAX = SIEGE_BONUS.strength + SIEGE_BONUS.swing + SIEGE_BONUS.proficiency + SIEGE_BONUS.racial;
var ARMS_TOP_MAX = SIEGE_THUNDERLOCK.max + SIEGE_MATERIAL_MOD[SIEGE_MATERIAL_MOD.length - 1];
var SIEGE_HAND_SLOTS = Object.freeze([19, 21]);
var SIEGE_BANNER = Object.freeze({ radiusM: 8, raiseS: 20, decayPerS: 1 });
var SIEGE_THRONE = Object.freeze({
  palace: Object.freeze({ banners: 2, holdS: 120 }),
  crown: Object.freeze({ banners: 3, holdS: 180 }),
  decayPerS: 1
});
var SIEGE_LENGTH_MS = Object.freeze({
  palace: 30 * 6e4,
  crown: 45 * 6e4,
  tourney: 20 * 6e4,
  revolt: 2 * 3600 * 1e3
});
var SIEGE_FORFEIT_MS = 10 * 6e4;
var SIEGE_BANNER_NAMES = Object.freeze(["Gate", "Market", "Temple", "Palace"]);
var SIEGE_SIDES = Object.freeze(["attack", "defend"]);
var SIEGE_GATEHOUSE = Object.freeze({ vitality: 2e4, perTier: 0.5, blowShare: 0.1, sizeM: 3 });
var SIEGE_RAM = Object.freeze({
  vitality: 3e3,
  damage: 500,
  everyMs: 1e4,
  crew: 2,
  crewM: 3,
  siegewright: 0.5,
  sizeM: 2
});
var SIEGE_WALLS = Object.freeze({ stepMs: 3e3, minMs: 5e3 });
var SIEGE_WORK_IDS = Object.freeze({ gate: "gh", ram: "rm" });
var SIEGE_NPC = Object.freeze({
  guard: Object.freeze({
    code: 1,
    side: "defend",
    lv: 30,
    speed: 5,
    strikeM: 2,
    landM: 3.5,
    windupMs: 1e3,
    everyMs: 2e3,
    damage: 20,
    aggroM: 12,
    leashM: 24
  }),
  rebel: Object.freeze({
    code: 2,
    side: "attack",
    lv: 20,
    speed: 4.5,
    strikeM: 2,
    landM: 3.5,
    windupMs: 1e3,
    everyMs: 2e3,
    damage: 14,
    aggroM: 16,
    leashM: 30
  }),
  captain: Object.freeze({
    code: 3,
    side: "attack",
    lv: 50,
    speed: 4,
    strikeM: 2,
    landM: 3.5,
    windupMs: 1e3,
    everyMs: 2e3,
    damage: 28,
    aggroM: 16,
    leashM: 30
  })
});
var SIEGE_NPC_KINDS = Object.freeze(["", "guard", "rebel", "captain"]);
var SIEGE_BARRACKS_GUARDS = Object.freeze([0, 2, 4, 6]);
var SIEGE_REVOLT = Object.freeze({ captainRenown: 50, rebels: 12, windowMs: 2 * 3600 * 1e3, ringM: 4 });
var SIEGE_NPC_MAX = 1 + SIEGE_REVOLT.rebels;
var SIEGE_OPENS_MS = 10 * 6e4;
var SIEGE_PLACES = Object.freeze({ palace: 10, crown: 20 });
var SIEGE_PLACE_KEPT_MS = 5 * 6e4;
var ROYAL_RING = Object.freeze({
  radiusM: 12,
  countdownMs: 3e3,
  boutMs: 5 * 6e4,
  askMs: 3e4,
  goneMs: 1e4,
  outSlackM: 4,
  markM: 4
});

// src/net/superDungeon/sdMarks.js
var SD_ELEMENTS = Object.freeze(["fire", "frost", "shock", "poison", "magic"]);
var SD_ENDINGS = Object.freeze([
  Object.freeze({
    id: "daggerfall",
    stone: "Daggerfall",
    sign: "the lion",
    el: "shock",
    light: Object.freeze([0.75, 0.82, 1]),
    sig: "The Lion's Roar",
    text: "Its Stomp's ring rolls faster, out to the arena's rim.",
    law: Object.freeze({ stompR1: 26, stompWave: 13 })
  }),
  Object.freeze({
    id: "sentinel",
    stone: "Sentinel",
    sign: "the sun",
    el: "fire",
    light: Object.freeze([1, 0.62, 0.22]),
    sig: "Sunfall",
    text: "Its Gear Volley throws 7 gears, and its brass burns 50% longer.",
    law: Object.freeze({ volleyMax: 7, poolMsX: 1.5 })
  }),
  Object.freeze({
    id: "wayrest",
    stone: "Wayrest",
    sign: "the ship",
    el: "frost",
    light: Object.freeze([0.55, 0.9, 1]),
    sig: "The Turning Tide",
    text: "Its Hour-Hand sweeps three quarters of the arena over 5 seconds.",
    law: Object.freeze({ handArc: 1.5 * Math.PI, handActive: 5e3 })
  }),
  Object.freeze({
    id: "orsinium",
    stone: "Orsinium",
    sign: "the tusk",
    el: "poison",
    light: Object.freeze([0.62, 1, 0.3]),
    sig: "The Tusk",
    text: "It walks faster, and its Stomp lands wider.",
    law: Object.freeze({ remSpeedX: 1.4, stompR: 8.5 })
  }),
  Object.freeze({
    id: "underking",
    stone: "the Underking",
    sign: "the crown of bone",
    el: "magic",
    light: Object.freeze([0.78, 0.5, 1]),
    sig: "The Hungering Heart",
    text: "The Mantella pulses every 22 seconds.",
    law: Object.freeze({ pulseMs: 22e3 })
  }),
  Object.freeze({
    id: "blades",
    stone: "the Blades",
    sign: "the dragon",
    el: "fire",
    light: Object.freeze([1, 0.36, 0.26]),
    sig: "The Dragon's Haste",
    text: "Its Echoes walk faster and must fall within 10 seconds of each other.",
    // AUDIT SD III (T9): "The Dragon's Break" beside its phase's "The Dragon Break", one apostrophe apart
    law: Object.freeze({ pairMs: 1e4, echoSpeedX: 1.2 })
  })
]);
var SD_OMENS = Object.freeze([
  Object.freeze({
    id: "brazen",
    name: "The Brazen Hide",
    text: "It has 25% more health.",
    law: Object.freeze({ hpX: 1.25 })
  }),
  Object.freeze({
    id: "quickened",
    name: "The Quickened Gears",
    text: "Its blows wind up faster.",
    law: Object.freeze({ windX: 0.85 })
  }),
  Object.freeze({
    id: "short",
    name: "The Short Hour",
    text: "The Hour ends at 12 minutes.",
    law: Object.freeze({ endsMs: 12 * 6e4 })
  }),
  Object.freeze({
    id: "hardened",
    name: "The Hardened Hearts",
    text: "Its Hearts take 25% more to break.",
    law: Object.freeze({ heartX: 1.25 })
  }),
  // AUDIT SD III (F5): half again made the Reset a race no party at reference damage could run between its Hearts
  Object.freeze({
    id: "burning",
    name: "The Burning Brass",
    text: "Its brass burns twice as long and spreads wider.",
    law: Object.freeze({ poolMsX: 2, poolRX: 4 / 3 })
  }),
  Object.freeze({
    id: "fraying",
    name: "The Fraying",
    text: "The Orrery snaps back at 36 turns.",
    law: Object.freeze({ fray: 36 })
  }),
  Object.freeze({
    id: "restless",
    name: "The Restless Pulse",
    text: "Each Mantella Pulse climbs twice as fast, to three quarters of your health at most.",
    law: Object.freeze({ pulseStep: 0.04 })
  }),
  // AUDIT SD III (T13): "climbs twice as steeply - to three quarters" read garbled
  Object.freeze({
    id: "unending",
    name: "The Unending Reset",
    text: "The Reset comes every 40 seconds.",
    law: Object.freeze({ resetMs: 4e4 })
  }),
  Object.freeze({
    id: "twin",
    name: "The Twin Hands",
    text: "The Echoes' paired Hour-Hand comes every 10 seconds.",
    law: Object.freeze({ pairHandMs: 1e4 })
  })
]);

// src/net/arena/arenaLaw.js
var ARENA_SEASON_S = 8 * 7 * 24 * 3600;
var ARENA_WEEK_S = 7 * 24 * 3600;
var ARENA_BANNERS = Object.freeze(["red", "blue"]);
var ARENA_EX_BANNERS = Object.freeze(["red", "blue"]);
var ARENA_TEAM_POINTS = Object.freeze({ bout: 1, champion: 3, grand: 10, pvp: 2 });
var ARENA_LADDER_SPEC = Object.freeze(
  [
    [[[138, 1]], [[136, 2]], [[143, 3]], [[143, 3]]],
    [[[144, 3]], [[140, 4]], [[141, 5]], [[145, 5]]],
    [[[129, 5]], [[133, 6]], [[142, 7]], [[130, 7]]],
    [[[145, 7]], [[143, 8]], [[132, 9]], [[139, 9]]],
    [
      [[130, 9]],
      [[131, 10]],
      [[144, 11]],
      [
        [144, 11],
        [144, 11]
      ]
    ],
    [[[4, null]], [[5, null]], [[20, null]], [[2, null]]],
    [[[145, 13]], [[129, 14]], [[133, 15]], [[24, null]]],
    [[[139, 15]], [[130, 16]], [[140, 17]], [[29, null]]],
    [
      [
        [145, 17],
        [132, 17]
      ],
      [
        [144, 18],
        [128, 18]
      ],
      [
        [145, 19],
        [128, 19]
      ],
      [[28, null]]
    ],
    [
      [
        [145, 20],
        [144, 20],
        [132, 20]
      ],
      [
        [139, 21],
        [130, 21],
        [140, 21]
      ],
      [
        [28, null],
        [29, null],
        [24, null]
      ],
      [[36, null]]
    ]
  ].map((t2) => Object.freeze(t2.map((b) => Object.freeze(b.map((o) => Object.freeze(o))))))
);
var ARENA_BEASTS = Object.freeze({
  2: Object.freeze([3, 12, 26, 1, 8]),
  4: Object.freeze([4, 13, 34, 1, 8]),
  5: Object.freeze([4, 13, 34, 1, 10]),
  20: Object.freeze([12, 18, 74, 15, 25]),
  24: Object.freeze([16, 20, 90, 5, 50]),
  28: Object.freeze([19, 28, 154, 20, 50]),
  29: Object.freeze([19, 27, 146, 15, 50]),
  36: Object.freeze([16, 25, 130, 5, 15])
});
var ARENA_BLOW_SHAPES = Object.freeze(["lunge", "sweep", "slam"]);
var ARENA_HIT = Object.freeze({ Melee: 0, Shaft: 1, Spell: 2 });
var ARENA_WEAPON_MAX = Object.freeze({
  113: 6,
  114: 8,
  115: 8,
  116: 8,
  117: 10,
  118: 12,
  119: 12,
  120: 16,
  121: 16,
  122: 18,
  123: 21,
  124: 12,
  125: 14,
  126: 18,
  127: 12,
  128: 16,
  129: 17,
  130: 19
});
var ARENA_MATERIAL_MOD = Object.freeze([-1, 0, 0, 1, 2, 3, 3, 4, 5, 6]);
var ARENA_FLOOR_CENTRE = Object.freeze([50.625, 0.245, 42.975]);
var ARENA_PVP_MARKS = Object.freeze([Object.freeze([-6, 0]), Object.freeze([6, 0])]);
var ARENA_SPECTATORS_MAX = 60;
var ARENA_KEEP_MS = 10 * 6e4;
var ARENA_HOW = Object.freeze(["yield", "fall", "ringout", "judges", "forfeit"]);
var ARENA_KINDS = Object.freeze(["pvp", "pve", "ex"]);
var ARENA_EX_KEEP_MS = 2 * 36e5;
var ARENA_PRIVATE_MEMBERS_MAX = ARENA_SPECTATORS_MAX + 2;
var ARENA_PRIVATE_HOST_GONE_MS = 15 * 6e4;
var ARENA_PRIVATE_LIFE_MS = 8 * 36e5;
var ARENA_PS_ACTS = Object.freeze(["open", "join", "pick", "go", "void", "kick", "close", "lock"]);
var ARENA_IN_KINDS = Object.freeze(["q", "x", "y", "n", "ls", "in", "hit", "yd", "ch", "out", "ps"]);
var ARENA_OUT_KINDS = Object.freeze([
  "qd",
  "qx",
  "of",
  "go",
  "live",
  "st",
  "ev",
  "hp",
  "mv",
  "atk",
  "blow",
  "rc",
  "cr",
  "no",
  "sp",
  "pss"
]);
var ARENA_ST_PHASES = Object.freeze([
  "wait",
  "call",
  "walk",
  "count",
  "fight",
  "end",
  "verdict",
  "heal",
  "done",
  "void"
]);
var EV_KINDS = Object.freeze([
  "call",
  "crier",
  "walk",
  "count",
  "fight",
  "hit",
  "crit",
  "miss",
  "knockdown",
  "comeback",
  "stall",
  "flee",
  "yield",
  "fall",
  "ringout",
  "timeout",
  "end",
  "verdict",
  "heal",
  "done",
  "cheer"
]);
var ARENA_NO_TEXT = Object.freeze({
  busy: "You are already in a bout.",
  full: "The hall is full. Try again in a moment.",
  declined: "Your opponent declined the bout. Back in the queue.",
  lapsed: "The bout was not accepted in time.",
  left: "You left the queue.",
  guest: "Only registered accounts can fight rated bouts.",
  "no bout": "That bout is over.",
  "seats full": "The stands are full.",
  "not yours": "That bout is not yours to fight.",
  void: "The bout is void. A fighter never came to the sand.",
  "no contest": "The bout is void. Both fighters left the sand.",
  // AUDIT PRE-MERGE 1003b S9
  // ARENA6: a private session's
  "host guest": "Only a registered account can host a private session.",
  taken: "That code is already in use. Host again for a new one.",
  "no session": "No private session has that code.",
  removed: "The host removed you from this session.",
  "session full": "That private session is full.",
  locked: "That private session is locked to new players.",
  // AUDIT PRE-MERGE 1003b S4
  "host only": "Only the session's host can do that.",
  "not member": "Join the session first.",
  "not here": "That fighter is not here.",
  "guest fighter": "A guest can watch, but only a registered account can fight.",
  "same fighter": "Red and Blue must be two different fighters.",
  "bout on": "A bout is under way. End it first.",
  "no picks": "Pick a Red and a Blue first.",
  voided: "The host ended the bout with no result.",
  "has result": "That bout has its result and will end on its own.",
  // AUDIT PRE-MERGE 1003b R8/S1: End bout after the result
  closed: "The host closed the session.",
  ended: "The private session has ended."
});

// src/net/effectLaw.js
var EFFECT_SLOTS = Object.freeze(["kill", "portal", "mount"]);
var EFFECT_EMPTY = "0";
var effect = (slot, key, code, name) => Object.freeze({ slot, key, code, name });
var EFFECTS = Object.freeze([
  effect("kill", "ashen", "a", "Ashen Shatter"),
  effect("kill", "voidrend", "b", "Voidrend"),
  effect("kill", "pyre", "c", "Daedric Pyre"),
  effect("kill", "tonal", "d", "Tonal Shatter"),
  effect("portal", "runic", "a", "Runic Stone"),
  effect("portal", "daedric", "b", "Daedric Stone"),
  effect("portal", "aetheric", "c", "Aetheric Stone"),
  effect("portal", "brass", "d", "Brass Gate"),
  effect("mount", "warhorse", "a", "Daedric Warhorse"),
  effect("mount", "spectral", "b", "Spectral Steed"),
  effect("mount", "dawnfire", "c", "Dawnfire Charger"),
  effect("mount", "automaton", "d", "Brass Automaton")
]);
var effectKeys = (slot) => EFFECTS.filter((e) => e.slot === slot).map((e) => e.key);
var KILL_EFFECTS = Object.freeze(effectKeys("kill"));
var PORTAL_SKINS = Object.freeze(effectKeys("portal"));
var MOUNT_LOOKS = Object.freeze(effectKeys("mount"));
var effectAt = (slot, code) => typeof code === "string" && code !== EFFECT_EMPTY ? EFFECTS.find((e) => e.slot === slot && e.code === code) ?? null : null;
function effectKitOk(kit) {
  if (typeof kit !== "string" || kit.length !== EFFECT_SLOTS.length) return false;
  let any = false;
  for (let i = 0; i < EFFECT_SLOTS.length; i++) {
    if (kit[i] === EFFECT_EMPTY) continue;
    if (!effectAt(EFFECT_SLOTS[i], kit[i])) return false;
    any = true;
  }
  return any;
}

// src/net/armoryLaw.js
var ARMORY_SLOTS = Object.freeze(["head", "torso", "arms", "legs", "weapon"]);
var ARMORY_EMPTY = "0";
var ARMORY_LINES = Object.freeze(["dagonfire", "eternal", "guild", "crystal"]);
var ARMORY_SOURCE = Object.freeze({ dagonfire: "broker", eternal: "shop", guild: "guild", crystal: "gift" });
var piece = (key, slot, code, line) => Object.freeze({ key, slot, code, line, source: ARMORY_SOURCE[
  /** @type {keyof typeof ARMORY_SOURCE} */
  line
] });
var ARMORY_PIECES = Object.freeze([
  piece("burningcrown", "head", "a", "dagonfire"),
  piece("emberheart", "torso", "a", "dagonfire"),
  piece("ashbound", "arms", "a", "dagonfire"),
  piece("cinderstride", "legs", "a", "dagonfire"),
  piece("breachbrand", "weapon", "a", "dagonfire"),
  piece("eternalhalo", "head", "b", "eternal"),
  piece("eternalsigil", "torso", "b", "eternal"),
  piece("eternalarmlets", "arms", "b", "eternal"),
  piece("eternalgreaves", "legs", "b", "eternal"),
  piece("eternaledge", "weapon", "b", "eternal"),
  piece("insigniaarmlet", "arms", "c", "guild"),
  // GUILD-SHOP: the guild's arms on one upper arm
  piece("crystalspurs", "arms", "d", "crystal")
  // THANKS-POST: small crystal spurs along both arms, the update's gift
]);
var ARMORY_KEYS = Object.freeze(ARMORY_PIECES.map((p) => p.key));
var ARMORY_SETS = Object.freeze({ eternalset: "eternal" });
var ARMORY_NAME = Object.freeze({
  burningcrown: "Crown of the Burning Door",
  emberheart: "Ember Heart",
  ashbound: "Ashbound Bracers",
  cinderstride: "Cinderstride",
  breachbrand: "Brand of the Breach",
  eternalhalo: "Eternal Halo",
  eternalsigil: "Eternal Sigil",
  eternalarmlets: "Eternal Armlets",
  eternalgreaves: "Eternal Greaves",
  eternaledge: "Eternal Edge",
  insigniaarmlet: "Insignia Armlet",
  crystalspurs: "Crystal Spurs",
  eternalset: "The Eternal Set"
});
var armoryPieceAt = (slot, code) => typeof code === "string" && code !== ARMORY_EMPTY ? ARMORY_PIECES.find((p) => p.slot === slot && p.code === code) ?? null : null;
function armoryKitOk(kit) {
  if (typeof kit !== "string" || kit.length !== ARMORY_SLOTS.length) return false;
  let any = false;
  for (let i = 0; i < ARMORY_SLOTS.length; i++) {
    if (kit[i] === ARMORY_EMPTY) continue;
    if (!armoryPieceAt(ARMORY_SLOTS[i], kit[i])) return false;
    any = true;
  }
  return any;
}

// src/net/houseLaw.js
var HOUSE_NAME_MAX = 24;
var HOUSE_GIVEN_MAX = 20;
var HOUSE_GEN_MAX = 20;
var nameOk = (s, max) => typeof s === "string" && s.length > 0 && s.length <= max && /^[\p{L}][\p{L}'\- ]*$/u.test(s) && !/ {2}|[ '-]$/.test(s);
var houseNameOk = (s) => nameOk(s, HOUSE_NAME_MAX);
var houseGivenOk = (s) => nameOk(s, HOUSE_GIVEN_MAX);
function houseClaimOk(c) {
  if (c?.hn === void 0) return c?.hc === void 0 && c?.hb === void 0 && c?.hg === void 0;
  if (!houseNameOk(c.hn)) return false;
  if (c.hc !== void 0 && !houseGivenOk(c.hc)) return false;
  if (c.hb !== void 0 && c.hb !== 1) return false;
  if (c.hg !== void 0 && !(Number.isSafeInteger(c.hg) && c.hg >= 2 && c.hg <= HOUSE_GEN_MAX)) return false;
  return true;
}
var ROMAN = Object.freeze([
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"]
]);

// src/net/card/cardLaw.js
var HAND_NAMES = Object.freeze([
  "High Card",
  "Pair",
  "Two Pair",
  "Three of a Kind",
  "Straight",
  "Flush",
  "Full House",
  "Four of a Kind",
  "Straight Flush"
]);
var STREETS = Object.freeze(["preflop", "flop", "turn", "river", "showdown"]);

// src/net/holdemTable.js
var HOLDEM_BBS = Object.freeze([2, 10, 50]);
var STATE_KEYS = Object.freeze([
  "chairs",
  "bb",
  "sb",
  "gold",
  "handNo",
  "button",
  "seed",
  "seats",
  "handSeats",
  "hand",
  "clockAt",
  "last"
]);
var HOLDEM_OPS = Object.freeze(["sit", "stand", "act", "look", "void", "ack", "topup"]);
var ACTION_TYPES = Object.freeze(["fold", "check", "call", "raise"]);

// src/net/iliac/iliacCards.js
var ILIAC_TIERS = Object.freeze(["common", "magic", "rare", "legendary", "aetheric", "artifact", "gilded"]);
var ILIAC_TAGS = Object.freeze([
  "beast",
  "undead",
  "vampire",
  "were",
  "daedra",
  "atronach",
  "dragon",
  "giant",
  "centaur",
  "fey",
  "sea",
  "orc",
  "human",
  "guild",
  "temple",
  "knight",
  "noble",
  "mage",
  "thief",
  "assassin",
  "priest",
  "warrior",
  "prince",
  "artifact",
  "city",
  "fortress",
  "dungeon"
]);
var CARD_EMBLEMS = Object.freeze([
  "beast",
  "undead",
  "ghost",
  "vampire",
  "lich",
  "were",
  "orc",
  "giant",
  "centaur",
  "harpy",
  "nymph",
  "dreugh",
  "daedra",
  "atronach",
  "dragon",
  "knight",
  "mage",
  "thief",
  "assassin",
  "priest",
  "warrior",
  "noble",
  "prince",
  "artifact",
  "fire",
  "frost",
  "shock",
  "heal",
  "shadow",
  "city",
  "desert",
  "fortress",
  "dungeon",
  "sea",
  // AUDIT CARDS-5 B: a picture of its own for each artifact, a Prince without one, and the creatures and spells the first
  // set drew with a neighbour's (render/iliacCardFaces.js EMBLEM_KEYS - the beetle went, the scorpion its own and no card an insect)
  "razor",
  "staff",
  "book",
  "claymore",
  "rose",
  "daedric",
  "scorpion",
  "bat",
  "boar",
  "tree",
  "gargoyle",
  "banish",
  "recall",
  "sun",
  // CARDS9: the bosses' own - the Burning Gate, the Old Coil, the Brass Remnant's turning gear
  "gate",
  "serpent",
  "gear",
  // KG-SET: the nine The King's Gambit's roster brought into the set - the bear, the great cat, the spider, the fish, the
  // wrapped dead, the bow (the Archer's and the Ranger's)
  "bear",
  "cat",
  "spider",
  "fish",
  "mummy",
  "bow",
  // WITCH1 (2026-10-20, bible/06-Systems/Witches-Festival.md): the Witches' Festival's - the Wyrd's cauldron, a tallow
  // candle
  "witch",
  "candle"
]);
var deepFreeze = (c) => Object.freeze({
  ...c,
  tags: Object.freeze(c.tags.slice()),
  fx: Object.freeze(
    c.fx.map((f) => Object.freeze({ ...f, ...f.cost ? { cost: Object.freeze(f.cost.slice()) } : {} }))
  )
});
var ILIAC_CARDS = Object.freeze(
  [
    // ── the beasts of the Bay ──
    {
      id: "rat",
      name: "Rat",
      kind: "unit",
      cost: 1,
      power: 1,
      tier: "common",
      tags: ["beast"],
      emblem: "beast",
      fx: [{ on: "reveal", do: "summon", card: "rat" }]
    },
    {
      id: "giant-bat",
      name: "Giant Bat",
      kind: "unit",
      cost: 1,
      power: 2,
      tier: "common",
      tags: ["beast"],
      emblem: "bat",
      fx: [{ on: "end", do: "move", to: "self" }]
    },
    {
      id: "giant-scorpion",
      name: "Giant Scorpion",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["beast"],
      emblem: "scorpion",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 1 }]
    },
    {
      id: "spriggan",
      name: "Spriggan",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["fey"],
      emblem: "tree",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", n: 1 }]
    },
    {
      id: "harpy",
      name: "Harpy",
      kind: "unit",
      cost: 2,
      power: 1,
      tier: "common",
      tags: ["beast"],
      emblem: "harpy",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "nymph",
      name: "Nymph",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "magic",
      tags: ["fey"],
      emblem: "nymph",
      fx: [{ on: "reveal", do: "draw", n: 1 }]
    },
    {
      id: "centaur",
      name: "Centaur",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "magic",
      tags: ["centaur"],
      emblem: "centaur",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "beast", n: 1 }]
    },
    {
      id: "dreugh",
      name: "Dreugh",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "common",
      tags: ["sea"],
      emblem: "dreugh",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 }]
    },
    {
      id: "lamia",
      name: "Lamia",
      kind: "unit",
      cost: 4,
      power: 5,
      tier: "magic",
      tags: ["sea"],
      emblem: "sea",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 2 }]
    },
    {
      id: "gargoyle",
      name: "Gargoyle",
      kind: "unit",
      cost: 3,
      power: 5,
      tier: "magic",
      tags: [],
      emblem: "gargoyle",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", pick: "weakest", n: 2 }]
    },
    {
      id: "werewolf",
      name: "Werewolf",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["were", "beast"],
      emblem: "were",
      fx: [{ on: "end", do: "buff", to: "self", n: 1 }]
    },
    {
      id: "wereboar",
      name: "Wereboar",
      kind: "unit",
      cost: 4,
      power: 5,
      tier: "rare",
      tags: ["were", "beast"],
      emblem: "boar",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", tag: "beast", n: 1 }]
    },
    {
      id: "dragonling",
      name: "Dragonling",
      kind: "unit",
      cost: 5,
      power: 5,
      tier: "rare",
      tags: ["dragon"],
      emblem: "dragon",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 2 }]
    },
    {
      id: "giant",
      name: "Giant",
      kind: "unit",
      cost: 6,
      power: 10,
      tier: "rare",
      tags: ["giant"],
      emblem: "giant",
      fx: [{ on: "reveal", do: "weaken", to: "here.all", n: 1 }]
    },
    // KG-SET (2026-10-13, bible/11-Multiplayer/Kings-Gambit.md section 10.3): the King's Gambit's roster whole - every
    // textured creature of the game wears a card, and its foe drops it (systems/card/cardSources.js FOE_CARDS)
    {
      id: "grizzly-bear",
      name: "Grizzly Bear",
      kind: "unit",
      cost: 3,
      power: 5,
      tier: "common",
      tags: ["beast"],
      emblem: "bear",
      fx: [{ on: "end", do: "weaken", to: "self", n: 1 }]
    },
    {
      id: "sabretooth-tiger",
      name: "Sabretooth Tiger",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "common",
      tags: ["beast"],
      emblem: "cat",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 1 }]
    },
    {
      id: "spider",
      name: "Spider",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["beast"],
      emblem: "spider",
      fx: [{ on: "ongoing", do: "weaken", to: "here.theirs", cost: [1, 2], n: 1 }]
    },
    {
      id: "slaughterfish",
      name: "Slaughterfish",
      kind: "unit",
      cost: 1,
      power: 3,
      tier: "common",
      tags: ["beast", "sea"],
      emblem: "fish",
      fx: [{ on: "end", do: "weaken", to: "self", n: 1 }]
    },
    // ── the dead that walk ──
    {
      id: "skeletal-warrior",
      name: "Skeletal Warrior",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["undead"],
      emblem: "undead",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "undead", n: 1 }]
    },
    {
      id: "zombie",
      name: "Zombie",
      kind: "unit",
      cost: 2,
      power: 4,
      tier: "common",
      tags: ["undead"],
      emblem: "undead",
      fx: [{ on: "end", do: "weaken", to: "self", n: 1 }]
    },
    {
      id: "ghost",
      name: "Ghost",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["undead"],
      emblem: "ghost",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 2 }]
    },
    {
      id: "wraith",
      name: "Wraith",
      kind: "unit",
      cost: 4,
      power: 4,
      tier: "magic",
      tags: ["undead"],
      emblem: "ghost",
      fx: [{ on: "ongoing", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "vampire",
      name: "Vampire",
      kind: "unit",
      cost: 4,
      power: 4,
      tier: "rare",
      tags: ["undead", "vampire"],
      emblem: "vampire",
      fx: [{ on: "end", do: "buff", to: "self", n: 1 }]
    },
    {
      id: "ancient-vampire",
      name: "Ancient Vampire",
      kind: "unit",
      cost: 6,
      power: 7,
      tier: "legendary",
      tags: ["undead", "vampire"],
      emblem: "vampire",
      fx: [
        { on: "end", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 },
        { on: "end", do: "buff", to: "self", n: 1 }
      ]
    },
    {
      id: "lich",
      name: "Lich",
      kind: "unit",
      cost: 5,
      power: 6,
      tier: "rare",
      tags: ["undead", "mage"],
      emblem: "lich",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "undead", n: 1 }]
    },
    {
      id: "ancient-lich",
      name: "Ancient Lich",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "legendary",
      tags: ["undead", "mage"],
      emblem: "lich",
      fx: [
        { on: "reveal", do: "destroy", to: "here.theirs", pick: "weakest" },
        { on: "ongoing", do: "buff", to: "all.mine", tag: "undead", n: 1 }
      ]
    },
    {
      id: "mummy",
      name: "Mummy",
      kind: "unit",
      cost: 4,
      power: 4,
      tier: "magic",
      tags: ["undead"],
      emblem: "mummy",
      // KG-SET
      fx: [{ on: "end", do: "buff", to: "here.mine", pick: "weakest", tag: "undead", n: 1 }]
    },
    // ── the daedra and their atronachs ──
    {
      id: "imp",
      name: "Imp",
      kind: "unit",
      cost: 1,
      power: 1,
      tier: "common",
      tags: [],
      emblem: "daedra",
      fx: [{ on: "reveal", do: "magicka", n: 1 }]
    },
    {
      id: "daedra-seducer",
      name: "Daedra Seducer",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["daedra"],
      emblem: "daedra",
      fx: [{ on: "reveal", do: "transform", to: "here.theirs", pick: "weakest", card: "rat" }]
    },
    {
      id: "daedroth",
      name: "Daedroth",
      kind: "unit",
      cost: 5,
      power: 7,
      tier: "rare",
      tags: ["daedra"],
      emblem: "daedra",
      fx: [{ on: "end", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 }]
    },
    {
      id: "daedra-lord",
      name: "Daedra Lord",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "rare",
      tags: ["daedra"],
      emblem: "daedra",
      fx: [{ on: "reveal", do: "summon", card: "imp" }]
    },
    {
      id: "fire-atronach",
      name: "Fire Atronach",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["atronach"],
      emblem: "fire",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "ice-atronach",
      name: "Ice Atronach",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "magic",
      tags: ["atronach"],
      emblem: "frost",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 2 }]
    },
    {
      id: "flesh-atronach",
      name: "Flesh Atronach",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "common",
      tags: ["atronach"],
      emblem: "atronach",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "atronach", n: 1 }]
    },
    {
      id: "iron-atronach",
      name: "Iron Atronach",
      kind: "unit",
      cost: 5,
      power: 7,
      tier: "rare",
      tags: ["atronach"],
      emblem: "atronach",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "atronach", n: 1 }]
    },
    {
      id: "frost-daedra",
      name: "Frost Daedra",
      kind: "unit",
      cost: 5,
      power: 6,
      tier: "rare",
      tags: ["daedra"],
      emblem: "frost",
      // KG-SET
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "fire-daedra",
      name: "Fire Daedra",
      kind: "unit",
      cost: 5,
      power: 6,
      tier: "rare",
      tags: ["daedra"],
      emblem: "fire",
      // KG-SET
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 2 }]
    },
    // ── the orcs of Orsinium ──
    {
      id: "orc",
      name: "Orc",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["orc"],
      emblem: "orc",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "orc", n: 1 }]
    },
    {
      id: "orc-sergeant",
      name: "Orc Sergeant",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "common",
      tags: ["orc", "warrior"],
      emblem: "orc",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", tag: "orc", n: 1 }]
    },
    {
      id: "orc-shaman",
      name: "Orc Shaman",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["orc", "mage"],
      emblem: "orc",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 2 }]
    },
    {
      id: "orc-warlord",
      name: "Orc Warlord",
      kind: "unit",
      cost: 5,
      power: 7,
      tier: "rare",
      tags: ["orc", "warrior"],
      emblem: "orc",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "orc", n: 1 }]
    },
    // ── the guilds ──
    {
      id: "mages-guild-apprentice",
      name: "Mages Guild Apprentice",
      kind: "unit",
      cost: 1,
      power: 1,
      tier: "common",
      tags: ["human", "guild", "mage"],
      emblem: "mage",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 }]
    },
    {
      id: "mages-guild-battlemage",
      name: "Mages Guild Battlemage",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["human", "guild", "mage"],
      emblem: "shock",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "mages-guild-archmage",
      name: "Mages Guild Archmage",
      kind: "unit",
      cost: 5,
      power: 5,
      tier: "rare",
      tags: ["human", "guild", "mage"],
      emblem: "mage",
      fx: [{ on: "reveal", do: "draw", n: 2 }]
    },
    {
      id: "fighters-guild-swordsman",
      name: "Fighters Guild Swordsman",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["human", "guild", "warrior"],
      emblem: "warrior",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "warrior", n: 1 }]
    },
    {
      id: "fighters-guild-champion",
      name: "Fighters Guild Champion",
      kind: "unit",
      cost: 4,
      power: 5,
      tier: "rare",
      tags: ["human", "guild", "warrior"],
      emblem: "warrior",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", tag: "warrior", n: 2 }]
    },
    {
      id: "thieves-guild-filcher",
      name: "Thieves Guild Filcher",
      kind: "unit",
      cost: 1,
      power: 1,
      tier: "common",
      tags: ["human", "guild", "thief"],
      emblem: "thief",
      fx: [{ on: "reveal", do: "draw", n: 1 }]
    },
    {
      id: "thieves-guild-crook",
      name: "Thieves Guild Crook",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "magic",
      tags: ["human", "guild", "thief"],
      emblem: "thief",
      fx: [{ on: "reveal", do: "magicka", n: 2 }]
    },
    {
      id: "dark-brotherhood-assassin",
      name: "Dark Brotherhood Assassin",
      kind: "unit",
      cost: 3,
      power: 2,
      tier: "rare",
      tags: ["human", "guild", "assassin"],
      emblem: "assassin",
      fx: [{ on: "reveal", do: "destroy", to: "here.theirs", pick: "weakest" }]
    },
    {
      id: "nightblade",
      name: "Nightblade",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "magic",
      tags: ["human", "assassin"],
      emblem: "shadow",
      fx: [{ on: "end", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 }]
    },
    // ── the temples of the Divines ──
    {
      id: "priest-of-arkay",
      name: "Priest of Arkay",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["human", "temple", "priest"],
      emblem: "priest",
      fx: [{ on: "reveal", do: "destroy", to: "here.theirs", tag: "undead", pick: "weakest" }]
    },
    {
      id: "priest-of-stendarr",
      name: "Priest of Stendarr",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "common",
      tags: ["human", "temple", "priest"],
      emblem: "heal",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", n: 1 }]
    },
    {
      id: "priest-of-dibella",
      name: "Priest of Dibella",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["human", "temple", "priest"],
      emblem: "priest",
      fx: [{ on: "reveal", do: "draw", n: 1 }]
    },
    {
      id: "priest-of-julianos",
      name: "Priest of Julianos",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["human", "temple", "priest"],
      emblem: "priest",
      fx: [{ on: "reveal", do: "magicka", n: 1 }]
    },
    {
      id: "priest-of-kynareth",
      name: "Priest of Kynareth",
      kind: "unit",
      cost: 2,
      power: 3,
      tier: "common",
      tags: ["human", "temple", "priest"],
      emblem: "priest",
      fx: [{ on: "reveal", do: "move", to: "here.mine", pick: "weakest" }]
    },
    {
      id: "priest-of-mara",
      name: "Priest of Mara",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["human", "temple", "priest"],
      emblem: "heal",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", n: 1 }]
    },
    {
      id: "priest-of-zenithar",
      name: "Priest of Zenithar",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "common",
      tags: ["human", "temple", "priest"],
      emblem: "priest",
      fx: [{ on: "reveal", do: "magicka", n: 2 }]
    },
    {
      id: "priest-of-akatosh",
      name: "Priest of Akatosh",
      kind: "unit",
      cost: 4,
      power: 4,
      tier: "magic",
      tags: ["human", "temple", "priest"],
      emblem: "priest",
      fx: [{ on: "end", do: "buff", to: "here.mine", pick: "weakest", n: 1 }]
    },
    // ── the knightly orders ──
    {
      id: "knight-of-the-dragon",
      name: "Knight of the Dragon",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["human", "knight"],
      emblem: "knight",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "knight", n: 1 }]
    },
    {
      id: "knight-of-the-wheel",
      name: "Knight of the Wheel",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["human", "knight"],
      emblem: "knight",
      fx: [{ on: "end", do: "buff", to: "self", n: 1 }]
    },
    {
      id: "host-of-the-horn",
      name: "Host of the Horn",
      kind: "unit",
      cost: 4,
      power: 5,
      tier: "magic",
      tags: ["human", "knight"],
      emblem: "knight",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", n: 1 }]
    },
    {
      id: "knight-of-the-rose",
      name: "Knight of the Rose",
      kind: "unit",
      cost: 3,
      power: 4,
      tier: "magic",
      tags: ["human", "knight"],
      emblem: "knight",
      fx: [{ on: "reveal", do: "draw", n: 1 }]
    },
    {
      id: "knight-of-the-flame",
      name: "Knight of the Flame",
      kind: "unit",
      cost: 4,
      power: 4,
      tier: "rare",
      tags: ["human", "knight"],
      emblem: "fire",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 2 }]
    },
    {
      id: "king-gothryd",
      name: "King Gothryd",
      kind: "unit",
      cost: 5,
      power: 6,
      tier: "legendary",
      tags: ["human", "noble", "knight"],
      emblem: "noble",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "knight", n: 1 }]
    },
    // ── the callings (KG-SET): the Bay's archers and rangers, two of the classes its foes are drawn from ──
    {
      id: "archer",
      name: "Archer",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "common",
      tags: ["human", "warrior"],
      emblem: "bow",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 }]
    },
    {
      id: "ranger",
      name: "Ranger",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["human", "warrior"],
      emblem: "bow",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", tag: "beast", n: 2 }]
    },
    // ── spells ──
    {
      id: "frostbite",
      name: "Frostbite",
      kind: "spell",
      cost: 1,
      power: 0,
      tier: "common",
      tags: [],
      emblem: "frost",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 2 }]
    },
    {
      id: "shock",
      name: "Shock",
      kind: "spell",
      cost: 2,
      power: 0,
      tier: "common",
      tags: [],
      emblem: "shock",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "fireball",
      name: "Fireball",
      kind: "spell",
      cost: 2,
      power: 0,
      tier: "magic",
      tags: [],
      emblem: "fire",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 3 }]
    },
    {
      id: "heal",
      name: "Heal",
      kind: "spell",
      cost: 1,
      power: 0,
      tier: "common",
      tags: [],
      emblem: "heal",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", pick: "weakest", n: 2 }]
    },
    {
      id: "recall",
      name: "Recall",
      kind: "spell",
      cost: 1,
      power: 0,
      tier: "magic",
      tags: [],
      emblem: "recall",
      fx: [{ on: "reveal", do: "move", to: "here.mine", pick: "strongest" }]
    },
    {
      id: "turn-undead",
      name: "Turn Undead",
      kind: "spell",
      cost: 2,
      power: 0,
      tier: "common",
      tags: [],
      emblem: "sun",
      fx: [{ on: "reveal", do: "destroy", to: "here.theirs", tag: "undead", pick: "weakest" }]
    },
    {
      id: "banish-daedra",
      name: "Banish Daedra",
      kind: "spell",
      cost: 2,
      power: 0,
      tier: "magic",
      tags: [],
      emblem: "banish",
      fx: [{ on: "reveal", do: "destroy", to: "here.theirs", tag: "daedra", pick: "weakest" }]
    },
    {
      id: "animate-dead",
      name: "Animate Dead",
      kind: "spell",
      cost: 2,
      power: 0,
      tier: "magic",
      tags: [],
      emblem: "undead",
      fx: [{ on: "reveal", do: "summon", card: "zombie" }]
    },
    // ── the artifacts ──
    {
      id: "mehrunes-razor",
      name: "Mehrunes' Razor",
      kind: "spell",
      cost: 4,
      power: 0,
      tier: "artifact",
      tags: ["artifact"],
      emblem: "razor",
      fx: [{ on: "reveal", do: "destroy", to: "here.theirs", pick: "strongest" }]
    },
    {
      id: "wabbajack",
      name: "Wabbajack",
      kind: "spell",
      cost: 3,
      power: 0,
      tier: "artifact",
      tags: ["artifact"],
      emblem: "staff",
      fx: [{ on: "reveal", do: "transform", to: "here.theirs", pick: "strongest", card: "rat" }]
    },
    {
      id: "azuras-star",
      name: "Azura's Star",
      kind: "spell",
      cost: 2,
      power: 0,
      tier: "artifact",
      tags: ["artifact"],
      emblem: "artifact",
      fx: [
        { on: "reveal", do: "draw", n: 2 },
        { on: "reveal", do: "magicka", n: 2 }
      ]
    },
    {
      id: "oghma-infinium",
      name: "Oghma Infinium",
      kind: "spell",
      cost: 3,
      power: 0,
      tier: "artifact",
      tags: ["artifact"],
      emblem: "book",
      fx: [{ on: "reveal", do: "draw", n: 3 }]
    },
    {
      id: "chrysamere",
      name: "Chrysamere",
      kind: "spell",
      cost: 3,
      power: 0,
      tier: "artifact",
      tags: ["artifact"],
      emblem: "claymore",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", pick: "strongest", n: 4 }]
    },
    {
      id: "sanguine-rose",
      name: "Sanguine Rose",
      kind: "spell",
      cost: 4,
      power: 0,
      tier: "artifact",
      tags: ["artifact"],
      emblem: "rose",
      fx: [{ on: "reveal", do: "summon", card: "daedroth" }]
    },
    // ── the Daedric Princes ──
    {
      id: "mehrunes-dagon",
      name: "Mehrunes Dagon",
      kind: "prince",
      cost: 6,
      power: 6,
      tier: "aetheric",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "weaken", to: "all.theirs", n: 1 }]
    },
    {
      id: "molag-bal",
      name: "Molag Bal",
      kind: "prince",
      cost: 6,
      power: 5,
      tier: "aetheric",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "undead", n: 2 }]
    },
    {
      id: "sanguine",
      name: "Sanguine",
      kind: "prince",
      cost: 5,
      power: 4,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", cost: [1, 2], n: 1 }]
    },
    {
      id: "hircine",
      name: "Hircine",
      kind: "prince",
      cost: 5,
      power: 5,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "beast", n: 2 }]
    },
    {
      id: "nocturnal",
      name: "Nocturnal",
      kind: "prince",
      cost: 5,
      power: 4,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [
        { on: "reveal", do: "draw", n: 1 },
        { on: "ongoing", do: "buff", to: "all.mine", tag: "thief", n: 2 }
      ]
    },
    {
      id: "clavicus-vile",
      name: "Clavicus Vile",
      kind: "prince",
      cost: 4,
      power: 3,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "discount", kind: "spell", n: 1 }]
    },
    {
      id: "namira",
      name: "Namira",
      kind: "prince",
      cost: 5,
      power: 4,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "weaken", to: "all.theirs", cost: [4, 10], n: 2 }]
    },
    {
      id: "boethiah",
      name: "Boethiah",
      kind: "prince",
      cost: 5,
      power: 5,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "warrior", n: 2 }]
    },
    {
      id: "azura",
      name: "Azura",
      kind: "prince",
      cost: 6,
      power: 5,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "prince",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", n: 1 }]
    },
    {
      id: "malacath",
      name: "Malacath",
      kind: "prince",
      cost: 5,
      power: 5,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "buff", to: "all.mine", tag: "orc", n: 2 }]
    },
    {
      id: "meridia",
      name: "Meridia",
      kind: "prince",
      cost: 5,
      power: 5,
      tier: "legendary",
      tags: ["daedra", "prince"],
      emblem: "daedric",
      fx: [{ on: "ongoing", do: "weaken", to: "all.theirs", tag: "undead", n: 2 }]
    },
    // ── the bosses' own (CARDS9, section 32: "the Oblivion Gate's boss and the Sea Serpent can drop their own, at the
    //    aetheric tier" - and the Abyss Dungeon's, Mac: "Dont forget about a card needing to come from the abyss dungeon
    //    also"). Found only in their spoils (systems/card/cardSources.js BOSS_CARDS): no pack, no regular, no foe deals them. ──
    {
      id: "valkynaz-ruhn",
      name: "Valkynaz Ruhn",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "gate",
      fx: [{ on: "reveal", do: "destroy", to: "here.theirs", pick: "weakest" }]
    },
    {
      id: "sethrakul",
      name: "Sethrakul",
      kind: "unit",
      cost: 6,
      power: 9,
      tier: "aetheric",
      tags: ["sea", "beast"],
      emblem: "serpent",
      fx: [{ on: "end", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "brass-remnant",
      name: "Brass Remnant",
      kind: "unit",
      cost: 6,
      power: 7,
      tier: "aetheric",
      tags: [],
      emblem: "gear",
      fx: [{ on: "end", do: "buff", to: "self", n: 1 }]
    },
    // ── EG-E (2026-10-12, bible/11-Multiplayer/Elite-Gates.md section 19: "the lord's card: bossCardRoll(bossKey, rolls),
    //    each lord its own key in BOSS_CARDS"): THE BATTLESPIRE'S LORDS, each its own card at the aetheric tier, found
    //    only in its Redoubt's spoils (systems/eliteGates/egSpoils.js) - the Galleries', the Cairn's, the Shade's and the Wellhead's. ──
    {
      id: "eg-grath",
      name: "Grath, the Hound",
      kind: "unit",
      cost: 5,
      power: 7,
      tier: "aetheric",
      tags: ["daedra", "beast"],
      emblem: "beast",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "strongest", n: 3 }]
    },
    {
      id: "eg-spellmaster",
      name: "The Last Spellmaster",
      kind: "unit",
      cost: 5,
      power: 6,
      tier: "aetheric",
      tags: ["undead", "mage"],
      emblem: "mage",
      fx: [{ on: "reveal", do: "draw", n: 2 }]
    },
    {
      id: "eg-armsmaster",
      name: "The Last Armsmaster",
      kind: "unit",
      cost: 5,
      power: 6,
      tier: "aetheric",
      tags: ["undead", "warrior"],
      emblem: "warrior",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "warrior", n: 2 }]
    },
    {
      id: "eg-ilthys",
      name: "Valkynaz Ilthys",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "daedric",
      fx: [{ on: "reveal", do: "buff", to: "all.mine", tag: "daedra", n: 1 }]
    },
    {
      id: "eg-cairnkeeper",
      name: "The Cairn-Keeper",
      kind: "unit",
      cost: 6,
      power: 7,
      tier: "aetheric",
      tags: ["undead"],
      emblem: "undead",
      fx: [{ on: "reveal", do: "magicka", n: 2 }]
    },
    {
      id: "eg-twins",
      name: "The Twin Lords",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "knight",
      fx: [{ on: "reveal", do: "buff", to: "here.mine", n: 1 }]
    },
    {
      id: "eg-morvayn",
      name: "Valkynaz Morvayn",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "ghost",
      fx: [{ on: "end", do: "weaken", to: "here.theirs", pick: "strongest", n: 1 }]
    },
    {
      id: "eg-dusk",
      name: "The Mother of Dusk",
      kind: "unit",
      cost: 5,
      power: 7,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "harpy",
      fx: [{ on: "end", do: "weaken", to: "here.theirs", pick: "weakest", n: 1 }]
    },
    {
      id: "eg-stalker",
      name: "The Night-Stalker",
      kind: "unit",
      cost: 5,
      power: 7,
      tier: "aetheric",
      tags: ["vampire"],
      emblem: "vampire",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", pick: "weakest", n: 3 }]
    },
    {
      id: "eg-seyth",
      name: "Valkynaz Seyth",
      kind: "unit",
      cost: 6,
      power: 8,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "shadow",
      fx: [{ on: "reveal", do: "weaken", to: "all.theirs", pick: "strongest", n: 2 }]
    },
    {
      id: "eg-colossus",
      name: "The Bound Colossus",
      kind: "unit",
      cost: 6,
      power: 10,
      tier: "aetheric",
      tags: ["atronach"],
      emblem: "gear",
      fx: [{ on: "end", do: "weaken", to: "self", n: 1 }]
    },
    {
      id: "eg-wyrm",
      name: "The Wellhead Wyrm",
      kind: "unit",
      cost: 6,
      power: 9,
      tier: "aetheric",
      tags: ["dragon"],
      emblem: "dragon",
      fx: [{ on: "reveal", do: "weaken", to: "here.theirs", n: 1 }]
    },
    {
      id: "eg-garoth",
      name: "Valkynaz Garoth",
      kind: "unit",
      cost: 6,
      power: 9,
      tier: "aetheric",
      tags: ["daedra"],
      emblem: "fire",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", n: 1 }]
    },
    // ── WITCH1 (2026-10-20, bible/06-Systems/Witches-Festival.md; the owner: "new cards"): THE WITCHES' FESTIVAL'S - "Demonologists,
    //    conjurors, lamias, warlocks, and thaumaturgists meet in the wilderness" (TEXT.RSC 8392), and "the dead do walk
    //    tonight" (8387); King Lysandus' spectre "began its haunting on the Day of the Dead" (8367). Sold by the Wyrd Sisters
    //    alone (net/festivalLaw.js FESTIVAL_CARD_IDS): no pack, no regular, no foe deals them (systems/card/cardSources.js). ──
    {
      id: "warlock",
      name: "Warlock",
      kind: "unit",
      cost: 2,
      power: 2,
      tier: "magic",
      tags: ["mage"],
      emblem: "witch",
      fx: [{ on: "reveal", do: "magicka", n: 1 }]
    },
    {
      id: "thaumaturge",
      name: "Thaumaturge",
      kind: "unit",
      cost: 3,
      power: 3,
      tier: "magic",
      tags: ["mage"],
      emblem: "mage",
      fx: [{ on: "ongoing", do: "buff", to: "here.mine", tag: "mage", n: 1 }]
    },
    {
      id: "glenmoril-witch",
      name: "Glenmoril Witch",
      kind: "unit",
      cost: 4,
      power: 4,
      tier: "rare",
      tags: ["mage"],
      emblem: "witch",
      fx: [{ on: "reveal", do: "transform", to: "here.theirs", pick: "weakest", card: "rat" }]
    },
    {
      id: "demonologist",
      name: "Demonologist",
      kind: "unit",
      cost: 4,
      power: 3,
      tier: "rare",
      tags: ["mage"],
      emblem: "daedric",
      fx: [{ on: "reveal", do: "summon", card: "imp", n: 2 }]
    },
    {
      id: "tales-and-tallows",
      name: "Tales and Tallows",
      kind: "spell",
      cost: 3,
      power: 0,
      tier: "magic",
      tags: [],
      emblem: "candle",
      fx: [{ on: "reveal", do: "summon", card: "ghost" }]
    },
    {
      id: "spectre-of-lysandus",
      name: "King Lysandus' Spectre",
      kind: "unit",
      cost: 6,
      power: 7,
      tier: "legendary",
      tags: ["undead", "noble"],
      emblem: "ghost",
      fx: [{ on: "reveal", do: "weaken", to: "all.theirs", n: 1 }]
    }
  ].map(deepFreeze)
);
var ILIAC_LOCATIONS = Object.freeze(
  [
    {
      id: "daggerfall",
      name: "Daggerfall",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city"],
      emblem: "city",
      fx: [{ on: "ongoing", do: "buff", to: "here", tag: "knight", n: 2 }]
    },
    {
      id: "sentinel",
      name: "Sentinel",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city"],
      emblem: "desert",
      fx: [{ on: "ongoing", do: "buff", to: "here", cost: [1, 2], n: 1 }]
    },
    {
      id: "wayrest",
      name: "Wayrest",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city", "fortress"],
      emblem: "fortress",
      fx: [{ on: "ongoing", do: "room", n: 3 }]
    },
    {
      id: "shornhelm",
      name: "Shornhelm",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city"],
      emblem: "city",
      fx: [{ on: "end", do: "weaken", to: "here", pick: "weakest", n: 1 }]
    },
    {
      id: "orsinium",
      name: "Orsinium",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["fortress"],
      emblem: "fortress",
      fx: [{ on: "ongoing", do: "buff", to: "here", tag: "orc", n: 2 }]
    },
    {
      id: "betony",
      name: "Betony",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city"],
      emblem: "sea",
      fx: [{ on: "reveal", do: "draw", n: 1 }]
    },
    {
      id: "evermor",
      name: "Evermor",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city"],
      emblem: "city",
      fx: [{ on: "reveal", do: "magicka", n: 1 }]
    },
    {
      id: "castle-daggerfall",
      name: "Castle Daggerfall",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["fortress"],
      emblem: "fortress",
      fx: [{ on: "ongoing", do: "nospell" }]
    },
    {
      id: "privateers-hold",
      name: "Privateer's Hold",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["dungeon"],
      emblem: "dungeon",
      fx: [
        { on: "ongoing", do: "veil" },
        { on: "ongoing", do: "nospell" }
      ]
    },
    {
      id: "mages-guild-hall",
      name: "Mages Guild Hall",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["city"],
      emblem: "mage",
      fx: [{ on: "ongoing", do: "discount", kind: "spell", n: 1 }]
    },
    {
      id: "vampire-crypt",
      name: "Vampire's Crypt",
      kind: "location",
      cost: 0,
      power: 0,
      tier: "common",
      tags: ["dungeon"],
      emblem: "dungeon",
      fx: [{ on: "ongoing", do: "buff", to: "here", tag: "undead", n: 2 }]
    }
  ].map(deepFreeze)
);
var BY_ID = new Map([...ILIAC_CARDS, ...ILIAC_LOCATIONS].map((c) => [c.id, c]));
var STARTER_DECK = Object.freeze([
  "rat",
  "rat",
  "giant-bat",
  "giant-bat",
  "mages-guild-apprentice",
  "mages-guild-apprentice",
  "thieves-guild-filcher",
  "frostbite",
  "heal",
  "knight-of-the-wheel",
  "knight-of-the-wheel",
  "fighters-guild-swordsman",
  "fighters-guild-swordsman",
  "priest-of-arkay",
  "priest-of-dibella",
  "priest-of-dibella",
  "spriggan",
  "shock",
  "fireball",
  "knight-of-the-dragon",
  "knight-of-the-dragon",
  "priest-of-stendarr",
  "priest-of-stendarr",
  "centaur",
  "dreugh",
  "knight-of-the-rose",
  "host-of-the-horn",
  "host-of-the-horn",
  "lamia",
  "priest-of-akatosh"
]);

// src/net/iliac/iliacHand.js
var ILIAC_TRIGGERS = Object.freeze(["reveal", "ongoing", "end"]);
var ILIAC_VERBS = Object.freeze([
  "buff",
  "weaken",
  "destroy",
  "move",
  "draw",
  "magicka",
  "summon",
  "transform",
  "room",
  "veil",
  "nospell",
  "discount"
]);
var ILIAC_TARGETS = Object.freeze([
  "self",
  "here.mine",
  "here.theirs",
  "here.all",
  "all.mine",
  "all.theirs",
  "here"
]);
var ILIAC_PICKS = Object.freeze(["weakest", "strongest"]);
var TRIGGERED_VERBS = Object.freeze(["buff", "weaken", "destroy", "move", "draw", "magicka", "summon", "transform"]);
var ONGOING_VERBS = Object.freeze(["buff", "weaken", "room", "veil", "nospell", "discount"]);
var HOLDING_RULES = Object.freeze(["room", "veil", "nospell"]);
var TARGETED = Object.freeze(["buff", "weaken", "destroy", "move", "transform"]);
var OWN_TARGETS = Object.freeze(["self", "here.mine", "all.mine"]);
var LEGENDARY_RANK = ILIAC_TIERS.indexOf("legendary");
var NUMBER_WORDS = Object.freeze(["no", "a", "two", "three", "four"]);
var PLAYABLE = new Set(ILIAC_CARDS.map((c) => c.id));

// src/net/iliac/iliacReceipt.js
var ILIAC_HOW = Object.freeze(["holdings", "power", "draw", "left"]);
var ILIAC_RECEIPT_TTL_S = 7 * 24 * 3600;
var FOREIGN = Object.freeze(["a", "s", "q", "u", "z", "w", "n", "k", "t", "g", "o", "d", "b", "c", "x", "y", "l"]);
var enc = new TextEncoder();
var dec = new TextDecoder();

// src/net/iliac/iliacTable.js
var ILIAC_OPS = Object.freeze(["sit", "stand", "commit", "look", "vouch", "ack"]);

// src/characters/enemy/customEnemies.js
var _careers = /* @__PURE__ */ new Map();
var customCareerTemplate = (enemyId) => _careers.get(Number(enemyId)) ?? null;
var _names = [];
function customEnemyName(enemyId) {
  for (const fn of _names) {
    const n = fn(Number(enemyId));
    if (typeof n === "string" && n !== "") return n;
  }
  return null;
}

// src/characters/enemy/enemyBasics.js
var ENEMY_NAMES = Object.freeze([
  "Rat",
  "Imp",
  "Spriggan",
  "Giant Bat",
  "Grizzly Bear",
  "Sabretooth Tiger",
  "Spider",
  "Orc",
  "Centaur",
  "Werewolf",
  "Nymph",
  "Slaughterfish",
  "Orc Sergeant",
  "Harpy",
  "Wereboar",
  "Skeletal Warrior",
  "Giant",
  "Zombie",
  "Ghost",
  "Mummy",
  "Giant Scorpion",
  "Orc Shaman",
  "Gargoyle",
  "Wraith",
  "Orc Warlord",
  "Frost Daedra",
  "Fire Daedra",
  "Daedroth",
  "Vampire",
  "Daedra Seducer",
  "Ancient Vampire",
  "Daedra Lord",
  "Lich",
  "Ancient Lich",
  "Dragonling",
  "Fire Atronach",
  "Iron Atronach",
  "Flesh Atronach",
  "Ice Atronach",
  "Horse",
  "Dragonling",
  "Dreugh",
  "Lamia",
  "Mage",
  "Spellsword",
  "Battlemage",
  "Sorcerer",
  "Healer",
  "Nightblade",
  "Bard",
  "Burglar",
  "Rogue",
  "Acrobat",
  "Thief",
  "Assassin",
  "Monk",
  "Archer",
  "Ranger",
  "Barbarian",
  "Warrior",
  "Knight",
  "City Watch"
]);
var MOBILE_BEHAVIOUR = Object.freeze({ General: 0, Flying: 1, Aquatic: 2, Spectral: 3, Guard: 4 });
var isClassicEnemyId = (id) => Number.isInteger(id) && (id >= 0 && id <= 42 || id >= 128 && id <= 146);
function enemyDisplayName(mobileType) {
  if (!isClassicEnemyId(mobileType)) {
    const t2 = customCareerTemplate(mobileType);
    return t2 ? customEnemyName(mobileType) ?? (t2.name || null) : null;
  }
  const i = mobileType < 128 ? mobileType : 43 + mobileType - 128;
  return ENEMY_NAMES[i] ?? null;
}
var ENEMY_BASICS = {
  "0": {
    "maleTexture": 255,
    "femaleTexture": 255,
    "behaviour": "General",
    "affinity": "Animal",
    "corpseTexture": {
      "archive": 401,
      "record": 1
    },
    "minMetalToHit": -1,
    "minDamage": 1,
    "maxDamage": 4,
    "minHealth": 9,
    "maxHealth": 16,
    "level": 1,
    "armorValue": 6,
    "weight": 2,
    "mapChance": 0,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4, 5],
    "team": "Vermin",
    "moveSound": 115,
    "barkSound": 116,
    "attackSound": 117
  },
  "1": {
    "maleTexture": 256,
    "femaleTexture": 256,
    "behaviour": "Flying",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 406,
      "record": 5
    },
    "minMetalToHit": 1,
    "minDamage": 2,
    "maxDamage": 15,
    "minHealth": 11,
    "maxHealth": 18,
    "level": 2,
    "armorValue": 3,
    "weight": 40,
    "mapChance": 1,
    "soulPts": 1e3,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 1],
    "spellAnimFrames": [0, 1, 2, 3, 1],
    "team": "Magic",
    "lootTableKey": "D",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "moveSound": 118,
    "barkSound": 119,
    "attackSound": 120
  },
  "2": {
    "maleTexture": 257,
    "femaleTexture": 257,
    "behaviour": "General",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 406,
      "record": 3
    },
    "minMetalToHit": -1,
    "minDamage": 1,
    "maxDamage": 8,
    "minDamage2": 1,
    "maxDamage2": 8,
    "minDamage3": 1,
    "maxDamage3": 10,
    "minHealth": 12,
    "maxHealth": 26,
    "level": 3,
    "armorValue": -4,
    "weight": 240,
    "mapChance": 0,
    "soulPts": 1e3,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 3, 3],
    "team": "Spriggans",
    "lootTableKey": "B",
    "canOpenDoors": true,
    "moveSound": 121,
    "barkSound": 122,
    "attackSound": 123
  },
  "3": {
    "maleTexture": 258,
    "femaleTexture": 258,
    "behaviour": "Flying",
    "affinity": "Animal",
    "corpseTexture": {
      "archive": 401,
      "record": 0
    },
    "minMetalToHit": -1,
    "minDamage": 2,
    "maxDamage": 12,
    "minHealth": 12,
    "maxHealth": 26,
    "level": 3,
    "armorValue": 6,
    "weight": 80,
    "mapChance": 0,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3],
    "team": "Vermin",
    "moveSound": 124,
    "barkSound": 125,
    "attackSound": 126
  },
  "4": {
    "maleTexture": 259,
    "femaleTexture": 259,
    "behaviour": "General",
    "affinity": "Animal",
    "corpseTexture": {
      "archive": 401,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 1,
    "maxDamage": 8,
    "minDamage2": 1,
    "maxDamage2": 8,
    "minDamage3": 1,
    "maxDamage3": 10,
    "minHealth": 13,
    "maxHealth": 34,
    "level": 4,
    "armorValue": 6,
    "weight": 1e3,
    "mapChance": 0,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 0],
    "team": "Bears",
    "moveSound": 127,
    "barkSound": 128,
    "attackSound": 129
  },
  "5": {
    "maleTexture": 260,
    "femaleTexture": 260,
    "behaviour": "General",
    "affinity": "Animal",
    "corpseTexture": {
      "archive": 401,
      "record": 3
    },
    "minMetalToHit": -1,
    "minDamage": 1,
    "maxDamage": 10,
    "minDamage2": 1,
    "maxDamage2": 10,
    "minDamage3": 3,
    "maxDamage3": 15,
    "minHealth": 13,
    "maxHealth": 34,
    "level": 4,
    "armorValue": 6,
    "weight": 1e3,
    "mapChance": 0,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4, 5],
    "team": "Tigers",
    "moveSound": 130,
    "barkSound": 131,
    "attackSound": 132
  },
  "6": {
    "maleTexture": 261,
    "femaleTexture": 261,
    "behaviour": "General",
    "affinity": "Animal",
    "corpseTexture": {
      "archive": 401,
      "record": 4
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 13,
    "maxHealth": 34,
    "level": 4,
    "armorValue": 5,
    "weight": 400,
    "mapChance": 0,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, 5],
    "team": "Spiders",
    "moveSound": 133,
    "barkSound": 134,
    "attackSound": 135
  },
  "7": {
    "maleTexture": 262,
    "femaleTexture": 262,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 1,
    "maxDamage": 6,
    "minHealth": 13,
    "maxHealth": 34,
    "level": 5,
    "armorValue": 7,
    "weight": 600,
    "mapChance": 0,
    "soulPts": 1e3,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, -1, 5, 0],
    "team": "Orcs",
    "lootTableKey": "A",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 136,
    "barkSound": 137,
    "attackSound": 138
  },
  "8": {
    "maleTexture": 263,
    "femaleTexture": 263,
    "behaviour": "General",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 406,
      "record": 0
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 14,
    "maxHealth": 46,
    "level": 5,
    "armorValue": 6,
    "weight": 1200,
    "mapChance": 1,
    "soulPts": 3e3,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 1, 1, 2, -1, 3, 3, 4],
    "primaryAttackAnimFrames2": [0, 1, 1, 1, 2, -1, 3, 3, 2, 1, 1, -1, 2, 3, 3, 4],
    "team": "Centaurs",
    "lootTableKey": "C",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 139,
    "barkSound": 140,
    "attackSound": 141
  },
  "9": {
    "maleTexture": 264,
    "femaleTexture": 264,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 5
    },
    "minMetalToHit": 2,
    "minDamage": 1,
    "maxDamage": 10,
    "minDamage2": 1,
    "maxDamage2": 10,
    "minDamage3": 2,
    "maxDamage3": 12,
    "minHealth": 17,
    "maxHealth": 66,
    "level": 6,
    "armorValue": 5,
    "weight": 480,
    "mapChance": 0,
    "soulPts": 1e3,
    "primaryAttackAnimFrames": [0, 1, -1, 2, -1, 2],
    "team": "Werecreatures",
    "canOpenDoors": true,
    "moveSound": 142,
    "barkSound": 143,
    "attackSound": 144
  },
  "10": {
    "maleTexture": 265,
    "femaleTexture": 265,
    "behaviour": "General",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 406,
      "record": 2
    },
    "minMetalToHit": 2,
    "minDamage": 1,
    "maxDamage": 5,
    "minHealth": 15,
    "maxHealth": 50,
    "level": 6,
    "armorValue": 0,
    "weight": 200,
    "mapChance": 1,
    "soulPts": 1e4,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, 3, 4, -1, 5],
    "team": "Nymphs",
    "lootTableKey": "C",
    "canOpenDoors": true,
    "moveSound": 145,
    "barkSound": 146,
    "attackSound": 147
  },
  "11": {
    "maleTexture": 266,
    "femaleTexture": 266,
    "behaviour": "Aquatic",
    "affinity": "Water",
    "corpseTexture": {
      "archive": 305,
      "record": 1
    },
    "minMetalToHit": -1,
    "minDamage": 2,
    "maxDamage": 12,
    "minHealth": 15,
    "maxHealth": 50,
    "level": 7,
    "armorValue": 6,
    "weight": 400,
    "mapChance": 0,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "primaryAttackAnimFrames": [0, -1, 1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [0, 3, -1, 5, 4, 3, 3, -1, 5, 4, 3, -1, 5, 0],
    "primaryAttackAnimFrames3": [0, 3, -1, 5, 0],
    "team": "Aquatic",
    "moveSound": 148,
    "barkSound": 149,
    "attackSound": 150
  },
  "12": {
    "maleTexture": 267,
    "femaleTexture": 267,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 15,
    "maxHealth": 50,
    "level": 7,
    "armorValue": 5,
    "weight": 600,
    "mapChance": 1,
    "soulPts": 1e3,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, -1, 1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [5, 4, 3, -1, 2, 1, 0],
    "team": "Orcs",
    "lootTableKey": "A",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 151,
    "barkSound": 152,
    "attackSound": 153
  },
  "13": {
    "maleTexture": 268,
    "femaleTexture": 268,
    "behaviour": "Flying",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 406,
      "record": 4
    },
    "minMetalToHit": 4,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 16,
    "maxHealth": 85,
    "level": 8,
    "armorValue": 2,
    "weight": 200,
    "mapChance": 0,
    "soulPts": 3e3,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3],
    "team": "Harpies",
    "lootTableKey": "D",
    "canOpenDoors": true,
    "moveSound": 154,
    "barkSound": 155,
    "attackSound": 156
  },
  "14": {
    "maleTexture": 269,
    "femaleTexture": 269,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 5
    },
    "minMetalToHit": 2,
    "minDamage": 2,
    "maxDamage": 12,
    "minDamage2": 2,
    "maxDamage2": 12,
    "minDamage3": 5,
    "maxDamage3": 15,
    "minHealth": 17,
    "maxHealth": 66,
    "level": 8,
    "armorValue": 3,
    "weight": 560,
    "mapChance": 0,
    "soulPts": 1e3,
    "primaryAttackAnimFrames": [0, -1, 1, 2, 2],
    "team": "Werecreatures",
    "canOpenDoors": true,
    "moveSound": 157,
    "barkSound": 158,
    "attackSound": 159
  },
  "15": {
    "maleTexture": 270,
    "femaleTexture": 270,
    "behaviour": "General",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 1
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 17,
    "maxHealth": 66,
    "level": 9,
    "armorValue": 2,
    "weight": 80,
    "mapChance": 1,
    "bloodIndex": 2,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, 3, -1, 4, 5],
    "team": "Undead",
    "lootTableKey": "H",
    "canOpenDoors": true,
    "parrySounds": true,
    "seesThroughInvisibility": true,
    "moveSound": 160,
    "barkSound": 161,
    "attackSound": 162
  },
  "16": {
    "maleTexture": 271,
    "femaleTexture": 271,
    "behaviour": "General",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 406,
      "record": 1
    },
    "minMetalToHit": -1,
    "minDamage": 10,
    "maxDamage": 30,
    "minHealth": 18,
    "maxHealth": 74,
    "level": 10,
    "armorValue": 3,
    "weight": 3e3,
    "mapChance": 1,
    "soulPts": 3e3,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5],
    "team": "Giants",
    "lootTableKey": "F",
    "canOpenDoors": true,
    "moveSound": 163,
    "barkSound": 164,
    "attackSound": 165
  },
  "17": {
    "maleTexture": 272,
    "femaleTexture": 272,
    "behaviour": "General",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 4
    },
    "minMetalToHit": -1,
    "minDamage": 15,
    "maxDamage": 50,
    "minHealth": 52,
    "maxHealth": 66,
    "level": 10,
    "armorValue": 0,
    "weight": 4e3,
    "mapChance": 1,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4],
    "primaryAttackAnimFrames2": [0, 2, -1, 3, 4],
    "team": "Undead",
    "lootTableKey": "G",
    "canOpenDoors": true,
    "moveSound": 166,
    "barkSound": 167,
    "attackSound": 168
  },
  "18": {
    "maleTexture": 273,
    "femaleTexture": 273,
    "behaviour": "Spectral",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 0
    },
    "minMetalToHit": 2,
    "minDamage": 10,
    "maxDamage": 35,
    "minHealth": 17,
    "maxHealth": 66,
    "level": 11,
    "armorValue": 0,
    "weight": 0,
    "mapChance": 1,
    "soulPts": 3e4,
    "bloodIndex": 2,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3],
    "spellAnimFrames": [0, 0, 0, 0, 0, 0],
    "team": "Undead",
    "lootTableKey": "I",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "noShadow": true,
    "moveSound": 169,
    "barkSound": 170,
    "attackSound": 171
  },
  "19": {
    "maleTexture": 274,
    "femaleTexture": 274,
    "behaviour": "General",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 5
    },
    "minMetalToHit": 2,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 17,
    "maxHealth": 66,
    "level": 11,
    "armorValue": 2,
    "weight": 300,
    "mapChance": 1,
    "soulPts": 1e4,
    "bloodIndex": 2,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4],
    "team": "Undead",
    "lootTableKey": "E",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "moveSound": 172,
    "barkSound": 173,
    "attackSound": 174
  },
  "20": {
    "maleTexture": 275,
    "femaleTexture": 275,
    "behaviour": "General",
    "affinity": "Animal",
    "corpseTexture": {
      "archive": 401,
      "record": 5
    },
    "minMetalToHit": -1,
    "minDamage": 15,
    "maxDamage": 25,
    "minHealth": 18,
    "maxHealth": 74,
    "level": 12,
    "armorValue": 0,
    "weight": 600,
    "mapChance": 0,
    "primaryAttackAnimFrames": [0, 1, -1, 3, 2, 1, 0],
    "team": "Scorpions",
    "moveSound": 175,
    "barkSound": 176,
    "attackSound": 177
  },
  "21": {
    "maleTexture": 276,
    "femaleTexture": 276,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 2,
    "maxDamage": 20,
    "minHealth": 18,
    "maxHealth": 74,
    "level": 13,
    "armorValue": 7,
    "weight": 400,
    "mapChance": 3,
    "soulPts": 3e3,
    "chanceForAttack2": 20,
    "chanceForAttack3": 20,
    "chanceForAttack4": 20,
    "chanceForAttack5": 20,
    "hasIdle": true,
    "hasSpellAnimation": true,
    "primaryAttackAnimFrames": [0, 1, -1, 3, 2, 1, 0],
    "primaryAttackAnimFrames2": [0, -1, 4, 5, 0],
    "primaryAttackAnimFrames3": [0, 1, -1, 3, 2, 1, 0, -1, 4, 5, 0],
    "primaryAttackAnimFrames4": [0, 1, -1, 3, 2, -1, 3, 2, 1, 0],
    "primaryAttackAnimFrames5": [0, -1, 4, 5, -1, 4, 5, 0],
    "spellAnimFrames": [0, 0, 1, 2, 3, 3, 3],
    "team": "Orcs",
    "lootTableKey": "U",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 178,
    "barkSound": 179,
    "attackSound": 138
  },
  "22": {
    "maleTexture": 277,
    "femaleTexture": 277,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 1
    },
    "minMetalToHit": 5,
    "minDamage": 10,
    "maxDamage": 15,
    "minHealth": 19,
    "maxHealth": 82,
    "level": 14,
    "armorValue": 0,
    "weight": 300,
    "mapChance": 0,
    "soulPts": 3e3,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 2, 1, 2, 3, -1, 4, 0],
    "team": "Magic",
    "canOpenDoors": true,
    "moveSound": 181,
    "barkSound": 182,
    "attackSound": 180
  },
  "23": {
    "maleTexture": 278,
    "femaleTexture": 278,
    "behaviour": "Spectral",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 0
    },
    "minMetalToHit": 2,
    "minDamage": 20,
    "maxDamage": 45,
    "minHealth": 30,
    "maxHealth": 90,
    "level": 15,
    "armorValue": 0,
    "weight": 0,
    "mapChance": 1,
    "soulPts": 3e4,
    "bloodIndex": 2,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3],
    "spellAnimFrames": [0, 0, 0, 0, 0],
    "team": "Undead",
    "lootTableKey": "I",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "noShadow": true,
    "moveSound": 183,
    "barkSound": 184,
    "attackSound": 185
  },
  "24": {
    "maleTexture": 279,
    "femaleTexture": 279,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 50,
    "minHealth": 20,
    "maxHealth": 90,
    "level": 16,
    "armorValue": 0,
    "weight": 700,
    "mapChance": 2,
    "soulPts": 1e3,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5],
    "primaryAttackAnimFrames2": [4, -1, 5, 0],
    "primaryAttackAnimFrames3": [0, 1, -1, 2, 3, 3, 5, 0, 4, -1, 5, 0],
    "team": "Orcs",
    "lootTableKey": "T",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 186,
    "barkSound": 187,
    "attackSound": 188
  },
  "25": {
    "maleTexture": 280,
    "femaleTexture": 280,
    "behaviour": "General",
    "affinity": "Daedra",
    "corpseTexture": {
      "archive": 400,
      "record": 3
    },
    "minMetalToHit": 5,
    "minDamage": 50,
    "maxDamage": 100,
    "minHealth": 25,
    "maxHealth": 130,
    "level": 17,
    "armorValue": -5,
    "weight": 800,
    "mapChance": 0,
    "soulPts": 5e4,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, -1, 4, 5, 0],
    "primaryAttackAnimFrames2": [-1, 4, 5, 0],
    "spellAnimFrames": [1, 1, 3, 3],
    "team": "Daedra",
    "lootTableKey": "J",
    "canOpenDoors": true,
    "parrySounds": true,
    "seesThroughInvisibility": true,
    "noShadow": true,
    "glowColor": {
      "r": 1.8,
      "g": 6.800000000000001,
      "b": 8.8,
      "a": 0.1
    },
    "moveSound": 189,
    "barkSound": 190,
    "attackSound": 191
  },
  "26": {
    "maleTexture": 281,
    "femaleTexture": 281,
    "behaviour": "General",
    "affinity": "Daedra",
    "corpseTexture": {
      "archive": 400,
      "record": 2
    },
    "minMetalToHit": 5,
    "minDamage": 15,
    "maxDamage": 50,
    "minHealth": 26,
    "maxHealth": 138,
    "level": 17,
    "armorValue": 1,
    "weight": 800,
    "mapChance": 0,
    "soulPts": 5e4,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, -1, 4],
    "primaryAttackAnimFrames2": [3, -1, 4],
    "spellAnimFrames": [1, 1, 3, 3],
    "team": "Daedra",
    "lootTableKey": "J",
    "canOpenDoors": true,
    "parrySounds": true,
    "seesThroughInvisibility": true,
    "noShadow": true,
    "glowColor": {
      "r": 12.15,
      "g": 11.950000000000001,
      "b": 2.2,
      "a": 0.05
    },
    "moveSound": 192,
    "barkSound": 193,
    "attackSound": 194
  },
  "27": {
    "maleTexture": 282,
    "femaleTexture": 282,
    "behaviour": "General",
    "affinity": "Daedra",
    "corpseTexture": {
      "archive": 400,
      "record": 1
    },
    "minMetalToHit": 5,
    "minDamage": 15,
    "maxDamage": 50,
    "minHealth": 27,
    "maxHealth": 146,
    "level": 18,
    "armorValue": 1,
    "weight": 400,
    "mapChance": 0,
    "soulPts": 1e4,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5],
    "primaryAttackAnimFrames2": [4, -1, 5, 0],
    "primaryAttackAnimFrames3": [0, 1, -1, 2, 3, 4, -1, 5, 0, 4, -1, 5, 0],
    "spellAnimFrames": [1, 1, 3, 3],
    "team": "Daedra",
    "lootTableKey": "E",
    "canOpenDoors": true,
    "parrySounds": true,
    "seesThroughInvisibility": true,
    "moveSound": 195,
    "barkSound": 196,
    "attackSound": 197
  },
  "28": {
    "maleTexture": 283,
    "femaleTexture": 283,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 3
    },
    "minMetalToHit": 2,
    "minDamage": 20,
    "maxDamage": 50,
    "minHealth": 28,
    "maxHealth": 154,
    "level": 19,
    "armorValue": -2,
    "weight": 400,
    "mapChance": 3,
    "soulPts": 7e4,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, 3, -1, 4, 5],
    "spellAnimFrames": [1, 1, 5, 5],
    "team": "Undead",
    "lootTableKey": "Q",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "noShadow": true,
    "moveSound": 198,
    "barkSound": 199,
    "attackSound": 200
  },
  "29": {
    "maleTexture": 284,
    "femaleTexture": 284,
    "behaviour": "General",
    "affinity": "Daedra",
    "corpseTexture": {
      "archive": 400,
      "record": 6
    },
    "minMetalToHit": 5,
    "minDamage": 15,
    "maxDamage": 50,
    "minHealth": 27,
    "maxHealth": 146,
    "level": 19,
    "armorValue": 1,
    "weight": 200,
    "mapChance": 1,
    "soulPts": 15e4,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2],
    "spellAnimFrames": [0, 1, 2],
    "seducerTransform1Frames": [0, 1, 2, 3, 4, 5, 6, 7, 8],
    "seducerTransform2Frames": [0, 1, 2, 3, 4, 5, 6, 7, 8],
    "team": "Daedra",
    "lootTableKey": "Q",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "hasSeducerTransform1": true,
    "hasSeducerTransform2": true,
    "moveSound": 201,
    "barkSound": 202,
    "attackSound": 203
  },
  "30": {
    "maleTexture": 285,
    "femaleTexture": 285,
    "behaviour": "General",
    "affinity": "Darkness",
    "corpseTexture": {
      "archive": 96,
      "record": 3
    },
    "minMetalToHit": 5,
    "minDamage": 20,
    "maxDamage": 60,
    "minHealth": 30,
    "maxHealth": 170,
    "level": 20,
    "armorValue": -5,
    "weight": 400,
    "mapChance": 3,
    "soulPts": 1e5,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, 3, -1, 4, 5],
    "spellAnimFrames": [1, 1, 5, 5],
    "team": "Undead",
    "lootTableKey": "Q",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "noShadow": true,
    "moveSound": 204,
    "barkSound": 205,
    "attackSound": 206
  },
  "31": {
    "maleTexture": 286,
    "femaleTexture": 286,
    "behaviour": "General",
    "affinity": "Daedra",
    "corpseTexture": {
      "archive": 400,
      "record": 4
    },
    "minMetalToHit": 5,
    "minDamage": 15,
    "maxDamage": 50,
    "minHealth": 35,
    "maxHealth": 210,
    "level": 20,
    "armorValue": -10,
    "weight": 1e3,
    "mapChance": 0,
    "soulPts": 8e5,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, -1, 4],
    "primaryAttackAnimFrames2": [3, -1, 4, 0, -1, 4, 3, -1, 4, 0, -1, 4, 3],
    "primaryAttackAnimFrames3": [0, 1, -1, 2, 1, 0, 1, -1, 2, 1, 0],
    "spellAnimFrames": [1, 1, 3, 3],
    "team": "Daedra",
    "lootTableKey": "S",
    "canOpenDoors": true,
    "parrySounds": true,
    "seesThroughInvisibility": true,
    "moveSound": 207,
    "barkSound": 208,
    "attackSound": 209
  },
  "32": {
    "maleTexture": 287,
    "femaleTexture": 287,
    "behaviour": "General",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 2
    },
    "minMetalToHit": 5,
    "minDamage": 70,
    "maxDamage": 100,
    "minHealth": 30,
    "maxHealth": 170,
    "level": 20,
    "armorValue": -10,
    "weight": 300,
    "mapChance": 4,
    "soulPts": 1e5,
    "bloodIndex": 2,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 1, 2, -1, 3, 4, 4],
    "spellAnimFrames": [0, 1, 2, 3, 4],
    "team": "Undead",
    "lootTableKey": "S",
    "canOpenDoors": true,
    "seesThroughInvisibility": true,
    "moveSound": 210,
    "barkSound": 211,
    "attackSound": 212
  },
  "33": {
    "maleTexture": 288,
    "femaleTexture": 288,
    "behaviour": "General",
    "affinity": "Undead",
    "corpseTexture": {
      "archive": 306,
      "record": 3
    },
    "minMetalToHit": 5,
    "minDamage": 70,
    "maxDamage": 100,
    "minHealth": 30,
    "maxHealth": 170,
    "level": 21,
    "armorValue": -12,
    "weight": 300,
    "mapChance": 4,
    "soulPts": 25e4,
    "bloodIndex": 2,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 1, 2, -1, 3, 4, 4],
    "spellAnimFrames": [0, 1, 2, 3, 4],
    "team": "Undead",
    "lootTableKey": "S",
    "canOpenDoors": true,
    "moveSound": 213,
    "barkSound": 214,
    "attackSound": 215
  },
  "34": {
    "maleTexture": 289,
    "femaleTexture": 289,
    "behaviour": "Flying",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 96,
      "record": 0
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 14,
    "maxHealth": 42,
    "level": 16,
    "armorValue": 6,
    "weight": 1e4,
    "mapChance": 0,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3],
    "team": "Dragonlings",
    "moveSound": 216,
    "barkSound": 217,
    "attackSound": 218
  },
  "35": {
    "maleTexture": 290,
    "femaleTexture": 290,
    "behaviour": "General",
    "affinity": "Golem",
    "corpseTexture": {
      "archive": 405,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 25,
    "maxHealth": 130,
    "level": 16,
    "armorValue": 6,
    "weight": 1e3,
    "mapChance": 0,
    "soulPts": 3e4,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, -1, 1, 2, 3, 4],
    "team": "Magic",
    "canOpenDoors": true,
    "noShadow": true,
    "glowColor": {
      "r": 12.15,
      "g": 7.5,
      "b": 2.2,
      "a": 0.05
    },
    "moveSound": 219,
    "barkSound": 220,
    "attackSound": 221
  },
  "36": {
    "maleTexture": 291,
    "femaleTexture": 291,
    "behaviour": "General",
    "affinity": "Golem",
    "corpseTexture": {
      "archive": 405,
      "record": 1
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 25,
    "maxHealth": 130,
    "level": 16,
    "armorValue": 6,
    "weight": 1e3,
    "mapChance": 0,
    "soulPts": 3e4,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4],
    "team": "Magic",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 222,
    "barkSound": 223,
    "attackSound": 224
  },
  "37": {
    "maleTexture": 292,
    "femaleTexture": 292,
    "behaviour": "General",
    "affinity": "Golem",
    "corpseTexture": {
      "archive": 405,
      "record": 0
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 25,
    "maxHealth": 130,
    "level": 16,
    "armorValue": 6,
    "weight": 1e3,
    "mapChance": 0,
    "soulPts": 3e4,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4],
    "team": "Magic",
    "canOpenDoors": true,
    "moveSound": 225,
    "barkSound": 226,
    "attackSound": 227
  },
  "38": {
    "maleTexture": 293,
    "femaleTexture": 293,
    "behaviour": "General",
    "affinity": "Golem",
    "corpseTexture": {
      "archive": 405,
      "record": 3
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 25,
    "maxHealth": 130,
    "level": 16,
    "armorValue": 6,
    "weight": 1e3,
    "mapChance": 0,
    "soulPts": 3e4,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4],
    "primaryAttackAnimFrames2": [0, -1, 3, 4],
    "team": "Magic",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 228,
    "barkSound": 229,
    "attackSound": 230
  },
  "39": {
    "maleTexture": 0,
    "femaleTexture": 0,
    "behaviour": "General",
    "affinity": "None",
    "minMetalToHit": 0,
    "team": "PlayerEnemy"
  },
  "40": {
    "maleTexture": 295,
    "femaleTexture": 295,
    "behaviour": "Flying",
    "affinity": "Daylight",
    "corpseTexture": {
      "archive": 96,
      "record": 0
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 14,
    "maxHealth": 42,
    "level": 16,
    "armorValue": 6,
    "weight": 1e4,
    "mapChance": 0,
    "soulPts": 5e5,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3],
    "team": "Dragonlings",
    "moveSound": 216,
    "barkSound": 217,
    "attackSound": 218
  },
  "41": {
    "maleTexture": 296,
    "femaleTexture": 296,
    "behaviour": "Aquatic",
    "affinity": "Water",
    "corpseTexture": {
      "archive": 305,
      "record": 0
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 13,
    "maxHealth": 34,
    "level": 16,
    "armorValue": 6,
    "weight": 600,
    "mapChance": 0,
    "soulPts": 1e4,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "primaryAttackAnimFrames": [0, 1, 2, 3, -1, 4, 5, -1, 6, 7],
    "primaryAttackAnimFrames2": [0, 1, 2, 3, -1, 4],
    "primaryAttackAnimFrames3": [0, 5, -1, 6, 7],
    "team": "Aquatic",
    "lootTableKey": "R",
    "canOpenDoors": true,
    "moveSound": 237,
    "barkSound": 238,
    "attackSound": 239
  },
  "42": {
    "maleTexture": 297,
    "femaleTexture": 297,
    "behaviour": "Aquatic",
    "affinity": "Water",
    "corpseTexture": {
      "archive": 305,
      "record": 2
    },
    "minMetalToHit": -1,
    "minDamage": 5,
    "maxDamage": 15,
    "minHealth": 16,
    "maxHealth": 58,
    "level": 16,
    "armorValue": 6,
    "weight": 200,
    "mapChance": 0,
    "soulPts": 1e4,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "primaryAttackAnimFrames": [0, -1, 1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [0, 3, -1, 5, 4, 3, 3, -1, 5, 4, 3, -1, 5, 0],
    "primaryAttackAnimFrames3": [0, 3, -1, 5, 0],
    "team": "Aquatic",
    "lootTableKey": "R",
    "canOpenDoors": true,
    "moveSound": 240,
    "barkSound": 241,
    "attackSound": 242
  },
  "128": {
    "maleTexture": 486,
    "femaleTexture": 485,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 3,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasSpellAnimation": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 3, 2, 1, 0, -1, 5, 4, 0],
    "primaryAttackAnimFrames2": [0, 1, -1, 3, 2, 1, 0],
    "primaryAttackAnimFrames3": [0, -1, 5, 4, 0],
    "spellAnimFrames": [0, 1, 2, 3, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "U",
    "canOpenDoors": true,
    "castsMagic": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "129": {
    "maleTexture": 476,
    "femaleTexture": 475,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasSpellAnimation": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, 5],
    "primaryAttackAnimFrames2": [5, 4, 3, -1, 2, 1, 0],
    "primaryAttackAnimFrames3": [0, 1, -1, 2, 2, 1, 0],
    "spellAnimFrames": [0, 1, 2, 3, 3],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "P",
    "canOpenDoors": true,
    "parrySounds": true,
    "castsMagic": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "130": {
    "maleTexture": 490,
    "femaleTexture": 489,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 2,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasSpellAnimation": true,
    "hasRangedAttack1": true,
    "hasRangedAttack2": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "spellAnimFrames": [0, 1, 2, 3, 3],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "U",
    "canOpenDoors": true,
    "parrySounds": true,
    "castsMagic": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "131": {
    "maleTexture": 478,
    "femaleTexture": 477,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 3,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, 2, -1, 3, 4, 5],
    "primaryAttackAnimFrames2": [4, 5, -1, 3, 2, 1, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "U",
    "canOpenDoors": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "132": {
    "maleTexture": 486,
    "femaleTexture": 485,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasSpellAnimation": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 3, 2, 1, 0, -1, 5, 4, 0],
    "primaryAttackAnimFrames2": [0, 1, -1, 3, 2, 1, 0],
    "primaryAttackAnimFrames3": [0, -1, 5, 4, 0],
    "spellAnimFrames": [0, 1, 2, 3, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "U",
    "canOpenDoors": true,
    "castsMagic": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "133": {
    "maleTexture": 490,
    "femaleTexture": 489,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasSpellAnimation": true,
    "hasRangedAttack1": true,
    "hasRangedAttack2": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "spellAnimFrames": [0, 1, 2, 3, 3],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "Criminals",
    "lootTableKey": "U",
    "canOpenDoors": true,
    "parrySounds": true,
    "castsMagic": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "134": {
    "maleTexture": 484,
    "femaleTexture": 483,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 2,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "O",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "135": {
    "maleTexture": 484,
    "femaleTexture": 483,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "Criminals",
    "lootTableKey": "O",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "136": {
    "maleTexture": 480,
    "femaleTexture": 479,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "Criminals",
    "lootTableKey": "O",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "137": {
    "maleTexture": 484,
    "femaleTexture": 483,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 0,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "O",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "138": {
    "maleTexture": 484,
    "femaleTexture": 483,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 2,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "Criminals",
    "lootTableKey": "O",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "139": {
    "maleTexture": 480,
    "femaleTexture": 479,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 0,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5, 0],
    "primaryAttackAnimFrames2": [4, 4, -1, 5, 0, 0],
    "primaryAttackAnimFrames3": [4, -1, 5, 0, 0, 1, -1, 2, 3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "Criminals",
    "lootTableKey": "O",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "140": {
    "maleTexture": 488,
    "femaleTexture": 487,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 0, 1, -1, 2, 2, 1, 0],
    "primaryAttackAnimFrames2": [0, 1, -1, 2, 3, 4, 5],
    "primaryAttackAnimFrames3": [5, 5, 3, -1, 2, 1, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "T",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "141": {
    "maleTexture": 482,
    "femaleTexture": 481,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 0,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5],
    "primaryAttackAnimFrames2": [3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "C",
    "canOpenDoors": true,
    "parrySounds": true,
    "prefersRanged": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "142": {
    "maleTexture": 482,
    "femaleTexture": 481,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 50,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4, -1, 5],
    "primaryAttackAnimFrames2": [3, 4, -1, 5, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "C",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "143": {
    "maleTexture": 488,
    "femaleTexture": 487,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 0,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 0, 1, -1, 2, 2, 1, 0],
    "primaryAttackAnimFrames2": [0, 1, -1, 2, 3, 4, 5],
    "primaryAttackAnimFrames3": [5, 5, 3, -1, 2, 1, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "Criminals",
    "lootTableKey": "T",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "144": {
    "maleTexture": 488,
    "femaleTexture": 487,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 0,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 0, 1, -1, 2, 2, 1, 0],
    "primaryAttackAnimFrames2": [0, 1, -1, 2, 3, 4, 5],
    "primaryAttackAnimFrames3": [5, 5, 3, -1, 2, 1, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "T",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "145": {
    "maleTexture": 488,
    "femaleTexture": 487,
    "behaviour": "General",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 1,
    "chanceForAttack2": 33,
    "chanceForAttack3": 33,
    "hasIdle": true,
    "hasRangedAttack1": true,
    "primaryAttackAnimFrames": [0, 0, 1, -1, 2, 2, 1, 0],
    "primaryAttackAnimFrames2": [0, 1, -1, 2, 3, 4, 5],
    "primaryAttackAnimFrames3": [5, 5, 3, -1, 2, 1, 0],
    "rangedAttackAnimFrames": [3, 2, 0, 0, 0, -1, 1, 1, 2, 3],
    "team": "KnightsAndMages",
    "lootTableKey": "T",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 244,
    "attackSound": 245
  },
  "146": {
    "maleTexture": 399,
    "femaleTexture": 399,
    "behaviour": "Guard",
    "affinity": "Human",
    "corpseTexture": {
      "archive": 380,
      "record": 1
    },
    "minMetalToHit": 0,
    "mapChance": 0,
    "hasIdle": true,
    "primaryAttackAnimFrames": [0, 1, -1, 2, 3, 4],
    "team": "CityWatch",
    "canOpenDoors": true,
    "parrySounds": true,
    "moveSound": 243,
    "barkSound": 456,
    "attackSound": 245
  }
};
var deepFreeze2 = (o) => {
  for (const v of Object.values(o)) if (v && typeof v === "object") deepFreeze2(v);
  return Object.freeze(o);
};
var VANILLA_ENEMY_BASICS = deepFreeze2(structuredClone(ENEMY_BASICS));

// src/systems/mathf.js
function roundToInt(v) {
  const f = Math.floor(v);
  const d = v - f;
  if (d !== 0.5) return Math.round(v);
  return f % 2 === 0 ? f : f + 1;
}

// src/net/kingsGambit.js
var KG_COLS = 15;
var KG_TILE = Object.freeze({ floor: 0, wall: 1, pillar: 2, water: 3 });
var KG_KING_CELL = Object.freeze([7, 12]);
var KG_HAZARD_KINDS = Object.freeze(["fire", "spikes", "poison"]);
var KG_HAZARD_DAMAGE = Object.freeze({ fire: 8, spikes: 6, poison: 5 });
var KG_MAX_UNITS = 12;
var KG_MIN_COST = 6;
var KG_COST_SCALE = 1;
var KG_RANGED_COST_FACTOR = 1.35;
var KG_DAMAGE_PER_LEVEL = 2;
var KG_RANGED_DAMAGE_FACTOR = 0.75;
var KG_KING_LEVEL = 8;
var KG_KING_HP = 70;
var KG_CLASS_LEVEL = 6;
var KG_CLASS_HP = 30;
var KG_RANGED_CLASSES = Object.freeze([128, 131, 141, 142]);
var KG_KING_CLASSES = Object.freeze([145, 143]);
var KG_LAYOUTS = Object.freeze([
  Object.freeze({
    key: "pillared-hall",
    floor: Object.freeze([Object.freeze([0.27, 0.27, 0.3]), Object.freeze([0.36, 0.36, 0.4])])
  }),
  Object.freeze({
    key: "guard-rooms",
    floor: Object.freeze([Object.freeze([0.3, 0.23, 0.17]), Object.freeze([0.4, 0.31, 0.22])])
  }),
  Object.freeze({
    key: "ruined-keep",
    floor: Object.freeze([Object.freeze([0.24, 0.29, 0.2]), Object.freeze([0.32, 0.38, 0.26])])
  }),
  Object.freeze({
    key: "moat-and-bridges",
    floor: Object.freeze([Object.freeze([0.4, 0.35, 0.24]), Object.freeze([0.49, 0.43, 0.3])])
  })
]);
var KG_OPEN_FIELD = Object.freeze({
  key: "open-field",
  floor: Object.freeze([Object.freeze([0.24, 0.29, 0.2]), Object.freeze([0.32, 0.38, 0.26])])
});
var KG_COMMANDS = Object.freeze(["move", "attack", "potion", "end"]);
var f32 = Math.fround;
function makeUnit(mobileType, { king = false, ranged = false } = {}) {
  const row = Number.isInteger(mobileType) ? VANILLA_ENEMY_BASICS[String(mobileType)] : void 0;
  if (!row) return null;
  const calling = mobileType >= 128;
  if (!king && !calling && !(Number.isInteger(row.level) && Number.isInteger(row.minHealth) && Number.isInteger(row.maxHealth)))
    return null;
  const level = king ? KG_KING_LEVEL : calling ? KG_CLASS_LEVEL : row.level;
  const hp = king ? KG_KING_HP : calling ? KG_CLASS_HP : Math.max(1, Math.trunc((row.minHealth + row.maxHealth) / 2));
  const atk = Math.max(
    1,
    roundToInt(f32(f32(f32(level) * KG_DAMAGE_PER_LEVEL) * f32(ranged ? KG_RANGED_DAMAGE_FACTOR : 1)))
  );
  const worth = f32(f32(f32(Math.sqrt(f32(hp * atk))) * KG_COST_SCALE) * f32(ranged ? KG_RANGED_COST_FACTOR : 1));
  return Object.freeze({
    id: mobileType,
    name: enemyDisplayName(mobileType),
    level,
    hp,
    atk,
    cost: king ? 0 : Math.max(KG_MIN_COST, roundToInt(worth)),
    ranged,
    king
  });
}
var ordinal = (a, b) => a < b ? -1 : a > b ? 1 : 0;
var KG_ROSTER = Object.freeze(buildRoster());
function buildRoster() {
  const out = [];
  for (const key of Object.keys(VANILLA_ENEMY_BASICS)) {
    const id = Number(key), row = VANILLA_ENEMY_BASICS[key];
    if (!(row.maleTexture > 0)) continue;
    let ranged;
    if (id < 128) ranged = row.hasRangedAttack1 === true;
    else if (KG_RANGED_CLASSES.includes(id)) ranged = true;
    else continue;
    const u = makeUnit(id, { ranged });
    if (u) out.push(u);
  }
  return out.sort((a, b) => a.cost - b.cost || ordinal(a.name, b.name) || a.id - b.id);
}
var BY_ID2 = new Map(KG_ROSTER.map((u) => [u.id, u]));
var KG_KINGS = Object.freeze(KG_KING_CLASSES.map((id) => makeUnit(id, { king: true })));
var STEPS = Object.freeze([
  Object.freeze([1, 0]),
  Object.freeze([-1, 0]),
  Object.freeze([0, 1]),
  Object.freeze([0, -1])
]);
var KG_CENTER_OUT = Object.freeze(
  (() => {
    const mid = KG_KING_CELL[0], out = [mid];
    for (let i = 1; i < KG_COLS; i++) {
      if (mid - i >= 0) out.push(mid - i);
      if (mid + i < KG_COLS) out.push(mid + i);
    }
    return out;
  })()
);
var SIDES = Object.freeze([0, 1]);

// src/net/gambit/gambitStakes.js
var GAMBIT_ONLINE_STAKES = Object.freeze([10, 50, 200, 1e3, 5e3]);

// src/net/gambit/gambitReceipt.js
var GAMBIT_HOW = Object.freeze(["king", "forfeit", "idle", "left"]);
var GAMBIT_RECEIPT_TTL_S = 7 * 24 * 3600;
var NOT_A_GAMES = Object.freeze([
  "a",
  "s",
  "q",
  "u",
  "z",
  "w",
  "n",
  "k",
  "t",
  "g",
  "o",
  "d",
  "b",
  "c",
  "x",
  "y",
  "l"
]);
var utf8 = new TextEncoder();
var unutf8 = new TextDecoder();

// src/net/gambit/gambitTable.js
var GAMBIT_PIECES_MAX = 2 * (KG_MAX_UNITS + 1);
var LAYOUT_KEYS = Object.freeze([...KG_LAYOUTS.map((l) => l.key), KG_OPEN_FIELD.key]);
var TILES = Object.values(KG_TILE);
var GAMBIT_OPS = Object.freeze(["sit", "stand", "ready", "unready", "act", "forfeit", "look", "ack"]);
var ROOM_EVENTS = Object.freeze(["sit", "leave", "ready", "unready", "timeout", "forfeit", "result", "game"]);

// src/net/gate/gateMods.js
var GATE_FEEDS_MAX = 5;
var GATE_ASPECTS = Object.freeze([
  Object.freeze({
    id: "burning",
    name: "Burning",
    epithet: "the Burning",
    el: "fire",
    ground: "Burning ground",
    names: Object.freeze({
      hellfire: "Hellfire",
      nova: "Flame Nova",
      meteor: "Meteor of Oblivion",
      spokes: "Spokes of Dagon"
    }),
    omen: "Dagon's fire burns in him.",
    stuff: "fire"
  }),
  Object.freeze({
    id: "rime",
    name: "Rime-Wrought",
    epithet: "the Rime-Wrought",
    el: "frost",
    ground: "Rime",
    names: Object.freeze({
      hellfire: "Rimefall",
      nova: "Frost Nova",
      meteor: "Hailstone of Oblivion",
      spokes: "Spokes of Rime"
    }),
    omen: "His fire burns cold.",
    stuff: "rime"
  }),
  Object.freeze({
    id: "storm",
    name: "Storm-Crowned",
    epithet: "the Storm-Crowned",
    el: "shock",
    ground: "Storm-scorched ground",
    names: Object.freeze({
      hellfire: "Stormfall",
      nova: "Thunder Nova",
      meteor: "Thunderbolt of Oblivion",
      spokes: "Spokes of Storm"
    }),
    omen: "Lightning crowns him.",
    stuff: "lightning"
  }),
  Object.freeze({
    id: "venom",
    name: "Venom-Blooded",
    epithet: "the Venom-Blooded",
    el: "poison",
    ground: "Venom",
    names: Object.freeze({
      hellfire: "Venomfall",
      nova: "Venom Nova",
      meteor: "Plague Star of Oblivion",
      spokes: "Spokes of Venom"
    }),
    omen: "Venom runs in his veins.",
    stuff: "venom"
  })
]);
var GATE_TRIALS = Object.freeze([
  Object.freeze({
    id: "colossal",
    name: "Colossal",
    text: "Larger and tougher, with a wider Ground Slam",
    size: 1.25,
    hp: 1.25,
    slamR: 8.5
  }),
  Object.freeze({
    id: "unyielding",
    name: "Unyielding",
    text: "His ward lasts twice as long, and blows on him deal 15% less",
    shieldMs: 6e3,
    hit: 0.85
  }),
  Object.freeze({ id: "vengeful", name: "Vengeful", text: "His blows and his ground deal 25% more", dmg: 1.25 }),
  Object.freeze({
    id: "scarring",
    name: "Scarring",
    text: "Ground Slam and Crushing Leap scar the floor, and his ground lasts 50% longer",
    groundMs: 1.5
  }),
  Object.freeze({
    id: "grudge",
    name: "Grudge-Bearer",
    text: "He hunts whoever hurts him most",
    threatPick: 0.85,
    threatDecay: 0
  }),
  Object.freeze({
    id: "soulhungry",
    name: "Soul-Hungry",
    text: "Each challenger who falls heals him 3%",
    heal: 0.03,
    feeds: GATE_FEEDS_MAX
  }),
  Object.freeze({
    id: "favoured",
    name: "Dagon's Favoured",
    text: "Hellfire and meteors from the first phase, the Spokes from the second"
  }),
  Object.freeze({ id: "echoing", name: "Echoing", text: "Every meteor falls twice" }),
  // WB11a (2026-10-01, Mac: "1. All three ... 4. Trial rotation"): THE NINTH - his host fights beside him (net/gate/gateBrain.js
  // HOST_KINDS: the Harriers of the first phase, the Sappers of the second, the Ward-Bearers of each new court). The
  // rotation is built for nine (net/gate/gateLaw.js marksCycle - a bye beside an odd count of trials)
  Object.freeze({
    id: "legion",
    name: "Legion-Lord",
    text: "His Imps, Atronachs and Ward-Bearers fight beside him",
    legion: true
  })
]);
var ASPECT_BY_ID = new Map(GATE_ASPECTS.map((a) => [a.id, a]));
var TRIAL_BY_ID = new Map(GATE_TRIALS.map((t2) => [t2.id, t2]));
var portentRow = (id, bit, name, line, tip) => (
  /** @type {Readonly<GatePortent>} */
  Object.freeze(
    Object.defineProperties(
      { id, bit },
      {
        name: { enumerable: true, get: name },
        line: { enumerable: true, get: line },
        tip: { enumerable: true, get: tip }
      }
    )
  )
);
var GATE_PORTENTS = Object.freeze([
  portentRow(
    "vanguard",
    1,
    () => t("gate.portent.vanguard.name", "The Vanguard"),
    () => t("gate.portent.vanguard.line", "His vanguard holds the approach."),
    () => t("gate.portent.vanguard.tip", "Clear both platforms to open the way to him.")
  ),
  portentRow(
    "sunder",
    2,
    () => t("gate.portent.sunder.name", "The Sundering"),
    () => t("gate.portent.sunder.line", "He tears in two at the second phase."),
    () => t("gate.portent.sunder.tip", "Bring both halves down within 20 seconds of each other.")
  ),
  portentRow(
    "captive",
    4,
    () => t("gate.portent.captive.name", "The Captive"),
    () => t("gate.portent.captive.line", "A knight of the Covenant lies chained in the Pen."),
    () => t("gate.portent.captive.tip", "Free the knight to ward off one Reckoning.")
  )
]);
var GATE_DIRE = Object.freeze(["vanguard", "sunder"]);
var PORTENT_BY_ID = new Map(GATE_PORTENTS.map((p) => [p.id, p]));
var CAPTIVE_NAMES = Object.freeze([
  () => t("gate.captive.evrard", "Sir Evrard"),
  () => t("gate.captive.lysandre", "Dame Lysandre"),
  () => t("gate.captive.gaelan", "Sir Gaelan"),
  () => t("gate.captive.tavia", "Dame Tavia"),
  () => t("gate.captive.aldric", "Sir Aldric"),
  () => t("gate.captive.ysolde", "Dame Ysolde"),
  () => t("gate.captive.corvin", "Sir Corvin"),
  () => t("gate.captive.marisse", "Dame Marisse")
]);
var CAPTIVE_DAMES = Object.freeze([false, true, false, true, false, true, false, true]);

// src/net/eliteGates/egShape.js
var EG_ESCAPE_MPS = (40 + 150) / 39.5 * (1.35 + 20 / 200);
var EG_SHAPE = Object.freeze({ disc: "d", lane: "l", cone: "c", ring: "r", all: "a", out: "h" });
var DEG = Math.PI / 180;

// src/net/kingdomLaw.js
var regions = (...r) => Object.freeze(r);
var KINGDOMS = Object.freeze({
  daggerfall: Object.freeze({ id: "daggerfall", name: "Daggerfall", regions: regions(17, 59, 58, 60, 18, 42, 41, 32) }),
  wayrest: Object.freeze({
    id: "wayrest",
    name: "Wayrest",
    regions: regions(23, 33, 34, 35, 36, 37, 5, 38, 39, 40, 57)
  }),
  sentinel: Object.freeze({
    id: "sentinel",
    name: "Sentinel",
    regions: regions(20, 0, 1, 11, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 61)
  }),
  skyrim: Object.freeze({ id: "skyrim", name: "Skyrim", seat: "Solitude", regions: regions(64) }),
  morrowind: Object.freeze({ id: "morrowind", name: "Morrowind", seat: "Mournhold", regions: regions(65) }),
  summerset: Object.freeze({ id: "summerset", name: "Summerset", seat: "Alinor", regions: regions(66) }),
  valenwood: Object.freeze({ id: "valenwood", name: "Valenwood", seat: "Falinesti", regions: regions(67) }),
  elsweyr: Object.freeze({ id: "elsweyr", name: "Elsweyr", seat: "Torval", regions: regions(68) }),
  blackmarsh: Object.freeze({ id: "blackmarsh", name: "Black Marsh", seat: "Helstrom", regions: regions(69) }),
  cyrodiil: Object.freeze({ id: "cyrodiil", name: "Cyrodiil", seat: "Imperial City", regions: regions(70) })
});
var BAY_KINGDOMS = Object.freeze(["daggerfall", "wayrest", "sentinel"]);
var kingdomSeatName = (id) => KINGDOMS[id]?.seat ?? KINGDOMS[id]?.name ?? null;
var MARCHES = Object.freeze({
  19: Object.freeze(["daggerfall", "sentinel"]),
  21: Object.freeze(["daggerfall", "wayrest"]),
  22: Object.freeze(["wayrest", "sentinel"])
});
var MARCH_REGIONS = Object.freeze(Object.keys(MARCHES).map(Number));
var FREE_LANDS = Object.freeze({ balfiera: 9, orsinium: 26, wrothgarian: 16 });
var FREE_LAND_REGIONS = Object.freeze(Object.values(FREE_LANDS));
var BY_REGION = /* @__PURE__ */ new Map();
for (const k of Object.values(KINGDOMS)) for (const r of k.regions) BY_REGION.set(r, k.id);

// src/net/ketch/ketchLaw.js
var KT_EVERY_MS = 10 * 3600 * 1e3;
var KT_EPOCH_MS = Date.UTC(2026, 9, 25);
var KT_SIGHT_MS = 1 * 3600 * 1e3;
var KT_STATION_MS = 7 * 3600 * 1e3;
var KT_LAST_MS = 45 * 60 * 1e3;
var KT_VOYAGE_HEX = 8;
var KT_OWNER_HEX = INSTANCE_OWNER_HEX;
var KT_PHASES = Object.freeze(["away", "sighted", "docked", "departing"]);
var KT_STATION_CROWNS = Object.freeze({
  0: "daggerfall",
  2: "sentinel",
  3: "skyrim",
  4: "morrowind",
  5: "summerset",
  6: "valenwood",
  7: "elsweyr",
  8: "blackmarsh"
});
var KT_THEATRES = Object.freeze([0, 2, 3, 4, 5, 6, 7, 8]);
var KT_STATION_CITIES = Object.freeze(
  Array.from({ length: 9 }, (_, t2) => KT_STATION_CROWNS[t2] ? kingdomSeatName(KT_STATION_CROWNS[t2]) : null)
);
var KT_WEST_STATIONS = Object.freeze([]);
var KT_THEATRE_STAGGER_MS = KT_EVERY_MS / KT_THEATRES.length;
var ROOM_RE = new RegExp(`^kt:([0-9a-f]{${KT_VOYAGE_HEX}})\\.([0-9a-f]{${KT_OWNER_HEX}})$`);
var OWNER_RE2 = new RegExp(`^[0-9a-f]{${KT_OWNER_HEX}}$`);
var KT_STAGES = Object.freeze(["watch", "gallery", "engine", "sailwalk", "bridge", "vault"]);
var KT_STAGE = Object.freeze({ watch: 0, gallery: 1, engine: 2, sailwalk: 3, bridge: 4, vault: 5 });
var KT_TEXT = Object.freeze({
  refuse: Object.freeze({
    closed: "The anchor-lift is drawn up. The Ketch takes no crew while she weighs anchor.",
    gone: "The Ketch is gone.",
    crew: "The anchor-lift answers only to its captain's crew.",
    full: "The anchor-lift will not rise for nine."
  })
});

// src/formats/morrowind/mwGearStyles.js
var MAT_LEATHER = 0;
var MAT_CHAIN = 256;
var MAT_STEEL = 513;
var MAT_DWARVEN = 516;
var MAT_EBONY = 519;
var MAT_DAEDRIC = 521;
var WMAT_IRON = 0;
var WMAT_STEEL = 1;
var WMAT_SILVER = 2;
var WMAT_DWARVEN = 4;
var WMAT_MITHRIL = 5;
var RRI_TO_CLASSIC_ARMOR = Object.freeze({
  515: 102,
  // Hauberk -> Cuirass
  516: 104,
  // Chausses -> Greaves
  517: 105,
  // Left Spaulder -> Left Pauldron
  518: 106,
  // Right Spaulder -> Right Pauldron
  519: 108,
  // Sollerets -> Boots
  520: 102,
  // Jerkin -> Cuirass
  521: 104,
  // Cuisse -> Greaves
  522: 107,
  // Helmet -> Helm
  523: 108,
  // Boots -> Boots
  524: 103,
  // Gloves -> Gauntlets
  525: 105,
  // Left Vambrace -> Left Pauldron
  526: 106
  // Right Vambrace -> Right Pauldron
});
var MW_ARMOR_STYLES = Object.freeze({
  imperial_steel: Object.freeze({
    id: "imperial_steel",
    nameKey: "mwgear.style.imperial_steel",
    nameFallback: "Imperial Steel",
    baseMaterial: MAT_STEEL,
    dye: 6,
    // Steel/Silver
    ac: 9,
    weightMult: 1,
    valueMult: 1.1,
    condMult: 1.05,
    minLevel: 1,
    regions: Object.freeze(["cyrodiil", "any"]),
    slots: Object.freeze({
      102: "imperial cuirass_armor",
      104: "imperial_greaves",
      107: "imperial helmet armor",
      108: "imperial boots",
      103: Object.freeze(["imperial left gauntlet", "imperial right gauntlet"]),
      105: "imperial left pauldron",
      106: "imperial right pauldron",
      109: "imperial shield",
      110: "imperial shield",
      111: "imperial shield"
    })
  }),
  imperial_templar: Object.freeze({
    id: "imperial_templar",
    nameKey: "mwgear.style.imperial_templar",
    nameFallback: "Imperial Templar",
    baseMaterial: MAT_STEEL,
    dye: 6,
    ac: 12,
    weightMult: 1.15,
    valueMult: 1.5,
    condMult: 1.2,
    minLevel: 7,
    regions: Object.freeze(["cyrodiil"]),
    slots: Object.freeze({
      102: "templar_cuirass",
      104: "templar_greaves",
      107: "templar_helmet_armor",
      108: "templar boots",
      103: Object.freeze(["templar bracer left", "templar bracer right"]),
      105: "templar_pauldron_left",
      106: "templar_pauldron_right"
    })
  }),
  imperial_studded: Object.freeze({
    id: "imperial_studded",
    nameKey: "mwgear.style.imperial_studded",
    nameFallback: "Imperial Studded",
    baseMaterial: MAT_CHAIN,
    dye: 3,
    // Dark Brown
    ac: 5,
    weightMult: 0.75,
    valueMult: 0.9,
    condMult: 0.95,
    minLevel: 1,
    regions: Object.freeze(["cyrodiil", "any"]),
    slots: Object.freeze({
      102: "imperial_studded_cuirass"
    })
  }),
  bonemold: Object.freeze({
    id: "bonemold",
    nameKey: "mwgear.style.bonemold",
    nameFallback: "Bonemold",
    baseMaterial: MAT_CHAIN,
    dye: 5,
    // Light Brown / Bone
    ac: 10,
    weightMult: 0.85,
    valueMult: 1.25,
    condMult: 1.05,
    minLevel: 1,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "bonemold_cuirass",
      104: "bonemold_greaves",
      107: "bonemold_helm",
      108: "bonemold_boots",
      103: Object.freeze(["bonemold_bracer_left", "bonemold_bracer_right"]),
      105: "bonemold_pauldron_l",
      106: "bonemold_pauldron_r",
      109: "bonemold_shield",
      110: "bonemold_shield",
      111: "bonemold_shield",
      112: "bonemold_towershield"
    })
  }),
  bonemold_armun: Object.freeze({
    id: "bonemold_armun",
    nameKey: "mwgear.style.bonemold_armun",
    nameFallback: "Armun-An Bonemold",
    baseMaterial: MAT_CHAIN,
    dye: 5,
    ac: 11,
    weightMult: 0.85,
    valueMult: 1.35,
    condMult: 1.1,
    minLevel: 3,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "bonemold_armun-an_cuirass",
      107: "bonemold_armun-an_helm",
      105: "bonemold_armun-an_pauldron_l",
      106: "bonemold_armun-an_pauldron_r"
    })
  }),
  bonemold_gah: Object.freeze({
    id: "bonemold_gah",
    nameKey: "mwgear.style.bonemold_gah",
    nameFallback: "Gah-Julan Bonemold",
    baseMaterial: MAT_CHAIN,
    dye: 5,
    ac: 11,
    weightMult: 0.85,
    valueMult: 1.35,
    condMult: 1.1,
    minLevel: 3,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "bonemold_gah-julan_cuirass",
      107: "bonemold_gah-julan_helm",
      105: "bonemold_gah-julan_pauldron_l",
      106: "bonemold_gah-julan_pauldron_r"
    })
  }),
  chitin: Object.freeze({
    id: "chitin",
    nameKey: "mwgear.style.chitin",
    nameFallback: "Chitin",
    baseMaterial: MAT_LEATHER,
    dye: 5,
    ac: 5,
    weightMult: 0.7,
    valueMult: 1.15,
    condMult: 1.1,
    minLevel: 1,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "chitin cuirass",
      104: "chitin greaves",
      107: "chitin helm",
      108: "chitin boots",
      103: Object.freeze(["chitin guantlet - left", "chitin guantlet - right"]),
      105: "chitin pauldron - left",
      106: "chitin pauldron - right",
      109: "chitin_shield",
      110: "chitin_shield",
      111: "chitin_shield",
      112: "chitin_towershield"
    })
  }),
  indoril: Object.freeze({
    id: "indoril",
    nameKey: "mwgear.style.indoril",
    nameFallback: "Indoril",
    baseMaterial: MAT_DWARVEN,
    dye: 8,
    // Gold/Yellow
    ac: 16,
    weightMult: 1,
    valueMult: 1.6,
    condMult: 1.25,
    minLevel: 8,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "indoril cuirass",
      104: "indoril_mh_guard_greaves",
      107: "indoril helmet",
      108: "indoril boots",
      103: Object.freeze(["indoril left gauntlet", "indoril right gauntlet"]),
      105: "indoril pauldron left",
      106: "indoril pauldron right",
      109: "indoril shield",
      110: "indoril shield",
      111: "indoril shield"
    })
  }),
  glass: Object.freeze({
    id: "glass",
    nameKey: "mwgear.style.glass",
    nameFallback: "Glass",
    baseMaterial: MAT_LEATHER,
    // Light Armor class compatibility + emerald dye
    dye: 9,
    // Green
    ac: 15,
    weightMult: 0.45,
    valueMult: 3.5,
    condMult: 1.35,
    minLevel: 10,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "glass_cuirass",
      104: "glass_greaves",
      107: "glass_helm",
      108: "glass_boots",
      103: Object.freeze(["glass_bracer_left", "glass_bracer_right"]),
      105: "glass_pauldron_left",
      106: "glass_pauldron_right",
      109: "glass_shield",
      110: "glass_shield",
      111: "glass_shield",
      112: "glass_towershield"
    })
  }),
  nordic_fur: Object.freeze({
    id: "nordic_fur",
    nameKey: "mwgear.style.nordic_fur",
    nameFallback: "Nordic Fur",
    baseMaterial: MAT_LEATHER,
    dye: 3,
    // Dark Brown
    ac: 4,
    weightMult: 0.75,
    valueMult: 0.95,
    condMult: 1,
    minLevel: 1,
    regions: Object.freeze(["skyrim", "any"]),
    slots: Object.freeze({
      102: "fur_cuirass",
      104: "fur_greaves",
      107: "fur_helm",
      108: "fur_boots",
      103: Object.freeze(["fur_gauntlet_left", "fur_gauntlet_right"]),
      105: "fur_pauldron_left",
      106: "fur_pauldron_right"
    })
  }),
  dreugh: Object.freeze({
    id: "dreugh",
    nameKey: "mwgear.style.dreugh",
    nameFallback: "Dreugh",
    baseMaterial: MAT_CHAIN,
    dye: 7,
    // Aquamarine
    ac: 13,
    weightMult: 0.95,
    valueMult: 1.5,
    condMult: 1.2,
    minLevel: 6,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "dreugh_cuirass",
      107: "dreugh_helm",
      109: "dreugh_shield",
      110: "dreugh_shield",
      111: "dreugh_shield"
    })
  }),
  dragonscale: Object.freeze({
    id: "dragonscale",
    nameKey: "mwgear.style.dragonscale",
    nameFallback: "Dragonscale",
    baseMaterial: MAT_CHAIN,
    dye: 2,
    // Red/Bronze
    ac: 14,
    weightMult: 0.9,
    valueMult: 1.8,
    condMult: 1.25,
    minLevel: 8,
    regions: Object.freeze(["cyrodiil"]),
    slots: Object.freeze({
      102: "dragonscale_cuirass",
      107: "dragonscale_helm",
      112: "dragonscale_towershield"
    })
  }),
  royal_guard: Object.freeze({
    id: "royal_guard",
    nameKey: "mwgear.style.royal_guard",
    nameFallback: "Royal Guard",
    baseMaterial: MAT_EBONY,
    dye: 2,
    // Crimson
    ac: 17,
    weightMult: 1,
    valueMult: 1.4,
    condMult: 1.2,
    minLevel: 10,
    regions: Object.freeze(["morrowind"]),
    slots: Object.freeze({
      102: "helsethguard_cuirass",
      104: "helsethguard_greaves",
      107: "helsethguard_helmet",
      108: "helsethguard_boots",
      103: Object.freeze(["helsethguard_gauntlet_left", "helsethguard_gauntlet_right"]),
      105: "helsethguard_pauldron_left",
      106: "helsethguard_pauldron_right"
    })
  }),
  dark_brotherhood: Object.freeze({
    id: "dark_brotherhood",
    nameKey: "mwgear.style.dark_brotherhood",
    nameFallback: "Dark Brotherhood",
    baseMaterial: MAT_LEATHER,
    dye: 1,
    // Dark Grey
    ac: 11,
    weightMult: 0.6,
    valueMult: 2.2,
    condMult: 1.25,
    minLevel: 4,
    regions: Object.freeze(["any"]),
    slots: Object.freeze({
      102: "darkbrotherhood cuirass",
      104: "darkbrotherhood greaves",
      107: "darkbrotherhood helm",
      108: "darkbrotherhood boots",
      103: Object.freeze(["darkbrotherhood gauntlet_l", "darkbrotherhood gauntlet_r"]),
      105: "darkbrotherhood pauldron_l",
      106: "darkbrotherhood pauldron_r"
    })
  }),
  nordic_mail: Object.freeze({
    id: "nordic_mail",
    nameKey: "mwgear.style.nordic_mail",
    nameFallback: "Nordic Mail",
    baseMaterial: MAT_EBONY,
    dye: 6,
    // Silver/Steel
    ac: 16,
    weightMult: 1.15,
    valueMult: 1.45,
    condMult: 1.3,
    minLevel: 9,
    regions: Object.freeze(["skyrim"]),
    slots: Object.freeze({
      102: "bm_nordicmail_cuirass",
      104: "bm_nordicmail_greaves",
      107: "bm_nordicmail_helmet",
      108: "bm_nordicmail_boots",
      103: Object.freeze(["bm_nordicmail_gauntletl", "bm_nordicmail_gauntletr"]),
      105: "bm_nordicmail_pauldronl",
      106: "bm_nordicmail_pauldronr",
      109: "bm_nordicmail_shield",
      110: "bm_nordicmail_shield",
      111: "bm_nordicmail_shield"
    })
  }),
  stalhrim: Object.freeze({
    id: "stalhrim",
    nameKey: "mwgear.style.stalhrim",
    nameFallback: "Stalhrim",
    baseMaterial: MAT_DAEDRIC,
    dye: 7,
    // Aquamarine / Ice
    ac: 19,
    weightMult: 1.05,
    valueMult: 1.35,
    condMult: 1.3,
    minLevel: 12,
    regions: Object.freeze(["skyrim"]),
    slots: Object.freeze({
      102: "bm_ice_cuirass",
      104: "bm_ice_greaves",
      107: "bm_ice_helmet",
      108: "bm_ice_boots",
      103: Object.freeze(["bm_ice_gauntletl", "bm_ice_gauntletr"]),
      105: "bm_ice_pauldronl",
      106: "bm_ice_pauldronr",
      109: "bm_ice_shield",
      110: "bm_ice_shield",
      111: "bm_ice_shield"
    })
  })
});
var MW_WEAPON_STYLES = Object.freeze({
  glass: Object.freeze({
    id: "glass",
    nameKey: "mwgear.style.glass",
    nameFallback: "Glass",
    baseMaterial: WMAT_MITHRIL,
    weightMult: 0.6,
    valueMult: 1.3,
    minLevel: 10,
    regions: Object.freeze(["morrowind"]),
    weapons: Object.freeze({
      113: "glass dagger",
      115: "glass staff",
      120: "glass longsword",
      122: "glass claymore",
      127: "glass war axe",
      128: "glass war axe"
    })
  }),
  chitin: Object.freeze({
    id: "chitin",
    nameKey: "mwgear.style.chitin",
    nameFallback: "Chitin",
    baseMaterial: WMAT_IRON,
    weightMult: 0.7,
    valueMult: 1.05,
    minLevel: 1,
    regions: Object.freeze(["morrowind"]),
    weapons: Object.freeze({
      113: "chitin dagger",
      116: "chitin shortsword",
      124: "chitin club",
      127: "chitin war axe",
      129: "chitin short bow"
    })
  }),
  imperial: Object.freeze({
    id: "imperial",
    nameKey: "mwgear.style.imperial",
    nameFallback: "Imperial",
    baseMaterial: WMAT_STEEL,
    weightMult: 1,
    valueMult: 1.1,
    minLevel: 1,
    regions: Object.freeze(["cyrodiil", "any"]),
    weapons: Object.freeze({
      116: "imperial shortsword",
      118: "imperial broadsword"
    })
  }),
  bonemold: Object.freeze({
    id: "bonemold",
    nameKey: "mwgear.style.bonemold",
    nameFallback: "Bonemold",
    baseMaterial: WMAT_STEEL,
    weightMult: 0.85,
    valueMult: 1.15,
    minLevel: 3,
    regions: Object.freeze(["morrowind"]),
    weapons: Object.freeze({
      130: "bonemold long bow"
    })
  }),
  nordic: Object.freeze({
    id: "nordic",
    nameKey: "mwgear.style.nordic",
    nameFallback: "Nordic",
    baseMaterial: WMAT_SILVER,
    weightMult: 1,
    valueMult: 1.2,
    minLevel: 3,
    regions: Object.freeze(["skyrim"]),
    weapons: Object.freeze({
      113: "bm nordic silver dagger",
      116: "bm nordic silver shortsword",
      118: "nordic broadsword",
      120: "bm nordic silver longsword",
      122: "nordic claymore",
      124: "bm nordic silver mace",
      127: "bm nordic silver axe",
      128: "nordic battle axe"
    })
  }),
  dreugh: Object.freeze({
    id: "dreugh",
    nameKey: "mwgear.style.dreugh",
    nameFallback: "Dreugh",
    baseMaterial: WMAT_DWARVEN,
    weightMult: 0.95,
    valueMult: 1.15,
    minLevel: 6,
    regions: Object.freeze(["morrowind"]),
    weapons: Object.freeze({
      115: "dreugh staff",
      124: "dreugh club"
    })
  })
});

// src/systems/armorMaterials.js
var ARMOR_MATERIAL = Object.freeze({
  None: -1,
  Leather: 0,
  Chain: 256,
  Chain2: 259,
  Iron: 512,
  Steel: 513,
  Silver: 514,
  Elven: 515,
  Dwarven: 516,
  Mithril: 517,
  Adamantium: 518,
  Ebony: 519,
  Orcish: 520,
  Daedric: 521
});
var isLeather = (m) => m === ARMOR_MATERIAL.Leather;
var isChain = (m) => m === ARMOR_MATERIAL.Chain || m === ARMOR_MATERIAL.Chain2;
var BODY_PARTS = Object.freeze({ Head: 0, RightArm: 1, LeftArm: 2, Chest: 3, Hands: 4, Legs: 5, Feet: 6 });
var SHIELD_PARTS = /* @__PURE__ */ new Map([
  [109, [BODY_PARTS.LeftArm, BODY_PARTS.Hands]],
  [110, [BODY_PARTS.LeftArm, BODY_PARTS.Hands, BODY_PARTS.Legs]],
  [111, [BODY_PARTS.LeftArm, BODY_PARTS.Hands, BODY_PARTS.Legs]],
  [112, [BODY_PARTS.Head, BODY_PARTS.LeftArm, BODY_PARTS.Hands, BODY_PARTS.Legs]]
]);
function clampArmorVariant(templateIndex, material, variant) {
  const leather = isLeather(material), chain = isChain(material);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  if (templateIndex === 102) return leather ? 0 : chain ? 4 : clamp(variant, 1, 3);
  if (templateIndex === 104) return leather ? clamp(variant, 0, 1) : chain ? 6 : clamp(variant, 2, 5);
  if (templateIndex === 105 || templateIndex === 106) return leather ? 0 : chain ? 4 : clamp(variant, 1, 3);
  if (templateIndex === 103) return leather ? 0 : 1;
  if (templateIndex === 108) return leather ? 0 : clamp(variant, 1, 2);
  return variant;
}
var BODY_MORPHOLOGY = Object.freeze({ Argonian: 0, Elf: 1, Human: 2, Khajiit: 3 });
var HUMAN_MORPHOLOGY = BODY_MORPHOLOGY.Human;
var MATERIAL_FAMILY = Object.freeze({ Leather: 0, Chain: 1, Plate: 2 });
var MATERIAL_OF_FAMILY = [ARMOR_MATERIAL.Leather, ARMOR_MATERIAL.Chain, ARMOR_MATERIAL.Iron];

// src/net/appearanceLaw.js
var APPEARANCE_KINDS = Object.freeze({
  102: "chest",
  103: "hands",
  104: "legs",
  105: "leftArm",
  106: "rightArm",
  107: "head",
  108: "feet",
  109: "shield",
  110: "shield",
  111: "shield",
  112: "shield",
  113: "dagger",
  114: "shortBlade",
  116: "shortBlade",
  117: "shortBlade",
  118: "longBlade",
  119: "longBlade",
  120: "longBlade",
  121: "longBlade",
  122: "greatBlade",
  123: "greatBlade",
  115: "staff",
  124: "mace",
  125: "flail",
  126: "warhammer",
  127: "axe",
  128: "greatAxe",
  129: "bow",
  130: "bow",
  // Roleplay & Realism Items' pieces (systems/roleplayRealismItems/rriItems.js) take a look of their kind; their own
  // are drawn only while the mod is on, so none of them is a look
  513: "axe",
  514: "lightFlail",
  515: "chest",
  516: "legs",
  517: "leftArm",
  518: "rightArm",
  519: "feet",
  520: "chest",
  521: "legs",
  522: "head",
  523: "feet",
  524: "hands",
  525: "leftArm",
  526: "rightArm"
});
var LOOK_KIND_ORDER = Object.freeze([
  "head",
  "rightArm",
  "leftArm",
  "chest",
  "hands",
  "legs",
  "feet",
  "shield",
  "dagger",
  "shortBlade",
  "longBlade",
  "greatBlade",
  "axe",
  "greatAxe",
  "mace",
  "flail",
  "warhammer",
  "staff",
  "bow"
]);
var LOOK_TEMPLATES = Object.freeze(
  Object.keys(APPEARANCE_KINDS).map(Number).filter((t2) => t2 >= 102 && t2 <= 130)
);
var ARMOR_TEMPLATES = /* @__PURE__ */ new Set([
  102,
  103,
  104,
  105,
  106,
  107,
  108,
  109,
  110,
  111,
  112,
  515,
  516,
  517,
  518,
  519,
  520,
  521,
  522,
  523,
  524,
  525,
  526
]);
var groupOfTemplate = (t2) => !Object.hasOwn(APPEARANCE_KINDS, t2) ? null : ARMOR_TEMPLATES.has(t2) ? "Armor" : "Weapons";
var ARMOR_LOOK_MATERIALS = Object.freeze([
  ARMOR_MATERIAL.Leather,
  ARMOR_MATERIAL.Chain,
  ...Array.from({ length: 10 }, (_, i) => ARMOR_MATERIAL.Iron + i)
]);
var WEAPON_LOOK_MATERIALS = Object.freeze(Array.from({ length: 10 }, (_, i) => i));
var LOOK_VARIANTS = Object.freeze({ 102: 5, 103: 2, 104: 7, 105: 5, 106: 5, 107: 6, 108: 3 });
var lookMaterial = (t2, m) => groupOfTemplate(t2) === "Armor" && m === ARMOR_MATERIAL.Chain2 ? ARMOR_MATERIAL.Chain : m;
function lookVariant(t2, m, v) {
  const n = LOOK_VARIANTS[
    /** @type {keyof typeof LOOK_VARIANTS} */
    t2
  ] ?? 0;
  if (!n) return 0;
  return Math.max(0, Math.min(n - 1, clampArmorVariant(t2, m, Number.isInteger(v) ? v : 0)));
}
var neverMinted = (t2, m, v) => t2 === 108 && lookMaterial(t2, m) === ARMOR_MATERIAL.Chain && v !== 1;
var lookVariants = (t2, m) => [
  ...new Set(
    Array.from(
      { length: Math.max(1, LOOK_VARIANTS[
        /** @type {keyof typeof LOOK_VARIANTS} */
        t2
      ] ?? 0) },
      (_, v) => lookVariant(t2, m, v)
    )
  )
].filter((v) => !neverMinted(t2, m, v));
var lookCode = (a) => `${a.t}.${a.m}.${a.v}`;
var ALL_LOOKS = Object.freeze(
  LOOK_KIND_ORDER.flatMap(
    (kind) => LOOK_TEMPLATES.filter((t2) => APPEARANCE_KINDS[t2] === kind).flatMap(
      (t2) => (groupOfTemplate(t2) === "Armor" ? ARMOR_LOOK_MATERIALS : WEAPON_LOOK_MATERIALS).flatMap(
        (m) => lookVariants(t2, m).map((v) => Object.freeze({ t: t2, m, v, kind }))
      )
    )
  )
);
var LOOK_BY_KEY = new Map(ALL_LOOKS.map((a) => [lookCode(a), a]));
var DRAWN_DROPS = Object.freeze([
  "appearance",
  "ap",
  "dyeColor",
  "dye",
  "artifact",
  "esArtifact",
  "mwStyle",
  "mwMaterialOverride",
  "mwShapeOverride",
  "playerTextureArchive",
  "playerTextureRecord",
  "gilded"
]);
var DRAWN_WATCH = Object.freeze([
  "templateIndex",
  "group",
  "material",
  "variant",
  "dye",
  "equipSlot",
  "rarity",
  "artifact",
  "esArtifact",
  "mwStyle",
  "mwMaterialOverride",
  "mwShapeOverride",
  "enchantments",
  "customEnchantments",
  "glow"
]);

// src/net/wire.js
var ONLINE_EPOCH_MS = Date.UTC(2026, 8, 14, 0, 0, 0);
var ONLINE_MINUTES_PER_MS = 12 / 60 / 1e3;
var SOCKETS_MAX = 256;
var ROSTER_MAX = 64;
var MAX_FRAME_BYTES = 16 * 1024;
var LOOK_ITEM_FIELDS = Object.freeze(["templateIndex", "group", "material", "dye", "variant", "equipSlot"]);
var LOOK_GROUPS = Object.freeze(["MensClothing", "WomensClothing", "Armor", "Weapons", "Jewellery"]);
var NAME_MAX = 24;
var POSE_STRIKES = Object.freeze(["Idle", "StrikeDown", "StrikeDownLeft", "StrikeLeft", "StrikeRight", "StrikeDownRight", "StrikeUp"]);
var PIXEL_UNITS = 32768;
var WORLD_PIXEL_BOUND = 8192;
var POSE_BOUND = WORLD_PIXEL_BOUND * PIXEL_UNITS;
var POSE_TS_MOD = 2 ** 24;
var CHAT_ITEM_MAX = 6 * 1024;
var CHAT_ITEMS_BYTES = 8 * 1024;
var HOME_WORDS_KEEP_MS = 10 * 6e4;
var LIVE_EVENTS = Object.freeze(["dread", "sunbaby", "rocket", "newera"]);
var CHAT_WORLD_ROOM = "chat:world";
var WORLD_FRAME_MAX = 512 * 1024;
var WORLD_FRAME_MAX_INTERIOR = 64 * 1024;
var WORLD_CHUNK = 96 * 1024;
var WORLD_TTL_MS = 30 * 24 * 3600 * 1e3;
var INSTANCE_TTL_MS = 7 * 24 * 3600 * 1e3;
var RESPAWN_MS = 30 * 60 * 1e3;
var FOES_FRAME_MAX = 64 * 1024;
var FOES_ROOM_BYTES_PER_S = 4 * 1024 * 1024;
var FOES_FULL_RESERVE = FOES_ROOM_BYTES_PER_S / 4;
var QUEST_FRAME_MAX = 64 * 1024;
var ACT_ROOM_BYTES_PER_S = 1024 * 1024;
var ACT_SENDER_BYTES_PER_S = ACT_ROOM_BYTES_PER_S / 16;
var HIT_ROOM_BYTES_PER_S = 256 * 1024;
var CHAT_REGION_PREFIX = "chat:region.";
var CHAT_REGION_COUNT = 71;
var CHAT_BAY_REGIONS = 62;
var chatRegionRoom = (index, provincesOk = true) => Number.isInteger(index) && index >= 0 && index < (provincesOk ? CHAT_REGION_COUNT : CHAT_BAY_REGIONS) ? `${CHAT_REGION_PREFIX}${index}` : null;
var CHAT_LANG_PREFIX = "chat:lang.";
var CHAT_LANGS = Object.freeze({
  en: "English",
  de: "Deutsch",
  fr: "Fran\xE7ais",
  es: "Espa\xF1ol",
  pt: "Portugu\xEAs",
  it: "Italiano",
  nl: "Nederlands",
  pl: "Polski",
  ru: "\u0420\u0443\u0441\u0441\u043A\u0438\u0439",
  fi: "Suomi",
  sv: "Svenska",
  tr: "T\xFCrk\xE7e",
  ja: "\u65E5\u672C\u8A9E",
  zh: "\u4E2D\u6587",
  ko: "\uD55C\uAD6D\uC5B4"
});
var chatLangRoom = (code) => typeof code === "string" && Object.hasOwn(CHAT_LANGS, code) ? `${CHAT_LANG_PREFIX}${code}` : null;
var CHAT_TRADE_ROOM = "chat:trade";
var CHAT_LFG_ROOM = "chat:lfg";
var CHAT_ROOMS = Object.freeze(/* @__PURE__ */ new Set([CHAT_WORLD_ROOM, ...Array.from({ length: CHAT_REGION_COUNT }, (_, i) => chatRegionRoom(i)), ...HUB_SHARD_ROOMS, ...REGION_SHARD_ROOMS, ...Object.keys(CHAT_LANGS).map(chatLangRoom), CHAT_TRADE_ROOM, CHAT_LFG_ROOM]));
var CHAT_LINE_CHANNELS = Object.freeze(["party", "guild", "staff"]);
var PARTY_HZ_MAX = 2;
var TRAV_SEND_MIN_MS = 1e4;
var TRAV_HUB_MIN_MS = TRAV_SEND_MIN_MS / 2;
var TRAV_MODES = Object.freeze(["foot", "horse", "cart", "ship"]);
var QUEST_SEND_MS = 1e4;
var PARTY_MAX = 8;
var PARTY_OFFLINE_MS = 5 * 60 * 1e3;
var SOCIAL_ACTS = Object.freeze({
  "friend.request": "target",
  "friend.accept": "acct",
  "friend.decline": "acct",
  "friend.cancel": "acct",
  "friend.remove": "acct",
  "party.invite": "target",
  "party.accept": "party",
  "party.decline": "party",
  "party.leave": "",
  "party.kick": "acct",
  "party.lead": "acct"
  // PARTY-LEAD (world162): the leader hands the lead to a member
});
var NOTE_CODES = Object.freeze(["friend.requested", "friend.accepted", "party.invited", "party.declined", "party.joined", "party.left", "party.kicked", "party.leader", "party.lapsed"]);
var SOCIAL_KINDS = Object.freeze(["state", "presence", "party", "invite", "note", "error"]);
var ACCOUNT_IDLE_MS = 30 * 24 * 3600 * 1e3;
var ACCOUNT_SWEEP_MS = 6 * 3600 * 1e3;
var PARTY_IN_HZ_MAX = PARTY_HZ_MAX * (PARTY_MAX - 1);
var QUEST_ROOM_BYTES_PER_S = 4 * 1024 * 1024;
var INBOUND_FRAME_MAX = WORLD_FRAME_MAX + ROSTER_MAX * MAX_FRAME_BYTES;
var FALLBACK_NAME = "Traveller";
function sanitizeName(name) {
  let s = "";
  for (const ch of String(name ?? "")) {
    const c = ch.charCodeAt(0);
    if (c >= 32 && c <= 126) s += ch;
  }
  s = s.trim().slice(0, NAME_MAX);
  if (!s) return FALLBACK_NAME;
  return nameAllowed(s) ? s : FALLBACK_NAME;
}
var WORLD_ROOM = new RegExp(`^(?:dungeon:m[1-9]\\d{0,9}(?:(?:\\.[ms])?(?:\\.c[1-9]\\d{0,2})?|${INSTANCE_TAG_SOURCE})|interior:m[1-9]\\d{0,9}\\.[1-9]\\d{0,7}(?:${INSTANCE_TAG_SOURCE})?)$`);
var DUNGEON_ROOM_TAGS = Object.freeze({ medium: ".m", small: ".s" });
var HIT_SPELL_RANGE_TYPES = Object.freeze([0, 1, 2, 3, 4]);
var CELL_LOOSE_PUPPETS = 4;
var CELL_PUPPETS_MAX = 8 + CELL_LOOSE_PUPPETS;
var HEARTBEAT_MS = 2e4;
var PING_MS = HEARTBEAT_MS / 4;
var FOES_FULL_MS = 2e3;
var FOES_STALE_MS = 3 * FOES_FULL_MS;
var FOES_FIRST_MS = FOES_FULL_MS / 2;
var FOES_UNHEARD_MS = FOES_STALE_MS - FOES_FULL_MS;
var KEEPALIVE_FAN_MS = HEARTBEAT_MS / 2;
var WIRE2_BATCH_MAX = 2 * 256;
var POSE_DEFAULTS = Object.freeze({ mv: 0, wd: 0, an: 0, as: 0, am: 0, sr: 0, cn: 0, cr: 0, ce: 4, ar: 0, fk: 0 });
var POSE_GATHER_BEAT_MAX = 255 * 16 + 15;
var CLIMB_MOVE_KINDS = Object.freeze(["catch", "reach", "mantle", "vault", "lower", "corner", "leap", "wallrun"]);
var POSE_RIDE = Object.freeze({ Foot: 0, Horse: 1, Cart: 2, Dragon: 3 });
var GRANT_ASK_FIELDS = Object.freeze(["k", "id", "kind", "n", "gs", "grs", "hs", "rows"]);
var WHO_HZ_MAX = 5;
var WHO_ROOM_HZ_MAX = SOCKETS_MAX * WHO_HZ_MAX;
var QUEST_HUB_MIN_MS = QUEST_SEND_MS / 2;
var PARTY_REST_MODES = Object.freeze([0, 1, 2]);
var PARTY_REST_KINDS = Object.freeze(["bed", "camp", "rough"]);
var TRAV_KEYS = Object.freeze(["px", "py", "fx", "fy", "h", "m", "tv"]);
var AMAP_SEND_MS = 6e3;
var AMAP_HUB_MIN_MS = AMAP_SEND_MS / 2;
var TRADE_KINDS = Object.freeze(["ask", "yes", "no", "offer", "lock", "confirm", "commit", "cancel"]);
var TRADE_FRAME_MAX = 12 * 1024;
var TRADE_DATA_MAX = TRADE_FRAME_MAX - 64;
var TRADE_HZ_MAX = 8;
var TRADE_ROOM_BYTES_PER_S = 192 * 1024;
var TRADE_WHY = Object.freeze(["declined", "cancelled", "left", "busy", "timeout", "range", "refused"]);
var TRADE_IN_HZ_MAX = TRADE_HZ_MAX * 2;
var CAST_FRAME_MAX = 2 * 1024;
var CAST_HZ_MAX = 4;
var CAST_IN_HZ_MAX = CAST_HZ_MAX * 2;
var EVENT_RELAY_MIN = 110;
var LIVE_EVENT_RELAY_MIN = Object.freeze({ dread: EVENT_RELAY_MIN, sunbaby: 163, rocket: 253, newera: 303 });
var CAST_BURST_MAX = PARTY_MAX - 1;
var CAST_SETTINGS = Object.freeze([
  "durationBase",
  "durationMod",
  "durationPerLevel",
  "chanceBase",
  "chanceMod",
  "chancePerLevel",
  "magnitudeBaseLow",
  "magnitudeBaseHigh",
  "magnitudeLevelBase",
  "magnitudeLevelHigh",
  "magnitudePerLevel"
]);
var CAST_RANGE_TYPES = Object.freeze([1, 2]);
var CARD_FRAME_MAX = 4 * 1024;
var CARD_HZ_MAX = 4;
var CARD_IN_HZ_MAX = CARD_HZ_MAX * 2;
var PAGE_FRAME_MAX = 12 * 1024;
var PAGE_HZ_MAX = 1;
var PAGE_IN_HZ_MAX = PAGE_HZ_MAX * 2;
var PARK_TTL_MS = 72 * 3600 * 1e3;
var PARK_REFRESH_MS = 10 * 60 * 1e3;
var LOOK_HZ_MAX = 0.5;
var LOOK_MIN_MS = 1e3 / LOOK_HZ_MAX;
var WARDEN_ROAD_MS = 10 * 60 * 1e3;
var WARDEN_RETRY_MS = 30 * 1e3;
var DUEL_KINDS = Object.freeze(["ask", "yes", "no", "start", "cancel", "strike", "spell", "end"]);
var DUEL_WHY = Object.freeze(["declined", "cancelled", "busy", "timeout", "range", "outdoors", "left", "dead", "draw", "fell", "yield"]);
var DUEL_BLOWS = Object.freeze(["melee", "arrow"]);
var DUEL_SWINGS = Object.freeze(["StrikeUp", "StrikeDownRight", "StrikeDownLeft", "StrikeDown", "StrikeLeft", "StrikeRight"]);
var DUEL_FRAME_MAX = 4 * 1024;
var DUEL_DATA_MAX = DUEL_FRAME_MAX - 96;
var DUEL_HZ_MAX = 10;
var DUEL_IN_HZ_MAX = DUEL_HZ_MAX * 2;
var DUEL_REF_KINDS = Object.freeze(["bout", "hp", "end", "no"]);
var WED_KINDS = Object.freeze(["ask", "yes", "no", "done"]);
var WED_WHY = Object.freeze(["declined", "busy", "temple", "house", "wed", "timeout", "cancelled", "refused"]);
var WED_HZ_MAX = 2;
var WED_IN_HZ_MAX = WED_HZ_MAX * 2;
var WILD_KINDS = Object.freeze(["strike", "spell", "worn", "pick", "zone", "fall", "take", "helm", "shot", "board"]);
var WILD_DIRECTED = Object.freeze(["strike", "spell", "worn", "shot"]);
var SEA_PVP_KINDS = Object.freeze(["helm", "shot", "board"]);
var WILD_OUT_KINDS = Object.freeze(["ri", "rm", "got", "no", "gone", "cr"]);
var WILD_FRAME_MAX = 12 * 1024;
var WILD_DATA_MAX = WILD_FRAME_MAX - 96;
var WILD_REMAINS_MS = 12 * 6e4;
var WILD_HZ_MAX = 12;
var WILD_IN_HZ_MAX = WILD_HZ_MAX * 2;
var SEA_FLEET_PERIOD_MS = 3 * 36e5;
var SEA_FLEET_OFFSET_MS = 60 * 6e4;
var SEA_FLEET_SAIL_MS = 90 * 6e4;
var WDUN_DAY_MS = 24 * 36e5;
var WDUN_LOCK_MS = 60 * 6e4;
var WDUN_RESET_MS = 20 * 6e4;
var WDUN_STALE_MS = 3 * 6e4;
var WILD_SEA_BOX = Object.freeze({ x0: 64, x1: 8128, y0: -7680, y1: -2688 });
var WDUN_SPAN = 2 * WORLD_PIXEL_BOUND;
var WILD_REF_KINDS = Object.freeze(["hp", "fell", "rc", "hull", "wreck", "wc", "down", "grace", "flag", "bar", "vil"]);
var GATE_KINDS = Object.freeze(["in", "hit", "spent", "site", "xhit", "ahit", "heal", "vt"]);
var GATE_OUT_KINDS = Object.freeze(["st", "mv", "atk", "hp", "ph", "wrath", "fell", "rcpt", "no", "fed", "cx", "cxh", "cxb", "stun", "ad", "amv", "aatk", "ah", "adie", "bd", "vgw", "sdh", "kn", "kr", "rj", "tithe", "cpf", "cpw", "go", "cf"]);
var GATE_LANES_OPEN = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8]);
var SITE_EVENT_LANES = Object.freeze([0, 1, 2, 3, 4, 5, 6, 7, 8]);
var GATE_HERE_HOLD_MS = 2 * 60 * 1e3;
var GATE_NO_WORDS = Object.freeze(["the gate is closed", "the gate is sealed", "the gate is closing", "the court is full"]);
var SIEGE_KINDS = Object.freeze(["in", "blow", "cast", "ask", "yes"]);
var SIEGE_OUT_KINDS = Object.freeze(["st", "hp", "fell", "up", "back", "no", "f", "end", "ask", "bout", "bend", "lad", "won"]);
var SIEGE_END_RESULTS = Object.freeze(["attack", "defend", "tie", "forfeit", "absent"]);
var RAID_KINDS = Object.freeze(["w"]);
var RAID_OUT_KINDS = Object.freeze(["st", "cl", "rc", "cls", "tw"]);
var RAID_DAY_ASK_MS = 60 * 1e3;
var RAID_CLEANS_MAX = 2 * RAID_SLOTS_MAX * (1 + RAID_LANES_BEYOND.length);
var RAID_RC_KEEP_MS = 24 * 60 * 60 * 1e3;
var RITE_OUT_KINDS = Object.freeze(["br", "cl"]);
var STAR_NIGHT_MAX = 2 ** 31;
var STAR_OUT_KINDS = Object.freeze(["st", "hd", "rc", "hds"]);
var STAR_KEEP_MS = 10 * 60 * 1e3;
var STAR_RC_KEEP_MS = 24 * 60 * 60 * 1e3;
var DELVE_ACTS = Object.freeze(["take", "light", "drop", "set"]);
var DELVE_NO = Object.freeze({ plan: 0, party: 1, busy: 2, held: 3 });
var DELVE_RESPAWN_MS = 20 * 60 * 1e3;
var DELVE_RESPAWN_ELITE_MS = 40 * 60 * 1e3;
var OW_KINDS = Object.freeze(["sp", "dg", "gr"]);
var SERPENT_KINDS = Object.freeze(["in", "hit", "held", "esc", "wr", "site", "vt"]);
var SERPENT_OUT_KINDS = Object.freeze(["st", "sw", "dv", "atk", "hp", "ph", "coil", "ch", "cb", "cr", "cx", "mael", "fell", "gone", "no", "rcpt", "bd", "at"]);
var SERPENT_NO_WORDS = Object.freeze(["the serpent is gone", "the storm has closed its waters", "too far from its waters", "the waters are full", "it is already slain", "reload"]);
var DRAGON_KINDS = Object.freeze(["in", "hit", "ask"]);
var DRAGON_OUT_KINDS = Object.freeze(["st", "mv", "atk", "hp", "ph", "md", "fell", "gone", "no", "rcpt", "bd", "omen"]);
var DRAGON_NO_WORDS = Object.freeze(["gone", "far", "full", "slain", "reload"]);
var SD_PHASES = Object.freeze(["risen", "found", "fell", "gone"]);
var SD_LANE_KIND = "ln";
var SD_KINDS = Object.freeze(["found", "pz", "in", "hit", "ehit", "xhit", "spent", "vt", "rz"]);
var SD_OUT_KINDS = Object.freeze(["ev", "pz", "st", "mv", "atk", "hp", "ph", "ec", "cx", "cxh", "cxb", "stun", "fell", "lost", "no", "rcpt", "bd", SD_LANE_KIND]);
var SD_NO_WORDS = Object.freeze(["the Hour has closed", "the fight is over", "the arena is full", "an older Hour"]);
var SD_PZ_Q_MAX = 2 ** 31 - 1;
var SD_SHAPE_BOUNDS = Object.freeze({ r: [1, 15], r1: [1, 40], wave: [1, 40], arc: [0.1, 2 * Math.PI], active: [0, 2e4], pr: [0.5, 10], pm: [0, 6e4], w: [0, 2e4], ps: [0, 0.2] });
var SD_HERE_HOLD_MS = 2 * 60 * 1e3;
var EG_KINDS = Object.freeze(["open", "in", "down", "home", "hit", "pick", "surplus", "vote", "cant", "buy", "lping", "ping", "bequest", "forsake", "pz", "fell", "use", "vt", "clk", "spec", "void", "claimed", "heal", "tonic", "mast", "wkpaid", "yield", "rz", "pot"]);
var EG_FIGHT_KINDS = Object.freeze(["efs", "ead", "emv", "ehp", "edie", "efl", "eb", "ecut", "etx", "emk", "eph", "efell", "eob", "ez", "esay", "egust", "edark", "erail", "tell", "untell", "ebridge"]);
var EG_RUN_KINDS = Object.freeze(["offer", "ask", "asked", "tally", "egot", "run", "rise", "eping", "pz", "eheal", "toll", "eland", "efair"]);
var EG_FAIR_WIRE_WORDS = Object.freeze(["blind", "speed", "air", "void"]);
var EG_OUT_KINDS = Object.freeze(["call", "st", "sg", "co", "fall", "down", "rd", "rcpt", "end", "no", "bd", "clk", "spec", ...EG_FIGHT_KINDS, ...EG_RUN_KINDS]);
var EG_STAGES = Object.freeze(["wait", "arrive", "trial", "closing", "rest", "end"]);
var EG_END_WORDS = Object.freeze(["tear", "wipe", "gone", "last", "empty", "rehearsal", "void", "home", "seal"]);
var EG_NO_WORDS = Object.freeze(["the breach is closed", "the breach answers only to its company", "the order is spent", "you have fallen", "you went home", "the order is not yours", "the road is shut", "the breach took the key", "the void is too old"]);
var EG_SAY_KEYS = Object.freeze([
  "wake",
  "fury",
  "covenant",
  "covenantrest",
  "stunned",
  "scent",
  "scorched",
  "phase",
  "images",
  "examination",
  "cage",
  "passed",
  "failed",
  "challenge",
  "challengewon",
  "challengeend",
  "conquest",
  "muster",
  "tithe",
  "bare",
  "twinfell",
  "twinraised",
  "crossing",
  "chaining",
  "grounded",
  "anchors",
  "vanish",
  "tether",
  "tetherbroken",
  "eclipse",
  "mirrors",
  "relit",
  "landed",
  "broken",
  "stirs",
  "raised",
  "raisebroken",
  "door",
  "recalled",
  "home",
  "goldrun",
  "mimic",
  "memento",
  "relicbroken",
  "silenced",
  "orrerytrue",
  "chamberdone",
  "freed",
  "desertertook",
  "sapperfed",
  "reopened",
  "cantrip",
  "bargain",
  "respite",
  "ready",
  "rezzed",
  // AUDIT WORLD-EVENTS L1-4: `rezzed` a member raised where it lay
  // EG-FULL LAYER THREE: a false wall falls, an engine worked, the Clan Pit's horn (blown, won, fouled), the Low Road's
  // niche, the High Road's cache, the Low Road taken
  "seam",
  "engine",
  "horn",
  "hornwon",
  "hornfoul",
  "niche",
  "hcache",
  "lowroad",
  // AUDIT EG III (Elite-Gates.md section 27.5): Bladestorm and Deadeye struck - said to their striker (`s`), its screen's beat
  "storm",
  "deadeye",
  // AUDIT EG IV (Elite-Gates.md section 8.3): a Rampart's march holding its gate - its Ward-Bearers warded
  "gateheld",
  // EG-PERFECT (Elite-Gates.md section 13.3): the Wyrm's broken perches rising again, molten, at its second phase's turn
  "perches"
]);
var EG_GOT_WORDS = Object.freeze(["shard", "tonic", "cant", "lumen", "rel", "longstep", "page"]);
var EG_ZONE_KINDS = Object.freeze(["burn", "void", "soul", "haven"]);
var EG_HUB_KINDS = Object.freeze(["open", "void", "claimed"]);
var EG_COUNT_WIRE_MAX = 4 * 3600 * 1e3;
var KT_IN_KINDS = Object.freeze(["in", "hit", "pick", "bank", "drop", "hurt", "vt", "spent", "rz"]);
var KT_OUT_KINDS = Object.freeze(["st", "nb", "mv", "bl", "hp", "dn", "sg", "cl", "wave", "wk", "drop", "pick", "bank", "wf", "ws", "whp", "ph", "ward", "rs", "fk", "fkh", "fkb", "stun", "sec", "lost", "wl", "fell", "rcpt", "no", "bd", "rez"]);
var KT_NO_WORDS = Object.freeze(["gone", "over", "older"]);

// src/net/identityToken.js
var TOKEN_V = "v1";
var MAX_TTL_S = 300;
var ACCOUNT_KINDS = Object.freeze(["guest", "linked"]);
var TITLES = Object.freeze([
  "founder",
  "developer",
  "dungeonmaster",
  "disciple",
  "apostle",
  "hierophant",
  "shadowfang",
  "penitent",
  "gatebreaker",
  "herald",
  "warden",
  "protector",
  "crowned",
  "keeper",
  "champion",
  "grandchampion",
  "arenachampion",
  "aegis",
  "primarch",
  "crystalfist",
  "hourbreaker",
  "hoursfirst",
  "iliacchampion",
  "chaptermaster",
  "chapterofficer",
  "formermaster",
  "highmaster",
  "seasonmaster",
  "ilovelamp",
  "grandmaster",
  "coilbreaker",
  "spirewalker",
  "beaconlighter",
  "kynbane",
  "unfallen",
  "lonebeacon",
  "battlemage",
  "wellheadwalker",
  "mastergallery",
  "mastercairn",
  "mastershade",
  "masterwellhead",
  "spirechampion",
  "spirefirst",
  "wikimaid",
  "doorwarden",
  "covenbane",
  "weirwalker",
  "hourwitness",
  "satakalwitness",
  "starwarden",
  "witchwarden",
  "hearthkeeper",
  "skyfarer",
  "nirnrootsage",
  "bloodhound",
  "beastbane",
  "grandhuntsman",
  "huntlegend",
  "mastermining",
  "masterlogging",
  "masterherbalism",
  "masterhunting",
  "masterfishing",
  "mastersmithing",
  "masterbuilding",
  "masteroutfitting",
  "masterprovisioning",
  "masterenchanting",
  "serpenthunter",
  "deepbane",
  "genesis",
  "wyrmrider",
  "firstwyrmrider",
  "aetherrider",
  "firstaetherrider",
  "dawnbringer",
  "voidwalker",
  "eternalchampion",
  "tremorborn",
  "heartwaker",
  "numidiumecho",
  "coldharbour"
]);
var SEAT_TITLES = Object.freeze(["warden", "protector", "crowned", "keeper", "champion"]);
var seatTitleClaimOk = (ts) => Array.isArray(ts) && ts.length === 2 && Number.isSafeInteger(ts[0]) && ts[0] >= 0 && ts[0] <= 4294967295 && Number.isSafeInteger(ts[1]) && ts[1] >= 0 && ts[1] <= 9999;
var CHAPTER_TITLES = Object.freeze([
  "chaptermaster",
  "chapterofficer",
  "formermaster",
  "highmaster",
  "seasonmaster"
]);
var titleClaimed = (t2) => SEAT_TITLES.includes(t2) || CHAPTER_TITLES.includes(t2);
var AURAS = Object.freeze([
  "dagonfire",
  "oblivionward",
  "radiance",
  "shadowcloak",
  "seraphwings",
  "resonance",
  "turninghour",
  "firsthour",
  "maelstrom",
  "beaconlight",
  "burningstair",
  "firstlight",
  "lilacwarren",
  "witchfire",
  "sagesmoke",
  "eternal",
  "dominion",
  "aetherium",
  "gildedcoil",
  "aetherwings",
  "vampirichaze"
]);
var GLYPHS = Object.freeze([
  "sprout",
  "dev",
  "mod",
  "dm",
  "disciple",
  "apostle",
  "hierophant",
  "shadowfang",
  "penitent",
  "herald",
  "tower",
  "crownDF",
  "crownWR",
  "crownSN",
  "laurel",
  "aegis",
  "primarch",
  "crystalfist",
  "wikimaid",
  "nirnrootsage",
  "crownSK",
  "crownMW",
  "crownSU",
  "crownVW",
  "crownEW",
  "crownBM",
  "crownCY",
  "origin",
  "oblivion",
  "gatesigil",
  "gearcrown",
  "tonalfork",
  "cog",
  "coldharbour"
]);
var GLYPHS_MAX = GLYPHS.length;
var GLYPH_BITS_RE = new RegExp(`^[0-9a-f]{1,${Math.ceil(GLYPHS.length / 4)}}$`);
function glyphBitsOf(list) {
  const n = new Array(Math.ceil(GLYPHS.length / 4)).fill(0);
  for (const g of list) {
    const i = GLYPHS.indexOf(g);
    if (i >= 0) n[i >> 2] |= 1 << (i & 3);
  }
  return n.map((v) => v.toString(16)).join("").replace(/0+$/, "");
}
function glyphsOfBits(bits) {
  if (typeof bits !== "string" || !GLYPH_BITS_RE.test(bits) || bits.endsWith("0")) return null;
  const out = [];
  for (let c = 0; c < bits.length; c++) {
    const v = parseInt(bits[c], 16);
    for (let k = 0; k < 4; k++)
      if (v & 1 << k) {
        const g = GLYPHS[c * 4 + k];
        if (g === void 0) return null;
        out.push(g);
      }
  }
  return out;
}
var ICONS = Object.freeze([
  "tallowskull",
  "twinmoons",
  "wyrdcauldron",
  "soulcake",
  "aetherium",
  "lexicon",
  "gearheart",
  "gatefire",
  "aurbis",
  "elderscroll",
  "azurastar",
  "redmountain",
  "hourglass",
  "sanguinerose",
  "whitegold",
  "guildcrest"
]);
var RENOWN_MAX = 50;
var renownIssuable = (lv) => Number.isSafeInteger(lv) && lv >= 1 && lv <= RENOWN_MAX;
var enc2 = new TextEncoder();
var dec2 = new TextDecoder();
var b64urlFromBytes = (bytes) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
var bytesFromB64url = (s) => {
  if (typeof s !== "string" || !/^[A-Za-z0-9_-]+$/.test(s)) return null;
  let t2 = s.replace(/-/g, "+").replace(/_/g, "/");
  while (t2.length % 4) t2 += "=";
  try {
    const bin = atob(t2);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
};
function nameIsIssuable(name) {
  return typeof name === "string" && name.length > 0 && name.length <= NAME_MAX && sanitizeName(name) === name;
}
var ARENA_RATING_MIN = 100;
var ARENA_RATING_MAX = 4e3;
var CHARACTER_LEVEL_MIN = 1;
var CHARACTER_LEVEL_MAX = 1e3;
var characterLevelIssuable = (cl) => Number.isSafeInteger(cl) && cl >= CHARACTER_LEVEL_MIN && cl <= CHARACTER_LEVEL_MAX;
var TOKEN_ARMS_TOP_MAX = 32;
var armsIssuable = (wa) => Array.isArray(wa) && wa.length === 2 && Number.isSafeInteger(wa[0]) && wa[0] >= 0 && wa[0] <= TOKEN_ARMS_TOP_MAX && (wa[1] === 0 || wa[1] === 1);
var TOKEN_MIGHT_MIN = 100;
var TOKEN_MIGHT_MAX = 1e3;
var mightIssuable = (mg) => Number.isSafeInteger(mg) && mg >= TOKEN_MIGHT_MIN && mg <= TOKEN_MIGHT_MAX;
var TOKEN_VILLAINY_MAX = 1e4;
var villainyIssuable = (vl) => Number.isSafeInteger(vl) && vl >= 1 && vl <= TOKEN_VILLAINY_MAX;
var ID_RE = /^[A-Za-z0-9_-]{4,40}$/;
var REALM_CHARACTER_RE = /^r[0-9a-f]{20}$/;
function guildClaimsValid(c) {
  if (c?.gi === void 0 && c?.gt === void 0 && c?.gm === void 0) return true;
  return typeof c.gi === "string" && GUILD_ID_RE.test(c.gi) && typeof c.gt === "string" && GUILD_TAG_RE.test(c.gt) && typeof c.gm === "string" && GUILD_MEMBER_RE.test(c.gm);
}
function claimsValid(c, { maxTtlS = MAX_TTL_S } = {}) {
  if (!c || typeof c !== "object" || Array.isArray(c)) return false;
  if (typeof c.s !== "string" || !ID_RE.test(c.s)) return false;
  if (!nameIsIssuable(c.n)) return false;
  if (!ACCOUNT_KINDS.includes(c.k)) return false;
  if (c.t !== void 0 && !TITLES.includes(c.t)) return false;
  if (titleClaimed(c.t) ? !seatTitleClaimOk(c.ts) : c.ts !== void 0) return false;
  if (c.pi !== void 0 && !ICONS.includes(c.pi)) return false;
  if (c.au !== void 0 && !AURAS.includes(c.au)) return false;
  if (c.ak !== void 0 && !armoryKitOk(c.ak)) return false;
  if (c.sc !== void 0 && c.sc !== 1) return false;
  if (c.fx !== void 0 && !effectKitOk(c.fx)) return false;
  if (c.rb !== void 0 && !ribbonClaimOk(c.rb)) return false;
  if (c.g !== void 0) {
    if (c.gb !== void 0) return false;
    if (!Array.isArray(c.g) || c.g.length > GLYPHS_MAX) return false;
    if (!c.g.every((g) => GLYPHS.includes(g))) return false;
    if (new Set(c.g).size !== c.g.length) return false;
  }
  const glyphs = c.gb !== void 0 ? glyphsOfBits(c.gb) : c.g;
  if (c.gb !== void 0 && !glyphs?.length) return false;
  if (c.gx !== void 0) {
    if (!Array.isArray(c.gx) || !c.gx.length || !Array.isArray(glyphs)) return false;
    if (!c.gx.every((g) => glyphs.includes(g)) || new Set(c.gx).size !== c.gx.length) return false;
  }
  if (c.mu !== void 0 && (!Number.isSafeInteger(c.mu) || c.mu <= c.i)) return false;
  if (c.fz !== void 0 && (!Number.isSafeInteger(c.fz) || c.fz <= c.i)) return false;
  if (c.lv !== void 0 && !renownIssuable(c.lv)) return false;
  if (!guildClaimsValid(c)) return false;
  if (c.rc !== void 0 && c.rc !== 0 && c.rc !== 1) return false;
  if (c.ci !== void 0 && !(c.rc === 1 && typeof c.ci === "string" && REALM_CHARACTER_RE.test(c.ci))) return false;
  if (c.ar !== void 0 && !(Number.isSafeInteger(c.ar) && c.ar >= ARENA_RATING_MIN && c.ar <= ARENA_RATING_MAX))
    return false;
  if (c.cl !== void 0 && !characterLevelIssuable(c.cl)) return false;
  if (c.wa !== void 0 && !(c.rc === 1 && armsIssuable(c.wa))) return false;
  if (c.mg !== void 0 && !(c.rc === 1 && mightIssuable(c.mg))) return false;
  if (c.vl !== void 0 && !(c.rc === 1 && villainyIssuable(c.vl))) return false;
  if (!houseClaimOk(c)) return false;
  if (c.hd !== void 0 && c.hd !== 1) return false;
  if (c.fo !== void 0 && !(c.hd === 1 && typeof c.fo === "string" && ID_RE.test(c.fo) && c.fo !== c.s)) return false;
  if (!Number.isSafeInteger(c.i) || !Number.isSafeInteger(c.e)) return false;
  if (c.e <= c.i) return false;
  if (c.e - c.i > maxTtlS) return false;
  return true;
}
async function mintToken(who, privateKey, { subtle: subtle2, nowS, ttlS = MAX_TTL_S }) {
  if (!Number.isSafeInteger(nowS)) throw new TypeError("mintToken needs an integer epoch-seconds clock");
  const claims = { s: who?.s, n: who?.n, k: who?.k, i: nowS, e: nowS + ttlS };
  if (who?.t !== void 0) claims.t = who.t;
  if (who?.ts !== void 0) claims.ts = who.ts;
  if (who?.g !== void 0 && who.g.length) claims.gb = glyphBitsOf(who.g);
  if (who?.mu !== void 0) claims.mu = who.mu;
  if (who?.fz !== void 0) claims.fz = who.fz;
  if (who?.lv !== void 0) claims.lv = who.lv;
  if (who?.gi !== void 0 || who?.gt !== void 0 || who?.gm !== void 0)
    Object.assign(claims, { gi: who.gi, gt: who.gt, gm: who.gm });
  if (who?.rc !== void 0) claims.rc = who.rc;
  if (who?.ci !== void 0) claims.ci = who.ci;
  if (who?.au !== void 0) claims.au = who.au;
  if (who?.ak !== void 0) claims.ak = who.ak;
  if (who?.sc !== void 0) claims.sc = who.sc;
  if (who?.fx !== void 0) claims.fx = who.fx;
  if (who?.pi !== void 0) claims.pi = who.pi;
  if (who?.rb !== void 0) claims.rb = who.rb;
  if (who?.gx !== void 0 && who.gx.length) claims.gx = who.gx;
  if (who?.ar !== void 0) claims.ar = who.ar;
  if (who?.cl !== void 0) claims.cl = who.cl;
  if (who?.wa !== void 0) claims.wa = who.wa;
  if (who?.mg !== void 0) claims.mg = who.mg;
  if (who?.vl !== void 0) claims.vl = who.vl;
  if (who?.hn !== void 0) {
    claims.hn = who.hn;
    for (
      const k of
      /** @type {const} */
      ["hc", "hb", "hg"]
    ) if (who[k] !== void 0) claims[k] = who[k];
  }
  if (who?.hd !== void 0) claims.hd = who.hd;
  if (who?.fo !== void 0) claims.fo = who.fo;
  if (!claimsValid(claims)) throw new TypeError("mintToken refused a claim set it could not verify");
  return sealClaims(claims, privateKey, subtle2);
}
async function sealClaims(claims, privateKey, subtle2) {
  const body = b64urlFromBytes(enc2.encode(JSON.stringify(claims)));
  const signed = enc2.encode(`${TOKEN_V}.${body}`);
  const sig = new Uint8Array(await subtle2.sign({ name: "Ed25519" }, privateKey, signed));
  return `${TOKEN_V}.${body}.${b64urlFromBytes(sig)}`;
}
var ORDER_KINDS = Object.freeze([
  "mute",
  "renown",
  "guild",
  "guildout",
  "siege",
  "stake",
  "deck",
  "remains",
  "home",
  "egopen",
  "egadmit",
  "ban",
  "smsg",
  "staffcut",
  "hide",
  "freeze",
  "staffline",
  "sevent",
  "yard"
]);
var HIDE_ORDER_KEYS = Object.freeze(["o", "s", "hd", "i", "e"]);
var SEVENT_ORDER_KEYS = Object.freeze(["o", "s", "op", "ev", "ei", "i", "e"]);
var HOME_ORDER_FIELDS = Object.freeze(["bm", "bu", "bd"]);
var YARD_ORDER_KEYS = Object.freeze(["o", "s", "m", "c", "v", "i", "e"]);
var YARD_ORDER_CELL_MAX = Math.floor(HOME_KEY_MAX / 256);
var STAKE_FIELDS = Object.freeze(["cj", "cr", "ct", "ca", "cb"]);
var REMAINS_FIELDS = Object.freeze(["wr", "wh", "wn", "wm", "wk", "wi", "wg", "we", "wnm"]);
var EG_ORDER_FIELDS = Object.freeze(["eb", "ez", "ew", "rh", "ewg"]);
var SIEGE_PASS_FIELDS = Object.freeze(["sk", "sw", "sd", "st", "sn", "sb", "se", "sf", "sx"]);
var SIEGE_PASS_SIDES = Object.freeze(["attack", "defend", "watch", "duel"]);
var SIEGE_PASS_SPAN_S = 2 * 3600;
var ROYAL_PASS_SPAN_S = 7 * 24 * 3600;
var STAFF_ORDER_FIELDS = Object.freeze({ freeze: "fz", staffline: "sl" });
var _b64url = { encode: b64urlFromBytes, decode: bytesFromB64url };

// app/lib/privateHost.mjs
var PRIVATE_PORT = 7777;
var LAN_FIND_PORT = 7778;
var LAN_HELLO = "DFULAN1 ";
var LAN_ASK = "DFULAN?";
var PLAYERS_MIN = 2;
var PLAYERS_MAX = 10;
var TOKEN_TTL_S = 300;
var BODY_MAX = 2048;
var subtle = globalThis.crypto.subtle;
async function hostKeys(dir) {
  const file = path.join(dir, "identity.json");
  try {
    const kept = JSON.parse(fs.readFileSync(file, "utf8"));
    const privateKey = await subtle.importKey("pkcs8", Buffer.from(kept.pkcs8, "base64"), { name: "Ed25519" }, false, ["sign"]);
    return { privateKey, publicB64: kept.pub };
  } catch {
  }
  const kp = await subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pub = _b64url.encode(new Uint8Array(await subtle.exportKey("raw", kp.publicKey)));
  const pkcs8 = Buffer.from(await subtle.exportKey("pkcs8", kp.privateKey)).toString("base64");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ pub, pkcs8 }), { mode: 384 });
  return { privateKey: kp.privateKey, publicB64: pub };
}
function tokenMinter(privateKey, { now = () => Date.now() } = {}) {
  const lastI = /* @__PURE__ */ new Map();
  return async ({ s, n }) => {
    const nowS = Math.floor(now() / 1e3);
    let i = nowS;
    const last = lastI.get(s);
    if (last !== void 0 && i >= last) i = last - 1;
    if (i < nowS - 60) i = nowS;
    lastI.set(s, i);
    const who = { s, n, k: "guest" };
    if (!claimsValid({ ...who, i, e: i + TOKEN_TTL_S })) return null;
    return mintToken(who, privateKey, { subtle, nowS: i, ttlS: TOKEN_TTL_S });
  };
}
var cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Allow-Private-Network": "true",
  "Cache-Control": "no-store"
};
var send = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json", ...cors });
  res.end(JSON.stringify(body));
};
var addrOf = (sock) => String(sock.remoteAddress ?? "").replace(/^::ffff:/, "");
function headOf(req) {
  let s = `${req.method} ${req.url} HTTP/1.1\r
`;
  for (let i = 0; i < req.rawHeaders.length; i += 2) s += `${req.rawHeaders[i]}: ${req.rawHeaders[i + 1]}\r
`;
  return s + "\r\n";
}
function frontServer({ relayPort, mint, maxPlayers = PLAYERS_MAX, name = "Private server", now = () => Date.now() }) {
  const open = /* @__PURE__ */ new Map();
  const minted = /* @__PURE__ */ new Map();
  const players = () => {
    const t2 = now();
    for (const [a, at] of minted) if (t2 - at > TOKEN_TTL_S * 1e3 && !open.get(a)) minted.delete(a);
    return /* @__PURE__ */ new Set([...open.keys(), ...minted.keys()]);
  };
  const admits = (addr) => {
    const p = players();
    return p.has(addr) || p.size < maxPlayers;
  };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors);
      res.end();
      return;
    }
    if (req.method === "GET" && url.pathname === "/private/info") {
      send(res, 200, { ok: true, name, players: players().size, max: maxPlayers });
      return;
    }
    if (req.method === "POST" && url.pathname === "/private/token") {
      const addr = addrOf(req.socket);
      if (!admits(addr)) {
        send(res, 503, { error: "full" });
        return;
      }
      let body = "";
      req.setEncoding("utf8");
      req.on("data", (c) => {
        body += c;
        if (body.length > BODY_MAX) req.destroy();
      });
      req.on("end", async () => {
        let m = null;
        try {
          m = JSON.parse(body);
        } catch {
        }
        const tok = m && typeof m.s === "string" && typeof m.n === "string" ? await mint({ s: m.s, n: m.n }).catch(() => null) : null;
        if (!tok) {
          send(res, 400, { error: "bad name" });
          return;
        }
        minted.set(addr, now());
        send(res, 200, { tok });
      });
      return;
    }
    send(res, 404, { error: "no such path" });
  });
  server.on("upgrade", (req, sock, head) => {
    const addr = addrOf(sock);
    if (!admits(addr)) {
      sock.end("HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\nContent-Length: 0\r\n\r\n");
      return;
    }
    open.set(addr, (open.get(addr) ?? 0) + 1);
    let left = false;
    const leave = () => {
      if (left) return;
      left = true;
      const n = (open.get(addr) ?? 1) - 1;
      if (n > 0) open.set(addr, n);
      else open.delete(addr);
    };
    const up = net.connect(relayPort, "127.0.0.1", () => {
      up.write(headOf(req));
      if (head?.length) up.write(head);
      sock.pipe(up);
      up.pipe(sock);
    });
    const end = () => {
      leave();
      sock.destroy();
      up.destroy();
    };
    up.on("error", end);
    sock.on("error", end);
    up.on("close", end);
    sock.on("close", end);
  });
  return { server, players };
}
var listen = (server, port, host) => new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(port, host, () => {
    server.off("error", reject);
    resolve(server.address().port);
  });
});
function formatLanAnnouncement({ name = "Daggerfall Ultimate", port = PRIVATE_PORT, players = 0, max = PLAYERS_MAX }) {
  const safeName = String(name || "Daggerfall Ultimate").slice(0, 48);
  const safePort = Number.isInteger(port) && port >= 1 && port <= 65535 ? port : PRIVATE_PORT;
  const safePlayers = Math.max(0, Math.floor(Number(players) || 0));
  const safeMax = Math.max(PLAYERS_MIN, Math.min(PLAYERS_MAX, Math.floor(Number(max) || PLAYERS_MAX)));
  return LAN_HELLO + JSON.stringify({ name: safeName, port: safePort, state: { players: safePlayers, max: safeMax } });
}
function parseLanAnnouncement(text, remoteHost) {
  if (typeof text !== "string" || !text.startsWith(LAN_HELLO)) return null;
  let data = null;
  try {
    data = JSON.parse(text.slice(LAN_HELLO.length));
  } catch {
    return null;
  }
  if (!data || typeof data.name !== "string") return null;
  const host = String(remoteHost ?? "").replace(/^::ffff:/, "").trim();
  if (!host) return null;
  const port = Number(data.port);
  const safePort = Number.isInteger(port) && port >= 1 && port <= 65535 ? port : PRIVATE_PORT;
  const st = data.state && typeof data.state === "object" ? data.state : data;
  const players = Math.max(0, Math.floor(Number(st.players) || 0));
  const max = Math.max(PLAYERS_MIN, Math.min(PLAYERS_MAX, Math.floor(Number(st.max) || PLAYERS_MAX)));
  return { host, port: safePort, name: data.name.slice(0, 48) || host, players, max };
}
function ipv4Targets() {
  const mine = /* @__PURE__ */ new Set();
  const broadcasts = /* @__PURE__ */ new Set(["255.255.255.255"]);
  try {
    for (const list of Object.values(os.networkInterfaces())) {
      for (const n of list ?? []) {
        if (!n || n.family !== "IPv4" || n.internal) continue;
        mine.add(n.address);
        if (n.netmask) {
          const a = n.address.split(".").map(Number);
          const m = n.netmask.split(".").map(Number);
          if (a.length === 4 && m.length === 4 && a.every(Number.isFinite) && m.every(Number.isFinite)) {
            broadcasts.add(a.map((v, i) => v | ~m[i] & 255).join("."));
          }
        }
      }
    }
  } catch {
  }
  return { mine, broadcasts: [...broadcasts] };
}
function startLanAnnouncer({ name, port = PRIVATE_PORT, players = () => 0, max = PLAYERS_MAX, findPort = LAN_FIND_PORT }) {
  let closed = false;
  let timer = null;
  let sock = null;
  const packet = () => Buffer.from(formatLanAnnouncement({ name, port, players: players(), max }), "utf8");
  const shout = () => {
    if (closed || !sock) return;
    const buf = packet();
    for (const dst of ipv4Targets().broadcasts) {
      try {
        sock.send(buf, 0, buf.length, findPort, dst);
      } catch {
      }
    }
  };
  try {
    sock = dgram.createSocket({ type: "udp4", reuseAddr: true });
    sock.on("error", () => {
    });
    sock.on("message", (msg, rinfo) => {
      if (closed || !sock) return;
      if (msg.toString("utf8").startsWith(LAN_ASK)) {
        const buf = packet();
        try {
          sock.send(buf, 0, buf.length, rinfo.port, rinfo.address);
        } catch {
        }
      }
    });
    sock.bind(findPort, () => {
      if (closed || !sock) return;
      try {
        sock.setBroadcast(true);
      } catch {
      }
      shout();
      timer = setInterval(shout, 1500);
      timer.unref?.();
    });
  } catch {
    sock = null;
  }
  return {
    stop: () => {
      closed = true;
      if (timer) clearInterval(timer);
      timer = null;
      try {
        sock?.close();
      } catch {
      }
      sock = null;
    }
  };
}
function isSiteLocalIpv4(addr) {
  const parts = String(addr ?? "").split(".").map(Number);
  if (parts.length !== 4 || !parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) return false;
  if (parts[0] === 10) return true;
  if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  if (parts[0] === 192 && parts[1] === 168) return true;
  return false;
}
function subnetNeighbours(interfaces = os.networkInterfaces(), limit = 1024) {
  const seen = /* @__PURE__ */ new Set();
  const mine = /* @__PURE__ */ new Set();
  const prefixes = [];
  try {
    for (const list of Object.values(interfaces ?? {})) {
      for (const n of list ?? []) {
        if (!n || n.family !== "IPv4" || n.internal || !isSiteLocalIpv4(n.address)) continue;
        mine.add(n.address);
        const p = n.address.split(".");
        const prefix = `${p[0]}.${p[1]}.${p[2]}`;
        if (!seen.has(prefix)) {
          seen.add(prefix);
          prefixes.push(prefix);
        }
      }
    }
  } catch {
  }
  const out = [];
  for (const prefix of prefixes) {
    for (let i = 1; i < 255 && out.length < limit; i++) {
      const ip = `${prefix}.${i}`;
      if (!mine.has(ip)) out.push(ip);
    }
  }
  return out;
}
async function probeHost(host, port = PRIVATE_PORT, ms = 1200) {
  const cleanHost = String(host ?? "").replace(/^::ffff:/, "").trim();
  const safePort = Number.isInteger(port) && port >= 1 && port <= 65535 ? port : PRIVATE_PORT;
  if (!cleanHost) return null;
  const hostPart = cleanHost.includes(":") && !cleanHost.startsWith("[") ? `[${cleanHost}]` : cleanHost;
  try {
    const res = await fetch(`http://${hostPart}:${safePort}/private/info`, { signal: AbortSignal.timeout(ms) });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || typeof data.max !== "number") return null;
    const players = Math.max(0, Math.floor(Number(data.players) || 0));
    const max = Math.max(PLAYERS_MIN, Math.min(PLAYERS_MAX, Math.floor(Number(data.max) || PLAYERS_MAX)));
    const name = typeof data.name === "string" && data.name.trim() ? data.name.trim().slice(0, 48) : cleanHost;
    return { host: cleanHost, port: safePort, name, players, max };
  } catch {
    return null;
  }
}
function startLanFinder({
  onChange = () => {
  },
  findPort = LAN_FIND_PORT,
  sweep = true,
  sweepPort = PRIVATE_PORT,
  sweepTimeoutMs = 450,
  sweepConcurrency = 24
} = {}) {
  const GONE_MS = 8e3;
  const SWEPT_GONE_MS = 25e3;
  const found = /* @__PURE__ */ new Map();
  let closed = false;
  let timer = null;
  let sweepTimer = null;
  let sweeping = false;
  let sock = null;
  let lastKey = "";
  const snapshot = () => {
    const now = Date.now();
    const { mine } = ipv4Targets();
    const out = [];
    for (const [k, entry] of found) {
      const ttl = entry.how === "swept" ? SWEPT_GONE_MS : GONE_MS;
      if (now - entry.at > ttl || mine.has(entry.world.host)) {
        found.delete(k);
        continue;
      }
      out.push(entry.world);
    }
    out.sort((a, b) => a.name.localeCompare(b.name) || a.host.localeCompare(b.host));
    return out;
  };
  const emit = () => {
    const list = snapshot();
    const key = JSON.stringify(list);
    if (key !== lastKey) {
      lastKey = key;
      try {
        onChange(list);
      } catch {
      }
    }
  };
  const record = (w, how) => {
    if (!w || closed) return;
    found.set(`${w.host}:${w.port}`, { world: w, at: Date.now(), how });
    emit();
  };
  const probeAll = () => {
    if (closed || !sock) return;
    const ask = Buffer.from(LAN_ASK, "utf8");
    for (const dst of ipv4Targets().broadcasts) {
      try {
        sock.send(ask, 0, ask.length, findPort, dst);
      } catch {
      }
    }
    emit();
  };
  const runSweep = async () => {
    if (closed || !sweep || sweeping) return;
    const hasSwept = [...found.values()].some((e) => e.how === "swept");
    if (found.size > 0 && !hasSwept) return;
    sweeping = true;
    try {
      const todo = subnetNeighbours();
      let idx = 0;
      const workers = Math.max(1, Math.min(sweepConcurrency, todo.length));
      await Promise.all(Array.from({ length: workers }, async () => {
        while (!closed) {
          const i = idx++;
          if (i >= todo.length) return;
          const card = await probeHost(todo[i], sweepPort, sweepTimeoutMs);
          if (card && !closed) record(card, "swept");
        }
      }));
    } finally {
      sweeping = false;
      if (!closed) emit();
    }
  };
  try {
    sock = dgram.createSocket({ type: "udp4", reuseAddr: true });
    sock.on("error", () => {
    });
    sock.on("message", (msg, rinfo) => {
      if (closed) return;
      const w = parseLanAnnouncement(msg.toString("utf8"), rinfo.address);
      if (w) record(w, "heard");
    });
    sock.bind(findPort, () => {
      if (closed || !sock) return;
      try {
        sock.setBroadcast(true);
      } catch {
      }
      probeAll();
      timer = setInterval(probeAll, 2e3);
      timer.unref?.();
    });
  } catch {
    sock = null;
  }
  if (sweep) {
    sweepTimer = setTimeout(() => {
      if (closed) return;
      void runSweep();
      sweepTimer = setInterval(() => {
        void runSweep();
      }, 1e4);
      sweepTimer.unref?.();
    }, 2500);
    sweepTimer.unref?.();
  }
  return {
    list: snapshot,
    stop: () => {
      closed = true;
      if (timer) clearInterval(timer);
      if (sweepTimer) {
        clearTimeout(sweepTimer);
        clearInterval(sweepTimer);
      }
      timer = null;
      sweepTimer = null;
      found.clear();
      try {
        sock?.close();
      } catch {
      }
      sock = null;
    }
  };
}
async function startHost({ dir, relayScript, Miniflare, compatibilityDate, port = PRIVATE_PORT, maxPlayers = PLAYERS_MAX, name, listenHost = "0.0.0.0" }) {
  const cap = Math.min(PLAYERS_MAX, Math.max(PLAYERS_MIN, Math.floor(Number(maxPlayers)) || PLAYERS_MAX));
  const worldName = String(name || `${os.hostname?.() || "Desktop"} world`).slice(0, 48);
  const { privateKey, publicB64 } = await hostKeys(dir);
  const mf = new Miniflare({
    modules: true,
    script: fs.readFileSync(relayScript, "utf8"),
    // the source, not a path: the runtime refuses a module path outside its working folder
    compatibilityDate,
    durableObjects: { ROOMS: "Room" },
    durableObjectsPersist: path.resolve(dir, "world"),
    bindings: { IDENTITY_PUBLIC_KEY: publicB64, IDENTITY_MAX_TTL_S: String(TOKEN_TTL_S) },
    host: "127.0.0.1",
    port: 0
  });
  let front = null;
  let announcer = null;
  try {
    const relayPort = Number(new URL(String(await mf.ready)).port);
    front = frontServer({ relayPort, mint: tokenMinter(privateKey), maxPlayers: cap, name: worldName });
    const bound = await listen(front.server, port, listenHost);
    announcer = startLanAnnouncer({ name: worldName, port: bound, players: () => front.players().size, max: cap });
    return {
      url: `ws://127.0.0.1:${bound}`,
      port: bound,
      max: cap,
      players: () => front.players().size,
      stop: async () => {
        announcer?.stop();
        front.server.close();
        front.server.closeAllConnections?.();
        await mf.dispose();
      }
    };
  } catch (e) {
    announcer?.stop();
    front?.server.close();
    await mf.dispose().catch(() => {
    });
    throw e;
  }
}
function parseAddress(text) {
  const s = String(text ?? "").trim().replace(/^(?:wss?|https?):\/\//, "").replace(/\/.*$/, "");
  const m = /^\[([0-9a-fA-F:.]+)\](?::(\d{1,5}))?$/.exec(s) ?? /^([A-Za-z0-9.-]+)(?::(\d{1,5}))?$/.exec(s);
  if (!m) return null;
  const port = m[2] ? Number(m[2]) : PRIVATE_PORT;
  return port >= 1 && port <= 65535 ? { host: m[1], port } : null;
}
async function startBridge({ host, port }) {
  const conns = /* @__PURE__ */ new Set();
  const server = net.createServer((sock) => {
    const up = net.connect(port, host);
    conns.add(sock);
    conns.add(up);
    sock.pipe(up);
    up.pipe(sock);
    const end = () => {
      sock.destroy();
      up.destroy();
      conns.delete(sock);
      conns.delete(up);
    };
    up.on("error", end);
    sock.on("error", end);
    up.on("close", end);
    sock.on("close", end);
  });
  const bound = await listen(server, 0, "127.0.0.1");
  return { url: `ws://127.0.0.1:${bound}`, port: bound, stop: async () => {
    server.close();
    for (const c of conns) c.destroy();
  } };
}
async function probe(url, ms = 4e3) {
  try {
    const res = await fetch(url.replace(/^ws/, "http") + "/private/info", { signal: AbortSignal.timeout(ms) });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}
export {
  LAN_ASK,
  LAN_FIND_PORT,
  LAN_HELLO,
  PLAYERS_MAX,
  PLAYERS_MIN,
  PRIVATE_PORT,
  formatLanAnnouncement,
  frontServer,
  hostKeys,
  parseAddress,
  parseLanAnnouncement,
  probe,
  probeHost,
  startBridge,
  startHost,
  startLanAnnouncer,
  startLanFinder,
  subnetNeighbours,
  tokenMinter
};
