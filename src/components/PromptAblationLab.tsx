import { useEffect, useState } from 'react';
import { FlaskConical } from 'lucide-react';
import { runAgentWorkflow, type AgentRunResult } from '../agent/agentEngine';
import { PROMPT_STRATEGIES, type PromptStrategyId } from '../agent/promptTemplates';
import type { TopologyId } from '../quantum/topologies';

interface PromptAblationLabProps {
  prompt: string;
  topologyId: TopologyId;
  activeStrategy: PromptStrategyId;
  onSelectStrategy: (strategy: PromptStrategyId) => void;
}

export function PromptAblationLab({
  prompt,
  topologyId,
  activeStrategy,
  onSelectStrategy,
}: PromptAblationLabProps) {
  const [comparisons, setComparisons] = useState<Record<PromptStrategyId, AgentRunResult> | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function computeAll() {
      const results = await Promise.all(
        PROMPT_STRATEGIES.map((s) =>
          runAgentWorkflow({
            prompt,
            topologyId,
            strategy: s.id,
          })
        )
      );
      if (!cancelled) {
        setComparisons({
          'zero-shot': results[0],
          'topology-aware': results[1],
          'agentic-cot': results[2],
        });
      }
    }
    void computeAll();
    return () => {
      cancelled = true;
    };
  }, [prompt, topologyId]);

  return (
    <div
      style={{
        background: 'var(--panel)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '1.15rem',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
        <FlaskConical size={18} color="var(--accent-2)" />
        <h3 style={{ margin: 0, fontSize: '1rem' }}>Gemini Prompt Engineering Ablation Lab</h3>
      </div>
      <p style={{ margin: '0 0 0.85rem', fontSize: '0.82rem', color: 'var(--muted)' }}>
        Live comparison of how prompt design, coupling-map context, and Gemini <code>responseSchema</code> impact
        CNOT overhead and hardware fidelity on the current task.
      </p>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '0.85rem',
        }}
      >
        {PROMPT_STRATEGIES.map((info) => {
          const run = comparisons?.[info.id];
          const isSelected = activeStrategy === info.id;
          return (
            <div
              key={info.id}
              style={{
                background: isSelected ? 'rgba(56, 189, 248, 0.08)' : 'var(--panel-alt)',
                border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 10,
                padding: '0.9rem',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '0.6rem',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                  <strong style={{ fontSize: '0.9rem' }}>{info.name}</strong>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      padding: '0.18rem 0.48rem',
                      borderRadius: 999,
                      background:
                        info.id === 'agentic-cot'
                          ? 'rgba(34, 197, 94, 0.2)'
                          : info.id === 'topology-aware'
                          ? 'rgba(56, 189, 248, 0.2)'
                          : 'rgba(245, 158, 11, 0.2)',
                      color:
                        info.id === 'agentic-cot'
                          ? 'var(--success)'
                          : info.id === 'topology-aware'
                          ? 'var(--accent)'
                          : 'var(--warn)',
                    }}
                  >
                    {info.badge}
                  </span>
                </div>
                <p style={{ fontSize: '0.79rem', color: 'var(--muted)', margin: '0.4rem 0' }}>{info.description}</p>
                <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
                  {info.bestPractices.map((bp, i) => (
                    <li key={i}>{bp}</li>
                  ))}
                </ul>
              </div>

              {run && (
                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: '0.55rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '0.78rem',
                  }}
                >
                  <div>
                    CNOTs: <strong>{run.refinedSim.metrics.effectiveCnotCount}</strong> · Fidelity:{' '}
                    <strong style={{ color: 'var(--success)' }}>
                      {(run.refinedSim.metrics.estimatedFidelity * 100).toFixed(1)}%
                    </strong>
                  </div>
                  <button
                    onClick={() => onSelectStrategy(info.id)}
                    style={{
                      background: isSelected ? 'var(--accent)' : 'var(--panel)',
                      color: isSelected ? '#061121' : 'var(--text)',
                      border: '1px solid var(--border)',
                      borderRadius: 6,
                      padding: '0.25rem 0.55rem',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {isSelected ? 'Active' : 'Apply'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
