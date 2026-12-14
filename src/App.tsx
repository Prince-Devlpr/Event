import { Cpu, GitBranch, Sparkles, Workflow } from 'lucide-react';

const AGENT_STAGES = [
  { id: 'plan', label: '1. Plan', desc: 'Parse prompt & hardware topology constraints' },
  { id: 'generate', label: '2. Generate Circuit', desc: 'Synthesize logical gates from structured schema' },
  { id: 'simulate', label: '3. Simulate / Execute', desc: 'Evaluate statevector & noisy hardware fidelity' },
  { id: 'analyze', label: '4. Analyze Noise / Depth', desc: 'Inspect coupling violations & CNOT overhead' },
  { id: 'refine', label: '5. Refine', desc: 'Route SWAPs & cancel redundant 2-qubit gates' },
];

export default function App() {
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '2rem 1.5rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          paddingBottom: '1.5rem',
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
          <h1 style={{ margin: '0.35rem 0 0', fontSize: '1.9rem' }}>Q-Agent Studio</h1>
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
            color: 'var(--muted)',
          }}
        >
          <GitBranch size={15} color="var(--accent)" />
          <span>Milestone 0: Foundation Scaffold</span>
        </div>
      </header>

      <section style={{ marginTop: '1.75rem' }}>
        <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Workflow size={18} color="var(--accent-2)" />
          Autonomous Quantum Agent Loop
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '0.9rem',
            marginTop: '0.85rem',
          }}
        >
          {AGENT_STAGES.map((stage) => (
            <div
              key={stage.id}
              style={{
                background: 'var(--panel)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '1rem',
              }}
            >
              <div style={{ fontWeight: 600, color: 'var(--accent)', marginBottom: '0.35rem' }}>
                {stage.label}
              </div>
              <div style={{ fontSize: '0.88rem', color: 'var(--muted)', lineHeight: 1.45 }}>
                {stage.desc}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section
        style={{
          marginTop: '1.75rem',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          gap: '1rem',
        }}
      >
        <Cpu size={28} color="var(--accent)" />
        <div>
          <div style={{ fontWeight: 600 }}>Engine Initialization In Progress</div>
          <div style={{ fontSize: '0.9rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
            Upcoming milestones will wire the live statevector simulator, hardware coupling-map transpiler,
            SWAP-routing optimizer, and Gemini prompt-engineering workbench.
          </div>
        </div>
      </section>
    </div>
  );
}
