// @ts-check
// Daggerfall Ultimate - AETHERIUM CIRCUITS & DWEMER TONAL RUNTIME
// Wires procedural sprites, saved conduit graph, engineering tools (Tonal Wrench, Tuning Fork,
// Circuit Probe), powered Dwemer traps, circuit-gated classic traps, dynamic Aetherium lights,
// and the Build Mode "Circuits" tab.
import { registerModSaveData } from '../modSaveData.js';
import { addVendorTextures } from '../textureReplacement.js';
import { tacticsNow } from '../../ai/tacticsClock.js';
import { t } from '../textManager.js';
import {
  CIRCUIT_ARCHIVE,
  CIRCUIT_ART,
  CIRCUIT_DEVICE_LAW,
  CIRCUIT_MAX_SPAN,
  CIRCUIT_PIECES,
  addCircuitWire,
  canWireNodes,
  circuitLightForEntry,
  circuitPieceByTemplate,
  cleanCircuitWires,
  cycleDelayDuration,
  disconnectCircuitWires,
  evaluateCircuit,
  inspectCircuitNode,
  isCircuitEmitter,
  isCircuitInteractive,
  isCircuitReceiver,
  toggleCircuitNode,
  tuneCircuitNode,
} from './aetheriumCircuitLaw.js';

export const CIRCUIT_VENDOR = 'dff-aetherium-circuit';

/** @type {Array<{from: string, to: string, pin: 'a'|'b'}>} */
let _wires = [];
/** Pending first node selected by the Tonal Wrench for linking. @type {string|null} */
let _linkFromId = null;
/** Active pin for linking ('a' = Set/Main, 'b' = Reset). @type {'a'|'b'} */
let _linkPin = 'a';
/** Per-foe cooldowns for powered Dwemer traps. */
const _foeHitAt = new WeakMap();
/** Per-node cooldowns for beacons/alerts. */
const _beaconAt = new Map();
/** Last monotonic clock timestamp observed from stepCircuitNetwork (keeps tool evaluations in the same clock domain). */
let _lastNowMs = 0;

export const circuitWires = () => _wires;
export const circuitLinkFrom = () => _linkFromId;
export const circuitLinkPin = () => _linkPin;
export function setCircuitLinkPin(pin) {
  _linkPin = pin === 'b' ? 'b' : 'a';
  return _linkPin;
}
export function clearCircuitLink() {
  _linkFromId = null;
}
export function resetCircuitState() {
  _wires = [];
  _linkFromId = null;
  _linkPin = 'a';
  _beaconAt.clear();
  _lastNowMs = 0;
}

registerModSaveData(CIRCUIT_VENDOR, {
  newSaveData: () => ({ v: 1, wires: [] }),
  getSaveData: () => ({ v: 1, wires: _wires.map((w) => ({ from: w.from, to: w.to, pin: w.pin })) }),
  restoreSaveData: (data) => {
    _linkFromId = null;
    _linkPin = 'a';
    _beaconAt.clear();
    _wires = cleanCircuitWires(data?.wires, null);
  },
});

/** Prune wires referencing removed/packed-up entries. @param {any[]} entries */
export function pruneCircuitWires(entries) {
  const ids = new Set(entries.map((e) => e.id));
  _wires = cleanCircuitWires(_wires, ids);
  if (_linkFromId && !ids.has(_linkFromId)) _linkFromId = null;
}

/** Remove wires connected to a specific entry when packed up. @param {string} entryId */
export function onCircuitEntryRemoved(entryId) {
  disconnectCircuitWires(_wires, entryId);
  if (_linkFromId === entryId) _linkFromId = null;
  _beaconAt.delete(entryId);
}

