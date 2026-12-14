import { describe, expect, it } from 'vitest';
import { runAgentWorkflow } from '../agent/agentEngine';
import { AGENT_SCENARIOS } from '../agent/scenarios';
import { HARDWARE_TOPOLOGIES } from './topologies';
import { circuitToOpenQasm } from './qasm';

describe('OpenQASM 2.0 Export & Cross-Topology Invariants', () => {
  it('exports valid OpenQASM 2.0 header, registers, gates, and measurements', () => {
    const qasm = circuitToOpenQasm(AGENT_SCENARIOS[0].circuit);
    expect(qasm).toContain('OPENQASM 2.0;');
    expect(qasm).toContain('include "qelib1.inc";');
    expect(qasm).toContain('qreg q[3];');
    expect(qasm).toContain('h q[0];');
    expect(qasm).toContain('cx q[0],q[1];');
    expect(qasm).toContain('measure q[2] -> c[2];');
  });

  it('guarantees zero coupling violations and 100% logical fidelity across all scenarios and topologies', async () => {
    for (const scenario of AGENT_SCENARIOS) {
      for (const topology of HARDWARE_TOPOLOGIES) {
        const res = await runAgentWorkflow({
          prompt: scenario.prompt,
          topologyId: topology.id,
          strategy: 'agentic-cot',
        });

        expect(res.transpile.violationsAfter).toHaveLength(0);
        expect(res.unpermutedFidelity).toBeCloseTo(1, 5);
        expect(res.refinedSim.metrics.effectiveCnotCount).toBeLessThanOrEqual(
          res.naiveRoutedSim.metrics.effectiveCnotCount
        );
      }
    }
  });
});
