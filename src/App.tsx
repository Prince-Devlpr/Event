import { useEffect, useState } from 'react';
import { Activity, Bot, Code2, Cpu, GitBranch, Play, Sparkles, Workflow } from 'lucide-react';
import { runAgentWorkflow, type AgentRunResult } from './agent/agentEngine';
import { PROMPT_STRATEGIES, type PromptStrategyId } from './agent/promptTemplates';
import { AGENT_SCENARIOS } from './agent/scenarios';
import { HARDWARE_TOPOLOGIES, type TopologyId } from './quantum/topologies';

export default function App() {
  const [prompt, setPrompt] = useState(AGENT_SCENARIOS[0].prompt);
  const [topologyId, setTopologyId] = useState<TopologyId>(AGENT_SCENARIOS[0].recommendedTopology);
  const [strategy, setStrategy] = useState<PromptStrategyId>('agentic-cot');
  const [result, setResult] = useState<AgentRunResult | null>(null);
  const [running, setRunning] = useState(false);

  const executeAgent = async (
    nextPrompt = prompt,
    nextTopology = topologyId,
    nextStrategy = strategy
  ) => {
    setRunning(true);
    try {
      const res = await runAgentWorkflow({
        prompt: nextPrompt,
        topologyId: nextTopology,
        strategy: nextStrategy,
      });
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    void executeAgent(AGENT_SCENARIOS[0].prompt, AGENT_SCENARIOS[0].recommendedTopology, 'agentic-cot');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: '1.75rem 1.5rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          paddingBottom: '1.25rem',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: 'var(--accent)' }}>
            <Sparkles size={20} />
            <span style={{ fontSize: '0.85rem', fontWeight: 600, letterSpacing: '0.08em' }}>
              TRACK 8 • AGENTIC AI IN QUANTUM COMPUTING
            </span>
          </div>
          <h1 style={{ margin: '0.35rem 0 0', fontSize: '1.85rem' }}>Q-Agent Studio</h1>
          <p style={{ margin: '0.35rem 0 0', color: 'var(--muted)' }}>
            Autonomous AI Agent Workflow for Quantum Circuit Synthesis, Topology Routing &amp; CNOT Optimization
          </p>
        </div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.5rem 0.9rem',
            borderRadius: 999,
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            fontSize: '0.85rem',
            color: 'var(--success)',
          }}
        >
          <GitBranch size={15} />
          <span>Milestone 3: Agentic Loop &amp; Gemini Prompt Engine</span>
        </div>
      </header>

      <section
        style={{
          marginTop: '1.5rem',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '1.15rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.9rem' }}>
          {AGENT_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                setPrompt(sc.prompt);
                setTopologyId(sc.recommendedTopology);
                void executeAgent(sc.prompt, sc.recommendedTopology, strategy);
              }}
              style={{
                background: prompt === sc.prompt ? 'rgba(56, 189, 248, 0.16)' : 'var(--panel-alt)',
                color: prompt === sc.prompt ? 'var(--accent)' : 'var(--text)',
                border: `1px solid ${prompt === sc.prompt ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 8,
                padding: '0.45rem 0.75rem',
                fontSize: '0.82rem',
                cursor: 'pointer',
              }}
            >
              {sc.title}
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto', gap: '0.65rem' }}>
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe a quantum circuit & hardware goal..."
            style={{
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.6rem 0.85rem',
              fontSize: '0.9rem',
            }}
          />
          <select
            value={topologyId}
            onChange={(e) => setTopologyId(e.target.value as TopologyId)}
            style={{
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.6rem 0.75rem',
            }}
          >
            {HARDWARE_TOPOLOGIES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={strategy}
            onChange={(e) => setStrategy(e.target.value as PromptStrategyId)}
            style={{
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.6rem 0.75rem',
            }}
          >
            {PROMPT_STRATEGIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => void executeAgent()}
            disabled={running}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'var(--accent)',
              color: '#061121',
              fontWeight: 700,
              border: 'none',
              borderRadius: 8,
              padding: '0.6rem 1rem',
              cursor: 'pointer',
            }}
          >
            <Play size={16} />
            {running ? 'Running...' : 'Run Agent'}
          </button>
        </div>
      </section>

      {result && (
        <>
          <section style={{ marginTop: '1.5rem' }}>
            <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Workflow size={18} color="var(--accent-2)" />
              5-Stage Autonomous Agentic Loop Trace
            </h2>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '0.85rem',
                marginTop: '0.75rem',
              }}
            >
              {result.trace.map((step) => (
                <div
                  key={step.stage}
                  style={{
                    background: 'var(--panel)',
                    border: `1px solid ${step.status === 'warn' ? 'var(--warn)' : 'var(--border)'}`,
                    borderRadius: 12,
                    padding: '0.95rem',
                  }}
                >
                  <div
                    style={{
                      fontWeight: 600,
                      color: step.status === 'warn' ? 'var(--warn)' : 'var(--accent)',
                      fontSize: '0.9rem',
                    }}
                  >
                    {step.title}
                  </div>
                  <p style={{ fontSize: '0.84rem', margin: '0.45rem 0', lineHeight: 1.4 }}>{step.summary}</p>
                  <ul style={{ margin: 0, paddingLeft: '1rem', fontSize: '0.78rem', color: 'var(--muted)' }}>
                    {step.details.slice(0, 3).map((d, idx) => (
                      <li key={idx}>{d}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section
            style={{
              marginTop: '1.5rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
              gap: '1rem',
            }}
          >
            <div
              style={{
                background: 'var(--panel)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '1.15rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Activity size={18} color="var(--success)" />
                <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Optimization Summary</h2>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem', marginTop: '0.9rem' }}>
                <div style={{ background: 'var(--panel-alt)', padding: '0.75rem', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>CNOT Reduction</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--success)' }}>
                    -{result.cnotReduction} ({result.cnotReductionPct.toFixed(0)}%)
                  </div>
                </div>
                <div style={{ background: 'var(--panel-alt)', padding: '0.75rem', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>State Fidelity</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent)' }}>
                    {(result.unpermutedFidelity * 100).toFixed(1)}%
                  </div>
                </div>
                <div style={{ background: 'var(--panel-alt)', padding: '0.75rem', borderRadius: 8 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Noisy Fidelity Gain</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--accent-2)' }}>
                    {result.fidelityGainPct >= 0 ? '+' : ''}
                    {result.fidelityGainPct.toFixed(1)}%
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', fontSize: '0.83rem', color: 'var(--muted)' }}>
                <Cpu size={15} color="var(--accent)" />
                <span>Next milestone (T+02:00): Interactive Hardware Coupling Graph, Circuit Diff &amp; Probability Charts.</span>
              </div>
            </div>

            <div
              style={{
                background: 'var(--panel)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '1.15rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Code2 size={18} color="var(--accent-2)" />
                <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Gemini API Structured Payload Preview</h2>
              </div>
              <pre
                style={{
                  marginTop: '0.75rem',
                  background: '#060a12',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '0.75rem',
                  fontSize: '0.74rem',
                  maxHeight: 200,
                  overflow: 'auto',
                  color: '#bfe3ff',
                }}
              >
                {JSON.stringify(result.geminiPayloadPreview, null, 2)}
              </pre>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontSize: '0.8rem', color: 'var(--muted)' }}>
                <Bot size={14} color="var(--accent)" />
                <span>Uses systemInstruction + responseSchema to eliminate malformed gates.</span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
