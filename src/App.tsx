import { useMemo } from 'react';
import { Activity, Cpu, GitBranch, Sparkles, Workflow } from 'lucide-react';
import { simulateCircuit } from './quantum/simulator';
import type { QuantumCircuit } from './quantum/types';

const AGENT_STAGES = [
  { id: 'plan', label: '1. Plan', desc: 'Parse prompt & hardware topology constraints' },
  { id: 'generate', label: '2. Generate Circuit', desc: 'Synthesize logical gates from structured schema' },
  { id: 'simulate', label: '3. Simulate / Execute', desc: 'Evaluate statevector & noisy hardware fidelity' },
  { id: 'analyze', label: '4. Analyze Noise / Depth', desc: 'Inspect coupling violations & CNOT overhead' },
  { id: 'refine', label: '5. Refine', desc: 'Route SWAPs & cancel redundant 2-qubit gates' },
];

const DEMO_GHZ_CIRCUIT: QuantumCircuit = {
  name: '3-Qubit GHZ State',
  numQubits: 3,
  gates: [
    { id: 'g1', name: 'H', targets: [0] },
    { id: 'g2', name: 'CNOT', controls: [0], targets: [1] },
    { id: 'g3', name: 'CNOT', controls: [1], targets: [2] },
  ],
};

export default function App() {
  const sim = useMemo(() => simulateCircuit(DEMO_GHZ_CIRCUIT, { shots: 1024, seed: 42 }), []);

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
            color: 'var(--success)',
          }}
        >
          <GitBranch size={15} />
          <span>Milestone 1: Statevector &amp; Noise Simulator Live</span>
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
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Activity size={20} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>
              Live Statevector Engine Preview — {DEMO_GHZ_CIRCUIT.name}
            </h2>
          </div>
          <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem', color: 'var(--muted)' }}>
            <span>Depth: {sim.metrics.depth}</span>
            <span>CNOTs: {sim.metrics.effectiveCnotCount}</span>
            <span>Est. Fidelity: {(sim.metrics.estimatedFidelity * 100).toFixed(1)}%</span>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))',
            gap: '0.65rem',
            marginTop: '1rem',
          }}
        >
          {sim.basisLabels.map((label, idx) => {
            const idealPct = sim.probabilities[idx] * 100;
            const noisyPct = sim.noisyProbabilities[idx] * 100;
            return (
              <div
                key={label}
                style={{
                  background: 'var(--panel-alt)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '0.65rem',
                }}
              >
                <div style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--accent)' }}>
                  |{label}⟩
                </div>
                <div style={{ fontSize: '0.8rem', marginTop: '0.25rem' }}>
                  Ideal: <strong>{idealPct.toFixed(1)}%</strong>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                  Noisy: {noisyPct.toFixed(1)}% ({sim.shotCounts[label]} shots)
                </div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', color: 'var(--muted)', fontSize: '0.85rem' }}>
          <Cpu size={15} color="var(--accent-2)" />
          <span>Next milestone (T+01:00): Hardware topology coupling maps, SWAP routing &amp; CNOT optimization transpiler.</span>
        </div>
      </section>
    </div>
  );
}
