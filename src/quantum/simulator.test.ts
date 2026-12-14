import { describe, expect, it } from 'vitest';
import { computeCircuitMetrics, simulateCircuit, stateFidelity } from './simulator';
import type { QuantumCircuit } from './types';

describe('Quantum Statevector Simulator', () => {
  it('prepares a 2-qubit Bell state |00> + |11> / sqrt(2)', () => {
    const bell: QuantumCircuit = {
      numQubits: 2,
      gates: [
        { id: 'g1', name: 'H', targets: [0] },
        { id: 'g2', name: 'CNOT', controls: [0], targets: [1] },
      ],
    };

    const result = simulateCircuit(bell, { shots: 512, seed: 42 });
    expect(result.probabilities[0]).toBeCloseTo(0.5, 6);
    expect(result.probabilities[1]).toBeCloseTo(0, 6);
    expect(result.probabilities[2]).toBeCloseTo(0, 6);
    expect(result.probabilities[3]).toBeCloseTo(0.5, 6);
    expect(result.metrics.depth).toBe(2);
    expect(result.metrics.cnotCount).toBe(1);
    const totalShots = Object.values(result.shotCounts).reduce((a, b) => a + b, 0);
    expect(totalShots).toBe(512);
  });

  it('prepares a 3-qubit GHZ state |000> + |111> / sqrt(2)', () => {
    const ghz: QuantumCircuit = {
      numQubits: 3,
      gates: [
        { id: 'g1', name: 'H', targets: [0] },
        { id: 'g2', name: 'CNOT', controls: [0], targets: [1] },
        { id: 'g3', name: 'CNOT', controls: [1], targets: [2] },
      ],
    };

    const result = simulateCircuit(ghz, { seed: 7 });
    expect(result.basisLabels).toEqual(['000', '001', '010', '011', '100', '101', '110', '111']);
    expect(result.probabilities[0]).toBeCloseTo(0.5, 6);
    expect(result.probabilities[7]).toBeCloseTo(0.5, 6);
    expect(result.metrics.depth).toBe(3);
    expect(result.metrics.effectiveCnotCount).toBe(2);
  });

  it('correctly applies SWAP and rotation gates', () => {
    const circuit: QuantumCircuit = {
      numQubits: 2,
      gates: [
        { id: 'g1', name: 'X', targets: [0] },
        { id: 'g2', name: 'SWAP', targets: [0, 1] },
      ],
    };
    const res = simulateCircuit(circuit);
    // |10> swapped becomes |01> (index 1)
    expect(res.probabilities[1]).toBeCloseTo(1, 6);
    expect(res.metrics.effectiveCnotCount).toBe(3);

    const rxCircuit: QuantumCircuit = {
      numQubits: 1,
      gates: [{ id: 'r1', name: 'Rx', targets: [0], angle: Math.PI }],
    };
    const rxRes = simulateCircuit(rxCircuit);
    expect(rxRes.probabilities[1]).toBeCloseTo(1, 6);
  });

  it('verifies fidelity equivalence between logical and SWAP-routed circuits', () => {
    const logical: QuantumCircuit = {
      numQubits: 3,
      gates: [
        { id: 'g1', name: 'H', targets: [0] },
        { id: 'g2', name: 'CNOT', controls: [0], targets: [2] },
      ],
    };
    const routed: QuantumCircuit = {
      numQubits: 3,
      gates: [
        { id: 'g1', name: 'H', targets: [0] },
        { id: 's1', name: 'SWAP', targets: [0, 1] },
        { id: 'g2', name: 'CNOT', controls: [1], targets: [2] },
        { id: 's2', name: 'SWAP', targets: [0, 1] },
      ],
    };

    const ideal = simulateCircuit(logical);
    const routedRes = simulateCircuit(routed, { idealReference: ideal.statevector });

    expect(routedRes.stateFidelityVsIdeal).toBeCloseTo(1, 6);
    expect(stateFidelity(ideal.statevector, routedRes.statevector)).toBeCloseTo(1, 6);
    expect(routedRes.metrics.estimatedFidelity).toBeLessThan(ideal.metrics.estimatedFidelity);
    expect(computeCircuitMetrics(routed).effectiveCnotCount).toBe(7);
  });
});
