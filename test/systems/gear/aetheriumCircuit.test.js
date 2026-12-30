// Unit tests for Aetherium Circuits & Dwemer Tonal Engineering
// Covers logic gates (AND/OR/NOT/XOR/NAND/RS LATCH/DELAY), open/close switches,
// clocks, wireless Tonal Resonators, cycle safety, foe sensors -> powered Dwemer traps,
// circuit-gated classic traps, engineering tools, Build Mode tab, and save/load round-trip.
import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';

import {
  CIRCUIT_ART,
  CIRCUIT_MAX_SPAN,
  CIRCUIT_PIECES,
  addCircuitWire,
  canWireNodes,
  circuitLightForEntry,
  createCircuitNodeState,
  cycleDelayDuration,
  disconnectCircuitWires,
  evaluateCircuit,
  inspectCircuitNode,
  toggleCircuitNode,
  tuneCircuitNode,
} from '../../../src/systems/gear/aetheriumCircuitLaw.js';
import {
  buildCircuitTabRows,
  circuitWires,
  clearCircuitLink,
  collectCircuitLights,
  grantCircuitKit,
  onCircuitEntryRemoved,
  resetCircuitState,
  runCircuitToolAction,
  setCircuitLinkPin,
  stepCircuitNetwork,
} from '../../../src/systems/gear/aetheriumCircuit.js';
import {
  GEAR_PIECES,
  addGearAt,
  beginGearPlacement,
  clearGearBuildContext,
  createGearItem,
  gearCancel,
  gearEntries,
  gearLights,
  setGearBuildContext,
} from '../../../src/systems/gear/placeGear.js';
import { setInteractionMode } from '../../../src/player/interactionMode.js';
import { customTemplateCollisions } from '../../../src/systems/item/itemTemplates.js';
import '../../../src/systems/orchard/fruitLaw.js';
import { modSaveRecords, restoreModSaveRecords } from '../../../src/systems/modSaveData.js';

function makeNode(id, t, n = [0, 0, 0]) {
  const piece = CIRCUIT_PIECES.find((p) => p.t === t);
  assert.ok(piece, `piece ${t} must exist`);
  return {
    id,
    t,
    n: [...n],
    a: piece.a,
    r: piece.r,
    items: [createGearItem(t, 1)],
    circuit: createCircuitNodeState(piece),
  };
}

function makeClassicTrap(id, kind = 'bear', n = [2, 0, 0]) {
  const tMap = { bear: 5896, spikes: 5897, caltrops: 5898, alarm: 5899 };
  const t = tMap[kind];
  return {
    id,
    t,
    n: [...n],
    a: 38995,
    r: 0,
    items: [createGearItem(t, 1)],
    trap: { kind, armedAt: 0 },
  };
}

