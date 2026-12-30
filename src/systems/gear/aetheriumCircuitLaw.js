// @ts-check
// Daggerfall Ultimate - AETHERIUM CIRCUITS & DWEMER TONAL ENGINEERING (Pure Simulation Law)
// Zero DOM, zero WebGL, zero scene dependencies. Evaluates power cores, switches, sensors,
// logic gates (AND, OR, NOT, XOR, NAND, RS LATCH, DELAY), conduits, wireless Tonal Resonators,
// powered Dwemer traps, and circuit-gated classic traps.

/** Shared procedural sprite archive with `placeGear.js` (`GEAR_TRAP_ARCHIVE`). */
export const CIRCUIT_ARCHIVE = 38995;

/** Procedural sprite record indices on `GEAR_TRAP_ARCHIVE` (50..79, free of traps 0..4 and farm 10..34). */
export const CIRCUIT_ART = Object.freeze({
  coreOff: 50,
  coreOn: 51,
  leverOpen: 52,
  leverClosed: 53,
  plateOff: 54,
  plateOn: 55,
  clockOff: 56,
  clockOn: 57,
  sensorOff: 58,
  sensorOn: 59,
  gateOff: 60,
  gateOn: 61,
  conduitOff: 62,
  conduitOn: 63,
  resonatorOff: 64,
  resonatorOn: 65,
  arcOff: 66,
  arcOn: 67,
  steamOff: 68,
  steamOn: 69,
  snareOff: 70,
  snareOn: 71,
  beaconOff: 72,
  beaconOn: 73,
  wrenchIcon: 74,
  forkIcon: 75,
  probeIcon: 76,
});

export const CIRCUIT_MAX_SPAN = 18;
export const CIRCUIT_WIRES_MAX = 240;
export const RESONATOR_REACH = 64;
export const RESONATOR_CHANNELS = 8;
export const CIRCUIT_MAX_PASSES = 8;

export const GATE_MODES = Object.freeze(['and', 'or', 'not', 'xor', 'nand', 'latch', 'delay']);
export const CLOCK_PERIODS_MS = Object.freeze([2000, 4000, 8000]);
export const DELAY_MS_STEPS = Object.freeze([1000, 2000, 4000]);

/**
 * Placeable Aetherium Circuit, Dwemer Tonal, Logic Gate, Powered Trap, and Tool definitions.
 * Template indices 5960..5980 (audited collision-free against `placeGear.js` 5880..5918, `fruitLaw.js` 5920..5925, and all mods).
 */
