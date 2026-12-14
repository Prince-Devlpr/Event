# Q-Agent Studio: Autonomous AI Agent Workflow for Quantum Circuit Synthesis, Topology Routing & CNOT Reduction

**Track:** Track 8 — Agentic AI in Quantum Computing  
**Submission Format:** Interactive Web App (React + TypeScript + Vite) + Companion `<5 min` Video Explainer & Sandbox  
**Source Code:** https://github.com/Prince-Devlpr/Event  
**Live Demo (Vercel):** `<ADD_VERCEL_DEPLOY_URL>`  
**Video Walkthrough (< 5 min):** `<ADD_YOUTUBE_VIDEO_URL>`

---

## 1. Problem Statement
Designing quantum circuits that execute reliably on Noisy Intermediate-Scale Quantum (NISQ) processors requires bridging two difficult gaps:
1. **Hardware Topology Constraints:** Real superconducting chips (e.g., 1D linear chains, T-couplers, rings, or star resonators) restrict 2-qubit `CNOT` gates to physically adjacent couplers. Every non-adjacent logical gate forces expensive `SWAP` routing, and each `SWAP` decomposes into **3 native `CNOT` gates**, rapidly degrading circuit fidelity.
2. **LLM Hallucination Without Domain Grounding:** Asking a general-purpose LLM in naive zero-shot text mode to "build a quantum circuit" frequently produces invalid gate syntax, violates qubit connectivity, and ignores 2-qubit gate noise budgets.

**Q-Agent Studio** is an interactive visual tutorial and live quantum circuit design sandbox that demonstrates how an **autonomous Gemini-powered AI agent** closes this loop—planning qubit layouts, generating valid circuits via structured schemas, simulating noisy hardware behavior, diagnosing coupling violations, and iteratively refining circuits to minimize `CNOT` overhead.

---

## 2. How the Autonomous Agentic Loop Works
Q-Agent Studio visualizes and executes a transparent 5-stage agentic pipeline:

1. **Plan:** Parses the user's natural-language quantum task (e.g., *"Create a 3-qubit GHZ state optimized for linear hardware connectivity"*) alongside the target chip's coupling edges and noise profile.
2. **Generate Circuit:** Synthesizes an initial logical quantum circuit using either **Google Gemini (`gemini-2.5-flash`)** via structured JSON outputs (`responseSchema`) or the built-in deterministic offline synthesizer.
3. **Simulate / Execute:** Evaluates the exact complex `2^n` statevector (`src/quantum/simulator.ts`), computes circuit depth and effective `CNOT` count (`cnotCount + 3 * swapCount`), and models depolarizing hardware noise across `1024` shots.
4. **Analyze Noise / Depth:** Audits every 2-qubit gate against the chip's physical coupling map (`src/quantum/topologies.ts`), flagging non-adjacent violations (e.g., `q0 -> q2` on `Linear-5`) and hop distances.
5. **Refine:** Runs optimal initial qubit layout synthesis, shortest-path BFS `SWAP` routing, self-inverse gate cancellation (`H·H`, `X·X`, `CNOT·CNOT`, `SWAP·SWAP`), rotation fusion (`Rx/Ry/Rz`), and `SWAP`-to-`CNOT` decomposition (`src/quantum/transpiler.ts`)—then unpermutes the physical statevector to verify **`100.0%` logical state fidelity** (`|<ψ|φ>|² = 1.0`).

---

## 3. Prompt Engineering & Gemini API Best Practices
To serve as an instructional resource for Gemini API developers, Q-Agent Studio includes a live **Gemini API Request & Structured Output Inspector** and an interactive **Prompt Engineering Ablation Lab** (`src/components/PromptAblationLab.tsx`) comparing three strategies side-by-side:

| Strategy | Technique Used | 3-Qubit GHZ on `Linear-5` Result | Key Lesson for Gemini Developers |
| :--- | :--- | :--- | :--- |
| **Naive Zero-Shot** | Plain prompt, no topology context, `temperature: 0.7`, no schema | `5` effective CNOTs (`1` SWAP needed) | Without coupling-map grounding, circuits incur avoidable `SWAP` overhead. |
| **Topology-Aware + JSON Schema** | Bidirectional couplers & error rates injected in `systemInstruction` + `responseMimeType: "application/json"` + `responseSchema` | Valid structured gates, topology-aware | Enforcing `responseSchema` guarantees parseable gates (`H..SWAP`, integer indices, angles) with zero regex fragility. |
| **Agentic Reflexion Loop** | `temperature: 0.15`, Chain-of-Thought hub planning (`plan` field), simulator violation feedback & layout refinement | **`2` effective CNOTs** (`-60%`, `0` SWAPs, `100.0%` logical fidelity) | Pairing structured Gemini outputs with a deterministic simulator + transpiler verifier turns LLMs into reliable quantum engineering agents. |

---

## 4. Key Visual & Interactive Features
- **Guided 5-Step Interactive Tutorial (`TutorialOverlay.tsx`):** Walks learners from textbook GHZ coupling failures to Gemini prompt engineering, layout synthesis (`q0 -> Q1`), and forced-`SWAP` cyclic circuits.
- **Animated 5-Stage Agent Pipeline (`AgentLoopPipeline.tsx`):** Step-by-step playback with per-stage reasoning, depth, `CNOT`, and fidelity snapshots.
- **Hardware Coupling Map SVG (`TopologyGraph.tsx`):** Supports 5 topologies (`Linear-5`, `IBM-Style T-5`, `Ring-5`, `Star-5`, `Trapped-Ion All-to-All`), toggling between **Unrouted** (red dashed violation arcs) and **Agent Routed** (cyan active `CNOT`s, amber `SWAP` links, and physical-to-logical qubit labels).
- **Interactive Circuit Diff & OpenQASM 2.0 Export (`CircuitDiagram.tsx` & `qasm.ts`):** Compare **Logical**, **Naive Routed**, **Agent Refined**, and **Native CNOTs** views and copy valid OpenQASM 2.0 code with one click.
- **CNOT Overhead & Measurement Distribution Charts (`MetricsCharts.tsx`):** Contrasts ideal probabilities against naive vs. agent-refined noisy hardware distributions.

---

## 5. Verification & Reproducibility
All core quantum simulation, topology routing, agentic workflow, and OpenQASM export invariants are verified with automated tests (`vitest`) and strict TypeScript compilation:

```bash
git clone https://github.com/Prince-Devlpr/Event.git
cd Event
npm install
npm test        # 4 test files, 14 tests passed (including cross-topology invariants across all scenarios × topologies)
npm run build   # tsc -b && vite build
npm run dev     # Launch interactive studio locally
```

*(Optional Live Gemini Mode: Click **Optional Gemini API Key** in the studio header to run circuit synthesis directly against `gemini-2.5-flash` using the exact `systemInstruction` and `responseSchema` shown in the UI.)*
