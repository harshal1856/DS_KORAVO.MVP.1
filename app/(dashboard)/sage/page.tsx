'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SAGEReasoningTrace, ReasoningStageIndicator } from '@/components/sage/SAGEReasoningTrace';
import { ContextBriefingCard } from '@/components/sage/ContextBriefingCard';
import { ConfidenceGauge } from '@/components/ui/ConfidenceBar';
import { Brain, Play, ArrowRight } from 'lucide-react';

const QUERY_TYPES = [
  { id: 'anomaly_scan', label: 'Anomaly Scan', desc: 'Find all anomalies and risks' },
  { id: 'pattern_detect', label: 'Pattern Detect', desc: 'Detect business patterns' },
  { id: 'causal_trace', label: 'Causal Trace', desc: 'Trace causal chains' },
  { id: 'margin_analysis', label: 'Margin Analysis', desc: 'Analyze profit margins' },
];

const STAGES = [
  'DataTrust',
  'MemoryRecall',
  'GraphAnalysis',
  'Hypothesis',
  'IntentValidation',
  'Output',
];

export default function SAGEPage() {
  const [queryType, setQueryType] = useState('anomaly_scan');
  const [queryContext, setQueryContext] = useState(
    'Find all anomalies and risks in the business'
  );
  const [entityFocus, setEntityFocus] = useState('');
  const [maxLoops, setMaxLoops] = useState(2);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStage, setCurrentStage] = useState(-1);
  const [steps, setSteps] = useState<any[]>([]);
  const [briefing, setBriefing] = useState<any>(null);
  const [narration, setNarration] = useState<any>(null);
  const [confidence, setConfidence] = useState(0);
  const [activeAgent, setActiveAgent] = useState<string | undefined>();
  const [memoryActivity, setMemoryActivity] = useState<string[]>([]);

  const runSAGE = async () => {
    setIsRunning(true);
    setSteps([]);
    setBriefing(null);
    setNarration(null);
    setConfidence(0);
    setCurrentStage(0);
    setMemoryActivity([]);

    try {
      const eventSource = new EventSource(
        `/api/sage/stream?client_id=default&query_context=${encodeURIComponent(queryContext)}`
      );

      eventSource.onmessage = (event) => {
        const data = JSON.parse(event.data);

        if (data.type === 'agent_start') {
          setActiveAgent(data.agent);
          const stageIndex = STAGES.findIndex((s) => s === data.agent);
          if (stageIndex >= 0) setCurrentStage(stageIndex);
        } else if (data.type === 'step') {
          setSteps((prev) => [...prev, data.step]);
          setActiveAgent(undefined);
          
          if (data.step.agent === 'MemoryRecall') {
            const findings = data.step.findings || [];
            setMemoryActivity((prev) => [...prev, ...findings]);
          }
        } else if (data.type === 'briefing') {
          setBriefing(data.briefing);
          setConfidence(data.briefing?.confidence || 0);
        } else if (data.type === 'narration') {
          setNarration(data.narration);
        } else if (data.type === 'done') {
          eventSource.close();
          setIsRunning(false);
          setActiveAgent(undefined);
          setCurrentStage(STAGES.length - 1);
        }
      };

      eventSource.onerror = () => {
        eventSource.close();
        setIsRunning(false);
      };
    } catch (err) {
      console.error('SAGE run failed:', err);
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif italic text-2xl text-cream flex items-center gap-3">
          <Brain className="text-verd" size={28} />
          SAGE Reasoning Engine
        </h1>
        <p className="text-cream-muted mt-1">
          Watch the intelligence layer reason in real-time
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Configuration Panel */}
        <div className="col-span-4 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuration</CardTitle>
            </CardHeader>

            {/* Query Type */}
            <div className="space-y-2 mb-4">
              <label className="label">Query Type</label>
              <div className="grid grid-cols-2 gap-2">
                {QUERY_TYPES.map((type) => (
                  <button
                    key={type.id}
                    onClick={() => {
                      setQueryType(type.id);
                      setQueryContext(type.desc);
                    }}
                    className={`p-3 rounded-md text-left transition-all ${
                      queryType === type.id
                        ? 'bg-verd/10 border border-verd/30'
                        : 'bg-ink-800 hover:bg-ink-700'
                    }`}
                  >
                    <p className="text-cream text-sm font-medium">{type.label}</p>
                    <p className="font-mono text-[9px] text-cream-muted">{type.desc}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Query Context */}
            <div className="space-y-2 mb-4">
              <label className="label">Query Context</label>
              <textarea
                value={queryContext}
                onChange={(e) => setQueryContext(e.target.value)}
                className="w-full h-24 p-3 bg-ink-800 border border-ink-600 rounded-md font-mono text-sm text-cream resize-none focus:outline-none focus:border-verd/50"
                placeholder="Describe what you want SAGE to analyze..."
              />
            </div>

            {/* Entity Focus */}
            <div className="space-y-2 mb-4">
              <label className="label">Entity Focus (Optional)</label>
              <input
                type="text"
                value={entityFocus}
                onChange={(e) => setEntityFocus(e.target.value)}
                className="w-full p-3 bg-ink-800 border border-ink-600 rounded-md font-mono text-sm text-cream focus:outline-none focus:border-verd/50"
                placeholder="e.g., SKU_042, outlet_mumbai"
              />
            </div>

            {/* Max Loops */}
            <div className="space-y-2 mb-6">
              <label className="label">Max Reasoning Loops: {maxLoops}</label>
              <input
                type="range"
                min={1}
                max={3}
                value={maxLoops}
                onChange={(e) => setMaxLoops(parseInt(e.target.value))}
                className="w-full accent-verd"
              />
            </div>

            <Button onClick={runSAGE} loading={isRunning} className="w-full">
              <Play size={14} />
              Run SAGE Cycle
            </Button>
          </Card>

          {/* Confidence Gauge */}
          {(isRunning || confidence > 0) && (
            <Card>
              <div className="flex flex-col items-center">
                <ConfidenceGauge value={confidence} size={160} />
              </div>
            </Card>
          )}

          {/* Memory Activity */}
          {memoryActivity.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Memory Activity</CardTitle>
              </CardHeader>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                <AnimatePresence mode="popLayout">
                  {memoryActivity.map((activity, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="font-mono text-[10px] text-verd p-2 bg-verd/5 rounded"
                    >
                      {activity}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </Card>
          )}
        </div>

        {/* Reasoning Trace */}
        <div className="col-span-8 space-y-4">
          {/* Stage Indicator */}
          <Card className="!p-3">
            <ReasoningStageIndicator stages={STAGES} currentStage={currentStage} />
          </Card>

          {/* Reasoning Steps */}
          <Card className="min-h-[400px]">
            <CardHeader>
              <div>
                <CardLabel variant="verd">Live Trace</CardLabel>
                <CardTitle className="mt-1">Reasoning Steps</CardTitle>
              </div>
              {isRunning && (
                <Badge variant="live" dot>
                  Processing
                </Badge>
              )}
            </CardHeader>

            {steps.length > 0 || isRunning ? (
              <SAGEReasoningTrace steps={steps} activeAgent={activeAgent} />
            ) : (
              <div className="flex flex-col items-center justify-center h-64 text-center">
                <Brain size={48} className="text-ink-600 mb-4" />
                <p className="text-cream-muted">
                  Configure and run a SAGE cycle to see reasoning in action
                </p>
              </div>
            )}
          </Card>

          {/* SAGE vs LLM Split */}
          {briefing && (
            <div className="grid grid-cols-2 gap-4">
              <ContextBriefingCard briefing={briefing} showRaw />
              
              <Card variant="amber">
                <CardHeader>
                  <div>
                    <CardLabel variant="amber">LLM Narration</CardLabel>
                    <CardTitle className="mt-1">GPT-4o Executive Brief</CardTitle>
                  </div>
                </CardHeader>
                {narration ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          narration.urgency === 'CRITICAL'
                            ? 'crit'
                            : narration.urgency === 'HIGH'
                            ? 'warn'
                            : 'live'
                        }
                      >
                        {narration.urgency}
                      </Badge>
                    </div>
                    <h3 className="font-serif text-lg text-cream">
                      {narration.headline}
                    </h3>
                    <p className="text-cream-dim text-sm stream-text">
                      {narration.summary}
                    </p>
                    {narration.actions?.length > 0 && (
                      <div className="space-y-1 mt-4">
                        {narration.actions.map((action: string, i: number) => (
                          <div key={i} className="flex items-start gap-2">
                            <ArrowRight size={12} className="text-amber mt-1" />
                            <span className="font-mono text-xs text-cream-dim">
                              {action}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-32 flex items-center justify-center">
                    <p className="text-cream-muted text-sm animate-pulse">
                      Waiting for narration...
                    </p>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Architecture Explanation */}
          {briefing && (
            <div className="p-4 bg-ink-800 rounded-lg border border-ink-600">
              <p className="text-center font-mono text-xs text-cream-muted">
                <span className="text-verd">SAGE</span> provides the intelligence.{' '}
                <span className="text-amber">Claude</span> provides the words.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