export const CIRCUIT_PIECES = Object.freeze([
  // ── Power & Input Sources ──────────────────────────────────────────────────────────────────
  { t: 5960, kind: 'circuit', role: 'source', ctype: 'aetherium_core', name: 'Aetherium Power Core', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.coreOn, price: 140, w: 4, defaultClosed: true },
  { t: 5961, kind: 'circuit', role: 'source', ctype: 'tonal_lever', name: 'Dwemer Tonal Switch', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.leverOpen, price: 45, w: 2, defaultClosed: false },
  { t: 5962, kind: 'circuit', role: 'sensor', ctype: 'pressure_plate', name: 'Dwemer Pressure Plate', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.plateOff, price: 55, w: 3 },
  { t: 5963, kind: 'circuit', role: 'source', ctype: 'tonal_clock', name: 'Tonal Oscillator', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.clockOff, price: 75, w: 2.5, periodMs: 4000 },
  { t: 5964, kind: 'circuit', role: 'sensor', ctype: 'tripwire_sensor', name: 'Tonal Proximity Sensor', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.sensorOff, price: 85, w: 2 },
  // ── Logic Gates (Open & Close Circuits) ────────────────────────────────────────────────────
  { t: 5965, kind: 'circuit', role: 'gate', ctype: 'gate_and', gate: 'and', name: 'Tonal Gate: AND', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOff, price: 65, w: 2 },
  { t: 5966, kind: 'circuit', role: 'gate', ctype: 'gate_or', gate: 'or', name: 'Tonal Gate: OR', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOff, price: 65, w: 2 },
  { t: 5967, kind: 'circuit', role: 'gate', ctype: 'gate_not', gate: 'not', name: 'Tonal Inverter: NOT', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOn, price: 65, w: 2 },
  { t: 5968, kind: 'circuit', role: 'gate', ctype: 'gate_xor', gate: 'xor', name: 'Tonal Gate: XOR', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOff, price: 75, w: 2 },
  { t: 5969, kind: 'circuit', role: 'gate', ctype: 'gate_nand', gate: 'nand', name: 'Tonal Gate: NAND', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOn, price: 75, w: 2 },
  { t: 5970, kind: 'circuit', role: 'gate', ctype: 'gate_latch', gate: 'latch', name: 'Tonal RS Latch', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOff, price: 90, w: 2.5 },
  { t: 5971, kind: 'circuit', role: 'gate', ctype: 'gate_delay', gate: 'delay', name: 'Tonal Delay Relay', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.gateOff, price: 80, w: 2.5, delayMs: 2000 },
  // ── Conduits & Wireless Tonal Resonance ────────────────────────────────────────────────────
  { t: 5972, kind: 'circuit', role: 'relay', ctype: 'aetherium_conduit', name: 'Aetherium Conduit', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.conduitOff, price: 35, w: 1.5 },
  { t: 5973, kind: 'circuit', role: 'resonator', ctype: 'tonal_resonator', name: 'Dwemer Tonal Resonator', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.resonatorOff, price: 110, w: 3, channel: 1 },
  // ── Powered Dwemer Tonal Traps & Actuators ─────────────────────────────────────────────────
  { t: 5974, kind: 'circuit', role: 'actuator', ctype: 'tonal_arc_trap', name: 'Dwemer Shock Arc', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.arcOff, price: 150, w: 6 },
  { t: 5975, kind: 'circuit', role: 'actuator', ctype: 'steam_flame_trap', name: 'Dwemer Steam Vent', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.steamOff, price: 135, w: 6 },
  { t: 5976, kind: 'circuit', role: 'actuator', ctype: 'tonal_snare', name: 'Tonal Stasis Coil', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.snareOff, price: 145, w: 5 },
  { t: 5977, kind: 'circuit', role: 'actuator', ctype: 'tonal_beacon', name: 'Aetherium Tonal Beacon', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.beaconOff, price: 70, w: 3 },
  // ── Engineering Tools ──────────────────────────────────────────────────────────────────────
  { t: 5978, kind: 'ctool', tool: 'wrench', name: 'Dwemer Tonal Wrench', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.wrenchIcon, price: 45, w: 1.5 },
  { t: 5979, kind: 'ctool', tool: 'fork', name: 'Dwemer Tuning Fork', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.forkIcon, price: 40, w: 0.8 },
  { t: 5980, kind: 'ctool', tool: 'probe', name: 'Aetherium Circuit Probe', a: CIRCUIT_ARCHIVE, r: CIRCUIT_ART.probeIcon, price: 50, w: 1.0 },
].map(Object.freeze));

const BY_TEMPLATE = new Map(CIRCUIT_PIECES.map((p) => [p.t, p]));

/** Combat & sensor rules for Dwemer Tonal devices. */
export const CIRCUIT_DEVICE_LAW = Object.freeze({
  pressure_plate: Object.freeze({ sensorRadius: 1.8, holdMs: 600 }),
  tripwire_sensor: Object.freeze({ sensorRadius: 4.5, holdMs: 1000 }),
  tonal_arc_trap: Object.freeze({ r: 3.5, dmg: [14, 28], hold: 0.8, cool: 2200, sfx: 28 }),
  steam_flame_trap: Object.freeze({ r: 2.8, dmg: [12, 24], hold: 0, cool: 2000, sfx: 28 }),
  tonal_snare: Object.freeze({ r: 3.2, dmg: [4, 9], hold: 4.5, cool: 3500, sfx: 28 }),
  tonal_beacon: Object.freeze({ r: 0, cool: 8000, sfx: 28 }),
});

/** @param {number} t */
export const circuitPieceByTemplate = (t) => BY_TEMPLATE.get(t) ?? null;

/** @param {any} piece */
export const isCircuitPiece = (piece) => piece?.kind === 'circuit' || piece?.kind === 'ctool';

/**
 * Create the initial persistent circuit record stored on `entry.circuit`.
 * @param {any} piece
 */
