import type { NoiseConfig } from './types';

export type TopologyId = 'linear-5' | 'ring-5' | 'star-5' | 't-grid-5' | 'all-to-all';

export interface QubitNode {
  id: number;
  label: string;
  x: number;
  y: number;
}

export type CouplingEdge = [number, number];

export interface HardwareTopology {
  id: TopologyId;
  name: string;
  architecture: string;
  numQubits: number;
  nodes: QubitNode[];
  edges: CouplingEdge[];
  noiseProfile: NoiseConfig;
  description: string;
}

export const HARDWARE_TOPOLOGIES: HardwareTopology[] = [
  {
    id: 'linear-5',
    name: 'Linear-5 Chain',
    architecture: '1D Nearest-Neighbor Superconducting',
    numQubits: 5,
    nodes: [
      { id: 0, label: 'Q0', x: 40, y: 110 },
      { id: 1, label: 'Q1', x: 115, y: 110 },
      { id: 2, label: 'Q2', x: 190, y: 110 },
      { id: 3, label: 'Q3', x: 265, y: 110 },
      { id: 4, label: 'Q4', x: 340, y: 110 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
    ],
    noiseProfile: { singleQubitError: 0.001, twoQubitError: 0.018, readoutError: 0.012 },
    description:
      'Strict 1D chain (0-1-2-3-4). Any non-adjacent 2-qubit interaction requires SWAP routing across intermediate qubits.',
  },
  {
    id: 't-grid-5',
    name: 'IBM-Style T-5',
    architecture: 'Planar T-Coupler Topology',
    numQubits: 5,
    nodes: [
      { id: 0, label: 'Q0', x: 80, y: 65 },
      { id: 1, label: 'Q1', x: 190, y: 65 },
      { id: 2, label: 'Q2', x: 300, y: 65 },
      { id: 3, label: 'Q3', x: 190, y: 155 },
      { id: 4, label: 'Q4', x: 300, y: 155 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
    ],
    noiseProfile: { singleQubitError: 0.0008, twoQubitError: 0.014, readoutError: 0.01 },
    description:
      'Branching planar chip with Q1 acting as a central hub, reducing SWAP distance for 3- to 5-qubit entangled states.',
  },
  {
    id: 'ring-5',
    name: 'Ring-5 Loop',
    architecture: 'Cyclic Coupler Topology',
    numQubits: 5,
    nodes: [
      { id: 0, label: 'Q0', x: 190, y: 38 },
      { id: 1, label: 'Q1', x: 285, y: 92 },
      { id: 2, label: 'Q2', x: 250, y: 175 },
      { id: 3, label: 'Q3', x: 130, y: 175 },
      { id: 4, label: 'Q4', x: 95, y: 92 },
    ],
    edges: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 0],
    ],
    noiseProfile: { singleQubitError: 0.0009, twoQubitError: 0.015, readoutError: 0.01 },
    description:
      'Closed 5-qubit ring topology providing wrap-around connectivity so maximum shortest-path distance is 2 hops.',
  },
  {
    id: 'star-5',
    name: 'Star-5 Hub',
    architecture: 'Central Bus Resonator',
    numQubits: 5,
    nodes: [
      { id: 0, label: 'Q0', x: 190, y: 110 },
      { id: 1, label: 'Q1', x: 95, y: 50 },
      { id: 2, label: 'Q2', x: 285, y: 50 },
      { id: 3, label: 'Q3', x: 95, y: 170 },
      { id: 4, label: 'Q4', x: 285, y: 170 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
    noiseProfile: { singleQubitError: 0.001, twoQubitError: 0.016, readoutError: 0.011 },
    description:
      'Q0 sits at the center of a star resonator. Leaf-to-leaf CNOTs must route through Q0 unless mapped intelligently.',
  },
  {
    id: 'all-to-all',
    name: 'Trapped-Ion All-to-All',
    architecture: 'Fully Connected Ion Trap',
    numQubits: 5,
    nodes: [
      { id: 0, label: 'Q0', x: 190, y: 38 },
      { id: 1, label: 'Q1', x: 285, y: 92 },
      { id: 2, label: 'Q2', x: 250, y: 175 },
      { id: 3, label: 'Q3', x: 130, y: 175 },
      { id: 4, label: 'Q4', x: 95, y: 92 },
    ],
    edges: [
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
      [3, 4],
    ],
    noiseProfile: { singleQubitError: 0.0005, twoQubitError: 0.01, readoutError: 0.008 },
    description:
      'Idealized trapped-ion connectivity where every qubit pair interacts directly with zero SWAP overhead.',
  },
];

export function getTopologyById(id: TopologyId): HardwareTopology {
  const found = HARDWARE_TOPOLOGIES.find((t) => t.id === id);
  if (!found) {
    throw new Error(`Unknown topology id: ${id}`);
  }
  return found;
}

export function areConnected(topology: HardwareTopology, qA: number, qB: number): boolean {
  if (qA === qB) return true;
  return topology.edges.some(([u, v]) => (u === qA && v === qB) || (u === qB && v === qA));
}

export function shortestPath(topology: HardwareTopology, src: number, dst: number): number[] {
  if (src === dst) return [src];
  const adj = new Map<number, number[]>();
  for (const node of topology.nodes) {
    adj.set(node.id, []);
  }
  for (const [u, v] of topology.edges) {
    adj.get(u)?.push(v);
    adj.get(v)?.push(u);
  }

  const queue: number[][] = [[src]];
  const visited = new Set<number>([src]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const curr = path[path.length - 1];
    for (const next of adj.get(curr) ?? []) {
      if (next === dst) {
        return [...path, next];
      }
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }

  throw new Error(`No path between Q${src} and Q${dst} in topology ${topology.id}`);
}
