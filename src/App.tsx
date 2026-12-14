import { useEffect, useState } from 'react';
import { BookOpen, Bot, Code2, GitBranch, KeyRound, Play, Sparkles } from 'lucide-react';
import { runAgentWorkflow, type AgentRunResult, type AgentStageId } from './agent/agentEngine';
import { PROMPT_STRATEGIES, type PromptStrategyId } from './agent/promptTemplates';
import { AGENT_SCENARIOS } from './agent/scenarios';
import { AgentLoopPipeline } from './components/AgentLoopPipeline';
import { CircuitDiagram } from './components/CircuitDiagram';
import { MetricsCharts } from './components/MetricsCharts';
import { PromptAblationLab } from './components/PromptAblationLab';
import { TopologyGraph } from './components/TopologyGraph';
import { TUTORIAL_STEPS, TutorialOverlay } from './components/TutorialOverlay';
import { HARDWARE_TOPOLOGIES, type TopologyId } from './quantum/topologies';

const STAGE_ORDER: AgentStageId[] = ['plan', 'generate', 'simulate', 'analyze', 'refine'];

export default function App() {
  const [prompt, setPrompt] = useState(AGENT_SCENARIOS[0].prompt);
  const [topologyId, setTopologyId] = useState<TopologyId>(AGENT_SCENARIOS[0].recommendedTopology);
  const [strategy, setStrategy] = useState<PromptStrategyId>('agentic-cot');
  const [geminiKey, setGeminiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  const [tutorialOpen, setTutorialOpen] = useState(true);
  const [tutorialStep, setTutorialStep] = useState(0);

  const [result, setResult] = useState<AgentRunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [activeStage, setActiveStage] = useState<AgentStageId>('refine');
  const [isPlaying, setIsPlaying] = useState(false);

  const executeAgent = async (
    nextPrompt = prompt,
    nextTopology = topologyId,
    nextStrategy = strategy,
    animate = true,
    overrideStage?: AgentStageId
  ) => {
    setRunning(true);
    try {
      const res = await runAgentWorkflow({
        prompt: nextPrompt,
        topologyId: nextTopology,
        strategy: nextStrategy,
        geminiApiKey: geminiKey,
      });
      setResult(res);
      if (overrideStage) {
        setIsPlaying(false);
        setActiveStage(overrideStage);
      } else if (animate) {
        setActiveStage('plan');
        setIsPlaying(true);
      }
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    void executeAgent(
      AGENT_SCENARIOS[0].prompt,
      AGENT_SCENARIOS[0].recommendedTopology,
      'agentic-cot',
      false
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setActiveStage((prev) => {
        const idx = STAGE_ORDER.indexOf(prev);
        if (idx === -1 || idx >= STAGE_ORDER.length - 1) {
          setIsPlaying(false);
          return 'refine';
        }
        return STAGE_ORDER[idx + 1];
      });
    }, 1100);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const handleSelectTutorialStep = (idx: number) => {
    const step = TUTORIAL_STEPS[idx];
    if (!step) return;
    setTutorialStep(idx);
    setPrompt(step.scenarioPrompt);
    setTopologyId(step.topologyId);
    setStrategy(step.strategy);
    void executeAgent(step.scenarioPrompt, step.topologyId, step.strategy, false, step.focusStage);
  };

  return (
    <div style={{ maxWidth: 1280, margin: '0 auto', padding: '1.5rem 1.25rem 3rem' }}>
      <header
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '1rem',
          paddingBottom: '1.15rem',
          borderBottom: '1px solid var(--border)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', color: 'var(--accent)' }}>
            <Sparkles size={19} />
            <span style={{ fontSize: '0.82rem', fontWeight: 700, letterSpacing: '0.08em' }}>
              TRACK 8 • AGENTIC AI IN QUANTUM COMPUTING
            </span>
          </div>
          <h1 style={{ margin: '0.3rem 0 0', fontSize: '1.8rem' }}>Q-Agent Studio</h1>
          <p style={{ margin: '0.3rem 0 0', color: 'var(--muted)', fontSize: '0.92rem' }}>
            Autonomous AI Agent Workflow for Quantum Circuit Synthesis, Hardware Topology Routing &amp; CNOT Reduction
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            onClick={() => setTutorialOpen((v) => !v)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.48rem 0.85rem',
              borderRadius: 999,
              background: tutorialOpen ? 'rgba(56, 189, 248, 0.16)' : 'var(--panel)',
              border: `1px solid ${tutorialOpen ? 'var(--accent)' : 'var(--border)'}`,
              color: tutorialOpen ? 'var(--accent)' : 'var(--text)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <BookOpen size={14} />
            <span>{tutorialOpen ? 'Hide Tutorial' : 'Interactive Tutorial'}</span>
          </button>
          <button
            onClick={() => setShowKeyInput((v) => !v)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              padding: '0.48rem 0.85rem',
              borderRadius: 999,
              background: geminiKey ? 'rgba(34, 197, 94, 0.15)' : 'var(--panel)',
              border: `1px solid ${geminiKey ? 'var(--success)' : 'var(--border)'}`,
              color: geminiKey ? 'var(--success)' : 'var(--muted)',
              fontSize: '0.8rem',
              cursor: 'pointer',
            }}
          >
            <KeyRound size={14} />
            <span>{geminiKey ? 'Gemini Live Key Set' : 'Optional Gemini API Key'}</span>
          </button>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              padding: '0.48rem 0.85rem',
              borderRadius: 999,
              background: 'var(--panel)',
              border: '1px solid var(--border)',
              fontSize: '0.8rem',
              color: 'var(--success)',
            }}
          >
            <GitBranch size={14} />
            <span>Milestone 5: Tutorial &amp; Ablation Lab</span>
          </div>
        </div>
      </header>

      {tutorialOpen && (
        <TutorialOverlay
          stepIndex={tutorialStep}
          onSelectStep={handleSelectTutorialStep}
          onClose={() => setTutorialOpen(false)}
        />
      )}

      {/* Command Bar */}
      <section
        style={{
          marginTop: '1.15rem',
          background: 'var(--panel)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '1.1rem',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.85rem' }}>
          {AGENT_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              onClick={() => {
                setPrompt(sc.prompt);
                setTopologyId(sc.recommendedTopology);
                void executeAgent(sc.prompt, sc.recommendedTopology, strategy, true);
              }}
              style={{
                background: prompt === sc.prompt ? 'rgba(56, 189, 248, 0.18)' : 'var(--panel-alt)',
                color: prompt === sc.prompt ? 'var(--accent)' : 'var(--text)',
                border: `1px solid ${prompt === sc.prompt ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 8,
                padding: '0.42rem 0.72rem',
                fontSize: '0.8rem',
                cursor: 'pointer',
              }}
            >
              {sc.title}
            </button>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(240px, 1fr) auto auto auto',
            gap: '0.6rem',
          }}
        >
          <input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe a quantum circuit & hardware goal..."
            style={{
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.6rem 0.85rem',
              fontSize: '0.9rem',
            }}
          />
          <select
            value={topologyId}
            onChange={(e) => {
              const next = e.target.value as TopologyId;
              setTopologyId(next);
              void executeAgent(prompt, next, strategy, true);
            }}
            style={{
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.6rem 0.75rem',
            }}
          >
            {HARDWARE_TOPOLOGIES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <select
            value={strategy}
            onChange={(e) => {
              const next = e.target.value as PromptStrategyId;
              setStrategy(next);
              void executeAgent(prompt, topologyId, next, true);
            }}
            style={{
              background: 'var(--panel-alt)',
              color: 'var(--text)',
              border: '1px solid var(--border)',
              borderRadius: 8,
              padding: '0.6rem 0.75rem',
            }}
          >
            {PROMPT_STRATEGIES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => void executeAgent(prompt, topologyId, strategy, true)}
            disabled={running}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              background: 'var(--accent)',
              color: '#061121',
              fontWeight: 700,
              border: 'none',
              borderRadius: 8,
              padding: '0.6rem 1.05rem',
              cursor: 'pointer',
            }}
          >
            <Play size={15} />
            {running ? 'Running...' : 'Run Agent'}
          </button>
        </div>

        {showKeyInput && (
          <div style={{ marginTop: '0.75rem', display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
            <input
              type="password"
              value={geminiKey}
              onChange={(e) => setGeminiKey(e.target.value)}
              placeholder="Paste Google Gemini API Key (optional — runs locally offline if blank)"
              style={{
                flex: 1,
                background: '#080d19',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: 8,
                padding: '0.5rem 0.75rem',
                fontSize: '0.82rem',
              }}
            />
          </div>
        )}

        {result?.fallbackNotice && (
          <div style={{ marginTop: '0.6rem', fontSize: '0.8rem', color: 'var(--warn)' }}>
            {result.fallbackNotice}
          </div>
        )}
      </section>

      {result && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem', marginTop: '1.15rem' }}>
          <AgentLoopPipeline
            trace={result.trace}
            activeStage={activeStage}
            onSelectStage={(s) => {
              setIsPlaying(false);
              setActiveStage(s);
            }}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onReplay={() => {
              setActiveStage('plan');
              setIsPlaying(true);
            }}
          />

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
              gap: '1.15rem',
            }}
          >
            <TopologyGraph
              topology={result.topology}
              logicalCircuit={result.initialLogicalCircuit}
              refinedCircuit={
                result.strategy === 'zero-shot'
                  ? result.transpile.naiveRoutedCircuit
                  : result.transpile.optimizedCircuit
              }
              violations={result.transpile.violationsBefore}
              initialLayout={
                result.strategy === 'zero-shot'
                  ? Array.from({ length: result.initialLogicalCircuit.numQubits }, (_, i) => i)
                  : result.transpile.initialLayout
              }
            />
            <MetricsCharts result={result} />
          </div>

          <CircuitDiagram
            logicalCircuit={result.initialLogicalCircuit}
            naiveCircuit={result.transpile.naiveRoutedCircuit}
            refinedCircuit={result.transpile.optimizedCircuit}
            decomposedCircuit={result.transpile.decomposedCircuit}
            violations={result.transpile.violationsBefore}
            noise={result.topology.noiseProfile}
          />

          <PromptAblationLab
            prompt={prompt}
            topologyId={topologyId}
            activeStrategy={strategy}
            onSelectStrategy={(next) => {
              setStrategy(next);
              void executeAgent(prompt, topologyId, next, true);
            }}
          />

          <div
            style={{
              background: 'var(--panel)',
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: '1.15rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Code2 size={18} color="var(--accent-2)" />
                <h3 style={{ margin: 0, fontSize: '1rem' }}>Gemini API Request &amp; Structured JSON Output</h3>
              </div>
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', color: 'var(--muted)' }}>
                <Bot size={14} color="var(--accent)" />
                Mode: {result.mode === 'gemini-live' ? 'Live Gemini 2.5 Flash' : 'Deterministic Local Synthesizer'}
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                gap: '0.9rem',
                marginTop: '0.75rem',
              }}
            >
              <pre
                style={{
                  margin: 0,
                  background: '#060a12',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '0.8rem',
                  fontSize: '0.74rem',
                  maxHeight: 220,
                  overflow: 'auto',
                  color: '#bfe3ff',
                }}
              >
                {JSON.stringify(result.geminiPayloadPreview, null, 2)}
              </pre>
              <pre
                style={{
                  margin: 0,
                  background: '#060a12',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '0.8rem',
                  fontSize: '0.74rem',
                  maxHeight: 220,
                  overflow: 'auto',
                  color: '#bbf7d0',
                }}
              >
                {result.rawModelResponsePreview}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