export function createCircuitNodeState(piece) {
  if (!piece || piece.kind !== 'circuit') return null;
  return {
    role: piece.role,
    ctype: piece.ctype,
    closed: Boolean(piece.defaultClosed),
    gate: piece.gate ?? null,
    channel: Number.isInteger(piece.channel) ? piece.channel : 1,
    periodMs: Number.isFinite(piece.periodMs) ? piece.periodMs : 4000,
    delayMs: Number.isFinite(piece.delayMs) ? piece.delayMs : 2000,
    powered: false,
    latched: false,
    sensedUntil: 0,
    pendingVal: null,
    pendingAt: 0,
  };
}

/**
 * Sanitize a restored `entry.circuit` record from save data.
 * @param {any} raw
 * @param {any} [piece]
 */
export function cleanCircuitNodeState(raw, piece = null) {
  const base = piece ? createCircuitNodeState(piece) : null;
  if (!raw && !base) return null;
  const src = raw && typeof raw === 'object' ? raw : {};
  const role = typeof src.role === 'string' ? src.role : (base?.role ?? 'relay');
  const ctype = typeof src.ctype === 'string' ? src.ctype : (base?.ctype ?? 'aetherium_conduit');
  const gate = GATE_MODES.includes(src.gate) ? src.gate : (base?.gate ?? null);
  const chRaw = Number(src.channel);
  const channel = Number.isInteger(chRaw) && chRaw >= 1 && chRaw <= RESONATOR_CHANNELS ? chRaw : (base?.channel ?? 1);
  const periodRaw = Number(src.periodMs);
  const periodMs = CLOCK_PERIODS_MS.includes(periodRaw) ? periodRaw : (base?.periodMs ?? 4000);
  const delayRaw = Number(src.delayMs);
  const delayMs = DELAY_MS_STEPS.includes(delayRaw) ? delayRaw : (base?.delayMs ?? 2000);
  return {
    role,
    ctype,
    closed: typeof src.closed === 'boolean' ? src.closed : (base?.closed ?? false),
    gate,
    channel,
    periodMs,
    delayMs,
    powered: false,
    latched: Boolean(src.latched),
    sensedUntil: 0,
    pendingVal: null,
    pendingAt: 0,
  };
}

/** @param {any} entry */
export function isCircuitEmitter(entry) {
  const r = entry?.circuit?.role;
  return r === 'source' || r === 'sensor' || r === 'gate' || r === 'relay' || r === 'resonator';
}

/** @param {any} entry */
export function isCircuitReceiver(entry) {
  if (entry?.trap) return true;
  const r = entry?.circuit?.role;
  return r === 'gate' || r === 'relay' || r === 'resonator' || r === 'actuator';
}

/** @param {any} entry */
export function isCircuitInteractive(entry) {
  return Boolean(entry?.circuit || entry?.trap);
}

/**
 * Euclidean distance in metres between two placed entries (native coordinates).
 * @param {any} a
 * @param {any} b
 */
export function nodeDistance(a, b) {
  const an = a?.n;
  const bn = b?.n;
  if (!an || !bn || an.length < 3 || bn.length < 3) return Infinity;
  return Math.hypot(an[0] - bn[0], an[1] - bn[1], an[2] - bn[2]);
}

/**
 * Check whether two placed entries can be connected with an Aetherium wire.
 * @param {any} fromEntry
 * @param {any} toEntry
 * @param {Array<{from: string, to: string, pin?: string}>} wires
 * @param {'a'|'b'} [pin='a']
 */
export function canWireNodes(fromEntry, toEntry, wires = [], pin = 'a') {
  if (!fromEntry || !toEntry) return { ok: false, reason: 'missing' };
  if (fromEntry.id === toEntry.id) return { ok: false, reason: 'self' };
  if (!isCircuitEmitter(fromEntry)) return { ok: false, reason: 'not_emitter' };
  if (!isCircuitReceiver(toEntry)) return { ok: false, reason: 'not_receiver' };
  const dist = nodeDistance(fromEntry, toEntry);
  if (!Number.isFinite(dist) || dist > CIRCUIT_MAX_SPAN) return { ok: false, reason: 'too_far', dist };
  if (wires.length >= CIRCUIT_WIRES_MAX) return { ok: false, reason: 'limit' };
  const normPin = pin === 'b' ? 'b' : 'a';
  const dup = wires.some((w) => w.from === fromEntry.id && w.to === toEntry.id && (w.pin ?? 'a') === normPin);
  if (dup) return { ok: false, reason: 'duplicate' };
  return { ok: true, dist };
}

