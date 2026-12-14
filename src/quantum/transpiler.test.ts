import { describe, expect, it } from 'vitest';
import { computeCircuitMetrics, simulateCircuit, stateFidelity } from './simulator';
import { getTopologyById, shortestPath } from './topologies';
import {
  findCouplingViolations,
  optimizeCircuitGates,
  transpileCircuit,
  unpermuteStatevector,
} from './transpiler';
import type { QuantumCircuit } from './types';

describe('Hardware Topology & SWAP/CNOT Transpiler', () => {
  it('computes shortest paths on linear and T-grid topologies', () => {
    const linear = getTopologyById('linear-5');
    expect(shortestPath(linear, 0, 3)).toEqual([0, 1, 2, 3]);

    const tGrid = getTopologyById('t-grid-5');
    expect(shortestPath(tGrid, 0, 4)).toEqual([0, 1, 3, 4]);
  });

  it('detects coupling violations and resolves them with SWAP routing while preserving state fidelity', () => {
    const linear = getTopologyById('linear-5');
    // Triangle of CNOTs cannot all be adjacent on a 1D chain without SWAPs
    const triangle: QuantumCircuit = {
      name: '3-Qubit Triangle Entangler',
      numQubits: 3,
      gates: [
        { id: 'g1', name: 'H', targets: [0] },
        { id: 'g2', name: 'CNOT', controls: [0], targets: [1] },
        { id: 'g3', name: 'CNOT', controls: [1], targets: [2] },
        { id: 'g4', name: 'CNOT', controls: [0], targets: [2] },
      ],
    };

    const violations = findCouplingViolations(triangle, linear);
    expect(violations).toHaveLength(1);
    expect(violations[0].control).toBe(0);
    expect(violations[0].target).toBe(2);

    const result = transpileCircuit(triangle, linear);
    expect(result.violationsAfter).toHaveLength(0);
    expect(result.swapsInsertedNaive).toBeGreaterThan(0);

    const ideal = simulateCircuit(triangle);
    const routedSim = simulateCircuit(result.optimizedCircuit);
    const unpermuted = unpermuteStatevector(
      routedSim.statevector,
      triangle.numQubits,
      result.finalLayout
    );

    expect(stateFidelity(ideal.statevector, unpermuted)).toBeCloseTo(1, 6);
  });

  it('reduces SWAP count via optimal qubit layout on Linear-5 for non-linear GHZ', () => {
    const linear = getTopologyById('linear-5');
    // Logical GHZ with hub q0 connected to q1 and q2:
    // Naive layout [0,1,2] has CNOT(0,2) violation -> needs SWAP.
    // Optimal layout maps q0 -> Q1 (middle), q1 -> Q0, q2 -> Q2 -> 0 SWAPs!
    const hubGhz: QuantumCircuit = {
      name: 'Hub GHZ',
      numQubits: 3,
      gates: [
        { id: 'g1', name: 'H', targets: [0] },
        { id: 'g2', name: 'CNOT', controls: [0], targets: [1] },
        { id: 'g3', name: 'CNOT', controls: [0], targets: [2] },
      ],
    };

    const result = transpileCircuit(hubGhz, linear);
    expect(result.swapsInsertedNaive).toBe(1);
    expect(result.swapsInsertedOptimized).toBe(0);
    expect(computeCircuitMetrics(result.optimizedCircuit).effectiveCnotCount).toBe(2);
    expect(computeCircuitMetrics(result.naiveRoutedCircuit).effectiveCnotCount).toBe(5);
  });

  it('cancels redundant H, CNOT, SWAP, and merges rotation gates', () => {
    const unoptimized: QuantumCircuit = {
      numQubits: 2,
      gates: [
        { id: '1', name: 'H', targets: [0] },
        { id: '2', name: 'H', targets: [0] },
        { id: '3', name: 'Rz', targets: [1], angle: Math.PI / 4 },
        { id: '4', name: 'Rz', targets: [1], angle: Math.PI / 4 },
        { id: '5', name: 'CNOT', controls: [0], targets: [1] },
        { id: '6', name: 'CNOT', controls: [0], targets: [1] },
        { id: '7', name: 'SWAP', targets: [0, 1] },
        { id: '8', name: 'SWAP', targets: [0, 1] },
      ],
    };

    const { circuit, steps } = optimizeCircuitGates(unoptimized);
    expect(circuit.gates).toHaveLength(1);
    expect(circuit.gates[0].name).toBe('Rz');
    expect(circuit.gates[0].angle).toBeCloseTo(Math.PI / 2, 6);
    expect(steps.length).toBeGreaterThanOrEqual(4);
  });
});
