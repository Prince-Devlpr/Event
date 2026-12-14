import { areConnected, shortestPath, type HardwareTopology } from './topologies';
import type { Complex, QuantumCircuit, QuantumGate } from './types';

export interface CouplingViolation {
  gateId: string;
  gateIndex: number;
  control: number;
  target: number;
  shortestDistance: number;
}

export interface OptimizationStep {
  pass: string;
  description: string;
  cnotDelta: number;
  gateDelta: number;
}

export interface TranspileResult {
  naiveRoutedCircuit: QuantumCircuit;
  optimizedCircuit: QuantumCircuit;
  decomposedCircuit: QuantumCircuit;
  initialLayout: number[];
  finalLayout: number[];
  violationsBefore: CouplingViolation[];
  violationsAfter: CouplingViolation[];
  swapsInsertedNaive: number;
  swapsInsertedOptimized: number;
  optimizationSteps: OptimizationStep[];
}

function getTwoQubitPair(gate: QuantumGate): [number, number] | null {
  if (gate.name === 'CNOT' || gate.name === 'CZ') {
    const control = gate.controls?.[0] ?? gate.targets[0];
    const target = gate.controls?.length ? gate.targets[0] : gate.targets[1];
    return [control, target];
  }
  if (gate.name === 'SWAP') {
    return [gate.targets[0], gate.targets[1]];
  }
  return null;
}

export function findCouplingViolations(
  circuit: QuantumCircuit,
  topology: HardwareTopology
): CouplingViolation[] {
  const violations: CouplingViolation[] = [];
  circuit.gates.forEach((gate, gateIndex) => {
    const pair = getTwoQubitPair(gate);
    if (!pair) return;
    const [a, b] = pair;
    if (!areConnected(topology, a, b)) {
      const path = shortestPath(topology, a, b);
      violations.push({
        gateId: gate.id,
        gateIndex,
        control: a,
        target: b,
        shortestDistance: path.length - 1,
      });
    }
  });
  return violations;
}

function generatePermutations(items: number[]): number[][] {
  if (items.length <= 1) return [items];
  const result: number[][] = [];
  for (let i = 0; i < items.length; i++) {
    const rest = [...items.slice(0, i), ...items.slice(i + 1)];
    for (const perm of generatePermutations(rest)) {
      result.push([items[i], ...perm]);
    }
  }
  return result;
}

function selectOptimalLayout(circuit: QuantumCircuit, topology: HardwareTopology): number[] {
  const n = circuit.numQubits;
  const trivial = Array.from({ length: n }, (_, i) => i);
  if (topology.numQubits < n) {
    throw new Error(`Topology ${topology.id} has fewer qubits than circuit (${n})`);
  }
  if (n > 5) return trivial;

  const twoQubitPairs = circuit.gates
    .map(getTwoQubitPair)
    .filter((p): p is [number, number] => p !== null);

  if (twoQubitPairs.length === 0) return trivial;

  const candidates = generatePermutations(
    Array.from({ length: topology.numQubits }, (_, i) => i)
  ).map((perm) => perm.slice(0, n));

  let bestLayout = trivial;
  let bestCost = Number.POSITIVE_INFINITY;

  for (const layout of candidates) {
    let cost = 0;
    for (const [a, b] of twoQubitPairs) {
      const dist = shortestPath(topology, layout[a], layout[b]).length - 1;
      cost += dist - 1;
    }
    // Slight tie-breaker preferring trivial identity layout when costs tie
    const identityPenalty = layout.reduce((acc, p, idx) => acc + (p === idx ? 0 : 0.001), 0);
    const total = cost + identityPenalty;
    if (total < bestCost) {
      bestCost = total;
      bestLayout = layout;
    }
  }

  return bestLayout;
}

