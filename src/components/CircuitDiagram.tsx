import { useState } from 'react';
import { Check, Copy, FileCode2 } from 'lucide-react';
import { circuitToOpenQasm } from '../quantum/qasm';
import { computeCircuitMetrics } from '../quantum/simulator';
import type { NoiseConfig, QuantumCircuit, QuantumGate } from '../quantum/types';
import type { CouplingViolation } from '../quantum/transpiler';

interface CircuitDiagramProps {
  logicalCircuit: QuantumCircuit;
  naiveCircuit: QuantumCircuit;
  refinedCircuit: QuantumCircuit;
  decomposedCircuit: QuantumCircuit;
  violations: CouplingViolation[];
  noise: NoiseConfig;
}

type CircuitTab = 'refined' | 'naive' | 'logical' | 'decomposed';

function gateAngleLabel(gate: QuantumGate): string {
  if (gate.angle === undefined) return gate.name;
  const ratio = gate.angle / Math.PI;
  if (Math.abs(ratio - 0.5) < 0.01) return `${gate.name}(π/2)`;
  if (Math.abs(ratio - 0.25) < 0.01) return `${gate.name}(π/4)`;
  if (Math.abs(ratio - 1 / 3) < 0.01) return `${gate.name}(π/3)`;
  return `${gate.name}(${gate.angle.toFixed(2)})`;
}

