import { AlertTriangle, CheckCircle2, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { AgentStageId, AgentTraceStep } from '../agent/agentEngine';

interface AgentLoopPipelineProps {
  trace: AgentTraceStep[];
  activeStage: AgentStageId;
  onSelectStage: (stage: AgentStageId) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onReplay: () => void;
}

export function AgentLoopPipeline({
  trace,
  activeStage,
  onSelectStage,
  isPlaying,
  onTogglePlay,
  onReplay,
}: AgentLoopPipelineProps) {
  const activeStep = trace.find((t) => t.stage === activeStage) ?? trace[0];

  return (
    <div
      style={{
        background: 'var(--panel)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '1.15rem',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          marginBottom: '0.9rem',
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Autonomous Agentic Workflow Loop</h2>
          <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--muted)' }}>
            Click any stage or play the loop to watch the agent synthesize, simulate, diagnose, and refine.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={onTogglePlay}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: isPlaying ? 'rgba(245, 158, 11, 0.16)' : 'rgba(56, 189, 248, 0.16)',
              color: isPlaying ? 'var(--warn)' : 'var(--accent)',
              border: `1px solid ${isPlaying ? 'var(--warn)' : 'var(--accent)'}`,
              borderRadius: 8,
              padding: '0.4rem 0.75rem',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {isPlaying ? <Pause size={14} /> : <Play size={14} />}
            {isPlaying ? 'Pause Loop' : 'Animate Loop'}
          </button>
          <button
            onClick={onReplay}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.4rem 0.7rem',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} />
            Replay
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'stretch',
          gap: '0.45rem',
        }}
      >
        {trace.map((step, idx) => {
          const isActive = step.stage === activeStage;
          const isWarn = step.status === 'warn';
          return (
            <div
              key={step.stage}
              style={{
                display: 'flex',
                alignItems: 'center',
                flex: '1 1 170px',
                gap: '0.35rem',
              }}
            >
              <button
                onClick={() => onSelectStage(step.stage)}
                style={{
                  flex: 1,
                  textAlign: 'left',
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(56,189,248,0.18), rgba(168,85,247,0.14))'
                    : 'var(--panel-alt)',
                  border: `1px solid ${
                    isActive ? 'var(--accent)' : isWarn ? 'rgba(245, 158, 11, 0.5)' : 'var(--border)'
                  }`,
                  borderRadius: 10,
                  padding: '0.7rem 0.8rem',
                  color: 'var(--text)',
                  cursor: 'pointer',
                  transition: 'border-color 0.2s, transform 0.15s',
                  transform: isActive ? 'translateY(-1px)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.3rem' }}>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: isActive ? 'var(--accent)' : isWarn ? 'var(--warn)' : 'var(--text)',
                    }}
                  >
                    {step.title}
                  </span>
                  {isWarn ? (
                    <AlertTriangle size={14} color="var(--warn)" />
                  ) : (
                    <CheckCircle2 size={14} color={isActive ? 'var(--accent)' : 'var(--success)'} />
                  )}
                </div>
                <div
                  style={{
                    fontSize: '0.76rem',
                    color: 'var(--muted)',
                    marginTop: '0.3rem',
                    lineHeight: 1.35,
                  }}
                >
                  {step.summary}
                </div>
              </button>
              {idx < trace.length - 1 && (
                <ChevronRight
                  size={16}
                  color={isActive ? 'var(--accent)' : 'var(--border)'}
                  style={{ flexShrink: 0 }}
                />
              )}
            </div>
          );
        })}
      </div>

      {activeStep && (
        <div
          style={{
            marginTop: '0.9rem',
            background: '#080d19',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: '0.85rem 1rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: '1rem',
          }}
        >
          <div style={{ flex: '1 1 380px' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--accent)', marginBottom: '0.35rem' }}>
              Active Stage Inspector — {activeStep.title}
            </div>
            <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.82rem', color: 'var(--muted)' }}>
              {activeStep.details.map((line, i) => (
                <li key={i} style={{ marginBottom: '0.2rem' }}>
                  {line}
                </li>
              ))}
            </ul>
          </div>
          {activeStep.metricsSnapshot && (
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <div style={{ background: 'var(--panel)', padding: '0.5rem 0.75rem', borderRadius: 8 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Depth</div>
                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{activeStep.metricsSnapshot.depth}</div>
              </div>
              <div style={{ background: 'var(--panel)', padding: '0.5rem 0.75rem', borderRadius: 8 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Eff. CNOTs</div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--accent)' }}>
                  {activeStep.metricsSnapshot.effectiveCnotCount}
                </div>
              </div>
              <div style={{ background: 'var(--panel)', padding: '0.5rem 0.75rem', borderRadius: 8 }}>
                <div style={{ fontSize: '0.7rem', color: 'var(--muted)' }}>Fidelity</div>
                <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--success)' }}>
                  {(activeStep.metricsSnapshot.estimatedFidelity * 100).toFixed(1)}%
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