/**
 * Connect two entries with an Aetherium conduit wire.
 * @param {Array<{from: string, to: string, pin: 'a'|'b'}>} wires
 * @param {any} fromEntry
 * @param {any} toEntry
 * @param {'a'|'b'} [pin='a']
 */
export function addCircuitWire(wires, fromEntry, toEntry, pin = 'a') {
  const check = canWireNodes(fromEntry, toEntry, wires, pin);
  if (!check.ok) return check;
  const normPin = pin === 'b' ? 'b' : 'a';
  wires.push({ from: fromEntry.id, to: toEntry.id, pin: normPin });
  return { ok: true, dist: check.dist, pin: normPin };
}

/**
 * Remove a specific wire (either direction) or all wires touching a node.
 * @param {Array<{from: string, to: string, pin?: string}>} wires
 * @param {string} fromId
 * @param {string} [toId]
 */
export function disconnectCircuitWires(wires, fromId, toId) {
  let removed = 0;
  for (let i = wires.length - 1; i >= 0; i--) {
    const w = wires[i];
    const match = toId
      ? (w.from === fromId && w.to === toId) || (w.from === toId && w.to === fromId)
      : (w.from === fromId || w.to === fromId);
    if (match) {
      wires.splice(i, 1);
      removed++;
    }
  }
  return removed;
}

/**
 * Sanitize saved wire list against valid placed entry IDs.
 * @param {any} rawWires
 * @param {Set<string>} validIds
 */