export function CircuitDiagram({
  logicalCircuit,
  naiveCircuit,
  refinedCircuit,
  decomposedCircuit,
  violations,
  noise,
}: CircuitDiagramProps) {
  const [tab, setTab] = useState<CircuitTab>('refined');
  const [showQasm, setShowQasm] = useState(false);
  const [copied, setCopied] = useState(false);

  const circuitByTab: Record<CircuitTab, QuantumCircuit> = {
    logical: logicalCircuit,
    naive: naiveCircuit,
    refined: refinedCircuit,
    decomposed: decomposedCircuit,
  };

  const activeCircuit = circuitByTab[tab];
  const metrics = computeCircuitMetrics(activeCircuit, noise);
  const violatingIds = new Set(violations.map((v) => v.gateId));

  // Determine number of wires needed (physical qubits up to 5 if routed)
  const maxQubitInGates = activeCircuit.gates.reduce((max, g) => {
    const qs = [...(g.controls ?? []), ...g.targets];
    return Math.max(max, ...qs);
  }, 0);
  const numWires = Math.max(activeCircuit.numQubits, maxQubitInGates + 1);

  const colWidth = 64;
  const leftPad = 56;
  const topPad = 30;
  const rowHeight = 40;
  const svgWidth = Math.max(460, leftPad + activeCircuit.gates.length * colWidth + 32);
  const svgHeight = topPad + numWires * rowHeight + 16;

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
          marginBottom: '0.75rem',
        }}
      >
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Interactive Circuit Diff &amp; SWAP Inspector</h3>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
            Gates: <strong>{metrics.gateCount}</strong> · Depth: <strong>{metrics.depth}</strong> · Effective CNOTs:{' '}
            <strong style={{ color: 'var(--accent)' }}>{metrics.effectiveCnotCount}</strong> · Est. Fidelity:{' '}
            <strong style={{ color: 'var(--success)' }}>{(metrics.estimatedFidelity * 100).toFixed(1)}%</strong>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.35rem', background: 'var(--panel-alt)', padding: 3, borderRadius: 8 }}>
          {(
            [
              { id: 'logical', label: '1. Logical' },
              { id: 'naive', label: '2. Naive Routed' },
              { id: 'refined', label: '3. Agent Refined' },
              { id: 'decomposed', label: '4. Native CNOTs' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              style={{
                background: tab === item.id ? 'rgba(56, 189, 248, 0.2)' : 'transparent',
                color: tab === item.id ? 'var(--accent)' : 'var(--muted)',
                border: 'none',
                borderRadius: 6,
                padding: '0.32rem 0.65rem',
                fontSize: '0.76rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          overflowX: 'auto',
          background: '#080d19',
          border: '1px solid var(--border)',
          borderRadius: 10,
          padding: '0.5rem',
        }}
      >
        <svg width={svgWidth} height={svgHeight} style={{ display: 'block' }}>
          {/* Qubit Wires */}
          {Array.from({ length: numWires }, (_, q) => {
            const y = topPad + q * rowHeight;
            return (
              <g key={q}>
                <text x={14} y={y + 4} fill="#93a4c7" fontSize="12" fontFamily="monospace" fontWeight="700">
                  {tab === 'logical' ? `q${q}` : `Q${q}`}
                </text>
                <line x1={leftPad - 10} y1={y} x2={svgWidth - 16} y2={y} stroke="#28385c" strokeWidth={2} />
              </g>
            );
          })}

          {/* Gates */}
          {activeCircuit.gates.map((gate, idx) => {
            const x = leftPad + idx * colWidth + colWidth / 2;
            const isViolation = tab === 'logical' && violatingIds.has(gate.id);
            const isRoutedSwap = gate.metadata?.origin === 'routed-swap';

            if (gate.name === 'SWAP') {
              const yA = topPad + gate.targets[0] * rowHeight;
              const yB = topPad + gate.targets[1] * rowHeight;
              return (
                <g key={`${gate.id}-${idx}`}>
                  <line x1={x} y1={yA} x2={x} y2={yB} stroke="#f59e0b" strokeWidth={2.5} />
                  {[yA, yB].map((yPos, i) => (
                    <g key={i}>
                      <line x1={x - 7} y1={yPos - 7} x2={x + 7} y2={yPos + 7} stroke="#fbbf24" strokeWidth={2.5} />
                      <line x1={x + 7} y1={yPos - 7} x2={x - 7} y2={yPos + 7} stroke="#fbbf24" strokeWidth={2.5} />
                    </g>
                  ))}
                  <text x={x} y={Math.min(yA, yB) - 12} textAnchor="middle" fill="#fbbf24" fontSize="9" fontWeight="700">
                    SWAP
                  </text>
                </g>
              );
            }

            if (gate.name === 'CNOT' || gate.name === 'CZ') {
              const ctrl = gate.controls?.[0] ?? gate.targets[0];
              const tgt = gate.controls?.length ? gate.targets[0] : gate.targets[1];
              const yC = topPad + ctrl * rowHeight;
              const yT = topPad + tgt * rowHeight;
              const color = isViolation ? '#ef4444' : isRoutedSwap ? '#f59e0b' : '#38bdf8';

              return (
                <g key={`${gate.id}-${idx}`}>
                  <line
                    x1={x}
                    y1={yC}
                    x2={x}
                    y2={yT}
                    stroke={color}
                    strokeWidth={2.5}
                    strokeDasharray={isViolation ? '4 3' : undefined}
                  />
                  <circle cx={x} cy={yC} r={5.5} fill={color} />
                  {gate.name === 'CNOT' ? (
                    <g>
                      <circle cx={x} cy={yT} r={11} fill="#080d19" stroke={color} strokeWidth={2.2} />
                      <line x1={x - 7} y1={yT} x2={x + 7} y2={yT} stroke={color} strokeWidth={2} />
                      <line x1={x} y1={yT - 7} x2={x} y2={yT + 7} stroke={color} strokeWidth={2} />
                    </g>
                  ) : (
                    <circle cx={x} cy={yT} r={5.5} fill={color} />
                  )}
                  {isViolation && (
                    <text x={x} y={Math.min(yC, yT) - 11} textAnchor="middle" fill="#f87171" fontSize="9" fontWeight="700">
                      ERR
                    </text>
                  )}
                </g>
              );
            }

            const y = topPad + gate.targets[0] * rowHeight;
            const isMerged = gate.metadata?.origin === 'optimized';
            const fill = isMerged ? '#1e1b4b' : '#132442';
            const stroke = isMerged ? '#a855f7' : '#38bdf8';
            const label = gateAngleLabel(gate);
            const boxW = label.length > 4 ? 50 : 34;

            return (
              <g key={`${gate.id}-${idx}`}>
                <rect
                  x={x - boxW / 2}
                  y={y - 14}
                  width={boxW}
                  height={28}
                  rx={6}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={1.8}
                />
                <text x={x} y={y + 4} textAnchor="middle" fill="#e6edf7" fontSize="10.5" fontWeight="700">
                  {label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div style={{ marginTop: '0.7rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => setShowQasm((v) => !v)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.35rem',
            background: 'var(--panel-alt)',
            color: 'var(--text)',
            border: '1px solid var(--border)',
            borderRadius: 7,
            padding: '0.32rem 0.65rem',
            fontSize: '0.76rem',
            cursor: 'pointer',
          }}
        >
          <FileCode2 size={14} color="var(--accent)" />
          {showQasm ? 'Hide OpenQASM 2.0' : 'View OpenQASM 2.0'}
        </button>

        {showQasm && (
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(circuitToOpenQasm(activeCircuit));
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1600);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              background: 'rgba(56, 189, 248, 0.14)',
              color: 'var(--accent)',
              border: '1px solid var(--accent)',
              borderRadius: 7,
              padding: '0.32rem 0.65rem',
              fontSize: '0.76rem',
              cursor: 'pointer',
            }}
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied QASM' : 'Copy QASM'}
          </button>
        )}
      </div>

      {showQasm && (
        <pre
          style={{
            marginTop: '0.6rem',
            marginBottom: 0,
            background: '#060a12',
            border: '1px solid var(--border)',
            borderRadius: 8,
            padding: '0.75rem',
            fontSize: '0.75rem',
            color: '#cbd5e1',
            overflowX: 'auto',
          }}
        >
          {circuitToOpenQasm(activeCircuit)}
        </pre>
      )}
    </div>
  );
}
