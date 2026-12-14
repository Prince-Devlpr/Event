import type {
  CircuitMetrics,
  Complex,
  GateName,
  NoiseConfig,
  QuantumCircuit,
  QuantumGate,
  SimulationOptions,
  SimulationResult,
} from './types';

export const DEFAULT_NOISE_CONFIG: NoiseConfig = {
  singleQubitError: 0.001,
  twoQubitError: 0.015,
  readoutError: 0.01,
};

type Matrix2x2 = [[Complex, Complex], [Complex, Complex]];

const c = (re: number, im = 0): Complex => ({ re, im });
const cAdd = (a: Complex, b: Complex): Complex => ({ re: a.re + b.re, im: a.im + b.im });
const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cConj = (a: Complex): Complex => ({ re: a.re, im: -a.im });
const cAbs2 = (a: Complex): number => a.re * a.re + a.im * a.im;

const INV_SQRT2 = Math.SQRT1_2;

function getSingleQubitMatrix(name: GateName, angle = Math.PI / 2): Matrix2x2 {
  const half = angle / 2;
  const cosH = Math.cos(half);
  const sinH = Math.sin(half);

  switch (name) {
    case 'H':
      return [
        [c(INV_SQRT2), c(INV_SQRT2)],
        [c(INV_SQRT2), c(-INV_SQRT2)],
      ];
    case 'X':
      return [
        [c(0), c(1)],
        [c(1), c(0)],
      ];
    case 'Y':
      return [
        [c(0), c(0, -1)],
        [c(0, 1), c(0)],
      ];
    case 'Z':
      return [
        [c(1), c(0)],
        [c(0), c(-1)],
      ];
    case 'S':
      return [
        [c(1), c(0)],
        [c(0), c(0, 1)],
      ];
    case 'T':
      return [
        [c(1), c(0)],
        [c(0), c(INV_SQRT2, INV_SQRT2)],
      ];
    case 'Rx':
      return [
        [c(cosH), c(0, -sinH)],
        [c(0, -sinH), c(cosH)],
      ];
    case 'Ry':
      return [
        [c(cosH), c(-sinH)],
        [c(sinH), c(cosH)],
      ];
    case 'Rz':
      return [
        [c(cosH, -sinH), c(0)],
        [c(0), c(cosH, sinH)],
      ];
    default:
      throw new Error(`Gate ${name} is not a single-qubit matrix gate`);
  }
}

/**
 * Maps qubit index (0 = MSB in |q0 q1 ... q_{n-1}>) to its bitmask in a 2^n statevector.
 */
function qubitMask(numQubits: number, qubit: number): number {
  if (qubit < 0 || qubit >= numQubits) {
    throw new Error(`Qubit index ${qubit} out of range for ${numQubits} qubits`);
  }
  return 1 << (numQubits - 1 - qubit);
}

function applySingleQubitGate(
  sv: Complex[],
  numQubits: number,
  target: number,
  matrix: Matrix2x2
): void {
  const mask = qubitMask(numQubits, target);
  const dim = sv.length;
  for (let i = 0; i < dim; i++) {
    if ((i & mask) === 0) {
      const i0 = i;
      const i1 = i | mask;
      const a0 = sv[i0];
      const a1 = sv[i1];
      sv[i0] = cAdd(cMul(matrix[0][0], a0), cMul(matrix[0][1], a1));
      sv[i1] = cAdd(cMul(matrix[1][0], a0), cMul(matrix[1][1], a1));
    }
  }
}

function applyCNOT(sv: Complex[], numQubits: number, control: number, target: number): void {
  if (control === target) {
    throw new Error('CNOT control and target qubits must differ');
  }
  const cMask = qubitMask(numQubits, control);
  const tMask = qubitMask(numQubits, target);
  const dim = sv.length;
  for (let i = 0; i < dim; i++) {
    if ((i & cMask) !== 0 && (i & tMask) === 0) {
      const i1 = i | tMask;
      const tmp = sv[i];
      sv[i] = sv[i1];
      sv[i1] = tmp;
    }
  }
}

function applyCZ(sv: Complex[], numQubits: number, control: number, target: number): void {
  if (control === target) {
    throw new Error('CZ control and target qubits must differ');
  }
  const cMask = qubitMask(numQubits, control);
  const tMask = qubitMask(numQubits, target);
  const dim = sv.length;
  for (let i = 0; i < dim; i++) {
    if ((i & cMask) !== 0 && (i & tMask) !== 0) {
      sv[i] = { re: -sv[i].re, im: -sv[i].im };
    }
  }
}

function applySWAP(sv: Complex[], numQubits: number, qA: number, qB: number): void {
  if (qA === qB) return;
  const maskA = qubitMask(numQubits, qA);
  const maskB = qubitMask(numQubits, qB);
  const dim = sv.length;
  for (let i = 0; i < dim; i++) {
    const bitA = (i & maskA) !== 0;
    const bitB = (i & maskB) !== 0;
    if (!bitA && bitB) {
      const partner = (i | maskA) & ~maskB;
      const tmp = sv[i];
      sv[i] = sv[partner];
      sv[partner] = tmp;
    }
  }
}

export function getGateQubits(gate: QuantumGate): number[] {
  return [...(gate.controls ?? []), ...gate.targets];
}