describe('Aetherium Circuit & Dwemer Tonal Engineering', () => {
  beforeEach(() => {
    resetCircuitState();
    clearCircuitLink();
    setCircuitLinkPin('a');
  });

  it('registers all 21 circuit components and tools into GEAR_PIECES with zero template collisions', () => {
    assert.equal(CIRCUIT_PIECES.length, 21);
    for (const p of CIRCUIT_PIECES) {
      assert.ok(GEAR_PIECES.some((g) => g.t === p.t), `template ${p.t} in GEAR_PIECES`);
      const item = createGearItem(p.t, 1);
      assert.ok(item && item.templateIndex === p.t, `createGearItem(${p.t}) valid`);
    }
    assert.deepEqual(customTemplateCollisions(), []);
  });

  it('evaluates AND, OR, NOT, XOR, NAND gates to open and close circuits accurately', () => {
    const sw1 = makeNode('sw1', 5961, [0, 0, 0]);
    const sw2 = makeNode('sw2', 5961, [1, 0, 0]);
    const gAnd = makeNode('gAnd', 5965, [2, 0, 0]);
    const gOr = makeNode('gOr', 5966, [2, 0, 1]);
    const gNot = makeNode('gNot', 5967, [2, 0, 2]);
    const gXor = makeNode('gXor', 5968, [2, 0, 3]);
    const gNand = makeNode('gNand', 5969, [2, 0, 4]);
    const nodes = [sw1, sw2, gAnd, gOr, gNot, gXor, gNand];
    const wires = [];

    for (const g of [gAnd, gOr, gXor, gNand]) {
      assert.equal(addCircuitWire(wires, sw1, g).ok, true);
      assert.equal(addCircuitWire(wires, sw2, g).ok, true);
    }
    assert.equal(addCircuitWire(wires, sw1, gNot).ok, true);

    // 0, 0
    evaluateCircuit(nodes, wires, 1000);
    assert.equal(gAnd.circuit.powered, false);
    assert.equal(gOr.circuit.powered, false);
    assert.equal(gNot.circuit.powered, true);
    assert.equal(gXor.circuit.powered, false);
    assert.equal(gNand.circuit.powered, true);

    // 1, 0 (close sw1)
    toggleCircuitNode(sw1);
    evaluateCircuit(nodes, wires, 2000);
    assert.equal(gAnd.circuit.powered, false);
    assert.equal(gOr.circuit.powered, true);
    assert.equal(gNot.circuit.powered, false);
    assert.equal(gXor.circuit.powered, true);
    assert.equal(gNand.circuit.powered, true);

    // 1, 1 (close sw2 too)
    toggleCircuitNode(sw2);
    evaluateCircuit(nodes, wires, 3000);
    assert.equal(gAnd.circuit.powered, true);
    assert.equal(gOr.circuit.powered, true);
    assert.equal(gNot.circuit.powered, false);
    assert.equal(gXor.circuit.powered, false);
    assert.equal(gNand.circuit.powered, false);

    // Energized sprites & dynamic light reflect power state
    assert.equal(gAnd.r, CIRCUIT_ART.gateOn);
    assert.equal(gXor.r, CIRCUIT_ART.gateOff);
    assert.ok(circuitLightForEntry(gAnd)?.range > 0);
    assert.equal(circuitLightForEntry(gXor), null);
  });

  it('evaluates RS Latch (Pin A Set / Pin B Reset) and Tonal Delay Relay over time', () => {
    const setSw = makeNode('set', 5961, [0, 0, 0]);
    const rstSw = makeNode('rst', 5961, [1, 0, 0]);
    const latch = makeNode('latch', 5970, [2, 0, 0]);
    const delay = makeNode('delay', 5971, [4, 0, 0]);
    const nodes = [setSw, rstSw, latch, delay];
    const wires = [];

    addCircuitWire(wires, setSw, latch, 'a');
    addCircuitWire(wires, rstSw, latch, 'b');
    addCircuitWire(wires, latch, delay, 'a');

    evaluateCircuit(nodes, wires, 0);
    assert.equal(latch.circuit.powered, false);
    assert.equal(delay.circuit.powered, false);

    // Pulse Set HIGH then back LOW -> latch stays CLOSED
    toggleCircuitNode(setSw);
    evaluateCircuit(nodes, wires, 100);
    assert.equal(latch.circuit.powered, true);
    assert.equal(delay.circuit.powered, false);

    toggleCircuitNode(setSw);
    evaluateCircuit(nodes, wires, 500);
    assert.equal(latch.circuit.powered, true);
    assert.equal(delay.circuit.powered, false);

    // After 2000ms delay (100 + 2000 = 2100), delay output turns HIGH
    evaluateCircuit(nodes, wires, 2200);
    assert.equal(delay.circuit.powered, true);

    // Pulse Reset HIGH on Pin B -> latch OPENS immediately
    toggleCircuitNode(rstSw);
    evaluateCircuit(nodes, wires, 2500);
    assert.equal(latch.circuit.powered, false);
    assert.equal(delay.circuit.powered, true);
    evaluateCircuit(nodes, wires, 4600);
    assert.equal(delay.circuit.powered, false);
  });

  it('supports Tonal Oscillator clock pulses, wireless Tonal Resonator channels, and cycle safety', () => {
    const clk = makeNode('clk', 5963, [0, 0, 0]); // 4000ms period -> 2s HIGH, 2s LOW
    const resTx = makeNode('tx', 5973, [2, 0, 0]);
    const resRxSame = makeNode('rx1', 5973, [40, 0, 0]); // 38m away (< 64m), Ch.1
    const resRxDiff = makeNode('rx2', 5973, [42, 0, 0]); // Ch.2
    const resRxFar = makeNode('rx3', 5973, [120, 0, 0]); // 118m away (> 64m), Ch.1
    tuneCircuitNode(resRxDiff); // Ch.1 -> Ch.2

    // Feedback NOT loop (must terminate cleanly without infinite recursion)
    const invA = makeNode('invA', 5967, [10, 0, 0]);
    const invB = makeNode('invB', 5967, [12, 0, 0]);

    const nodes = [clk, resTx, resRxSame, resRxDiff, resRxFar, invA, invB];
    const wires = [];
    addCircuitWire(wires, clk, resTx);
    addCircuitWire(wires, invA, invB);
    addCircuitWire(wires, invB, invA);

    evaluateCircuit(nodes, wires, 500); // clock HIGH
    assert.equal(clk.circuit.powered, true);
    assert.equal(resTx.circuit.powered, true);
    assert.equal(resRxSame.circuit.powered, true);
    assert.equal(resRxDiff.circuit.powered, false);
    assert.equal(resRxFar.circuit.powered, false);

    evaluateCircuit(nodes, wires, 2500); // clock LOW
    assert.equal(clk.circuit.powered, false);
    assert.equal(resRxSame.circuit.powered, false);
  });

  it('validates wire span, drives powered Dwemer traps via foe sensors, and gates classic traps', () => {
    const core = makeNode('core', 5960, [0, 0, 0]); // defaultClosed = true
    const plate = makeNode('plate', 5962, [3, 0, 0]);
    const gateAnd = makeNode('gate', 5965, [5, 0, 0]);
    const arcTrap = makeNode('arc', 5974, [7, 0, 0]);
    const beacon = makeNode('beacon', 5977, [8, 0, 0]);
    const bearTrap = makeClassicTrap('bear', 'bear', [6, 0, 0]);
    const farNode = makeNode('far', 5974, [CIRCUIT_MAX_SPAN + 5, 0, 0]);

    assert.equal(canWireNodes(core, farNode, []).reason, 'too_far');
    assert.equal(canWireNodes(arcTrap, core, []).reason, 'not_emitter');

    const entries = [core, plate, gateAnd, arcTrap, beacon, bearTrap];
    const wires = circuitWires();
    addCircuitWire(wires, core, gateAnd);
    addCircuitWire(wires, plate, gateAnd);
    addCircuitWire(wires, gateAnd, arcTrap);
    addCircuitWire(wires, gateAnd, beacon);
    addCircuitWire(wires, gateAnd, bearTrap);

    const piles = entries.map((e) => ({ gearId: e.id, pos: [...e.n], dead: false, items: e.items, archive: e.a, record: e.r }));
    const host = { pool: () => ({ _piles: piles }) };
    let damageTaken = 0;
    const messages = [];
    const door = {
      player: () => ({ level: 4 }),
      hurtFoe: (_f, dmg) => { damageTaken += dmg; },
      say: (m) => messages.push(m),
      sfx: () => {},
    };

    // No foe on plate -> gate OPEN -> Shock Arc off, Bear Trap disarmed!
    stepCircuitNetwork(entries, host, [], 1000, door);
    assert.equal(gateAnd.circuit.powered, false);
    assert.equal(arcTrap.circuit.powered, false);
    assert.equal(bearTrap.trap.circuitGated, true);
    assert.equal(bearTrap.trap.circuitOn, false);
    assert.equal(damageTaken, 0);

    // Foe steps near Pressure Plate (3,0,0) and within Shock Arc range (7,0,0) -> let's place foe at (4.5, 0, 0)
    // Wait: plate sensorRadius is 1.8m (distance 1.5m), arcTrap range is 3.5m (distance 2.5m)!
    const foe = { ai: { feet: [4.5, 0, 0], staggerUntil: 0 }, dead: false, entity: { health: 60 } };
    stepCircuitNetwork(entries, host, [foe], 1200, door);
    assert.equal(plate.circuit.powered, true);
    assert.equal(gateAnd.circuit.powered, true);
    assert.equal(arcTrap.circuit.powered, true);
    assert.equal(bearTrap.trap.circuitOn, true);
    assert.ok(damageTaken >= 14, `Shock Arc should deal damage, got ${damageTaken}`);
    assert.ok(messages.some((m) => m.includes('Tonal Beacon')));
    assert.ok(messages.some((m) => m.includes('Shock Arc')));

    // Open the Aetherium Power Core (master breaker) -> entire trap circuit disarms even with foe on plate!
    toggleCircuitNode(core);
    const dmgBefore = damageTaken;
    stepCircuitNetwork(entries, host, [foe], 5000, door);
    assert.equal(gateAnd.circuit.powered, false);
    assert.equal(arcTrap.circuit.powered, false);
    assert.equal(bearTrap.trap.circuitOn, false);
    assert.equal(damageTaken, dmgBefore);

    // Light emission check via collectCircuitLights when re-closed
    toggleCircuitNode(core);
    stepCircuitNetwork(entries, host, [foe], 5500, door);
    const outLights = [];
    collectCircuitLights(entries, host.pool(), [5, 0, 0], 48, outLights);
    assert.ok(outLights.length > 0, 'energized Aetherium nodes emit dynamic lights');
    assert.ok(Array.isArray(outLights[0][1].color) && outLights[0][1].color.length === 3);
  });

  it('operates Tonal Wrench, Tuning Fork, Circuit Probe, Build tab rows, and save/load persistence', () => {
    const sw = makeNode('sw', 5961, [0, 0, 0]);
    const gate = makeNode('gt', 5965, [2, 0, 0]);
    const trap = makeClassicTrap('tr', 'spikes', [4, 0, 0]);
    const entries = [sw, gate, trap];
    const logs = [];
    const say = (m) => logs.push(m);

    // Wrench: link sw -> gt -> tr
    assert.equal(runCircuitToolAction('wrench', 'primary', sw, entries, say).stage, 'start');
    assert.equal(runCircuitToolAction('wrench', 'primary', gate, entries, say).stage, 'linked');
    assert.equal(runCircuitToolAction('wrench', 'primary', gate, entries, say).stage, 'start');
    assert.equal(runCircuitToolAction('wrench', 'primary', trap, entries, say).stage, 'linked');
    assert.equal(circuitWires().length, 2);

    // Tuning Fork: cycle AND -> OR, and verify Delay cycling
    const tune1 = runCircuitToolAction('fork', 'primary', gate, entries, say);
    assert.equal(tune1.ok, true);
    assert.equal(gate.circuit.gate, 'or');

    gate.circuit.gate = 'delay';
    const dRes = cycleDelayDuration(gate);
    assert.equal(dRes.changed, true);
    assert.equal(dRes.value, 4000);
    gate.circuit.gate = 'or';

    // Wrench: toggle switch CLOSED
    const tog = runCircuitToolAction('wrench', 'toggle', sw, entries, say);
    assert.equal(tog.ok, true);
    assert.equal(tog.state, 'closed');
    assert.equal(gate.circuit.powered, true);
    assert.equal(trap.trap.circuitOn, true);

    // Probe: inspect trap
    const probe = runCircuitToolAction('probe', 'primary', trap, entries, say);
    assert.equal(probe.ok, true);
    assert.equal(probe.info.wiredClassic, true);
    assert.equal(probe.info.powered, true);
    assert.ok(probe.message.includes('ARMED'));

    // Build Mode tab rows include tools + quick toggle
    const ent = { items: [] };
    assert.equal(grantCircuitKit(ent, createGearItem), 21);
    const rows = buildCircuitTabRows({
      ctx: { entity: ent, camera: () => ({ feet: [0, 0, 0] }), host: { fromNatives: (n) => n }, say },
      entries,
      startPlacement: () => {},
      startTool: () => {},
      createItem: createGearItem,
    });
    assert.ok(rows.some((r) => r.text.includes('Tonal Wrench')));
    assert.ok(rows.some((r) => r.text.includes('Tuning Fork')));
    assert.ok(rows.some((r) => r.text.includes('Open Circuit')));

    // Save/Load round-trip via modSaveData (using live placeGear registry too)
    const e1 = addGearAt(5961, [10, 0, 10]);
    const e2 = addGearAt(5974, [12, 0, 10]);
    assert.ok(e1 && e2);
    toggleCircuitNode(e1);
    addCircuitWire(circuitWires(), e1, e2, 'a');
    evaluateCircuit(gearEntries(), circuitWires(), 100);
    const liveLights = gearLights({
      pool: () => ({
        _piles: [{ gearId: e2.id, pos: [12, 0, 10], dead: false, items: e2.items, archive: e2.a, record: e2.r }],
      }),
    }, [10, 0, 10]);
    assert.equal(liveLights.length, 1, 'gearLights includes energized circuit nodes');
    const saved = modSaveRecords();
    resetCircuitState();
    assert.equal(circuitWires().length, 0);
    restoreModSaveRecords(saved);
    assert.ok(circuitWires().some((w) => w.from === e1.id && w.to === e2.id));
    assert.ok(gearEntries().some((e) => e.id === e1.id));

    // Pruning when entry is removed
    onCircuitEntryRemoved(e1.id);
    assert.equal(circuitWires().some((w) => w.from === e1.id), false);
    disconnectCircuitWires(circuitWires(), gate.id);
    assert.equal(inspectCircuitNode(gate, circuitWires()).outCount, 0);
  });

  it('restricts Build Mode strictly to Camp, Traps, and Dwemer Aetherium Circuits', () => {
    const el = () => ({
      style: {},
      kids: [],
      append(...k) { this.kids.push(...k); },
      addEventListener() {},
      setAttribute() {},
      remove() {},
      querySelector() { return null; },
      get lastChild() { return this.kids.at(-1); },
    });
    const collectText = (n) => [n?.textContent, ...(n?.kids ?? []).flatMap(collectText)].filter(Boolean);
    const hadDoc = globalThis.document;
    const hadAdd = globalThis.addEventListener;
    const hadRem = globalThis.removeEventListener;
    let builtBar = null;
    const body = el();
    body.append = (node) => { builtBar = node; };
    globalThis.document = { createElement: el, body, getElementById: () => null };
    globalThis.addEventListener = () => {};
    globalThis.removeEventListener = () => {};
    const msgs = [];
    const ctx = {
      host: { pool: () => ({ _piles: [] }), toNatives: (p) => p, fromNatives: (n) => n, collider: () => null },
      camera: () => ({ feet: [0, 0, 0], yaw: 0 }),
      probe: () => 0,
      place: () => ({}),
      say: (m) => msgs.push(m),
      entity: { items: [createGearItem(5880, 1), createGearItem(5896, 1), createGearItem(5961, 1), createGearItem(5900, 1)] },
    };
    try {
      setGearBuildContext(ctx);
      setInteractionMode('build', { source: 'test' });
      const labels = collectText(builtBar);
      assert.ok(labels.includes('Camp'), 'Build Mode includes Camp tab');
      assert.ok(labels.includes('Traps'), 'Build Mode includes Traps tab');
      assert.ok(labels.includes('Circuits'), 'Build Mode includes Circuits tab');
      assert.ok(!labels.includes('Structures'), 'Build Mode hides Structures tab');
      assert.ok(!labels.includes('Homestead'), 'Build Mode hides Homestead tab');
      assert.ok(!labels.includes('Castle'), 'Build Mode hides Castle tab');

      // Placing a Wall (kind === 'build') in Build Mode is rejected
      const wall = createGearItem(5900, 1);
      assert.equal(beginGearPlacement(wall, ctx.entity.items, ctx), false);
      assert.ok(msgs.some((m) => m.includes('camp gear, traps, and Dwemer Aetherium circuits')));

      // Placing Camp, Trap, and Circuit items in Build Mode succeeds
      assert.equal(beginGearPlacement(createGearItem(5880, 1), ctx.entity.items, ctx), true);
      gearCancel();
      assert.equal(beginGearPlacement(createGearItem(5896, 1), ctx.entity.items, ctx), true);
      gearCancel();
      assert.equal(beginGearPlacement(createGearItem(5961, 1), ctx.entity.items, ctx), true);
      gearCancel();
    } finally {
      setInteractionMode('grab', { source: 'test-cleanup' });
      clearGearBuildContext(ctx);
      globalThis.document = hadDoc;
      globalThis.addEventListener = hadAdd;
      globalThis.removeEventListener = hadRem;
    }
  });
});
