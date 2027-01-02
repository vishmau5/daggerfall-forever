// @ts-check
// THE REALM SIMULATION, KEPT (Daggerfall Ultimate): what a seed says is not written down, so a thousand people are a few tens of kilobytes. A record that does
// not read is let go whole, and the world is made again from the map. Pure.
import { traitsOf } from '../politics/courtLaw.js';
import { isPlayer, skillsOf } from './characters.js';
import { index } from './titles.js';

/** @typedef {import('./types.d.ts').RealmState} RealmState */
const TIER = Object.freeze({ k: 'kingdom', d: 'duchy', c: 'county' });
const LAWS = Object.freeze(['partition', 'eldest', 'primogeniture', 'vote']);
const ROLES = Object.freeze(['chancellor', 'marshal', 'steward', 'spymaster', 'courtMage']);
const SECRETS = Object.freeze(['murder_plot', 'daedric_pact', 'illegitimate_heir']);
const ESTATES = Object.freeze(['mages', 'fighters', 'thieves', 'temples']);
const obj = (/** @type {any} */ v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int = Number.isInteger;
const num = (/** @type {any} */ v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const round1 = (/** @type {number} */ n) => Math.round(n * 10) / 10;

export function pack(/** @type {RealmState} */ s) {
  const out = /** @type {any} */ ({
    v: 1,
    seed: s.seed,
    day: s.day,
    day0: s.day0,
    next: s.next,
    c: Object.values(s.chars).map((c) => {
      const x = /** @type {any} */ ({ i: c.id, s: c.seed, b: c.born, r: c.region, g: Math.round(c.gold) });
      if (c.sex !== (c.seed & 1 ? 'f' : 'm')) x.x = c.sex;
      if (c.name) x.n = c.name;
      if (c.dread) x.d = round1(c.dread);
      if (c.house != null) x.h = c.house;
      if (c.houseId) x.hi = c.houseId;
      if (c.stress) x.st = round1(c.stress);
      if (c.infirm) x.in = 1;
      if (c.father) x.f = c.father;
      if (c.mother) x.m = c.mother;
      if (c.spouse) x.w = c.spouse;
      if (c.kept) x.k = 1;
      if (c.died) x.e = [c.died.day, c.died.cause, c.died.by ?? 0];
      return x;
    }),
    t: Object.values(s.titles).map((t) => [
      t.id, t.region, t.place, t.holder, t.deJure, t.liege,
      Math.round(t.contract.tax * 100), Math.round(t.contract.levy * 100),
      t.law, t.claims.map((c) => [c.by, c.kind, c.since]),
      ...(/** @type {any} */ (t.contract)?.clauses ? [/** @type {any} */ (t.contract).clauses] : []),
    ]),
    o: Object.entries(s.opinions).map(([k, l]) => [k, l.map((m) => [m.why, round1(m.value), m.since, m.until ?? 0])]),
    h: s.hooks,
    q: s.schemes.map((x) => ({ ...x, progress: round1(x.progress) })),
    f: s.factions,
    w: s.wars.map((w) => ({
      ...w,
      ...(w.score != null ? { score: round1(w.score) } : {}),
      ...(w.exhaustionA != null ? { exhaustionA: round1(w.exhaustionA) } : {}),
      ...(w.exhaustionB != null ? { exhaustionB: round1(w.exhaustionB) } : {}),
    })),
    u: s.risings ?? [],
  });
  if (s.truces && Object.keys(s.truces).length) out.z = s.truces;
  if (s.houses && Object.keys(s.houses).length) {
    out.hs = Object.values(s.houses).map((h) => [h.id, h.name, h.founder ?? 0, h.region, Math.round(h.prestige), h.founded]);
  }
  if (s.councils && Object.keys(s.councils).length) out.cn = s.councils;
  if (s.secrets && s.secrets.length) out.sc = s.secrets;
  if (s.alliances && s.alliances.length) out.al = s.alliances;
  if (s.estates && Object.keys(s.estates).length) {
    out.es = Object.entries(s.estates).map(([r, e]) => [
      Number(r),
      ESTATES.map((k) => [Math.round(e[k].loyalty), Math.round(e[k].influence)]),
    ]);
  }
  if (s.trade && (s.trade.routes.length || s.trade.embargoes.length)) out.tr = s.trade;
  if (s.ae && Object.keys(s.ae).length) {
    const ae = Object.fromEntries(Object.entries(s.ae).filter(([, v]) => v > 0.05).map(([k, v]) => [k, round1(v)]));
    if (Object.keys(ae).length) out.ae = ae;
  }
  if (s.coalitions && s.coalitions.length) out.co = s.coalitions;
  if (s.control && Object.keys(s.control).length) {
    out.ct = Object.fromEntries(Object.entries(s.control).map(([k, v]) => [k, Math.round(v)]));
  }
  if (s.numidium) out.nm = s.numidium;
  if (s.pendingDilemmas && s.pendingDilemmas.length) out.dl = s.pendingDilemmas;
  if (s.dilemmaCooldown != null) out.dc = s.dilemmaCooldown;
  if (s.armies && s.armies.length) out.ar = s.armies;
  if (s.sieges && s.sieges.length) out.sg = s.sieges;
  if (s.prisoners && s.prisoners.length) out.pr = s.prisoners;
  if (s.victory) out.vc = s.victory;
  if (s.rules) out.rl = s.rules;
  if (s.chronicle && s.chronicle.length) out.ch = s.chronicle;
  if (s.holdings && Object.keys(s.holdings).length) out.hl = s.holdings;
  if (s.innovations && Object.keys(s.innovations).length) out.iv = s.innovations;
  if (s.artifacts && s.artifacts.length) out.af = s.artifacts;
  if (s.artifactSchemes && s.artifactSchemes.length) out.as = s.artifactSchemes;
  if (s.lifestyles && Object.keys(s.lifestyles).length) out.lf = s.lifestyles;
  if (s.crownAuthority && Object.keys(s.crownAuthority).length) out.ca = s.crownAuthority;
  if (s.tyranny && Object.keys(s.tyranny).length) out.ty = s.tyranny;
  if (s.maa && Object.keys(s.maa).length) out.ma = s.maa;
  if (s.knights && Object.keys(s.knights).length) out.kn = s.knights;
  if (s.pendingDuel) out.pd = s.pendingDuel;
  if (s.activities && s.activities.length) out.ac = s.activities;
  if (s.dynastyLegacies && Object.keys(s.dynastyLegacies).length) out.dg = s.dynastyLegacies;
  if (s.outlaws && Object.keys(s.outlaws).length) out.ol = s.outlaws;
  if (/** @type {any} */ (s).dilemmaFollowUps?.length) out.df = /** @type {any} */ (s).dilemmaFollowUps;
  return out;
}

/** @returns {RealmState|null} */
export function unpack(/** @type {any} */ v) {
  if (!obj(v) || v.v !== 1 || !int(v.seed) || !int(v.day) || !int(v.next) || !Array.isArray(v.c) || !Array.isArray(v.t) || v.c.length > 6000) return null;
  const s = /** @type {RealmState} */ ({
    v: 1,
    seed: v.seed,
    day: v.day,
    day0: int(v.day0) ? v.day0 : v.day,
    next: v.next,
    chars: {},
    titles: {},
    opinions: {},
    hooks: [],
    schemes: [],
    factions: [],
    wars: [],
  });
  for (const x of v.c) {
    if (!obj(x) || typeof x.i !== 'string' || !int(x.s) || !int(x.b)) return null;
    const traits = traitsOf(x.s);
    const c = /** @type {any} */ ({
      id: x.i,
      seed: x.s,
      sex: x.x === 'm' || x.x === 'f' ? x.x : x.s & 1 ? 'f' : 'm',
      born: x.b,
      traits,
      skills: skillsOf(x.s, traits),
      dread: Number(x.d) || 0,
      gold: Number(x.g) || 0,
      region: int(x.r) ? x.r : -1,
    });
    if (typeof x.n === 'string') c.name = x.n.slice(0, 80);
    if (int(x.h)) c.house = x.h;
    if (typeof x.hi === 'string') c.houseId = x.hi.slice(0, 24);
    if (Number.isFinite(x.st) && Number(x.st) > 0) c.stress = Math.max(0, Math.min(300, Number(x.st)));
    if (x.in) c.infirm = true;
    if (x.k) c.kept = true;
    if (Array.isArray(x.e)) c.died = { day: Number(x.e[0]) || 0, cause: String(x.e[1]).slice(0, 20), ...(x.e[2] ? { by: String(x.e[2]) } : {}) };
    for (const [a, b] of /** @type {const} */ ([['f', 'father'], ['m', 'mother'], ['w', 'spouse']])) if (typeof x[a] === 'string') c[b] = x[a];
    s.chars[c.id] = c;
  }
  const known = (/** @type {any} */ id) => typeof id === 'string' && (isPlayer(id) || !!s.chars[id]);
  for (const c of Object.values(s.chars)) for (const k of /** @type {const} */ (['father', 'mother', 'spouse'])) if (c[k] && !s.chars[/** @type {string} */ (c[k])]) delete c[k];
  for (const t of v.t) {
    if (!Array.isArray(t) || typeof t[0] !== 'string' || !(t[0][0] in TIER) || !int(t[1])) return null;
    s.titles[t[0]] = /** @type {any} */ ({
      id: t[0],
      tier: /** @type {any} */ (TIER)[t[0][0]],
      region: t[1],
      place: t[2] ?? null,
      holder: known(t[3]) ? t[3] : null,
      deJure: t[4] ?? null,
      liege: t[5] ?? null,
      contract: {
        tax: (Number(t[6]) || 0) / 100,
        levy: (Number(t[7]) || 0) / 100,
        ...(obj(t[10]) ? { clauses: t[10] } : {}),
      },
      law: LAWS.includes(t[8]) ? t[8] : 'eldest',
      claims: (Array.isArray(t[9]) ? t[9] : []).filter((/** @type {any} */ c) => known(c?.[0])).map((/** @type {any} */ c) => ({ by: c[0], kind: c[1], since: Number(c[2]) || 0 })),
    });
  }
  for (const t of Object.values(s.titles)) { if (t.liege && !s.titles[t.liege]) t.liege = null; if (t.deJure && !s.titles[t.deJure]) t.deJure = null; }
  for (const [k, l] of Array.isArray(v.o) ? v.o : []) {
    const [a, b] = String(k).split('>');
    if (s.chars[a] && known(b) && Array.isArray(l)) {
      s.opinions[k] = l.filter(Array.isArray).slice(0, 8).map((m) => ({ why: String(m[0]).slice(0, 40), value: Number(m[1]) || 0, since: Number(m[2]) || 0, ...(m[3] ? { until: Number(m[3]) } : {}) }));
    }
  }
  const arr = (/** @type {any} */ x) => (Array.isArray(x) ? x.filter(obj) : []);
  s.hooks = arr(v.h).filter((h) => known(h.on) && known(h.by));
  s.schemes = arr(v.q).filter((x) => s.chars[x.by] && s.chars[x.on] && ['sway', 'hook', 'claim', 'murder'].includes(x.kind));
  s.factions = arr(v.f).filter((f) => s.chars[f.against] && s.titles[f.title] && Array.isArray(f.members));
  s.wars = arr(v.w).filter((w) => s.titles[w.a] && s.titles[w.b]);
  const u = arr(v.u).filter((r) => s.chars[r.liege] && s.chars[r.lead] && s.titles[r.title] && Array.isArray(r.members));
  if (u.length) s.risings = u;
  if (obj(v.z)) s.truces = Object.fromEntries(Object.entries(v.z).filter(([, d]) => int(d)));

  // Phase 2 optional fields
  if (Array.isArray(v.hs)) {
    const houses = /** @type {Record<string, any>} */ ({});
    for (const row of v.hs) {
      if (!Array.isArray(row) || typeof row[0] !== 'string' || typeof row[1] !== 'string') continue;
      houses[row[0]] = {
        id: row[0],
        name: row[1].slice(0, 60),
        founder: typeof row[2] === 'string' && s.chars[row[2]] ? row[2] : null,
        region: int(row[3]) ? row[3] : -1,
        prestige: num(row[4], 0),
        founded: int(row[5]) ? row[5] : s.day0,
      };
    }
    if (Object.keys(houses).length) s.houses = houses;
  }
  if (obj(v.cn)) {
    const councils = /** @type {Record<string, any>} */ ({});
    for (const [lid, cn] of Object.entries(v.cn)) {
      if (!known(lid) || !obj(cn)) continue;
      const clean = /** @type {Record<string, string>} */ ({});
      for (const r of ROLES) if (typeof cn[r] === 'string' && known(cn[r])) clean[r] = cn[r];
      if (Object.keys(clean).length) councils[lid] = clean;
    }
    if (Object.keys(councils).length) s.councils = councils;
  }
  const sc = arr(v.sc).filter((x) => SECRETS.includes(x.kind) && s.chars[x.owner] && Array.isArray(x.knownBy));
  if (sc.length) s.secrets = sc.map((x) => ({ ...x, knownBy: x.knownBy.filter(known) }));
  const al = arr(v.al).filter((x) => known(x.a) && known(x.b) && Array.isArray(x.via) && x.via.length === 2);
  if (al.length) s.alliances = al;

  // Phase 3 optional fields
  if (Array.isArray(v.es)) {
    const estates = /** @type {Record<number, any>} */ ({});
    for (const row of v.es) {
      if (!Array.isArray(row) || !int(row[0]) || !Array.isArray(row[1]) || row[1].length !== ESTATES.length) continue;
      const reg = /** @type {Record<string, any>} */ ({});
      ESTATES.forEach((k, i) => {
        const pair = row[1][i];
        reg[k] = { loyalty: Math.max(0, Math.min(100, num(pair?.[0], 50))), influence: Math.max(0, Math.min(100, num(pair?.[1], 50))) };
      });
      estates[row[0]] = reg;
    }
    if (Object.keys(estates).length) s.estates = estates;
  }
  if (obj(v.tr)) {
    const routes = arr(v.tr.routes).filter((r) => typeof r.id === 'string' && int(r.from) && int(r.to));
    const embargoes = arr(v.tr.embargoes).filter((e) => int(e.by) && int(e.target));
    if (routes.length || embargoes.length) s.trade = { routes, embargoes };
  }
  if (obj(v.ae)) {
    const ae = /** @type {Record<string, number>} */ ({});
    for (const [k, val] of Object.entries(v.ae)) if (known(k) && Number.isFinite(Number(val)) && Number(val) > 0) ae[k] = Number(val);
    if (Object.keys(ae).length) s.ae = ae;
  }
  const co = arr(v.co).filter((x) => known(x.target) && Array.isArray(x.members));
  if (co.length) s.coalitions = co.map((x) => ({ ...x, members: x.members.filter(known) })).filter((x) => x.members.length);
  if (obj(v.ct)) {
    const ct = /** @type {Record<number, number>} */ ({});
    for (const [k, val] of Object.entries(v.ct)) {
      const r = Number(k);
      if (int(r) && Number.isFinite(Number(val))) ct[r] = Math.max(0, Math.min(100, Number(val)));
    }
    if (Object.keys(ct).length) s.control = ct;
  }
  if (obj(v.nm) && typeof v.nm.phase === 'string') {
    s.numidium = {
      phase: v.nm.phase,
      ...(int(v.nm.startDay) ? { startDay: v.nm.startDay } : {}),
      totemHolder: int(v.nm.totemHolder) ? v.nm.totemHolder : null,
      mantellaHolder: int(v.nm.mantellaHolder) ? v.nm.mantellaHolder : null,
      progress: obj(v.nm.progress) ? Object.fromEntries(Object.entries(v.nm.progress).map(([k, val]) => [Number(k), num(val, 0)])) : {},
      ...(v.nm.winner !== undefined ? { winner: int(v.nm.winner) ? v.nm.winner : null } : {}),
      tension: Math.max(0, Math.min(100, num(v.nm.tension, 0))),
    };
  }
  const dl = arr(v.dl).filter((x) => int(x.id) && typeof x.kind === 'string' && int(x.region) && Array.isArray(x.options) && x.options.length);
  if (dl.length) s.pendingDilemmas = dl;
  if (int(v.dc)) s.dilemmaCooldown = v.dc;
  const ar = arr(v.ar).filter((x) => int(x.id) && known(x.owner) && int(x.region) && num(x.men, 0) > 0);
  if (ar.length) s.armies = ar;
  const sg = arr(v.sg).filter((x) => int(x.id) && int(x.armyId) && int(x.region));
  if (sg.length) s.sieges = sg;
  const pr = arr(v.pr).filter((x) => (s.chars[x.charId] || x.isKnight) && known(x.captorId));
  if (pr.length) s.prisoners = pr;
  if (obj(v.vc) && typeof v.vc.kind === 'string') s.victory = v.vc;
  if (obj(v.rl)) s.rules = v.rl;
  const ch = arr(v.ch).filter((x) => int(x.year) && int(x.day) && obj(x.rulers));
  if (ch.length) s.chronicle = ch.slice(-50);
  if (obj(v.hl)) s.holdings = v.hl;
  if (obj(v.iv)) s.innovations = v.iv;
  const af = arr(v.af).filter((x) => typeof x.id === 'string' && known(x.ownerId));
  if (af.length) s.artifacts = af;
  const as = arr(v.as).filter((x) => int(x.id) && known(x.thiefId) && known(x.targetId));
  if (as.length) s.artifactSchemes = as;
  if (obj(v.lf)) s.lifestyles = v.lf;
  if (obj(v.ca)) s.crownAuthority = v.ca;
  if (obj(v.ty)) s.tyranny = v.ty;
  if (obj(v.ma)) s.maa = v.ma;
  if (obj(v.kn)) s.knights = v.kn;
  if (obj(v.pd)) s.pendingDuel = v.pd;
  if (Array.isArray(v.ac)) s.activities = arr(v.ac);
  if (obj(v.dg)) s.dynastyLegacies = v.dg;
  if (obj(v.ol)) s.outlaws = v.ol;
  if (Array.isArray(v.df)) /** @type {any} */ (s).dilemmaFollowUps = arr(v.df);
  return index(s);
}
