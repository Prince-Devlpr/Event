import type { HardwareTopology } from '../quantum/topologies';

export type PromptStrategyId = 'zero-shot' | 'topology-aware' | 'agentic-cot';

export interface PromptStrategyInfo {
  id: PromptStrategyId;
  name: string;
  badge: string;
  description: string;
  bestPractices: string[];
}

export const PROMPT_STRATEGIES: PromptStrategyInfo[] = [
  {
    id: 'zero-shot',
    name: 'Naive Zero-Shot',
    badge: 'Baseline',
    description:
      'Sends only the user prompt without hardware coupling edges, gate constraints, or structured JSON schema.',
    bestPractices: [
      'Prone to non-adjacent CNOT violations on NISQ chips',
      'No qubit layout planning or CNOT budget awareness',
    ],
  },
  {
    id: 'topology-aware',
    name: 'Topology-Aware + JSON Schema',
    badge: 'Structured',
    description:
      'Injects the target coupling map and enforces Gemini responseSchema for deterministic gate emission.',
    bestPractices: [
      'Explicit coupling edge list in systemInstruction',
      'Strict JSON responseSchema prevents malformed gate output',
    ],
  },
  {
    id: 'agentic-cot',
    name: 'Agentic Reflexion Loop (Recommended)',
    badge: 'Optimal',
    description:
      'Combines Chain-of-Thought layout planning, coupling-map constraints, simulator feedback, and iterative CNOT refinement.',
    bestPractices: [
      'Plans logical-to-physical qubit mapping before emitting gates',
      'Feeds simulation fidelity & violation metrics back into Refine pass',
      'Eliminates redundant self-inverse & SWAP overhead',
    ],
  },
];

export function buildGeminiSystemPrompt(
  topology: HardwareTopology,
  strategy: PromptStrategyId
): string {
  const edgeList = topology.edges.map(([u, v]) => `(${u}-${v})`).join(', ');

  if (strategy === 'zero-shot') {
    return [
      'You are a quantum computing assistant.',
      'Generate a quantum circuit as JSON for the user request.',
    ].join('\n');
  }

  const baseStructured = [
    'You are Q-Agent, an autonomous Quantum Circuit Architect & Hardware Transpiler.',
    `Target Hardware: ${topology.name} (${topology.architecture}, ${topology.numQubits} physical qubits).`,
    `Allowed Bidirectional Couplers: ${edgeList}.`,
    `Hardware Error Profile: 1Q=${(topology.noiseProfile.singleQubitError * 100).toFixed(2)}%, 2Q=${(
      topology.noiseProfile.twoQubitError * 100
    ).toFixed(2)}%.`,
    'Rules:',
    '1. Emit ONLY native gates: H, X, Y, Z, S, T, Rx, Ry, Rz, CNOT, CZ, SWAP.',
    '2. Minimize 2-qubit CNOT/SWAP count to maximize noisy hardware fidelity.',
    '3. Return strict JSON matching the provided responseSchema.',
  ];

  if (strategy === 'agentic-cot') {
    baseStructured.push(
      '4. First reason in `plan` about which physical qubit should act as the entanglement hub to minimize SWAPs.',
      '5. If non-adjacent 2Q gates remain, insert explicit SWAP gates along shortest paths and remove cancelling pairs.'
    );
  }

  return baseStructured.join('\n');
}

export const GEMINI_CIRCUIT_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['plan', 'numQubits', 'gates'],
  properties: {
    plan: {
      type: 'STRING',
      description: 'Brief step-by-step reasoning for qubit mapping and gate choice.',
    },
    numQubits: {
      type: 'INTEGER',
      description: 'Number of logical qubits required (1 to 5).',
    },
    gates: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['name', 'targets'],
        properties: {
          name: {
            type: 'STRING',
            enum: ['H', 'X', 'Y', 'Z', 'S', 'T', 'Rx', 'Ry', 'Rz', 'CNOT', 'CZ', 'SWAP'],
          },
          controls: {
            type: 'ARRAY',
            items: { type: 'INTEGER' },
          },
          targets: {
            type: 'ARRAY',
            items: { type: 'INTEGER' },
          },
          angle: {
            type: 'NUMBER',
          },
        },
      },
    },
  },
};

export function buildGeminiRequestPayload(
  userPrompt: string,
  topology: HardwareTopology,
  strategy: PromptStrategyId
): Record<string, unknown> {
  return {
    systemInstruction: {
      parts: [{ text: buildGeminiSystemPrompt(topology, strategy) }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: `Design and optimize a quantum circuit for the following request:\n"${userPrompt}"`,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: strategy === 'zero-shot' ? 0.7 : 0.15,
      ...(strategy !== 'zero-shot'
        ? {
            responseMimeType: 'application/json',
            responseSchema: GEMINI_CIRCUIT_RESPONSE_SCHEMA,
          }
        : {}),
    },
  };
}
