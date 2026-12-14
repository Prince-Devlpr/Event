import { useMemo, useState } from 'react';
import { Activity, Cpu, GitBranch, Layers, Sparkles, Workflow } from 'lucide-react';
import { computeCircuitMetrics, simulateCircuit } from './quantum/simulator';
import { HARDWARE_TOPOLOGIES, type TopologyId } from './quantum/topologies';
import { transpileCircuit } from './quantum/transpiler';
import type { QuantumCircuit } from './quantum/types';

const AGENT_STAGES = [
  { id: 'plan', label: '1. Plan', desc: 'Parse prompt & hardware topology constraints' },
  { id: 'generate', label: '2. Generate Circuit', desc: 'Synthesize logical gates from structured schema' },
  { id: 'simulate', label: '3. Simulate / Execute', desc: 'Evaluate statevector & noisy hardware fidelity' },
  { id: 'analyze', label: '4. Analyze Noise / Depth', desc: 'Inspect coupling violations & CNOT overhead' },
  { id: 'refine', label: '5. Refine', desc: 'Route SWAPs & cancel redundant 2-qubit gates' },
];

const DEMO_TRIANGLE_CIRCUIT: QuantumCircuit = {
  name: '3-Qubit GHZ + Parity Check',
  numQubits: 3,
  gates: [
    { id: 'g1', name: 'H', targets: [0] },
    { id: 'g2', name: 'CNOT', controls: [0], targets: [1] },
    { id: 'g3', name: 'CNOT', controls: [0], targets: [2] },
    { id: 'g4', name: 'H', targets: [2] },
    { id: 'g5', name: 'H', targets: [2] },
  ],
};

export default function App() {
  const [topologyId, setTopologyId] = useState<TopologyId>('linear-5');
  const topology = useMemo(
    () => HARDWARE_TOPOLOGIES.find((t) => t.id === topologyId) ?? HARDWARE_TOPOLOGIES[0],
    [topologyId]
  );

  const sim = useMemo(
    () => simulateCircuit(DEMO_TRIANGLE_CIRCUIT, { shots: 1024, seed: 42, noise: topology.noiseProfile }),
    [topology]
  );
  const transpile = useMemo(
    () => transpileCircuit(DEMO_TRIANGLE_CIRCUIT, topology),
    [topology]
  );

  const naiveMetrics = useMemo(
    () => computeCircuitMetrics(transpile.naiveRoutedCircuit, topology.noiseProfile),
    [transpile, topology]
  );
  const optMetrics = useMemo(
    () => computeCircuitMetrics(transpile.optimizedCircuit, topology.noiseProfile),
    [transpile, topology]
  );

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
          <span>Milestone 2: Topology Transpiler &amp; SWAP Optimizer</span>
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
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '1rem',
        }}
      >
        <div
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={18} color="var(--accent-2)" />
              <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Hardware Topology Transpiler</h2>
            </div>
            <select
              value={topologyId}
              onChange={(e) => setTopologyId(e.target.value as TopologyId)}
              style={{
                background: 'var(--panel-alt)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '0.35rem 0.6rem',
                fontSize: '0.85rem',
              }}
            >
              {HARDWARE_TOPOLOGIES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginTop: '0.6rem' }}>
            {topology.description}
          </p>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '0.75rem',
              marginTop: '0.85rem',
            }}
          >
            <div style={{ background: 'var(--panel-alt)', padding: '0.8rem', borderRadius: 8 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--warn)' }}>Naive Routing</div>
              <div style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
                SWAPs: <strong>{transpile.swapsInsertedNaive}</strong> · CNOTs:{' '}
                <strong>{naiveMetrics.effectiveCnotCount}</strong>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Est. Fidelity: {(naiveMetrics.estimatedFidelity * 100).toFixed(1)}%
              </div>
            </div>
            <div style={{ background: 'var(--panel-alt)', padding: '0.8rem', borderRadius: 8 }}>
              <div style={{ fontSize: '0.78rem', color: 'var(--success)' }}>Agent Refined</div>
              <div style={{ fontSize: '0.9rem', marginTop: '0.25rem' }}>
                SWAPs: <strong>{transpile.swapsInsertedOptimized}</strong> · CNOTs:{' '}
                <strong>{optMetrics.effectiveCnotCount}</strong>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                Est. Fidelity: {(optMetrics.estimatedFidelity * 100).toFixed(1)}%
              </div>
            </div>
          </div>
          {transpile.optimizationSteps.length > 0 && (
            <ul style={{ margin: '0.85rem 0 0', paddingLeft: '1.1rem', fontSize: '0.83rem', color: 'var(--muted)' }}>
              {transpile.optimizationSteps.map((step, i) => (
                <li key={i} style={{ marginBottom: '0.25rem' }}>
                  <strong style={{ color: 'var(--text)' }}>{step.pass}:</strong> {step.description}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div
          style={{
            background: 'var(--panel)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            padding: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Activity size={18} color="var(--accent)" />
            <h2 style={{ margin: 0, fontSize: '1.05rem' }}>Statevector Preview — {DEMO_TRIANGLE_CIRCUIT.name}</h2>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: '0.55rem',
              marginTop: '1rem',
            }}
          >
            {sim.basisLabels.map((label, idx) => (
              <div
                key={label}
                style={{
                  background: 'var(--panel-alt)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '0.55rem',
                }}
              >
                <div style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--accent)' }}>
                  |{label}⟩
                </div>
                <div style={{ fontSize: '0.78rem', marginTop: '0.2rem' }}>
                  {(sim.probabilities[idx] * 100).toFixed(1)}%
                </div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', color: 'var(--muted)', fontSize: '0.83rem' }}>
            <Cpu size={15} color="var(--accent-2)" />
            <span>Next milestone (T+01:30): Autonomous Agentic Loop Engine &amp; Gemini Prompt Engineering Workbench.</span>
          </div>
        </div>
      </section>
    </div>
  );
}