function routeWithLayout(
  circuit: QuantumCircuit,
  topology: HardwareTopology,
  initialLayout: number[],
  idPrefix: string
): { circuit: QuantumCircuit; finalLayout: number[]; swapsInserted: number } {
  const numPhysical = Math.max(circuit.numQubits, topology.numQubits);
  const logicalToPhysical = [...initialLayout];
  const physicalToLogical = new Array<number>(numPhysical).fill(-1);
  for (let l = 0; l < logicalToPhysical.length; l++) {
    physicalToLogical[logicalToPhysical[l]] = l;
  }

  const routedGates: QuantumGate[] = [];
  let swapCounter = 0;

  for (const gate of circuit.gates) {
    const pair = getTwoQubitPair(gate);
    if (!pair) {
      const pTarget = logicalToPhysical[gate.targets[0]];
      routedGates.push({
        ...gate,
        targets: [pTarget],
      });
      continue;
    }

    const [lA, lB] = pair;
    let pA = logicalToPhysical[lA];
    const pB = logicalToPhysical[lB];

    if (!areConnected(topology, pA, pB)) {
      const path = shortestPath(topology, pA, pB);
      // Move pA along path until adjacent to pB (stop at path[path.length - 2])
      for (let step = 0; step < path.length - 2; step++) {
        const u = path[step];
        const v = path[step + 1];
        swapCounter += 1;
        routedGates.push({
          id: `${idPrefix}-swap-${swapCounter}`,
          name: 'SWAP',
          targets: [u, v],
          metadata: {
            origin: 'routed-swap',
            note: `Routed Q${u} ↔ Q${v} for ${gate.name}(q${lA}, q${lB})`,
          },
        });

        // Update logical <-> physical maps after physical SWAP(u, v)
        const logU = physicalToLogical[u];
        const logV = physicalToLogical[v];
        physicalToLogical[u] = logV;
        physicalToLogical[v] = logU;
        if (logU !== -1) logicalToPhysical[logU] = v;
        if (logV !== -1) logicalToPhysical[logV] = u;
        pA = logicalToPhysical[lA];
      }
    }

    const finalPA = logicalToPhysical[lA];
    const finalPB = logicalToPhysical[lB];

    if (gate.name === 'SWAP') {
      routedGates.push({
        ...gate,
        targets: [finalPA, finalPB],
      });
    } else {
      routedGates.push({
        ...gate,
        controls: [finalPA],
        targets: [finalPB],
      });
    }
  }

  const maxPhysicalUsed = routedGates.reduce((max, g) => {
    const qs = [...(g.controls ?? []), ...g.targets];
    return Math.max(max, ...qs);
  }, circuit.numQubits - 1);

  return {
    circuit: {
      numQubits: maxPhysicalUsed + 1,
      gates: routedGates,
      name: `${circuit.name ?? 'Circuit'} (${topology.name})`,
    },
    finalLayout: logicalToPhysical,
    swapsInserted: swapCounter,
  };
}

