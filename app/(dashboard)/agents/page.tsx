'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Cpu, ArrowRight, CheckCircle, AlertCircle, Clock } from 'lucide-react';

const AGENTS = [
  {
    id: 'data_trust',
    name: 'DataTrust',
    gap: 1,
    description: 'Validates data freshness and consistency',
    role: 'Ensures graph data is reliable before reasoning begins',
    inputs: ['Graph stats', 'Last build timestamp'],
    outputs: ['Confidence penalty', 'Suppression flags'],
  },
  {
    id: 'memory_recall',
    name: 'MemoryRecall',
    gap: 1,
    description: 'Recalls relevant memories and lessons',
    role: 'Searches Mem0 for past observations about entities',
    inputs: ['Entity focus', 'Query context'],
    outputs: ['Relevant memories', 'Applicable lessons'],
  },
  {
    id: 'graph_analysis',
    name: 'GraphAnalysis',
    gap: 3,
    description: 'Core graph traversal and community analysis',
    role: 'Uses GraphRAG to find community patterns and anomalies',
    inputs: ['Query context', 'Entity focus'],
    outputs: ['Community summaries', 'Anomaly nodes', 'Causal chains'],
  },
  {
    id: 'hypothesis',
    name: 'HypothesisFormation',
    gap: 3,
    description: 'Forms working hypothesis from evidence',
    role: 'Uses Claude Haiku to synthesize graph + memory findings',
    inputs: ['Communities', 'Anomalies', 'Lessons'],
    outputs: ['Hypothesis text', 'Confidence estimate'],
  },
  {
    id: 'intent_validation',
    name: 'IntentValidation',
    gap: 4,
    description: 'Validates reasoning scope and safety',
    role: 'Checks if reasoning is in scope and safe to act on',
    inputs: ['Current confidence', 'Loop count', 'Suppression flags'],
    outputs: ['Validation status', 'Additional flags'],
  },
  {
    id: 'pattern_detector',
    name: 'PatternDetector',
    gap: 5,
    description: 'Detects locked and emerging patterns',
    role: 'Identifies Night Shift Gap, High Wastage, and other patterns',
    inputs: ['Community summaries'],
    outputs: ['Detected patterns', 'Pattern confidence'],
  },
  {
    id: 'action_generator',
    name: 'ActionGenerator',
    gap: 5,
    description: 'Generates actionable recommendations',
    role: 'Creates specific, evidence-grounded action items',
    inputs: ['Anomaly nodes', 'Detected patterns'],
    outputs: ['Recommended actions', 'Priority levels'],
  },
  {
    id: 'briefing_builder',
    name: 'BriefingBuilder',
    gap: 6,
    description: 'Assembles final ContextBriefing',
    role: 'Packages all evidence for LLM narration',
    inputs: ['All agent outputs'],
    outputs: ['ContextBriefing JSON'],
  },
  {
    id: 'lesson_writer',
    name: 'LessonWriter',
    gap: 6,
    description: 'Writes lessons to memory book',
    role: 'Records learnings for future reasoning improvement',
    inputs: ['Hypothesis', 'Confidence', 'Key entities'],
    outputs: ['New lessons', 'Entity observations'],
  },
];

