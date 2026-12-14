import { useState } from 'react';
import type { HardwareTopology } from '../quantum/topologies';
import type { CouplingViolation } from '../quantum/transpiler';
import type { QuantumCircuit } from '../quantum/types';

interface TopologyGraphProps {
  topology: HardwareTopology;
  logicalCircuit: QuantumCircuit;
  refinedCircuit: QuantumCircuit;
  violations: CouplingViolation[];
  initialLayout: number[];
}

function edgeKey(a: number, b: number): string {
  return a < b ? `${a}-${b}` : `${b}-${a}`;
}

export function TopologyGraph({
  topology,
  logicalCircuit,
  refinedCircuit,
  violations,
  initialLayout,
}: TopologyGraphProps) {
  const [viewMode, setViewMode] = useState<'refined' | 'unrouted'>('refined');

  const swapEdges = new Set<string>();
  const activeCnotEdges = new Set<string>();

  for (const gate of refinedCircuit.gates) {
    if (gate.name === 'SWAP') {
      swapEdges.add(edgeKey(gate.targets[0], gate.targets[1]));
    } else if (gate.name === 'CNOT' || gate.name === 'CZ') {
      const c = gate.controls?.[0] ?? gate.targets[0];
      const t = gate.controls?.length ? gate.targets[0] : gate.targets[1];
      activeCnotEdges.add(edgeKey(c, t));
    }
  }

  // Inverse mapping: physical qubit -> logical qubit label
  const physicalToLogicalLabel = new Map<number, string>();
  if (viewMode === 'refined') {
    initialLayout.forEach((p, l) => physicalToLogicalLabel.set(p, `q${l}`));
  } else {
    for (let i = 0; i < logicalCircuit.numQubits; i++) {
      physicalToLogicalLabel.set(i, `q${i}`);
    }
  }

  const nodeMap = new Map(topology.nodes.map((n) => [n.id, n]));

  return (
    <div
      style={{
        background: 'var(--panel)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '1.15rem',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Hardware Coupling Map — {topology.name}</h3>
          <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: '0.15rem' }}>
            {topology.architecture}
          </div>
        </div>
        <div style={{ display: 'flex', background: 'var(--panel-alt)', borderRadius: 8, padding: 3 }}>
          <button
            onClick={() => setViewMode('unrouted')}
            style={{
              background: viewMode === 'unrouted' ? 'rgba(239, 68, 68, 0.2)' : 'transparent',
              color: viewMode === 'unrouted' ? '#fca5a5' : 'var(--muted)',
              border: 'none',
              borderRadius: 6,
              padding: '0.3rem 0.6rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Unrouted ({violations.length} err)
          </button>
          <button
            onClick={() => setViewMode('refined')}
            style={{
              background: viewMode === 'refined' ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
              color: viewMode === 'refined' ? 'var(--success)' : 'var(--muted)',
              border: 'none',
              borderRadius: 6,
              padding: '0.3rem 0.6rem',
              fontSize: '0.75rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Agent Routed
          </button>
        </div>
      </div>

      <svg
        viewBox="0 0 380 220"
        style={{
          width: '100%',
          height: 220,
          marginTop: '0.75rem',
          background: '#080d19',
          borderRadius: 10,
          border: '1px solid var(--border)',
        }}
      >
        {/* Physical Coupling Edges */}
        {topology.edges.map(([u, v]) => {
          const nU = nodeMap.get(u);
          const nV = nodeMap.get(v);
          if (!nU || !nV) return null;
          const key = edgeKey(u, v);
          const isSwap = viewMode === 'refined' && swapEdges.has(key);
          const isCnot = viewMode === 'refined' && activeCnotEdges.has(key);
          const stroke = isSwap ? '#f59e0b' : isCnot ? '#38bdf8' : '#2c3d63';
          const strokeWidth = isSwap || isCnot ? 4 : 2.5;

          return (
            <g key={key}>
              <line
                x1={nU.x}
                y1={nU.y}
                x2={nV.x}
                y2={nV.y}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeLinecap="round"
              />
              {isSwap && (
                <text
                  x={(nU.x + nV.x) / 2}
                  y={(nU.y + nV.y) / 2 - 8}
                  textAnchor="middle"
                  fill="#fbbf24"
                  fontSize="10"
                  fontWeight="700"
                >
                  SWAP
                </text>
              )}
            </g>
          );
        })}

        {/* Dashed Red Coupling Violations in Unrouted View */}
        {viewMode === 'unrouted' &&
          violations.map((v) => {
            const nA = nodeMap.get(v.control);
            const nB = nodeMap.get(v.target);
            if (!nA || !nB) return null;
            const midX = (nA.x + nB.x) / 2;
            const midY = (nA.y + nB.y) / 2 - 38;
            return (
              <g key={v.gateId}>
                <path
                  d={`M ${nA.x} ${nA.y} Q ${midX} ${midY} ${nB.x} ${nB.y}`}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                />
                <text
                  x={midX}
                  y={midY + 12}
                  textAnchor="middle"
                  fill="#f87171"
                  fontSize="10"
                  fontWeight="700"
                >
                  Violation ({v.shortestDistance} hops)
                </text>
              </g>
            );
          })}

        {/* Physical Qubit Nodes */}
        {topology.nodes.map((node) => {
          const logicalTag = physicalToLogicalLabel.get(node.id);
          const isMapped = Boolean(logicalTag);
          return (
            <g key={node.id}>
              <circle
                cx={node.x}
                cy={node.y}
                r={21}
                fill={isMapped ? '#132442' : '#0d1526'}
                stroke={isMapped ? '#38bdf8' : '#33466e'}
                strokeWidth={isMapped ? 2.5 : 1.5}
              />
              <text
                x={node.x}
                y={node.y - (logicalTag ? 2 : -4)}
                textAnchor="middle"
                fill="#e6edf7"
                fontSize="11"
                fontWeight="700"
              >
                {node.label}
              </text>
              {logicalTag && (
                <text
                  x={node.x}
                  y={node.y + 11}
                  textAnchor="middle"
                  fill="#38bdf8"
                  fontSize="10"
                  fontWeight="600"
                >
                  ({logicalTag})
                </text>
              )}
            </g>
          );
        })}
      </svg>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '0.85rem',
          marginTop: '0.65rem',
          fontSize: '0.75rem',
          color: 'var(--muted)',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ width: 12, height: 3, background: '#38bdf8', display: 'inline-block' }} /> Active CNOT
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ width: 12, height: 3, background: '#f59e0b', display: 'inline-block' }} /> Inserted SWAP
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <span style={{ width: 12, height: 3, borderTop: '2px dashed #ef4444', display: 'inline-block' }} /> Non-Adjacent Violation
        </span>
      </div>
    </div>
  );
}