export function cleanCircuitWires(rawWires, validIds) {
  if (!Array.isArray(rawWires)) return [];
  const out = [];
  const seen = new Set();
  for (const w of rawWires) {
    if (!w || typeof w.from !== 'string' || typeof w.to !== 'string') continue;
    if (w.from === w.to) continue;
    if (validIds && (!validIds.has(w.from) || !validIds.has(w.to))) continue;
    const pin = w.pin === 'b' ? 'b' : 'a';
    const key = `${w.from}->${w.to}:${pin}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ from: w.from, to: w.to, pin });
    if (out.length >= CIRCUIT_WIRES_MAX) break;
  }
  return out;
}

/**
 * Toggle a Tonal Switch, Aetherium Power Core, or RS Latch open/closed.
 * @param {any} entry
 */
export function toggleCircuitNode(entry) {
  const c = entry?.circuit;
  if (!c) return { changed: false, state: 'none' };
  if (c.ctype === 'tonal_lever' || c.ctype === 'aetherium_core') {
    c.closed = !c.closed;
    return { changed: true, state: c.closed ? 'closed' : 'open' };
  }
  if (c.role === 'gate' && c.gate === 'latch') {
    c.latched = !c.latched;
    return { changed: true, state: c.latched ? 'closed' : 'open' };
  }
  return { changed: false, state: c.powered ? 'closed' : 'open' };
}

/**
 * Tune a logic gate, Tonal Resonator, Oscillator, or Delay Relay with the Dwemer Tuning Fork.
 * @param {any} entry
 */
export function tuneCircuitNode(entry) {
  const c = entry?.circuit;
  if (!c) return { changed: false, label: '' };
  if (c.role === 'gate') {
    const idx = GATE_MODES.indexOf(c.gate);
    const next = GATE_MODES[(idx + 1 + GATE_MODES.length) % GATE_MODES.length];
    c.gate = next;
    c.latched = false;
    c.pendingVal = null;
    c.pendingAt = 0;
    return { changed: true, field: 'gate', value: next, label: next.toUpperCase() };
  }
  if (c.role === 'resonator') {
    const next = (c.channel % RESONATOR_CHANNELS) + 1;
    c.channel = next;
    return { changed: true, field: 'channel', value: next, label: `Ch.${next}` };
  }
  if (c.ctype === 'tonal_clock') {
    const idx = CLOCK_PERIODS_MS.indexOf(c.periodMs);
    const next = CLOCK_PERIODS_MS[(idx + 1 + CLOCK_PERIODS_MS.length) % CLOCK_PERIODS_MS.length];
    c.periodMs = next;
    return { changed: true, field: 'periodMs', value: next, label: `${Math.round(next / 1000)}s` };
  }
  if (c.ctype === 'tonal_lever' || c.ctype === 'aetherium_core') {
    const res = toggleCircuitNode(entry);
    return { changed: res.changed, field: 'closed', value: c.closed, label: res.state };
  }
  return { changed: false, label: '' };
}

/**
 * Cycle Delay duration specifically when tuning a Delay gate (optional helper).
 * @param {any} entry
 */
export function cycleDelayDuration(entry) {
  const c = entry?.circuit;
  if (!c || c.gate !== 'delay') return { changed: false, value: 0 };
  const idx = DELAY_MS_STEPS.indexOf(c.delayMs);
  const next = DELAY_MS_STEPS[(idx + 1 + DELAY_MS_STEPS.length) % DELAY_MS_STEPS.length];
  c.delayMs = next;
  return { changed: true, value: next };
}

/**
 * Compute sprite record index on `CIRCUIT_ARCHIVE` reflecting energized / open / closed state.
 * @param {any} entry
 */
export function circuitArtForEntry(entry) {
  const c = entry?.circuit;
  if (!c) return entry?.r ?? 0;
  const on = Boolean(c.powered);
  if (c.ctype === 'aetherium_core') return on ? CIRCUIT_ART.coreOn : CIRCUIT_ART.coreOff;
  if (c.ctype === 'tonal_lever') return c.closed ? CIRCUIT_ART.leverClosed : CIRCUIT_ART.leverOpen;
  if (c.ctype === 'pressure_plate') return on ? CIRCUIT_ART.plateOn : CIRCUIT_ART.plateOff;
  if (c.ctype === 'tonal_clock') return on ? CIRCUIT_ART.clockOn : CIRCUIT_ART.clockOff;
  if (c.ctype === 'tripwire_sensor') return on ? CIRCUIT_ART.sensorOn : CIRCUIT_ART.sensorOff;
  if (c.role === 'gate') return on ? CIRCUIT_ART.gateOn : CIRCUIT_ART.gateOff;
  if (c.role === 'relay') return on ? CIRCUIT_ART.conduitOn : CIRCUIT_ART.conduitOff;
  if (c.role === 'resonator') return on ? CIRCUIT_ART.resonatorOn : CIRCUIT_ART.resonatorOff;
  if (c.ctype === 'tonal_arc_trap') return on ? CIRCUIT_ART.arcOn : CIRCUIT_ART.arcOff;
  if (c.ctype === 'steam_flame_trap') return on ? CIRCUIT_ART.steamOn : CIRCUIT_ART.steamOff;
  if (c.ctype === 'tonal_snare') return on ? CIRCUIT_ART.snareOn : CIRCUIT_ART.snareOff;
  if (c.ctype === 'tonal_beacon') return on ? CIRCUIT_ART.beaconOn : CIRCUIT_ART.beaconOff;
  return entry?.r ?? CIRCUIT_ART.conduitOff;
}

/**
 * Dynamic light specification for energized circuit nodes (consumed by `gearLights`).
 * Returns null when unpowered so open circuits stay dark.
 * @param {any} entry
 */
export function circuitLightForEntry(entry) {
  const c = entry?.circuit;
  if (!c || !c.powered) return null;
  if (c.ctype === 'tonal_beacon') return { range: 14, color: [0.35, 0.88, 1.0] };
  if (c.ctype === 'aetherium_core') return { range: 9, color: [0.30, 0.82, 1.0] };
  if (c.ctype === 'tonal_arc_trap' || c.ctype === 'tonal_snare') return { range: 7, color: [0.42, 0.86, 1.0] };
  if (c.ctype === 'steam_flame_trap') return { range: 8, color: [1.0, 0.64, 0.24] };
  if (c.role === 'resonator') return { range: 6, color: [0.95, 0.80, 0.32] };
  if (c.role === 'relay' || c.role === 'gate') return { range: 4.5, color: [0.32, 0.78, 0.98] };
  return null;
}

/**
 * Purely evaluate a logic gate during relaxation passes without mutating persistent state.
 * @param {any} c
 * @param {boolean[]} allIn
 * @param {boolean[]} setIn
 * @param {boolean[]} resetIn
 * @param {boolean} prevOut
 * @param {number} nowMs
 */
function evalGatePure(c, allIn, setIn, resetIn, prevOut, nowMs) {
  const mode = c.gate ?? 'or';
  if (mode === 'and') {
    return allIn.length > 0 && allIn.every(Boolean);
  }
  if (mode === 'or') {
    return allIn.some(Boolean);
  }
  if (mode === 'not') {
    return !allIn.some(Boolean);
  }
  if (mode === 'xor') {
    let highs = 0;
    for (const v of allIn) {
      if (v) highs++;
    }
    return highs % 2 === 1;
  }
  if (mode === 'nand') {
    if (allIn.length === 0) return true;
    return !allIn.every(Boolean);
  }
  if (mode === 'latch') {
    const setHigh = setIn.some(Boolean);
    const resetHigh = resetIn.some(Boolean);
    if (resetHigh) return false;
    if (setHigh) return true;
    return Boolean(c.latched);
  }
  if (mode === 'delay') {
    const target = allIn.some(Boolean);
    if (target === prevOut) return prevOut;
    if (c.pendingVal === target && nowMs >= c.pendingAt) return target;
    return prevOut;
  }
  return allIn.some(Boolean);
}

/**
 * Evaluate the entire Aetherium & Dwemer Tonal circuit network deterministically.
 * Handles multi-stage logic gates, wireless Tonal Resonators, clocks, sensors,
 * powered Dwemer traps, circuit-gated classic traps, and feedback loops without infinite recursion.
 *
 * @param {any[]} entries - placed gear entries (`placeGear.js` entries)
 * @param {Array<{from: string, to: string, pin?: 'a'|'b'}>} wires
 * @param {number} [nowMs=0]
 */
export function evaluateCircuit(entries, wires, nowMs = 0) {
  const byId = new Map();
  const prevPower = new Map();
  const nextPower = new Map();
  const incoming = new Map();
  const resonators = [];

  for (const e of entries) {
    if (!e?.id) continue;
    byId.set(e.id, e);
    if (e.circuit) {
      prevPower.set(e.id, Boolean(e.circuit.powered));
      nextPower.set(e.id, Boolean(e.circuit.powered));
      if (e.circuit.role === 'resonator') resonators.push(e);
    } else if (e.trap) {
      prevPower.set(e.id, Boolean(e.trap.circuitOn));
      nextPower.set(e.id, Boolean(e.trap.circuitOn));
    }
  }

  for (const w of wires) {
    if (!byId.has(w.from) || !byId.has(w.to)) continue;
    let list = incoming.get(w.to);
    if (!list) {
      list = [];
      incoming.set(w.to, list);
    }
    list.push(w);
  }

  // First evaluate independent sources & sensors
  for (const e of entries) {
    const c = e?.circuit;
    if (!c) continue;
    if (c.ctype === 'aetherium_core' || c.ctype === 'tonal_lever') {
      nextPower.set(e.id, Boolean(c.closed));
    } else if (c.ctype === 'tonal_clock') {
      const period = Number.isFinite(c.periodMs) && c.periodMs > 0 ? c.periodMs : 4000;
      const half = period / 2;
      const pulse = Math.floor(Math.max(0, nowMs) / half) % 2 === 0;
      nextPower.set(e.id, pulse);
    } else if (c.role === 'sensor') {
      nextPower.set(e.id, Number.isFinite(c.sensedUntil) && nowMs <= c.sensedUntil);
    }
  }

  // Relax downstream nodes (gates, conduits, wireless resonators, actuators, gated classic traps)
  for (let pass = 0; pass < CIRCUIT_MAX_PASSES; pass++) {
    let changed = false;

    // Wireless Tonal Resonator wired inputs first
    const wiredResPower = new Map();
    for (const r of resonators) {
      const ins = incoming.get(r.id) ?? [];
      const lit = ins.some((w) => Boolean(nextPower.get(w.from)));
      wiredResPower.set(r.id, lit);
    }

    for (const e of entries) {
      if (!e?.id) continue;
      const ins = incoming.get(e.id) ?? [];

      if (e.circuit) {
        const c = e.circuit;
        if (c.role === 'source' || c.role === 'sensor') continue;
        let out = false;
        if (c.role === 'relay' || c.role === 'actuator') {
          out = ins.some((w) => Boolean(nextPower.get(w.from)));
        } else if (c.role === 'resonator') {
          out = Boolean(wiredResPower.get(e.id));
          if (!out) {
            for (const other of resonators) {
              if (other.id === e.id) continue;
              if (other.circuit.channel !== c.channel) continue;
              if (!wiredResPower.get(other.id)) continue;
              if (nodeDistance(e, other) <= RESONATOR_REACH) {
                out = true;
                break;
              }
            }
          }
        } else if (c.role === 'gate') {
          const allIn = [];
          const setIn = [];
          const resetIn = [];
          for (const w of ins) {
            const val = Boolean(nextPower.get(w.from));
            allIn.push(val);
            if (w.pin === 'b') resetIn.push(val);
            else setIn.push(val);
          }
          out = evalGatePure(c, allIn, setIn, resetIn, Boolean(prevPower.get(e.id)), nowMs);
        }
        if (nextPower.get(e.id) !== out) {
          nextPower.set(e.id, out);
          changed = true;
        }
      } else if (e.trap && ins.length > 0) {
        const out = ins.some((w) => Boolean(nextPower.get(w.from)));
        if (nextPower.get(e.id) !== out) {
          nextPower.set(e.id, out);
          changed = true;
        }
      }
    }

    if (!changed) break;
  }

  const rising = new Set();
  const falling = new Set();
  const gatedClassicTraps = new Map();
  const changedArt = new Set();

  for (const e of entries) {
    if (!e?.id) continue;
    const prev = Boolean(prevPower.get(e.id));
    const cur = Boolean(nextPower.get(e.id));
    if (e.circuit) {
      const c = e.circuit;
      if (c.role === 'gate' && c.gate === 'latch') {
        c.latched = cur;
      } else if (c.role === 'gate' && c.gate === 'delay') {
        const ins = incoming.get(e.id) ?? [];
        const target = ins.some((w) => Boolean(nextPower.get(w.from)));
        if (target === cur) {
          c.pendingVal = null;
          c.pendingAt = 0;
        } else if (c.pendingVal !== target) {
          const delayMs = Number.isFinite(c.delayMs) ? c.delayMs : 2000;
          c.pendingVal = target;
          c.pendingAt = nowMs + delayMs;
        }
      }
      c.powered = cur;
      const art = circuitArtForEntry(e);
      if (e.r !== art) {
        e.r = art;
        changedArt.add(e.id);
      }
    } else if (e.trap) {
      const ins = incoming.get(e.id);
      if (ins && ins.length > 0) {
        e.trap.circuitGated = true;
        e.trap.circuitOn = cur;
        gatedClassicTraps.set(e.id, cur);
      } else {
        e.trap.circuitGated = false;
        e.trap.circuitOn = true;
      }
    }
    if (!prev && cur) rising.add(e.id);
    if (prev && !cur) falling.add(e.id);
  }

  const activeWires = new Set();
  for (let i = 0; i < wires.length; i++) {
    if (nextPower.get(wires[i].from)) activeWires.add(i);
  }

  return {
    powered: nextPower,
    rising,
    falling,
    gatedClassicTraps,
    changedArt,
    activeWires,
  };
}

/**
 * Inspect a circuit node or trap for player-facing telemetry (Aetherium Circuit Probe).
 * @param {any} entry
 * @param {Array<{from: string, to: string, pin?: string}>} wires
 */
export function inspectCircuitNode(entry, wires = []) {
  if (!entry) return null;
  const inCount = wires.filter((w) => w.to === entry.id).length;
  const outCount = wires.filter((w) => w.from === entry.id).length;
  const piece = circuitPieceByTemplate(entry.t);
  if (entry.circuit) {
    const c = entry.circuit;
    return {
      id: entry.id,
      name: piece?.name ?? c.ctype,
      role: c.role,
      ctype: c.ctype,
      powered: Boolean(c.powered),
      closed: Boolean(c.closed),
      gate: c.gate,
      channel: c.channel,
      periodMs: c.periodMs,
      delayMs: c.delayMs,
      inCount,
      outCount,
      wiredClassic: false,
    };
  }
  if (entry.trap) {
    return {
      id: entry.id,
      name: entry.trap.kind,
      role: 'classic_trap',
      ctype: entry.trap.kind,
      powered: inCount > 0 ? Boolean(entry.trap.circuitOn) : true,
      closed: inCount > 0 ? Boolean(entry.trap.circuitOn) : true,
      gate: null,
      channel: null,
      periodMs: null,
      delayMs: null,
      inCount,
      outCount,
      wiredClassic: inCount > 0,
    };
  }
  return null;
}
