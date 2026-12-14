import { describe, expect, it } from 'vitest';
import { getTopologyById } from '../quantum/topologies';
import { runAgentWorkflow } from './agentEngine';
import { buildGeminiRequestPayload } from './promptTemplates';

describe('Autonomous Agentic Loop & Gemini Prompt Engine', () => {
  it('runs the full 5-stage agentic loop for 3-qubit GHZ on Linear-5 and reduces CNOTs', async () => {
    const result = await runAgentWorkflow({
      prompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
      topologyId: 'linear-5',
      strategy: 'agentic-cot',
    });

    expect(result.trace.map((t) => t.stage)).toEqual([
      'plan',
      'generate',
      'simulate',
      'analyze',
      'refine',
    ]);
    expect(result.transpile.violationsBefore.length).toBeGreaterThan(0);
    expect(result.transpile.violationsAfter).toHaveLength(0);
    expect(result.cnotReduction).toBe(3); // saves 1 SWAP = 3 CNOTs
    expect(result.unpermutedFidelity).toBeCloseTo(1, 6);
    expect(result.refinedSim.metrics.estimatedFidelity).toBeGreaterThan(
      result.naiveRoutedSim.metrics.estimatedFidelity
    );
  });

  it('handles forced-SWAP triangle circuit while preserving 100% logical state fidelity', async () => {
    const result = await runAgentWorkflow({
      prompt: 'Synthesize a 3-qubit cyclic parity circuit on Linear-5 and minimize SWAP CNOT cost',
      topologyId: 'linear-5',
      strategy: 'agentic-cot',
    });

    expect(result.transpile.violationsAfter).toHaveLength(0);
    expect(result.unpermutedFidelity).toBeCloseTo(1, 6);
    expect(result.transpile.swapsInsertedOptimized).toBeGreaterThan(0);
  });

  it('contrasts zero-shot baseline against agentic-cot strategy', async () => {
    const zeroShot = await runAgentWorkflow({
      prompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
      topologyId: 'linear-5',
      strategy: 'zero-shot',
    });
    const agentic = await runAgentWorkflow({
      prompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
      topologyId: 'linear-5',
      strategy: 'agentic-cot',
    });

    expect(zeroShot.refinedSim.metrics.effectiveCnotCount).toBe(5);
    expect(agentic.refinedSim.metrics.effectiveCnotCount).toBe(2);
  });

  it('builds valid Gemini API structured-output request payloads', () => {
    const topology = getTopologyById('linear-5');
    const payload = buildGeminiRequestPayload('Create a Bell state', topology, 'agentic-cot') as {
      systemInstruction: { parts: Array<{ text: string }> };
      generationConfig: { responseMimeType?: string; responseSchema?: unknown };
    };

    expect(payload.systemInstruction.parts[0].text).toContain('Linear-5 Chain');
    expect(payload.generationConfig.responseMimeType).toBe('application/json');
    expect(payload.generationConfig.responseSchema).toBeDefined();
  });
});