export function computeCircuitMetrics(
  circuit: QuantumCircuit,
  noise: NoiseConfig = DEFAULT_NOISE_CONFIG
): CircuitMetrics {
  const layers = new Array<number>(circuit.numQubits).fill(0);
  const activeQubits = new Set<number>();
  let singleQubitCount = 0;
  let twoQubitCount = 0;
  let cnotCount = 0;
  let swapCount = 0;

  for (const gate of circuit.gates) {
    const qubits = getGateQubits(gate);
    const nextLayer = Math.max(...qubits.map((q) => layers[q] ?? 0)) + 1;
    for (const q of qubits) {
      layers[q] = nextLayer;
      activeQubits.add(q);
    }

    if (gate.name === 'CNOT' || gate.name === 'CZ' || gate.name === 'SWAP') {
      twoQubitCount += 1;
      if (gate.name === 'CNOT') cnotCount += 1;
      if (gate.name === 'SWAP') swapCount += 1;
    } else {
      singleQubitCount += 1;
    }
  }

  const effectiveCnotCount = cnotCount + 3 * swapCount;
  const twoQubitPrimitives = twoQubitCount + 2 * swapCount; // SWAP = 3 native 2Q gates
  const depth = layers.length > 0 ? Math.max(...layers) : 0;
  const readoutQubits = activeQubits.size > 0 ? activeQubits.size : circuit.numQubits;

  const estimatedFidelity =
    Math.pow(1 - noise.singleQubitError, singleQubitCount) *
    Math.pow(1 - noise.twoQubitError, twoQubitPrimitives) *
    Math.pow(1 - noise.readoutError, readoutQubits);

  return {
    gateCount: circuit.gates.length,
    singleQubitCount,
    twoQubitCount,
    cnotCount,
    swapCount,
    effectiveCnotCount,
    depth,
    estimatedFidelity,
  };
}

export function stateFidelity(svA: Complex[], svB: Complex[]): number {
  if (svA.length !== svB.length) return 0;
  let overlap: Complex = { re: 0, im: 0 };
  for (let i = 0; i < svA.length; i++) {
    overlap = cAdd(overlap, cMul(cConj(svA[i]), svB[i]));
  }
  return Math.min(1, cAbs2(overlap));
}

function createPrng(seed?: number): () => number {
  if (seed === undefined) return Math.random;
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function simulateCircuit(
  circuit: QuantumCircuit,
  options: SimulationOptions = {}
): SimulationResult {
  const { numQubits, gates } = circuit;
  if (numQubits < 1 || numQubits > 8) {
    throw new Error(`numQubits must be between 1 and 8 (got ${numQubits})`);
  }

  const dim = 1 << numQubits;
  const sv: Complex[] = Array.from({ length: dim }, (_, idx) =>
    idx === 0 ? { re: 1, im: 0 } : { re: 0, im: 0 }
  );

  for (const gate of gates) {
    if (gate.name === 'CNOT') {
      const control = gate.controls?.[0] ?? gate.targets[0];
      const target = gate.controls?.length ? gate.targets[0] : gate.targets[1];
      applyCNOT(sv, numQubits, control, target);
    } else if (gate.name === 'CZ') {
      const control = gate.controls?.[0] ?? gate.targets[0];
      const target = gate.controls?.length ? gate.targets[0] : gate.targets[1];
      applyCZ(sv, numQubits, control, target);
    } else if (gate.name === 'SWAP') {
      applySWAP(sv, numQubits, gate.targets[0], gate.targets[1]);
    } else {
      const matrix = getSingleQubitMatrix(gate.name, gate.angle);
      applySingleQubitGate(sv, numQubits, gate.targets[0], matrix);
    }
  }

  const probabilities = sv.map((amp) => cAbs2(amp));
  const basisLabels = Array.from({ length: dim }, (_, i) =>
    i.toString(2).padStart(numQubits, '0')
  );

  const noise = options.noise ?? DEFAULT_NOISE_CONFIG;
  const metrics = computeCircuitMetrics(circuit, noise);

  // Depolarizing channel approximation blending ideal distribution toward uniform 1/dim
  const signalWeight = metrics.estimatedFidelity;
  const uniform = 1 / dim;
  const noisyProbabilities = probabilities.map(
    (p) => signalWeight * p + (1 - signalWeight) * uniform
  );

  const shots = options.shots ?? 1024;
  const rng = createPrng(options.seed);
  const shotCounts: Record<string, number> = {};
  for (const label of basisLabels) {
    shotCounts[label] = 0;
  }

  for (let s = 0; s < shots; s++) {
    const r = rng();
    let acc = 0;
    let chosen = basisLabels[basisLabels.length - 1];
    for (let i = 0; i < dim; i++) {
      acc += noisyProbabilities[i];
      if (r <= acc) {
        chosen = basisLabels[i];
        break;
      }
    }
    shotCounts[chosen] += 1;
  }

  const stateFidelityVsIdeal = options.idealReference
    ? stateFidelity(sv, options.idealReference)
    : 1;

  return {
    statevector: sv,
    probabilities,
    noisyProbabilities,
    basisLabels,
    shotCounts,
    stateFidelityVsIdeal,
    metrics,
  };
}
