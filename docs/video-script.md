# Q-Agent Studio — Video Walkthrough Script & Storyboard (< 5 Minutes)

**Track**: Track 8 — Agentic AI in Quantum Computing  
**Target Runtime**: 4 minutes 30 seconds (under the 5-minute YouTube limit)  
**Rubric Alignment**:
- **Accuracy (10 pts)**: Uses exact complex statevector simulation (`|<ψ|φ>|²` fidelity verification), real superconducting coupling maps (`Linear-5`, `IBM T-5`, `Ring-5`, `Star-5`), and SWAP-to-3-CNOT decomposition.
- **Informativeness (10 pts)**: Deep dive into prompt engineering (`systemInstruction` topology injection, `responseSchema` structured JSON outputs, temperature control, and Chain-of-Thought Reflexion).
- **Instructional Value (10 pts)**: Practical blueprint for Gemini API developers building domain-constrained agentic tools.
- **Entertainment & Production Quality (10 pts)**: Live animated UI, red-to-cyan coupling graph transitions, and crisp before/after circuit diff visuals.

---

## Scene 1 — Hook & The NISQ Connectivity Problem (0:00 – 0:45)
- **Visual**: Open **Q-Agent Studio** in Guided Tutorial Step 1 (`3-Qubit GHZ on Linear Hardware`, `Naive Zero-Shot`). Zoom into the red dashed violation arc on the **Hardware Coupling Map** (`Q0 --x-- Q2`).
- **Narration**:  
  > "Why can't you just ask an LLM to write a quantum circuit and run it directly on a quantum chip? Look at this 3-qubit GHZ state. In textbook notation, qubit 0 controls qubit 1 and qubit 2. But on a real 1D superconducting chip like Linear-5, physical qubits only talk to their immediate neighbors. A direct CNOT between Q0 and Q2 is physically impossible—and naive SWAP routing turns 2 CNOTs into 5, destroying hardware fidelity."

## Scene 2 — Gemini API & Prompt Engineering Deep Dive (0:45 – 1:50)
- **Visual**: Scroll to the **Gemini Prompt Engineering Ablation Lab** and **Gemini API Request Payload** JSON panel. Highlight `systemInstruction`, `responseMimeType: "application/json"`, `responseSchema`, and `temperature: 0.15`.
- **Narration**:  
  > "This is where prompt engineering with the Gemini API changes everything. In **Naive Zero-Shot** mode, the model has no idea what hardware topology it's targeting and outputs unconstrained text. Instead, we follow three Gemini API best practices:
  > 1. **Hardware Context Injection**: We pass the exact bidirectional coupling edges `(0-1), (1-2)...` and error rates inside `systemInstruction`.
  > 2. **Strict Structured Outputs**: Using `responseMimeType: "application/json"` and a typed `responseSchema`, Gemini is guaranteed to emit valid gate names, integer qubit indices, and rotation angles—zero regex parsing hacks.
  > 3. **Low Temperature + Reflexion**: Setting `temperature: 0.15` keeps gate synthesis deterministic, while an Agentic Chain-of-Thought plan asks Gemini to choose an entanglement hub before emitting gates."

## Scene 3 — The 5-Stage Autonomous Agentic Loop in Action (1:50 – 3:10)
- **Visual**: Click **Agentic Reflexion Loop** (`Apply`) and click **Animate Loop** (`Plan -> Generate -> Simulate -> Analyze -> Refine`). Switch tabs in the **Interactive Circuit Diff** from `1. Logical` -> `2. Naive Routed` -> `3. Agent Refined`.
- **Narration**:  
  > "Watch the 5-stage autonomous agent loop execute live:
  > - **Plan & Generate**: The agent synthesizes the logical GHZ gates.
  > - **Simulate & Analyze**: Our statevector simulator detects the non-adjacent `q0 -> q2` coupling violation.
  > - **Refine**: Instead of blindly inserting a SWAP, the agent remaps logical `q0` onto physical `Q1`, `q1` to `Q0`, and `q2` to `Q2`. Both CNOTs become native nearest-neighbor operations! Effective CNOTs drop from 5 down to 2—a 60% reduction."

## Scene 4 — Forced SWAP Routing, CNOT Cancellation & Fidelity Proof (3:10 – 4:00)
- **Visual**: Click Tutorial Step 5 (**3-Qubit Triangle Entangler on Linear-5**). Toggle `4. Native CNOTs` in the Circuit Diagram and point to the **Measurement Distribution** bar chart (`|000⟩` / `|111⟩` and `Logical Fidelity: 100.0%`).
- **Narration**:  
  > "What if a circuit has a cyclic interaction where no mapping avoids a SWAP? In this 3-qubit triangle entangler, the agent inserts a minimal shortest-path SWAP, expands it into 3 native CNOTs, cancels adjacent self-inverse pairs, and unpermutes the final statevector to verify **100.0% logical state fidelity**—while improving noisy hardware survival."

## Scene 5 — Recap for Gemini API Developers (4:00 – 4:30)
- **Visual**: Full studio overview showing optional live Gemini 2.5 Flash key toggle + all 4 visual panels.
- **Narration**:  
  > "To build reliable AI agents for specialized domains like quantum computing, combine **structured `responseSchema`**, **domain constraints in `systemInstruction`**, and a **deterministic verifier loop** that simulates and refines model output. Try Q-Agent Studio yourself in the repo linked below!"
