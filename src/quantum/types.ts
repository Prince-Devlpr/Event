export type GateName =
  | 'H'
  | 'X'
  | 'Y'
  | 'Z'
  | 'S'
  | 'T'
  | 'Rx'
  | 'Ry'
  | 'Rz'
  | 'CNOT'
  | 'CZ'
  | 'SWAP';

export interface GateMetadata {
  origin?: 'logical' | 'routed-swap' | 'optimized';
  note?: string;
}

export interface QuantumGate {
  id: string;
  name: GateName;
  targets: number[];
  controls?: number[];
  angle?: number;
  metadata?: GateMetadata;
}

export interface QuantumCircuit {
  numQubits: number;
  gates: QuantumGate[];
  name?: string;
}

export interface Complex {
  re: number;
  im: number;
}

export interface NoiseConfig {
  singleQubitError: number;
  twoQubitError: number;
  readoutError: number;
}

export interface CircuitMetrics {
  gateCount: number;
  singleQubitCount: number;
  twoQubitCount: number;
  cnotCount: number;
  swapCount: number;
  effectiveCnotCount: number;
  depth: number;
  estimatedFidelity: number;
}

export interface SimulationOptions {
  shots?: number;
  noise?: NoiseConfig;
  seed?: number;
  idealReference?: Complex[];
}

export interface SimulationResult {
  statevector: Complex[];
  probabilities: number[];
  noisyProbabilities: number[];
  basisLabels: string[];
  shotCounts: Record<string, number>;
  stateFidelityVsIdeal: number;
  metrics: CircuitMetrics;
}
