import type { QuantumCircuit, QuantumGate } from './types';

function formatGateQasm(gate: QuantumGate): string {
  const angle = (gate.angle ?? Math.PI / 2).toFixed(4);
  switch (gate.name) {
    case 'H':
      return `h q[${gate.targets[0]}];`;
    case 'X':
      return `x q[${gate.targets[0]}];`;
    case 'Y':
      return `y q[${gate.targets[0]}];`;
    case 'Z':
      return `z q[${gate.targets[0]}];`;
    case 'S':
      return `s q[${gate.targets[0]}];`;
    case 'T':
      return `t q[${gate.targets[0]}];`;
    case 'Rx':
      return `rx(${angle}) q[${gate.targets[0]}];`;
    case 'Ry':
      return `ry(${angle}) q[${gate.targets[0]}];`;
    case 'Rz':
      return `rz(${angle}) q[${gate.targets[0]}];`;
    case 'CNOT': {
      const ctrl = gate.controls?.[0] ?? gate.targets[0];
      const tgt = gate.controls?.length ? gate.targets[0] : gate.targets[1];
      return `cx q[${ctrl}],q[${tgt}];`;
    }
    case 'CZ': {
      const ctrl = gate.controls?.[0] ?? gate.targets[0];
      const tgt = gate.controls?.length ? gate.targets[0] : gate.targets[1];
      return `cz q[${ctrl}],q[${tgt}];`;
    }
    case 'SWAP': {
      const [a, b] = gate.targets;
      return `swap q[${a}],q[${b}]; // 3 native cx`;
    }
  }
}

export function circuitToOpenQasm(circuit: QuantumCircuit): string {
  const maxQubit = circuit.gates.reduce((max, g) => {
    const qs = [...(g.controls ?? []), ...g.targets];
    return Math.max(max, ...qs);
  }, 0);
  const regSize = Math.max(circuit.numQubits, maxQubit + 1);

  const lines = [
    'OPENQASM 2.0;',
    'include "qelib1.inc";',
    `// ${circuit.name ?? 'Q-Agent Synthesized Circuit'}`,
    `qreg q[${regSize}];`,
    `creg c[${regSize}];`,
    ...circuit.gates.map(formatGateQasm),
    ...Array.from({ length: regSize }, (_, i) => `measure q[${i}] -> c[${i}];`),
  ];

  return lines.join('\n');
}
