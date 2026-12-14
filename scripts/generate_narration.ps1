param(
  [string]$OutDir = "C:\Users\PRINCE\.gemini\antigravity\brain\0421167b-b33e-4450-8a87-7e587943ae24\scratch\audio"
)

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
Add-Type -AssemblyName System.Speech

$scenes = @(
  @{
    id = "scene1"
    text = "Why can't you just ask an AI model to write a quantum circuit and run it directly on real hardware? Consider a textbook three-qubit GHZ state, where qubit zero entangles with qubits one and two. On a superconducting Linear-5 chip, physical qubits only connect to their immediate neighbors. A direct CNOT between Q0 and Q2 violates hardware connectivity. Naive compilers fix this by inserting a SWAP gate, which decomposes into three noisy CNOTs—inflating a two-CNOT circuit to five and hurting hardware fidelity."
  },
  @{
    id = "scene2"
    text = "Q-Agent Studio solves this by replacing one-shot prompting with a five-stage autonomous agentic loop: Plan, Generate Circuit, Simulate and Execute, Analyze Noise and Depth, and Refine. Instead of blindly trusting the first generated circuit, the agent evaluates exact quantum statevectors, checks every two-qubit gate against the chip's coupling map, and iteratively optimizes the layout and gate sequence."
  },
  @{
    id = "scene3"
    text = "Prompt engineering with the Gemini API is central to making this agent reliable. In naive zero-shot mode, the model receives no hardware coupling edges and no output schema, causing unnecessary SWAPs and fragile text parsing. By contrast, our topology-aware agent injects exact bidirectional couplers and hardware error rates into Gemini's systemInstruction, enforces application slash json with a strict responseSchema for gate types and qubit indices, and uses a low temperature of zero point one five with Chain-of-Thought hub planning."
  },
  @{
    id = "scene4"
    text = "Watch what happens during the Refine stage for our three-qubit GHZ prompt on Linear-5. Instead of keeping the trivial identity mapping and paying for a SWAP gate, the agent analyzes the interaction graph and maps logical hub qubit q0 onto central physical qubit Q1, with q1 on Q0 and q2 on Q2. Both CNOTs become native nearest-neighbor operations, dropping effective CNOT count from five down to two—a sixty percent reduction—while boosting estimated hardware fidelity."
  },
  @{
    id = "scene5"
    text = "What about circuits with cyclic entanglement where no layout avoids a SWAP, like a three-qubit triangle entangler on a linear chain? Here, the agent inserts the shortest-path SWAP, expands it into native CNOTs, cancels redundant adjacent gates like Hadamard pairs and identical CNOTs, and unpermutes the final physical statevector back to logical ordering to prove one hundred percent exact state fidelity."
  },
  @{
    id = "scene6"
    text = "For Gemini API developers building agents in specialized engineering domains, three takeaways stand out: ground your systemInstruction with explicit hardware constraints, enforce deterministic JSON with responseSchema, and pair the LLM with a simulator and verifier loop. Explore Q-Agent Studio, inspect OpenQASM 2.0 exports, or plug in your own Gemini API key in the repository linked below."
  }
)

$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.SelectVoice("Microsoft Zira Desktop")
$synth.Rate = 1

$manifest = @()
foreach ($sc in $scenes) {
  $wavPath = Join-Path $OutDir ($sc.id + ".wav")
  $synth.SetOutputToWaveFile($wavPath)
  $synth.Speak($sc.text)
  $synth.SetOutputToNull()

  # Read WAV header (bytes 40..43 = data chunk size, bytes 28..31 = byte rate) for exact duration
  $bytes = [System.IO.File]::ReadAllBytes($wavPath)
  $byteRate = [BitConverter]::ToInt32($bytes, 28)
  $dataSize = [BitConverter]::ToInt32($bytes, 40)
  $durSec = [Math]::Round($dataSize / [double]$byteRate, 3)

  $manifest += [PSCustomObject]@{
    id = $sc.id
    wav = $wavPath
    duration = $durSec
  }
}

$synth.Dispose()
$manifest | ConvertTo-Json | Set-Content (Join-Path $OutDir "manifest.json")
$manifest | Format-Table -AutoSize
