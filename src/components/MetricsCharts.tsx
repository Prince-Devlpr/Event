import type { AgentRunResult } from '../agent/agentEngine';
import { computeCircuitMetrics } from '../quantum/simulator';

interface MetricsChartsProps {
  result: AgentRunResult;
}

export function MetricsCharts({ result }: MetricsChartsProps) {
  const logicalMetrics = computeCircuitMetrics(result.initialLogicalCircuit, result.topology.noiseProfile);
  const naiveMetrics = result.naiveRoutedSim.metrics;
  const refinedMetrics = result.refinedSim.metrics;

  const maxCnots = Math.max(1, logicalMetrics.effectiveCnotCount, naiveMetrics.effectiveCnotCount, refinedMetrics.effectiveCnotCount);

  const bars = [
    {
      label: 'Logical (Ideal, Unrouted)',
      cnots: logicalMetrics.effectiveCnotCount,
      depth: logicalMetrics.depth,
      fidelity: logicalMetrics.estimatedFidelity * 100,
      color: '#64748b',
    },
    {
      label: 'Naive SWAP-Routed',
      cnots: naiveMetrics.effectiveCnotCount,
      depth: naiveMetrics.depth,
      fidelity: naiveMetrics.estimatedFidelity * 100,
      color: '#f59e0b',
    },
    {
      label: 'Agent Refined',
      cnots: refinedMetrics.effectiveCnotCount,
      depth: refinedMetrics.depth,
      fidelity: refinedMetrics.estimatedFidelity * 100,
      color: '#22c55e',
    },
  ];

  // Show top 8 basis states (or all if <= 8)
  const basisItems = result.idealSim.basisLabels.map((lbl, idx) => ({
    label: lbl,
    ideal: result.idealSim.probabilities[idx] * 100,
    naiveNoisy: result.naiveRoutedSim.noisyProbabilities[idx] * 100,
    refinedNoisy: result.refinedSim.noisyProbabilities[idx] * 100,
  }));

  const visibleBasis =
    basisItems.length <= 8
      ? basisItems
      : [...basisItems]
          .sort((a, b) => Math.max(b.ideal, b.refinedNoisy) - Math.max(a.ideal, a.refinedNoisy))
          .slice(0, 8);

  return (
    <div
      style={{
        background: 'var(--panel)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '1.15rem',
        display: 'flex',
        flexDirection: 'column',
        gap: '1.1rem',
      }}
    >
      <div>
        <h3 style={{ margin: 0, fontSize: '1rem' }}>CNOT Overhead &amp; Hardware Fidelity</h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '0.75rem' }}>
          {bars.map((b) => (
            <div key={b.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: '0.2rem' }}>
                <span>{b.label}</span>
                <span style={{ color: 'var(--muted)' }}>
                  <strong style={{ color: 'var(--text)' }}>{b.cnots}</strong> eff. CNOTs · Depth {b.depth} ·{' '}
                  <strong style={{ color: b.color }}>{b.fidelity.toFixed(1)}%</strong> fidelity
                </span>
              </div>
              <div style={{ height: 10, background: '#080d19', borderRadius: 999, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${Math.max(6, (b.cnots / maxCnots) * 100)}%`,
                    height: '100%',
                    background: b.color,
                    borderRadius: 999,
                    transition: 'width 0.35s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.9rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
          <h3 style={{ margin: 0, fontSize: '0.98rem' }}>Measurement Distribution (Ideal vs. Noisy)</h3>
          <span style={{ fontSize: '0.75rem', color: 'var(--accent)' }}>
            Logical Fidelity: {(result.unpermutedFidelity * 100).toFixed(1)}%
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `repeat(${visibleBasis.length}, minmax(40px, 1fr))`, gap: '0.4rem' }}>
          {visibleBasis.map((item) => (
            <div
              key={item.label}
              style={{
                background: '#080d19',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '0.45rem 0.35rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <div
                style={{
                  height: 76,
                  width: '100%',
                  display: 'flex',
                  alignItems: 'flex-end',
                  justifyContent: 'center',
                  gap: 3,
                }}
              >
                <div
                  title={`Ideal: ${item.ideal.toFixed(1)}%`}
                  style={{
                    width: 8,
                    height: `${Math.max(2, item.ideal * 0.72)}px`,
                    background: '#64748b',
                    borderRadius: 2,
                  }}
                />
                <div
                  title={`Naive Noisy: ${item.naiveNoisy.toFixed(1)}%`}
                  style={{
                    width: 8,
                    height: `${Math.max(2, item.naiveNoisy * 0.72)}px`,
                    background: '#f59e0b',
                    borderRadius: 2,
                  }}
                />
                <div
                  title={`Agent Refined Noisy: ${item.refinedNoisy.toFixed(1)}%`}
                  style={{
                    width: 8,
                    height: `${Math.max(2, item.refinedNoisy * 0.72)}px`,
                    background: '#38bdf8',
                    borderRadius: 2,
                  }}
                />
              </div>
              <div style={{ fontFamily: 'monospace', fontSize: '0.72rem', marginTop: '0.35rem', color: 'var(--text)' }}>
                |{item.label}⟩
              </div>
              <div style={{ fontSize: '0.68rem', color: 'var(--muted)' }}>{item.ideal.toFixed(0)}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