function samePairUnordered(a: [number, number], b: [number, number]): boolean {
  return (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
}

function isSelfInverse1Q(name: QuantumGate['name']): boolean {
  return name === 'H' || name === 'X' || name === 'Y' || name === 'Z';
}

function isRotationGate(name: QuantumGate['name']): boolean {
  return name === 'Rx' || name === 'Ry' || name === 'Rz';
}

function normalizeAngle(angle: number): number {
  const twoPi = 2 * Math.PI;
  let a = angle % twoPi;
  if (a > Math.PI) a -= twoPi;
  if (a <= -Math.PI) a += twoPi;
  return a;
}

export function optimizeCircuitGates(circuit: QuantumCircuit): {
  circuit: QuantumCircuit;
  steps: OptimizationStep[];
} {
  let gates = circuit.gates.map((g) => ({ ...g }));
  const steps: OptimizationStep[] = [];
  let changed = true;

  while (changed) {
    changed = false;
    const next: QuantumGate[] = [];

    for (let i = 0; i < gates.length; i++) {
      const curr = gates[i];
      const peek = i + 1 < gates.length ? gates[i + 1] : null;

      if (peek) {
        // 1. Self-inverse 1Q pair on same qubit: H·H, X·X, Y·Y, Z·Z
        if (
          isSelfInverse1Q(curr.name) &&
          curr.name === peek.name &&
          curr.targets[0] === peek.targets[0]
        ) {
          steps.push({
            pass: 'Self-Inverse Cancellation',
            description: `Removed redundant ${curr.name}·${peek.name} pair on Q${curr.targets[0]}`,
            cnotDelta: 0,
            gateDelta: -2,
          });
          i += 1;
          changed = true;
          continue;
        }

        // 2. Rotation fusion on same axis & qubit
        if (
          isRotationGate(curr.name) &&
          curr.name === peek.name &&
          curr.targets[0] === peek.targets[0]
        ) {
          const merged = normalizeAngle((curr.angle ?? 0) + (peek.angle ?? 0));
          if (Math.abs(merged) < 1e-9) {
            steps.push({
              pass: 'Rotation Fusion',
              description: `Cancelled inverse ${curr.name} rotations on Q${curr.targets[0]}`,
              cnotDelta: 0,
              gateDelta: -2,
            });
          } else {
            next.push({
              ...curr,
              angle: merged,
              metadata: { origin: 'optimized', note: 'Merged adjacent rotations' },
            });
            steps.push({
              pass: 'Rotation Fusion',
              description: `Merged adjacent ${curr.name} rotations on Q${curr.targets[0]}`,
              cnotDelta: 0,
              gateDelta: -1,
            });
          }
          i += 1;
          changed = true;
          continue;
        }

        // 3. Adjacent identical CNOT cancellation: CNOT(c, t) · CNOT(c, t) = I
        if (
          curr.name === 'CNOT' &&
          peek.name === 'CNOT' &&
          curr.controls?.[0] === peek.controls?.[0] &&
          curr.targets[0] === peek.targets[0]
        ) {
          steps.push({
            pass: 'CNOT Cancellation',
            description: `Cancelled adjacent CNOT(Q${curr.controls?.[0]}, Q${curr.targets[0]}) pair`,
            cnotDelta: -2,
            gateDelta: -2,
          });
          i += 1;
          changed = true;
          continue;
        }

        // 4. Adjacent SWAP cancellation
        if (
          curr.name === 'SWAP' &&
          peek.name === 'SWAP' &&
          samePairUnordered(
            [curr.targets[0], curr.targets[1]],
            [peek.targets[0], peek.targets[1]]
          )
        ) {
          steps.push({
            pass: 'SWAP Cancellation',
            description: `Cancelled adjacent SWAP(Q${curr.targets[0]}, Q${curr.targets[1]}) pair`,
            cnotDelta: -6,
            gateDelta: -2,
          });
          i += 1;
          changed = true;
          continue;
        }
      }

      next.push(curr);
    }

    gates = next;
  }

  return {
    circuit: { ...circuit, gates },
    steps,
  };
}

export function decomposeSwapsToCnots(circuit: QuantumCircuit): {
  circuit: QuantumCircuit;
  steps: OptimizationStep[];
} {
  const expanded: QuantumGate[] = [];
  let count = 0;

  for (const gate of circuit.gates) {
    if (gate.name === 'SWAP') {
      const [a, b] = gate.targets;
      count += 1;
      expanded.push(
        {
          id: `${gate.id}-c1`,
          name: 'CNOT',
          controls: [a],
          targets: [b],
          metadata: { origin: 'routed-swap', note: `SWAP #${count} decomposition (1/3)` },
        },
        {
          id: `${gate.id}-c2`,
          name: 'CNOT',
          controls: [b],
          targets: [a],
          metadata: { origin: 'routed-swap', note: `SWAP #${count} decomposition (2/3)` },
        },
        {
          id: `${gate.id}-c3`,
          name: 'CNOT',
          controls: [a],
          targets: [b],
          metadata: { origin: 'routed-swap', note: `SWAP #${count} decomposition (3/3)` },
        }
      );
    } else {
      expanded.push(gate);
    }
  }

  return optimizeCircuitGates({ ...circuit, gates: expanded });
}

export function transpileCircuit(
  circuit: QuantumCircuit,
  topology: HardwareTopology
): TranspileResult {
  const violationsBefore = findCouplingViolations(circuit, topology);
  const trivialLayout = Array.from({ length: circuit.numQubits }, (_, i) => i);
  const naive = routeWithLayout(circuit, topology, trivialLayout, 'naive');

  const optimalLayout = selectOptimalLayout(circuit, topology);
  const routed = routeWithLayout(circuit, topology, optimalLayout, 'agent');

  const optimizationSteps: OptimizationStep[] = [];
  const layoutChanged = optimalLayout.some((p, idx) => p !== idx);
  if (layoutChanged) {
    const mappingStr = optimalLayout.map((p, l) => `q${l}→Q${p}`).join(', ');
    const swapSaved = naive.swapsInserted - routed.swapsInserted;
    optimizationSteps.push({
      pass: 'Layout Synthesis',
      description: `Mapped logical qubits (${mappingStr}), saving ${Math.max(0, swapSaved)} SWAP(s)`,
      cnotDelta: -Math.max(0, swapSaved) * 3,
      gateDelta: -Math.max(0, swapSaved),
    });
  }

  const optPass = optimizeCircuitGates(routed.circuit);
  optimizationSteps.push(...optPass.steps);

  const decompPass = decomposeSwapsToCnots(optPass.circuit);
  optimizationSteps.push(...decompPass.steps);

  const violationsAfter = findCouplingViolations(optPass.circuit, topology);

  return {
    naiveRoutedCircuit: naive.circuit,
    optimizedCircuit: optPass.circuit,
    decomposedCircuit: decompPass.circuit,
    initialLayout: optimalLayout,
    finalLayout: routed.finalLayout,
    violationsBefore,
    violationsAfter,
    swapsInsertedNaive: naive.swapsInserted,
    swapsInsertedOptimized: routed.swapsInserted,
    optimizationSteps,
  };
}

/**
 * Permutes a physical statevector back to logical qubit ordering so transpiled circuits
 * can be compared directly against ideal logical reference statevectors.
 */
export function unpermuteStatevector(
  physicalSv: Complex[],
  numQubits: number,
  logicalToPhysical: number[]
): Complex[] {
  const numPhysical = Math.round(Math.log2(physicalSv.length));
  const dim = 1 << numQubits;
  const logicalSv = new Array<Complex>(dim);

  for (let lIdx = 0; lIdx < dim; lIdx++) {
    let pIdx = 0;
    for (let lQubit = 0; lQubit < numQubits; lQubit++) {
      const bit = (lIdx >> (numQubits - 1 - lQubit)) & 1;
      const pQubit = logicalToPhysical[lQubit];
      if (bit === 1) {
        pIdx |= 1 << (numPhysical - 1 - pQubit);
      }
    }
    logicalSv[lIdx] = physicalSv[pIdx];
  }

  return logicalSv;
}