// ── PROCEDURAL DWEMER & AETHERIUM SPRITES (GEAR_TRAP_ARCHIVE records 50..76) ──────────────
function paint(w, h, fn) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = fn(x, y);
      if (!c) continue;
      const i = (y * w + x) * 4;
      data[i] = c[0];
      data[i + 1] = c[1];
      data[i + 2] = c[2];
      data[i + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

const BRASS = [[88, 66, 26], [142, 108, 42], [192, 152, 64], [234, 198, 102]];
const BRONZE = [[52, 42, 32], [84, 68, 52], [116, 94, 72]];
const AETHER_OFF = [[26, 52, 72], [44, 86, 114], [72, 128, 160]];
const AETHER_ON = [[60, 180, 232], [120, 224, 255], [208, 248, 255]];
const EMBER_ON = [[196, 86, 24], [242, 146, 40], [255, 220, 116]];
const shade = (ramp, k) => ramp[Math.max(0, Math.min(ramp.length - 1, Math.round(k * (ramp.length - 1))))];

function paintCore(lit) {
  const cry = lit ? AETHER_ON : AETHER_OFF;
  return paint(22, 30, (x, y) => {
    const dx = Math.abs(x - 10.5);
    if (y >= 22 && dx <= 8) return shade(BRASS, 0.35 + (y === 22 ? 0.5 : 0.15));
    if (y >= 18 && y < 22 && dx <= 6) return shade(BRONZE, 0.6);
    if (y >= 3 && y < 19 && dx <= 5.5 - Math.abs(y - 11) * 0.55) {
      return shade(cry, lit ? 0.4 + (1 - dx / 6) * 0.6 : 0.25 + (1 - dx / 6) * 0.5);
    }
    return null;
  });
}

function paintLever(closed) {
  const glow = closed ? AETHER_ON : AETHER_OFF;
  return paint(22, 26, (x, y) => {
    const dx = Math.abs(x - 10.5);
    if (y >= 20 && dx <= 8) return shade(BRASS, 0.4 + (y === 20 ? 0.45 : 0));
    const tilt = closed ? 10.5 + (20 - y) * 0.35 : 10.5 - (20 - y) * 0.35;
    if (y >= 6 && y < 20 && Math.abs(x - tilt) <= 1.4) return shade(BRASS, 0.8);
    if (y >= 2 && y < 7 && Math.hypot(x - (closed ? 15.5 : 5.5), y - 4.5) <= 2.8) return shade(glow, closed ? 0.85 : 0.35);
    return null;
  });
}

function paintPlate(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(34, 10, (x, y) => {
    const dx = Math.abs(x - 16.5);
    if (y >= 6 && dx <= 15) return shade(BRONZE, 0.45);
    if (y >= 3 && y < 6 && dx <= 13) return dx < 5 ? shade(glow, lit ? 0.9 : 0.3) : shade(BRASS, 0.65);
    return null;
  });
}

function paintClock(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(24, 24, (x, y) => {
    const r = Math.hypot(x - 11.5, y - 11.5);
    if (r >= 8.5 && r <= 10.5) return shade(BRASS, 0.7);
    if (r < 8.5) {
      if (r < 2.5) return shade(glow, lit ? 0.95 : 0.3);
      if (Math.abs(x - 11.5) < 1 && y < 11.5) return shade(BRASS, 0.95);
      if (Math.abs(y - 11.5) < 1 && x >= 11.5) return shade(glow, lit ? 0.8 : 0.4);
      return shade(BRONZE, 0.25);
    }
    return null;
  });
}

function paintSensor(lit) {
  const glow = lit ? EMBER_ON : AETHER_OFF;
  return paint(18, 28, (x, y) => {
    const dx = Math.abs(x - 8.5);
    if (y >= 24 && dx <= 6) return shade(BRASS, 0.5);
    if (y >= 10 && y < 24 && dx <= 1.8) return shade(BRASS, 0.7);
    if (Math.hypot(x - 8.5, y - 6.5) <= 4.2) return shade(glow, lit ? 0.9 : 0.4);
    return null;
  });
}

function paintGate(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(26, 22, (x, y) => {
    const dx = Math.abs(x - 12.5);
    if (y >= 17 && dx <= 11) return shade(BRONZE, 0.4);
    if (y >= 3 && y < 17 && dx <= 9) {
      if (dx >= 7.5 || y <= 4 || y >= 15) return shade(BRASS, 0.75);
      if (Math.hypot(x - 12.5, y - 10) <= 3.6) return shade(glow, lit ? 0.95 : 0.3);
      return shade(BRONZE, 0.2);
    }
    return null;
  });
}

function paintConduit(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(14, 28, (x, y) => {
    const dx = Math.abs(x - 6.5);
    if (y >= 23 && dx <= 5) return shade(BRASS, 0.5);
    if (y >= 7 && y < 23 && dx <= 1.6) return shade(BRASS, 0.75);
    if (y >= 2 && y < 8 && dx <= 3.5) return shade(glow, lit ? 0.9 : 0.3);
    return null;
  });
}

function paintResonator(lit) {
  const glow = lit ? EMBER_ON : AETHER_OFF;
  return paint(22, 30, (x, y) => {
    const dx = Math.abs(x - 10.5);
    if (y >= 24 && dx <= 7) return shade(BRASS, 0.5);
    if (y >= 15 && y < 24 && dx <= 2) return shade(BRASS, 0.75);
    if (y >= 3 && y < 16 && (Math.abs(dx - 4.5) <= 1.4 || (y >= 13 && dx <= 5))) return shade(BRASS, 0.9);
    if (y >= 5 && y <= 11 && dx <= 2.5) return shade(glow, lit ? 0.9 : 0.25);
    return null;
  });
}

function paintArcTrap(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(24, 30, (x, y) => {
    const dx = Math.abs(x - 11.5);
    if (y >= 24 && dx <= 9) return shade(BRONZE, 0.5);
    if (y >= 8 && y < 24 && dx <= 3) return (y % 4 === 0) ? shade(BRASS, 0.95) : shade(BRONZE, 0.55);
    if (Math.hypot(x - 11.5, y - 5.5) <= 4.2) return shade(glow, lit ? 0.95 : 0.35);
    return null;
  });
}

function paintSteamTrap(lit) {
  const glow = lit ? EMBER_ON : BRONZE;
  return paint(28, 22, (x, y) => {
    const dx = Math.abs(x - 13.5);
    if (y >= 12 && dx <= 11) return shade(BRASS, 0.55 + (y === 12 ? 0.35 : 0));
    if (y >= 7 && y < 12 && dx <= 6) return shade(BRONZE, 0.65);
    if (lit && y < 7 && dx <= 4 + (7 - y) * 0.6) return shade(glow, 0.65 + (y / 14));
    return null;
  });
}

function paintSnare(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(30, 16, (x, y) => {
    const dx = Math.abs(x - 14.5);
    if (y >= 11 && dx <= 13) return shade(BRASS, 0.55);
    if (y >= 6 && y < 11 && (dx > 8 && dx < 12)) return shade(BRASS, 0.85);
    if (y >= 3 && y < 11 && dx <= 6) return shade(glow, lit ? 0.85 : 0.25);
    return null;
  });
}

function paintBeacon(lit) {
  const glow = lit ? AETHER_ON : AETHER_OFF;
  return paint(18, 32, (x, y) => {
    const dx = Math.abs(x - 8.5);
    if (y >= 26 && dx <= 6) return shade(BRASS, 0.5);
    if (y >= 12 && y < 26 && dx <= 2) return shade(BRASS, 0.7);
    if (Math.hypot(x - 8.5, y - 7) <= 5) return shade(glow, lit ? 0.95 : 0.3);
    return null;
  });
}

function paintToolIcon(kind) {
  return paint(18, 18, (x, y) => {
    if (kind === 'wrench') {
      if (Math.abs(x - y) <= 1.6 && x >= 3 && x <= 14) return shade(BRASS, 0.8);
      if (Math.hypot(x - 4.5, y - 4.5) <= 3.5 && Math.hypot(x - 3, y - 3) >= 1.5) return shade(BRASS, 0.95);
      return null;
    }
    if (kind === 'fork') {
      const dx = Math.abs(x - 8.5);
      if (y >= 10 && dx <= 1.2) return shade(BRASS, 0.8);
      if (y >= 2 && y <= 10 && (Math.abs(dx - 3.5) <= 1.1 || (y >= 9 && dx <= 3.5))) return shade(AETHER_ON, 0.8);
      return null;
    }
    const dx = Math.abs(x - 8.5);
    if (y >= 8 && dx <= 1.3) return shade(BRASS, 0.75);
    if (Math.hypot(x - 8.5, y - 5) <= 3.8) return shade(AETHER_ON, 0.9);
    return null;
  });
}

const CIRCUIT_PAINTERS = {
  [CIRCUIT_ART.coreOff]: () => paintCore(false),
  [CIRCUIT_ART.coreOn]: () => paintCore(true),
  [CIRCUIT_ART.leverOpen]: () => paintLever(false),
  [CIRCUIT_ART.leverClosed]: () => paintLever(true),
  [CIRCUIT_ART.plateOff]: () => paintPlate(false),
  [CIRCUIT_ART.plateOn]: () => paintPlate(true),
  [CIRCUIT_ART.clockOff]: () => paintClock(false),
  [CIRCUIT_ART.clockOn]: () => paintClock(true),
  [CIRCUIT_ART.sensorOff]: () => paintSensor(false),
  [CIRCUIT_ART.sensorOn]: () => paintSensor(true),
  [CIRCUIT_ART.gateOff]: () => paintGate(false),
  [CIRCUIT_ART.gateOn]: () => paintGate(true),
  [CIRCUIT_ART.conduitOff]: () => paintConduit(false),
  [CIRCUIT_ART.conduitOn]: () => paintConduit(true),
  [CIRCUIT_ART.resonatorOff]: () => paintResonator(false),
  [CIRCUIT_ART.resonatorOn]: () => paintResonator(true),
  [CIRCUIT_ART.arcOff]: () => paintArcTrap(false),
  [CIRCUIT_ART.arcOn]: () => paintArcTrap(true),
  [CIRCUIT_ART.steamOff]: () => paintSteamTrap(false),
  [CIRCUIT_ART.steamOn]: () => paintSteamTrap(true),
  [CIRCUIT_ART.snareOff]: () => paintSnare(false),
  [CIRCUIT_ART.snareOn]: () => paintSnare(true),
  [CIRCUIT_ART.beaconOff]: () => paintBeacon(false),
  [CIRCUIT_ART.beaconOn]: () => paintBeacon(true),
  [CIRCUIT_ART.wrenchIcon]: () => paintToolIcon('wrench'),
  [CIRCUIT_ART.forkIcon]: () => paintToolIcon('fork'),
  [CIRCUIT_ART.probeIcon]: () => paintToolIcon('probe'),
};

try {
  addVendorTextures(Object.entries(CIRCUIT_PAINTERS).map(([record, fn]) => ({
    archive: CIRCUIT_ARCHIVE,
    record: Number(record),
    frame: 0,
    standIn: true,
    fileName: `gear-circuit-${CIRCUIT_ARCHIVE}_${record}`,
    build: async () => fn(),
  })));
} catch (e) {
  console.warn('[circuit] sprite registration', e?.message ?? e);
}

// ── LIVE STEP (CALLED AT 10 Hz INSIDE placeGear.js stepTraps) ─────────────────────────────
/**
 * Step sensors, evaluate the Aetherium/Tonal logic graph, and fire powered Dwemer traps.
 * @param {any[]} entries
 * @param {any} host
 * @param {any[]} foes
 * @param {number} nowMs
 * @param {any} door
 */
export function stepCircuitNetwork(entries, host, foes, nowMs, door) {
  if (Number.isFinite(nowMs) && nowMs > 0) _lastNowMs = nowMs;
  let hasAny = _wires.length > 0;
  if (!hasAny) {
    for (const e of entries) {
      if (e?.circuit) {
        hasAny = true;
        break;
      }
    }
  }
  if (!hasAny) {
    return { changedArt: new Set(), gatedClassicTraps: new Map(), powered: new Map() };
  }

  const pool = host?.pool?.();
  const pileByGearId = new Map();
  for (const p of pool?._piles ?? []) {
    if (p.gearId && !p.dead) pileByGearId.set(p.gearId, p);
  }

  // 1. Update foe sensors (Pressure Plate & Tonal Proximity Sensor)
  if (foes.length) {
    for (const e of entries) {
      const c = e?.circuit;
      if (!c || c.role !== 'sensor') continue;
      const pile = pileByGearId.get(e.id);
      if (!pile) continue;
      const law = CIRCUIT_DEVICE_LAW[c.ctype];
      if (!law || !law.sensorRadius) continue;
      for (const f of foes) {
        const feet = f?.ai?.feet;
        if (!feet || f.dead || !(f.entity?.health > 0)) continue;
        if (door?.isPuppet?.(f)) continue;
        const d = Math.hypot(feet[0] - pile.pos[0], feet[2] - pile.pos[2]);
        if (d <= law.sensorRadius && Math.abs(feet[1] - pile.pos[1]) <= 2.4) {
          c.sensedUntil = nowMs + law.holdMs;
          break;
        }
      }
    }
  }

  // 2. Evaluate the logic graph
  const res = evaluateCircuit(entries, _wires, nowMs);

  // 3. Fire powered Dwemer actuators & rising-edge beacons
  for (const e of entries) {
    const c = e?.circuit;
    if (!c || c.role !== 'actuator' || !c.powered) continue;
    const pile = pileByGearId.get(e.id);
    if (!pile) continue;
    const law = CIRCUIT_DEVICE_LAW[c.ctype];
    if (!law) continue;

    if (c.ctype === 'tonal_beacon') {
      if (res.rising.has(e.id)) {
        const last = _beaconAt.get(e.id) ?? -Infinity;
        if (nowMs - last >= law.cool) {
          _beaconAt.set(e.id, nowMs);
          door?.say?.(t('dff.circuit.beaconAlert', '[Aetherium] Your Tonal Beacon chimes — circuit energized!'));
          door?.sfx?.(law.sfx, pile.pos);
        }
      }
      continue;
    }

    if (!foes.length) continue;
    for (const f of foes) {
      const feet = f?.ai?.feet;
      if (!feet || f.dead || !(f.entity?.health > 0)) continue;
      if (door?.isPuppet?.(f)) continue;
      const d = Math.hypot(feet[0] - pile.pos[0], feet[2] - pile.pos[2]);
      if (d > law.r || Math.abs(feet[1] - pile.pos[1]) > 2.4) continue;
      const seen = _foeHitAt.get(f) ?? {};
      if (law.cool && nowMs - (seen[e.id] ?? -Infinity) < law.cool) continue;
      seen[e.id] = nowMs;
      _foeHitAt.set(f, seen);

      const lv = Math.max(1, door?.player?.()?.level ?? 1);
      const dmg = Math.round(law.dmg[0] + Math.random() * (law.dmg[1] - law.dmg[0]) + lv * 0.75);
      try {
        door?.hurtFoe?.(f, dmg);
      } catch {
        /* host combat door */
      }
      if (law.hold && f.ai) {
        const base = Number.isFinite(f.ai.staggerUntil) ? f.ai.staggerUntil : 0;
        f.ai.staggerUntil = Math.max(base, tacticsNow() + law.hold);
      }
      door?.sfx?.(law.sfx, pile.pos);
      if (c.ctype === 'tonal_arc_trap') {
        door?.say?.(t('dff.circuit.arcHit', '[Aetherium] Your Dwemer Shock Arc strikes a foe!'));
      } else if (c.ctype === 'steam_flame_trap') {
        door?.say?.(t('dff.circuit.steamHit', '[Dwemer] Your Steam Vent blasts a foe!'));
      } else if (c.ctype === 'tonal_snare') {
        door?.say?.(t('dff.circuit.snareHit', '[Tonal] Your Stasis Coil locks a foe in place!'));
      }
    }
  }

  return res;
}

/**
 * Append dynamic Aetherium/Tonal point lights for energized circuit nodes into `gearLights`.
 * @param {any[]} entries
 * @param {any} pool
 * @param {ArrayLike<number>} feet
 * @param {number} maxDist
 * @param {Array<[number, any]>} out
 */
export function collectCircuitLights(entries, pool, feet, maxDist, out) {
  if (!pool || !feet) return;
  const byId = new Map();
  for (const e of entries) {
    if (e?.circuit?.powered) byId.set(e.id, e);
  }
  if (!byId.size) return;
  for (const p of pool._piles ?? []) {
    if (!p.gearId || p.dead || !p.items.length) continue;
    const e = byId.get(p.gearId);
    if (!e) continue;
    const spec = circuitLightForEntry(e);
    if (!spec) continue;
    const d = Math.hypot(p.pos[0] - feet[0], p.pos[1] - feet[1], p.pos[2] - feet[2]);
    if (d <= maxDist) {
      out.push([d, { x: p.pos[0], y: p.pos[1] + 0.85, z: p.pos[2], range: spec.range, color: spec.color, key: p }]);
    }
  }
}

// ── ENGINEERING TOOLS (TONAL WRENCH, TUNING FORK, CIRCUIT PROBE) ──────────────────────────
/**
 * Execute an in-world engineering tool action on the aimed circuit node or trap.
 * @param {'wrench'|'fork'|'probe'} toolKind
 * @param {'primary'|'unlink'|'toggle'|'pin'|'delay'} action
 * @param {any} target
 * @param {any[]} entries
 * @param {(msg: string) => void} [say]
 */
export function runCircuitToolAction(toolKind, action, target, entries, say) {
  if (action === 'pin') {
    const next = setCircuitLinkPin(_linkPin === 'a' ? 'b' : 'a');
    const pinLbl = next === 'b' ? t('dff.circuit.pinReset', 'Pin B (Reset)') : t('dff.circuit.pinSet', 'Pin A (Main/Set)');
    say?.(t('dff.circuit.pinChanged', '[Tonal Wrench] Active wire pin: {pin}.', { pin: pinLbl }));
    return { ok: true, pin: next };
  }

  if (!target || !isCircuitInteractive(target)) {
    say?.(t('dff.circuit.noTarget', '[Aetherium] Aim at a circuit device or trap first.'));
    return { ok: false, reason: 'no_target' };
  }

  const label = nodeDisplayName(target);

  if (action === 'unlink') {
    const n = disconnectCircuitWires(_wires, target.id);
    if (_linkFromId === target.id) _linkFromId = null;
    evaluateCircuit(entries, _wires, _lastNowMs || Date.now());
    say?.(n > 0
      ? t('dff.circuit.unlinked', '[Tonal Wrench] Disconnected {count} conduit(s) from {name}.', { count: n, name: label })
      : t('dff.circuit.noWires', '[Tonal Wrench] {name} has no conduits attached.', { name: label }));
    return { ok: n > 0, removed: n };
  }

  if (action === 'toggle') {
    const res = toggleCircuitNode(target);
    if (!res.changed) {
      say?.(t('dff.circuit.cannotToggle', '[Aetherium] {name} cannot be switched directly.', { name: label }));
      return { ok: false, reason: 'cannot_toggle' };
    }
    evaluateCircuit(entries, _wires, _lastNowMs || Date.now());
    const stateText = res.state === 'closed' ? t('dff.circuit.stateClosed', 'CLOSED (Powered)') : t('dff.circuit.stateOpen', 'OPEN (Unpowered)');
    say?.(t('dff.circuit.toggled', '[Tonal Switch] {name} is now {state}.', { name: label, state: stateText }));
    return { ok: true, state: res.state };
  }

  if (action === 'delay') {
    const res = cycleDelayDuration(target);
    if (!res.changed) {
      say?.(t('dff.circuit.notDelay', '[Tuning Fork] Aim at a Tonal Delay Relay to change delay timing.'));
      return { ok: false };
    }
    say?.(t('dff.circuit.delaySet', '[Tuning Fork] {name} delay set to {sec}s.', { name: label, sec: Math.round(res.value / 1000) }));
    return { ok: true, delayMs: res.value };
  }

  // Primary action by tool kind
  if (toolKind === 'probe') {
    const info = inspectCircuitNode(target, _wires);
    const stateText = info?.powered ? t('dff.circuit.stateClosed', 'CLOSED (Powered)') : t('dff.circuit.stateOpen', 'OPEN (Unpowered)');
    const extra = info?.gate ? ` | ${info.gate.toUpperCase()}` : info?.role === 'resonator' ? ` | Ch.${info.channel}` : '';
    const trapTag = info?.wiredClassic ? (info.powered ? ' | ARMED' : ' | DISARMED') : '';
    const msg = t('dff.circuit.inspectLine', '[Probe] {name}: {state}{extra} (In {inCount} / Out {outCount}){trap}', {
      name: label,
      state: stateText,
      extra,
      inCount: info?.inCount ?? 0,
      outCount: info?.outCount ?? 0,
      trap: trapTag,
    });
    say?.(msg);
    return { ok: true, info, message: msg };
  }

  if (toolKind === 'fork') {
    const res = tuneCircuitNode(target);
    if (!res.changed) {
      say?.(t('dff.circuit.cannotTune', '[Tuning Fork] {name} has no tonal setting to tune.', { name: label }));
      return { ok: false };
    }
    evaluateCircuit(entries, _wires, _lastNowMs || Date.now());
    say?.(t('dff.circuit.tuned', '[Tuning Fork] Tuned {name} to {val}.', { name: label, val: res.label }));
    return { ok: true, result: res };
  }

  // Default: Tonal Wrench primary = Link Source → Receiver
  if (!_linkFromId) {
    if (!isCircuitEmitter(target)) {
      say?.(t('dff.circuit.notEmitter', '[Tonal Wrench] {name} only receives power — pick a source, sensor, or gate first.', { name: label }));
      return { ok: false, reason: 'not_emitter' };
    }
    _linkFromId = target.id;
    say?.(t('dff.circuit.linkStart', '[Tonal Wrench] Conduit anchored at {name}. Aim at a gate or trap to connect.', { name: label }));
    return { ok: true, stage: 'start', from: target.id };
  }

  if (_linkFromId === target.id) {
    _linkFromId = null;
    say?.(t('dff.circuit.linkCancel', '[Tonal Wrench] Conduit link cleared.'));
    return { ok: true, stage: 'cancel' };
  }

  const fromEntry = entries.find((e) => e.id === _linkFromId);
  if (!fromEntry) {
    _linkFromId = null;
    say?.(t('dff.circuit.linkCancel', '[Tonal Wrench] Conduit link cleared.'));
    return { ok: false, reason: 'missing_from' };
  }

  const res = addCircuitWire(_wires, fromEntry, target, _linkPin);
  if (!res.ok) {
    if (res.reason === 'too_far') {
      say?.(t('dff.circuit.tooFar', '[Tonal Wrench] Too far ({dist}m > {max}m). Place an Aetherium Conduit or Tonal Resonator between them.', {
        dist: Math.round(res.dist),
        max: CIRCUIT_MAX_SPAN,
      }));
    } else if (res.reason === 'not_receiver') {
      say?.(t('dff.circuit.notReceiver', '[Tonal Wrench] {name} cannot receive a conduit wire.', { name: label }));
    } else if (res.reason === 'duplicate') {
      say?.(t('dff.circuit.duplicate', '[Tonal Wrench] Already wired to {name}.', { name: label }));
    } else {
      say?.(t('dff.circuit.wireFail', '[Tonal Wrench] Could not wire {name}.', { name: label }));
    }
    return res;
  }

  _linkFromId = null;
  evaluateCircuit(entries, _wires, _lastNowMs || Date.now());
  const fromName = nodeDisplayName(fromEntry);
  say?.(t('dff.circuit.wired', '[Tonal Wrench] Linked {from} → {to} ({pin}).', {
    from: fromName,
    to: label,
    pin: res.pin.toUpperCase(),
  }));
  return { ok: true, stage: 'linked', from: fromEntry.id, to: target.id, pin: res.pin };
}

/** Human-readable name for a placed circuit node or classic trap. @param {any} entry */
export function nodeDisplayName(entry) {
  const p = circuitPieceByTemplate(entry?.t);
  if (p) {
    if (entry?.circuit?.role === 'gate' && entry.circuit.gate) {
      return `Tonal Gate (${entry.circuit.gate.toUpperCase()})`;
    }
    if (entry?.circuit?.role === 'resonator') {
      return `${p.name} [Ch.${entry.circuit.channel}]`;
    }
    return p.name;
  }
  if (entry?.trap?.kind) return `${entry.trap.kind} trap`;
  return entry?.id ?? 'device';
}

/**
 * Build rows for the Build Mode "Circuits" tab (registered via `placeGear.js` `registerBuildTab`).
 * @param {any} deps
 */
export function buildCircuitTabRows({ ctx, entries, startPlacement, startTool, createItem, refreshSync }) {
  const rows = [];
  const items = ctx?.entity?.items ?? [];
  const feet = ctx?.camera?.()?.feet ?? null;
  const host = ctx?.host ?? null;

  const circuitNodes = entries.filter((e) => e.circuit);
  const energized = circuitNodes.filter((e) => e.circuit.powered).length;
  rows.push({
    text: t('dff.circuit.tabStatus', 'Aetherium Network: {nodes} nodes ({on} powered) · {wires} conduits', {
      nodes: circuitNodes.length,
      on: energized,
      wires: _wires.length,
    }),
  });

  // Virtual Engineering Tools (always reachable in Build Mode)
  rows.push({
    text: t('dff.circuit.toolWrench', 'Tonal Wrench (Wire / Toggle)'),
    gold: true,
    run: () => startTool(5978),
  });
  rows.push({
    text: t('dff.circuit.toolFork', 'Tuning Fork (Cycle Logic Gate / Ch)'),
    gold: true,
    run: () => startTool(5979),
  });
  rows.push({
    text: t('dff.circuit.toolProbe', 'Circuit Probe (Inspect)'),
    run: () => startTool(5980),
  });

  // Quick nearby circuit controls right from Build Mode
  if (host && feet) {
    const nearest = findNearestByFilter(entries, host, feet, (e) => e.circuit?.ctype === 'tonal_lever' || e.circuit?.ctype === 'aetherium_core', 10);
    if (nearest) {
      const actionLbl = nearest.circuit.closed
        ? t('dff.circuit.quickOpen', 'Open Circuit: {name}', { name: nodeDisplayName(nearest) })
        : t('dff.circuit.quickClose', 'Close Circuit: {name}', { name: nodeDisplayName(nearest) });
      rows.push({
        text: actionLbl,
        gold: true,
        run: () => {
          runCircuitToolAction('wrench', 'toggle', nearest, entries, ctx.say);
          refreshSync?.();
        },
      });
    }
    const nearGate = findNearestByFilter(entries, host, feet, (e) => e.circuit?.role === 'gate' || e.circuit?.role === 'resonator', 10);
    if (nearGate) {
      rows.push({
        text: t('dff.circuit.quickTune', 'Tune Nearby: {name}', { name: nodeDisplayName(nearGate) }),
        run: () => {
          runCircuitToolAction('fork', 'primary', nearGate, entries, ctx.say);
          refreshSync?.();
        },
      });
    }
  }

  // Owned Aetherium & Dwemer Tonal pieces in pack
  const owned = [];
  for (const it of items) {
    const p = circuitPieceByTemplate(it?.templateIndex);
    if (p && p.kind === 'circuit') owned.push({ item: it, piece: p });
  }
  if (!owned.length) {
    rows.push({
      text: t('dff.circuit.noneOwned', 'No Aetherium components in pack — buy at General Store or use console: circuit kit'),
    });
  } else {
    for (const { item, piece } of owned) {
      const cnt = item.stackCount ?? 1;
      rows.push({
        text: cnt > 1 ? `${piece.name} ×${cnt}` : piece.name,
        run: () => startPlacement(item, items, ctx),
      });
    }
  }

  // Quick engineer starter pack grant button if player wants to test in Build mode? No — keep economy clean (buy or console `circuit kit`),
  // while `createItem` remains available for programmatic/console calls.
  void createItem;
  return rows;
}

function findNearestByFilter(entries, host, feet, pred, maxDist) {
  let best = null;
  let bestD = maxDist;
  for (const e of entries) {
    if (!pred(e)) continue;
    let pos;
    try {
      pos = host.fromNatives(e.n);
    } catch {
      continue;
    }
    if (!pos) continue;
    const d = Math.hypot(pos[0] - feet[0], pos[2] - feet[2]);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  return best;
}

/**
 * Grant a full Aetherium & Dwemer Tonal Engineering kit to a character's pack.
 * @param {any} ent
 * @param {(t: number, n?: number) => any} createGearItem
 */
export function grantCircuitKit(ent, createGearItem) {
  if (!ent) return 0;
  ent.items ??= [];
  let count = 0;
  for (const p of CIRCUIT_PIECES) {
    const qty = p.kind === 'ctool' ? 1 : (p.role === 'relay' ? 4 : 2);
    const it = createGearItem(p.t, qty);
    if (it) {
      ent.items.push(it);
      count++;
    }
  }
  return count;
}

/**
 * Summary snapshot for console diagnostics (`circuit status`).
 * @param {any[]} entries
 */
export function circuitStatusSummary(entries) {
  const nodes = entries.filter((e) => e.circuit);
  const traps = entries.filter((e) => e.trap && e.trap.circuitGated);
  const on = nodes.filter((e) => e.circuit.powered).length;
  const lines = [`Aetherium Circuits: ${nodes.length} nodes (${on} powered), ${_wires.length} conduits, ${traps.length} gated classic traps.`];
  for (const e of nodes) {
    const info = inspectCircuitNode(e, _wires);
    if (!info) continue;
    const tag = info.powered ? 'CLOSED/ON' : 'OPEN/OFF';
    const extra = info.gate ? ` [${info.gate.toUpperCase()}]` : info.role === 'resonator' ? ` [Ch.${info.channel}]` : '';
    lines.push(`  ${e.id} ${info.name}${extra}: ${tag} (in:${info.inCount} out:${info.outCount})`);
  }
  for (const tr of traps) {
    lines.push(`  ${tr.id} ${tr.trap.kind} trap: ${tr.trap.circuitOn ? 'ARMED (circuit closed)' : 'DISARMED (circuit open)'}`);
  }
  return lines.join('\n');
}

export {
  CIRCUIT_PIECES,
  canWireNodes,
  addCircuitWire,
  disconnectCircuitWires,
  evaluateCircuit,
  toggleCircuitNode,
  tuneCircuitNode,
  inspectCircuitNode,
};
