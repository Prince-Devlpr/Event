import { BookOpen, ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { AgentStageId } from '../agent/agentEngine';
import type { PromptStrategyId } from '../agent/promptTemplates';
import type { TopologyId } from '../quantum/topologies';

export interface TutorialStepConfig {
  title: string;
  lesson: string;
  takeaway: string;
  scenarioPrompt: string;
  topologyId: TopologyId;
  strategy: PromptStrategyId;
  focusStage: AgentStageId;
}

export const TUTORIAL_STEPS: TutorialStepConfig[] = [
  {
    title: '1. Why Logical Circuits Fail on Real Hardware',
    lesson:
      'A textbook 3-qubit GHZ circuit fans out CNOT(q0, q1) and CNOT(q0, q2). On a 1D Linear-5 superconducting chip (0-1-2-3-4), Q0 and Q2 are not physically connected.',
    takeaway: 'Look at Stage 4 (Analyze) and the red dashed violation arc on the Hardware Coupling Map.',
    scenarioPrompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
    topologyId: 'linear-5',
    strategy: 'zero-shot',
    focusStage: 'analyze',
  },
  {
    title: '2. The Hidden Noise Cost of Naive SWAP Routing',
    lesson:
      'If a naive compiler keeps identity mapping [q0→Q0, q1→Q1, q2→Q2], it must insert a SWAP(Q0, Q1) gate. On superconducting hardware, each SWAP decomposes into 3 noisy CNOTs.',
    takeaway: 'Notice how Naive Routing jumps from 2 CNOTs to 5 effective CNOTs, reducing noisy fidelity.',
    scenarioPrompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
    topologyId: 'linear-5',
    strategy: 'zero-shot',
    focusStage: 'simulate',
  },
  {
    title: '3. Gemini Prompt Engineering & Structured Outputs',
    lesson:
      'By injecting the hardware coupling edges into Gemini systemInstruction and enforcing responseSchema (application/json) at low temperature (0.15), the LLM reasons about qubit topology before emitting gates.',
    takeaway: 'Inspect the Gemini API Request & Prompt Ablation Lab below to compare strategies.',
    scenarioPrompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
    topologyId: 'linear-5',
    strategy: 'topology-aware',
    focusStage: 'generate',
  },
  {
    title: '4. Agentic Reflexion: Layout Synthesis Eliminates SWAPs',
    lesson:
      'In Agentic CoT mode, the Refine pass evaluates qubit interaction graphs and maps hub qubit q0 → Q1 (center of Q0-Q1-Q2). Both CNOTs become native adjacent operations—0 SWAPs needed!',
    takeaway: 'Compare "2. Naive Routed" vs "3. Agent Refined" in the Circuit Diff panel (-60% CNOTs).',
    scenarioPrompt: 'Create a 3-qubit GHZ state optimized for linear hardware connectivity',
    topologyId: 'linear-5',
    strategy: 'agentic-cot',
    focusStage: 'refine',
  },
  {
    title: '5. Forced SWAPs & CNOT Cancellation (Cyclic Entangler)',
    lesson:
      'For a 3-qubit cycle (q0-q1-q2-q0) on Linear-5, no layout avoids a SWAP. The agent inserts the shortest-path SWAP, cancels adjacent inverse gates, and proves 100.0% logical state fidelity.',
    takeaway: 'Check "4. Native CNOTs" and Measurement Distribution to confirm exact state preservation.',
    scenarioPrompt: 'Synthesize a 3-qubit cyclic parity circuit on Linear-5 and minimize SWAP CNOT cost',
    topologyId: 'linear-5',
    strategy: 'agentic-cot',
    focusStage: 'refine',
  },
];

interface TutorialOverlayProps {
  stepIndex: number;
  onSelectStep: (idx: number) => void;
  onClose: () => void;
}

export function TutorialOverlay({ stepIndex, onSelectStep, onClose }: TutorialOverlayProps) {
  const step = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];

  return (
    <div
      style={{
        marginTop: '1.15rem',
        background: 'linear-gradient(135deg, rgba(56, 189, 248, 0.12), rgba(168, 85, 247, 0.12))',
        border: '1px solid var(--accent)',
        borderRadius: 14,
        padding: '1.05rem 1.2rem',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent)' }}>
          <BookOpen size={17} />
          <span style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.05em' }}>
            GUIDED INTERACTIVE TUTORIAL ({stepIndex + 1} / {TUTORIAL_STEPS.length})
          </span>
        </div>
        <button
          onClick={onClose}
          title="Close Tutorial"
          style={{
            background: 'transparent',
            border: '1px solid var(--border)',
            borderRadius: 6,
            color: 'var(--muted)',
            padding: '0.25rem',
            cursor: 'pointer',
            display: 'flex',
          }}
        >
          <X size={14} />
        </button>
      </div>

      <h3 style={{ margin: '0.55rem 0 0.35rem', fontSize: '1.05rem' }}>{step.title}</h3>
      <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text)' }}>{step.lesson}</p>
      <p style={{ margin: '0.4rem 0 0', fontSize: '0.82rem', color: 'var(--accent)' }}>
        <strong>Try inspecting:</strong> {step.takeaway}
      </p>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: '0.85rem',
          gap: '0.5rem',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: '0.35rem' }}>
          {TUTORIAL_STEPS.map((s, idx) => (
            <button
              key={s.title}
              onClick={() => onSelectStep(idx)}
              style={{
                width: 28,
                height: 28,
                borderRadius: 999,
                border: `1px solid ${idx === stepIndex ? 'var(--accent)' : 'var(--border)'}`,
                background: idx === stepIndex ? 'var(--accent)' : 'var(--panel)',
                color: idx === stepIndex ? '#061121' : 'var(--muted)',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
              }}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            disabled={stepIndex === 0}
            onClick={() => onSelectStep(Math.max(0, stepIndex - 1))}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: 'var(--panel)',
              color: stepIndex === 0 ? 'var(--border)' : 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.35rem 0.7rem',
              fontSize: '0.8rem',
              cursor: stepIndex === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <ChevronLeft size={14} /> Prev
          </button>
          <button
            disabled={stepIndex === TUTORIAL_STEPS.length - 1}
            onClick={() => onSelectStep(Math.min(TUTORIAL_STEPS.length - 1, stepIndex + 1))}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.25rem',
              background: stepIndex === TUTORIAL_STEPS.length - 1 ? 'var(--panel)' : 'var(--accent)',
              color: stepIndex === TUTORIAL_STEPS.length - 1 ? 'var(--border)' : '#061121',
              fontWeight: 700,
              border: 'none',
              borderRadius: 8,
              padding: '0.35rem 0.75rem',
              fontSize: '0.8rem',
              cursor: stepIndex === TUTORIAL_STEPS.length - 1 ? 'not-allowed' : 'pointer',
            }}
          >
            Next <ChevronRight size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
