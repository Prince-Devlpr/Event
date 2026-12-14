# Q-Agent Studio — Track 8: Agentic AI in Quantum Computing

An interactive visual tutorial and live quantum circuit design & transpilation studio demonstrating how autonomous AI agents (powered by Gemini API / structured prompt engineering + heuristic transpilers) generate, route, optimize, and debug quantum circuits for real hardware topologies.

## Problem Statement (Track 8)
Designing optimal quantum circuits, selecting error-mitigation strategies, and transpiling for specific hardware topologies requires deep domain expertise. **Q-Agent Studio** illustrates the full autonomous AI agent workflow:

1. **Plan** — Parse natural language intent, target qubit count, and hardware coupling constraints.
2. **Generate Circuit** — Synthesize an initial logical quantum circuit using structured prompt engineering & JSON tool schemas.
3. **Simulate / Execute** — Run statevector & noisy shot simulations to observe fidelity and measurement statistics.
4. **Analyze Noise / Depth** — Detect coupling violations, CNOT overhead, circuit depth, and decoherence impact.
5. **Refine** — Insert SWAP routes for hardware connectivity, cancel redundant gates, and reduce 2-qubit CNOT count visually.

## Planned 3-Hour Build Milestones (30-min Incremental Releases)
- [x] **T+00:00** Project scaffold, architecture, and quantum-lab UI shell
- [x] **T+00:30** Quantum Statevector & Noise Simulator (`src/quantum/simulator.ts`) + tests
- [x] **T+01:00** Hardware Topology Coupling Maps & SWAP/CNOT Optimization Transpiler
- [x] **T+01:30** Autonomous Agentic Loop Engine & Gemini Prompt Engineering Inspector
- [x] **T+02:00** Interactive Visual Canvas (Agent Loop, Coupling Graph, Circuit Diff, Probability Chart)
- [x] **T+02:30** Interactive Tutorial Mode, Prompt Ablation Lab & <5-min Video Script (`docs/video-script.md`)
- [x] **T+03:00** Full verification suite, OpenQASM 2.0 export, UI polish, and production build release

## Verification & Testing
```bash
npm test      # Runs Vitest suite (statevector, transpiler, agent loop, OpenQASM & cross-topology invariants)
npm run build # Strict TypeScript typecheck + Vite production bundle
```

## Optional Live Gemini API Integration
Click **Optional Gemini API Key** in the top bar and paste a Google Gemini API key to synthesize circuits live with `gemini-2.5-flash` using `systemInstruction` and `responseSchema` structured JSON outputs. Without a key, Q-Agent Studio runs 100% deterministically offline via the built-in synthesizer.

## Getting Started
```bash
npm install
npm run dev
```
