import type { TopologyId } from '../quantum/topologies';
import type { QuantumCircuit } from '../quantum/types';

export interface AgentScenario {
  id: string;
  title: string;
  prompt: string;
  recommendedTopology: TopologyId;
  description: string;
  circuit: QuantumCircuit;
}

export const AGENT_SCENARIOS: AgentScenario[] = [
  {
    id: 'ghz-linear',
    title: '3-Qubit GHZ on Linear Hardware',
    prompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
    recommendedTopology: 'linear-5',
    description:
      'Classic Track 8 benchmark: a naive hub-and-spoke logical GHZ (q0→q1, q0→q2) violates Linear-5 adjacency. The agent synthesizes an optimal layout (q0→Q1) to eliminate SWAP overhead.',
    circuit: {
      name: '3-Qubit GHZ State',
      numQubits: 3,
      gates: [
        { id: 'ghz-1', name: 'H', targets: [0], metadata: { origin: 'logical' } },
        { id: 'ghz-2', name: 'CNOT', controls: [0], targets: [1], metadata: { origin: 'logical' } },
        { id: 'ghz-3', name: 'CNOT', controls: [0], targets: [2], metadata: { origin: 'logical' } },
      ],
    },
  },
  {
    id: 'triangle-swap',
    title: '3-Qubit Triangle Entangler (Forced SWAP)',
    prompt: 'Synthesize a 3-qubit cyclic parity circuit on Linear-5 and minimize SWAP CNOT cost',
    recommendedTopology: 'linear-5',
    description:
      'A 3-qubit cycle cannot embed onto a 1D chain without SWAPs. Watch the agent insert minimal SWAP routing, verify 100% state fidelity, and cancel redundant CNOTs.',
    circuit: {
      name: '3-Qubit Cyclic Entangler',
      numQubits: 3,
      gates: [
        { id: 'tri-1', name: 'H', targets: [0], metadata: { origin: 'logical' } },
        { id: 'tri-2', name: 'CNOT', controls: [0], targets: [1], metadata: { origin: 'logical' } },
        { id: 'tri-3', name: 'CNOT', controls: [1], targets: [2], metadata: { origin: 'logical' } },
        { id: 'tri-4', name: 'CNOT', controls: [0], targets: [2], metadata: { origin: 'logical' } },
      ],
    },
  },
  {
    id: 'teleport-tgrid',
    title: 'Quantum Teleportation + Bell Relay',
    prompt: 'Generate a 3-qubit quantum teleportation state-transfer circuit on IBM T-5',
    recommendedTopology: 't-grid-5',
    description:
      'Prepares an arbitrary Ry(π/3) payload on q0, entangles a Bell channel (q1, q2), and applies Bell-basis decoding across T-5 couplers.',
    circuit: {
      name: 'Quantum Teleportation Core',
      numQubits: 3,
      gates: [
        { id: 'tp-1', name: 'Ry', targets: [0], angle: Math.PI / 3, metadata: { origin: 'logical' } },
        { id: 'tp-2', name: 'H', targets: [1], metadata: { origin: 'logical' } },
        { id: 'tp-3', name: 'CNOT', controls: [1], targets: [2], metadata: { origin: 'logical' } },
        { id: 'tp-4', name: 'CNOT', controls: [0], targets: [1], metadata: { origin: 'logical' } },
        { id: 'tp-5', name: 'H', targets: [0], metadata: { origin: 'logical' } },
      ],
    },
  },
  {
    id: 'redundant-star',
    title: 'Phase Circuit Optimization on Star-5',
    prompt: 'Build a 4-qubit entangled phase circuit on Star-5 and prune redundant gates',
    recommendedTopology: 'star-5',
    description:
      'Contains redundant H·H pairs, unmerged Rz rotations, and leaf-to-leaf CNOTs on Star-5. The agent fuses rotations, cancels self-inverses, and routes around Q0.',
    circuit: {
      name: 'Unoptimized 4-Qubit Phase Circuit',
      numQubits: 4,
      gates: [
        { id: 'opt-1', name: 'H', targets: [0], metadata: { origin: 'logical' } },
        { id: 'opt-2', name: 'Rz', targets: [0], angle: Math.PI / 4, metadata: { origin: 'logical' } },
        { id: 'opt-3', name: 'Rz', targets: [0], angle: Math.PI / 4, metadata: { origin: 'logical' } },
        { id: 'opt-4', name: 'CNOT', controls: [1], targets: [2], metadata: { origin: 'logical' } },
        { id: 'opt-5', name: 'H', targets: [3], metadata: { origin: 'logical' } },
        { id: 'opt-6', name: 'H', targets: [3], metadata: { origin: 'logical' } },
        { id: 'opt-7', name: 'CNOT', controls: [0], targets: [3], metadata: { origin: 'logical' } },
      ],
    },
  },
];