export default function AgentsPage() {
  const [selectedAgent, setSelectedAgent] = useState<string | null>(null);

  const GAP_COLORS: Record<number, string> = {
    1: 'bg-signal-blue',
    3: 'bg-amber',
    4: 'bg-verd',
    5: 'bg-amber',
    6: 'bg-verd',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif italic text-2xl text-cream flex items-center gap-3">
          <Cpu className="text-verd" size={28} />
          Agent Pipeline
        </h1>
        <p className="text-cream-muted mt-1">
          Explore the 9 agents that power SAGE's reasoning
        </p>
      </div>

      {/* Pipeline Visualization */}
      <Card className="overflow-x-auto">
        <div className="flex items-center gap-4 min-w-max p-4">
          {AGENTS.map((agent, i) => (
            <div key={agent.id} className="flex items-center">
              <motion.button
                onClick={() =>
                  setSelectedAgent(selectedAgent === agent.id ? null : agent.id)
                }
                whileHover={{ scale: 1.05 }}
                className={`relative p-4 rounded-lg border transition-all min-w-[140px] ${
                  selectedAgent === agent.id
                    ? 'bg-verd/10 border-verd/30'
                    : 'bg-ink-800 border-ink-600 hover:border-ink-500'
                }`}
              >
                <div
                  className={`absolute top-2 right-2 w-2 h-2 rounded-full ${
                    GAP_COLORS[agent.gap]
                  }`}
                />
                <p className="font-mono text-xs text-cream font-medium mb-1">
                  {agent.name}
                </p>
                <p className="text-cream-muted text-[9px]">GAP {agent.gap}</p>
              </motion.button>
              {i < AGENTS.length - 1 && (
                <ArrowRight size={20} className="mx-2 text-ink-600" />
              )}
            </div>
          ))}
        </div>
      </Card>

      {/* Agent Grid */}
      <div className="grid grid-cols-3 gap-4">
        {AGENTS.map((agent) => (
          <motion.div
            key={agent.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: AGENTS.indexOf(agent) * 0.05 }}
          >
            <Card
              className={`h-full cursor-pointer transition-all ${
                selectedAgent === agent.id ? 'ring-2 ring-verd/50' : ''
              }`}
              onClick={() =>
                setSelectedAgent(selectedAgent === agent.id ? null : agent.id)
              }
            >
              <CardHeader>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge
                      variant={
                        agent.gap === 1
                          ? 'info'
                          : agent.gap <= 4
                          ? 'warn'
                          : 'live'
                      }
                    >
                      GAP {agent.gap}
                    </Badge>
                  </div>
                  <CardTitle className="text-base">{agent.name}</CardTitle>
                </div>
                <Cpu size={18} className="text-cream-muted" />
              </CardHeader>

              <p className="text-cream-dim text-sm mb-4">{agent.description}</p>

              <div className="space-y-3">
                <div>
                  <p className="label mb-1">Inputs</p>
                  <div className="flex flex-wrap gap-1">
                    {agent.inputs.map((input) => (
                      <span
                        key={input}
                        className="px-2 py-0.5 bg-ink-800 rounded text-[9px] font-mono text-cream-muted"
                      >
                        {input}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="label mb-1">Outputs</p>
                  <div className="flex flex-wrap gap-1">
                    {agent.outputs.map((output) => (
                      <span
                        key={output}
                        className="px-2 py-0.5 bg-verd/10 rounded text-[9px] font-mono text-verd"
                      >
                        {output}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {selectedAgent === agent.id && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-4 pt-4 border-t border-ink-700"
                >
                  <p className="label mb-2">Role</p>
                  <p className="text-cream-muted text-xs">{agent.role}</p>
                </motion.div>
              )}
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Architecture Explanation */}
      <Card>
        <CardHeader>
          <CardTitle>LangGraph Architecture</CardTitle>
        </CardHeader>
        <div className="grid grid-cols-2 gap-6">
          <div>
            <h3 className="font-serif text-cream mb-2">Sequential Flow</h3>
            <p className="text-cream-muted text-sm">
              Agents execute in sequence, each receiving state from the previous agent.
              The pipeline ensures data integrity before reasoning, recalls past knowledge,
              analyzes the graph, forms hypotheses, validates intent, detects patterns,
              generates actions, builds the briefing, and writes lessons.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-cream mb-2">Self-Correcting</h3>
            <p className="text-cream-muted text-sm">
              If confidence drops below 60%, SAGE can loop back through the analysis
              agents for another pass. This mimics how a real analyst would re-evaluate
              uncertain findings rather than proceeding with low-confidence conclusions.
            </p>
          </div>
        </div>

        <div className="mt-6 p-4 bg-ink-800 rounded-lg">
          <p className="font-mono text-xs text-center text-cream-muted">
            Data → <span className="text-signal-blue">GAP 1 (Trust)</span> →{' '}
            <span className="text-amber">GAP 3 (Analyze)</span> →{' '}
            <span className="text-verd">GAP 4 (Validate)</span> →{' '}
            <span className="text-amber">GAP 5 (Act)</span> →{' '}
            <span className="text-verd">GAP 6 (Output)</span> → LLM
          </p>
        </div>
      </Card>
    </div>
  );
}
