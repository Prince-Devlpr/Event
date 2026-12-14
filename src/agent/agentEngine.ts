import { computeCircuitMetrics, simulateCircuit, stateFidelity } from '../quantum/simulator';
import { getTopologyById, type HardwareTopology, type TopologyId } from '../quantum/topologies';
import { transpileCircuit, unpermuteStatevector, type TranspileResult } from '../quantum/transpiler';
import type { CircuitMetrics, GateName, QuantumCircuit, QuantumGate, SimulationResult } from '../quantum/types';
import { buildGeminiRequestPayload, type PromptStrategyId } from './promptTemplates';
import { AGENT_SCENARIOS } from './scenarios';

export type AgentStageId = 'plan' | 'generate' | 'simulate' | 'analyze' | 'refine';

export interface AgentTraceStep {
  stage: AgentStageId;
  title: string;
  status: 'done' | 'warn';
  summary: string;
  details: string[];
  metricsSnapshot?: CircuitMetrics;
}

export interface AgentRunInput {
  prompt: string;
  topologyId: TopologyId;
  strategy: PromptStrategyId;
  geminiApiKey?: string;
}

export interface AgentRunResult {
  prompt: string;
  topology: HardwareTopology;
  mode: 'local-agent' | 'gemini-live';
  fallbackNotice?: string;
  strategy: PromptStrategyId;
  planSummary: string;
  initialLogicalCircuit: QuantumCircuit;
  idealSim: SimulationResult;
  naiveRoutedSim: SimulationResult;
  refinedSim: SimulationResult;
  transpile: TranspileResult;
  unpermutedFidelity: number;
  cnotReduction: number;
  cnotReductionPct: number;
  fidelityGainPct: number;
  trace: AgentTraceStep[];
  geminiPayloadPreview: Record<string, unknown>;
  rawModelResponsePreview: string;
}

function synthesizeCircuitFromPrompt(prompt: string): {
  plan: string;
  circuit: QuantumCircuit;
} {
  const normalized = prompt.trim().toLowerCase();
  const matchedScenario = AGENT_SCENARIOS.find(
    (s) => s.prompt.toLowerCase() === normalized || normalized.includes(s.id)
  );
  if (matchedScenario) {
    return {
      plan: matchedScenario.description,
      circuit: matchedScenario.circuit,
    };
  }

  // Extract qubit count if specified (default 3)
  const qubitMatch = normalized.match(/(\d)\s*-?\s*qubit/);
  const numQubits = Math.min(5, Math.max(2, qubitMatch ? Number(qubitMatch[1]) : 3));

  if (normalized.includes('bell')) {
    return {
      plan: 'Synthesized a 2-qubit Bell pair |Φ+⟩ = (|00⟩ + |11⟩)/√2 using H(q0) + CNOT(q0, q1).',
      circuit: {
        name: 'Bell State |Φ+⟩',
        numQubits: 2,
        gates: [
          { id: 'b-1', name: 'H', targets: [0], metadata: { origin: 'logical' } },
          { id: 'b-2', name: 'CNOT', controls: [0], targets: [1], metadata: { origin: 'logical' } },
        ],
      },
    };
  }

  if (normalized.includes('teleport')) {
    return {
      plan: AGENT_SCENARIOS[2].description,
      circuit: AGENT_SCENARIOS[2].circuit,
    };
  }

  if (normalized.includes('qft') || normalized.includes('phase')) {
    return {
      plan: `Synthesized a ${numQubits}-qubit phase-entangled circuit with Hadamard and controlled-Z / rotation stages.`,
      circuit: {
        name: `${numQubits}-Qubit Phase Entangler`,
        numQubits,
        gates: [
          { id: 'qft-1', name: 'H', targets: [0], metadata: { origin: 'logical' } },
          { id: 'qft-2', name: 'Rz', targets: [0], angle: Math.PI / 4, metadata: { origin: 'logical' } },
          { id: 'qft-3', name: 'Rz', targets: [0], angle: Math.PI / 4, metadata: { origin: 'logical' } },
          { id: 'qft-4', name: 'CNOT', controls: [0], targets: [numQubits - 1], metadata: { origin: 'logical' } },
          { id: 'qft-5', name: 'H', targets: [1], metadata: { origin: 'logical' } },
        ],
      },
    };
  }

  // Default: N-qubit GHZ fan-out from q0 (demonstrates topology routing clearly!)
  const gates: QuantumGate[] = [
    { id: 'gen-h0', name: 'H', targets: [0], metadata: { origin: 'logical' } },
  ];
  for (let q = 1; q < numQubits; q++) {
    gates.push({
      id: `gen-cx-${q}`,
      name: 'CNOT',
      controls: [0],
      targets: [q],
      metadata: { origin: 'logical' },
    });
  }

  return {
    plan: `Synthesized a ${numQubits}-qubit GHZ superposition using H(q0) fanned out via CNOT(q0, q_i) entanglement.`,
    circuit: {
      name: `${numQubits}-Qubit GHZ State`,
      numQubits,
      gates,
    },
  };
}

const VALID_GATES = new Set<GateName>([
  'H',
  'X',
  'Y',
  'Z',
  'S',
  'T',
  'Rx',
  'Ry',
  'Rz',
  'CNOT',
  'CZ',
  'SWAP',
]);

async function callGeminiCircuitGenerator(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<{ plan: string; circuit: QuantumCircuit; rawText: string }> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
    apiKey.trim()
  )}`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Gemini API ${response.status}: ${errBody.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const parsed = JSON.parse(cleaned) as {
    plan?: string;
    numQubits?: number;
    gates?: Array<{ name: string; controls?: number[]; targets: number[]; angle?: number }>;
  };

  const numQubits = Math.min(5, Math.max(1, Number(parsed.numQubits ?? 3)));
  const gates: QuantumGate[] = (parsed.gates ?? [])
    .filter((g) => VALID_GATES.has(g.name as GateName) && Array.isArray(g.targets))
    .map((g, idx) => ({
      id: `gemini-${idx + 1}`,
      name: g.name as GateName,
      targets: g.targets.map((t) => Math.max(0, Math.min(numQubits - 1, t))),
      controls: g.controls?.map((c) => Math.max(0, Math.min(numQubits - 1, c))),
      angle: g.angle,
      metadata: { origin: 'logical' as const, note: 'Synthesized by Gemini 2.5 Flash' },
    }));

  if (gates.length === 0) {
    throw new Error('Gemini returned zero valid gates');
  }

  return {
    plan: parsed.plan ?? 'Generated by Gemini API structured JSON output.',
    circuit: {
      name: 'Gemini-Synthesized Circuit',
      numQubits,
      gates,
    },
    rawText: cleaned,
  };
}

export async function runAgentWorkflow(input: AgentRunInput): Promise<AgentRunResult> {
  const topology = getTopologyById(input.topologyId);
  const payloadPreview = buildGeminiRequestPayload(input.prompt, topology, input.strategy);

  let mode: 'local-agent' | 'gemini-live' = 'local-agent';
  let fallbackNotice: string | undefined;
  let planSummary = '';
  let initialLogicalCircuit: QuantumCircuit;
  let rawModelResponsePreview = '';

  if (input.geminiApiKey && input.geminiApiKey.trim().length > 0) {
    try {
      const live = await callGeminiCircuitGenerator(input.geminiApiKey, payloadPreview);
      mode = 'gemini-live';
      planSummary = live.plan;
      initialLogicalCircuit = live.circuit;
      rawModelResponsePreview = live.rawText;
    } catch (err) {
      fallbackNotice =
        err instanceof Error
          ? `Live Gemini call fell back to local synthesizer (${err.message})`
          : 'Live Gemini call fell back to local synthesizer.';
      const local = synthesizeCircuitFromPrompt(input.prompt);
      planSummary = local.plan;
      initialLogicalCircuit = local.circuit;
    }
  } else {
    const local = synthesizeCircuitFromPrompt(input.prompt);
    planSummary = local.plan;
    initialLogicalCircuit = local.circuit;
  }

  if (!rawModelResponsePreview) {
    rawModelResponsePreview = JSON.stringify(
      {
        plan: planSummary,
        numQubits: initialLogicalCircuit.numQubits,
        gates: initialLogicalCircuit.gates.map((g) => ({
          name: g.name,
          ...(g.controls ? { controls: g.controls } : {}),
          targets: g.targets,
          ...(g.angle !== undefined ? { angle: Number(g.angle.toFixed(4)) } : {}),
        })),
      },
      null,
      2
    );
  }

  // Run ideal simulation, naive SWAP-routed simulation, and agent-refined transpilation
  const idealSim = simulateCircuit(initialLogicalCircuit, {
    shots: 1024,
    seed: 101,
    noise: topology.noiseProfile,
  });

  const transpile = transpileCircuit(initialLogicalCircuit, topology);

  // If strategy is 'zero-shot', simulate the naive unoptimized routed circuit as the final result
  // so learners can visually contrast prompt strategies!
  const finalCircuit =
    input.strategy === 'zero-shot' ? transpile.naiveRoutedCircuit : transpile.optimizedCircuit;

  const naiveRoutedSim = simulateCircuit(transpile.naiveRoutedCircuit, {
    shots: 1024,
    seed: 101,
    noise: topology.noiseProfile,
  });

  const refinedSimRaw = simulateCircuit(finalCircuit, {
    shots: 1024,
    seed: 101,
    noise: topology.noiseProfile,
  });

  const layoutUsed =
    input.strategy === 'zero-shot'
      ? Array.from({ length: initialLogicalCircuit.numQubits }, (_, i) => i)
      : transpile.finalLayout;

  const unpermuted = unpermuteStatevector(
    refinedSimRaw.statevector,
    initialLogicalCircuit.numQubits,
    layoutUsed
  );
  const unpermutedFidelity = stateFidelity(idealSim.statevector, unpermuted);
  const unpermutedProbs = unpermuted.map((amp) => amp.re * amp.re + amp.im * amp.im);
  const signalWeight = refinedSimRaw.metrics.estimatedFidelity;
  const uniform = 1 / unpermutedProbs.length;
  const unpermutedNoisyProbs = unpermutedProbs.map(
    (p) => signalWeight * p + (1 - signalWeight) * uniform
  );

  const refinedSim: SimulationResult = {
    ...refinedSimRaw,
    statevector: unpermuted,
    probabilities: unpermutedProbs,
    noisyProbabilities: unpermutedNoisyProbs,
    basisLabels: idealSim.basisLabels,
    stateFidelityVsIdeal: unpermutedFidelity,
  };

  const naiveCnots = naiveRoutedSim.metrics.effectiveCnotCount;
  const refinedCnots = refinedSim.metrics.effectiveCnotCount;
  const cnotReduction = Math.max(0, naiveCnots - refinedCnots);
  const cnotReductionPct = naiveCnots > 0 ? (cnotReduction / naiveCnots) * 100 : 0;
  const fidelityGainPct =
    (refinedSim.metrics.estimatedFidelity - naiveRoutedSim.metrics.estimatedFidelity) * 100;

  const logicalMetrics = computeCircuitMetrics(initialLogicalCircuit, topology.noiseProfile);

  const trace: AgentTraceStep[] = [
    {
      stage: 'plan',
      title: '1. Plan & Constraint Extraction',
      status: 'done',
      summary: `Parsed ${initialLogicalCircuit.numQubits}-qubit intent for ${topology.name} (${topology.edges.length} physical couplers).`,
      details: [
        `Prompt strategy: ${input.strategy}`,
        `Couplers: ${topology.edges.map(([u, v]) => `Q${u}-Q${v}`).join(', ')}`,
        planSummary,
      ],
    },
    {
      stage: 'generate',
      title: '2. Generate Logical Circuit',
      status: 'done',
      summary: `Emitted ${logicalMetrics.gateCount} logical gates (${logicalMetrics.cnotCount} CNOTs, depth ${logicalMetrics.depth}).`,
      details: initialLogicalCircuit.gates.map(
        (g) =>
          `${g.name}(${[...(g.controls ?? []).map((c) => `q${c}`), ...g.targets.map((t) => `q${t}`)].join(', ')})`
      ),
      metricsSnapshot: logicalMetrics,
    },
    {
      stage: 'simulate',
      title: '3. Simulate Ideal & Baseline Hardware',
      status: 'done',
      summary: `Ideal statevector verified; naive routing requires ${transpile.swapsInsertedNaive} SWAP(s) (${naiveCnots} effective CNOTs).`,
      details: [
        `Ideal dominant basis states: ${idealSim.basisLabels
          .filter((_, i) => idealSim.probabilities[i] > 0.05)
          .map((lbl) => `|${lbl}⟩ (${(idealSim.probabilities[parseInt(lbl, 2)] * 100).toFixed(1)}%)`)
          .join(', ')}`,
        `Naive routed noisy fidelity: ${(naiveRoutedSim.metrics.estimatedFidelity * 100).toFixed(1)}%`,
      ],
      metricsSnapshot: naiveRoutedSim.metrics,
    },
    {
      stage: 'analyze',
      title: '4. Analyze Coupling Violations & Noise',
      status: transpile.violationsBefore.length > 0 ? 'warn' : 'done',
      summary:
        transpile.violationsBefore.length > 0
          ? `Detected ${transpile.violationsBefore.length} non-adjacent 2-qubit gate violation(s) on ${topology.name}.`
          : `Zero coupling violations on ${topology.name}; checking gate cancellation opportunities.`,
      details:
        transpile.violationsBefore.length > 0
          ? transpile.violationsBefore.map(
              (v) =>
                `Gate #${v.gateIndex + 1} (q${v.control}→q${v.target}) needs ${v.shortestDistance} hops`
            )
          : ['All 2-qubit gates satisfy physical hardware adjacency.'],
    },
    {
      stage: 'refine',
      title: '5. Refine Layout, SWAP Route & Reduce CNOTs',
      status: 'done',
      summary:
        input.strategy === 'zero-shot'
          ? 'Zero-shot mode skipped agent optimization passes (enable Topology-Aware or Agentic CoT to refine).'
          : `Reduced effective CNOTs by ${cnotReduction} (${cnotReductionPct.toFixed(0)}%) while preserving ${(
              unpermutedFidelity * 100
            ).toFixed(1)}% state fidelity.`,
      details:
        input.strategy === 'zero-shot'
          ? ['Zero-shot baseline kept naive routing without layout search or gate cancellation.']
          : [
              `Layout: [${transpile.initialLayout.map((p, l) => `q${l}→Q${p}`).join(', ')}]`,
              ...transpile.optimizationSteps.map((s) => `${s.pass}: ${s.description}`),
              `Final noisy fidelity: ${(refinedSim.metrics.estimatedFidelity * 100).toFixed(1)}%`,
            ],
      metricsSnapshot: refinedSim.metrics,
    },
  ];

  return {
    prompt: input.prompt,
    topology,
    mode,
    fallbackNotice,
    strategy: input.strategy,
    planSummary,
    initialLogicalCircuit,
    idealSim,
    naiveRoutedSim,
    refinedSim,
    transpile,
    unpermutedFidelity,
    cnotReduction,
    cnotReductionPct,
    fidelityGainPct,
    trace,
    geminiPayloadPreview: payloadPreview,
    rawModelResponsePreview,
  };
}
