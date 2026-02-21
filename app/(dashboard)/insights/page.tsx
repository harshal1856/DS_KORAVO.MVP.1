'use client';

import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Badge, PriorityBadge } from '@/components/ui/Badge';
import { ConfidenceBar } from '@/components/ui/ConfidenceBar';
import { Button } from '@/components/ui/Button';
import {
  Zap,
  AlertTriangle,
  TrendingDown,
  Users,
  Activity,
  Target,
  DollarSign,
  ChevronDown,
  Copy,
  Brain,
} from 'lucide-react';

const GUIDED_QUERIES = [
  {
    id: 'expiring_stock',
    icon: AlertTriangle,
    label: 'Expiring Stock This Week',
    desc: 'Find SKUs with <15% shelf life remaining',
    query_type: 'anomaly_scan',
    query_context: 'Find all SKUs with shelf life below 15% expiring this week',
  },
  {
    id: 'revenue_drop',
    icon: TrendingDown,
    label: "What Caused Last Night's Drop?",
    desc: 'Trace causal chain for revenue anomaly',
    query_type: 'causal_trace',
    query_context: 'Trace causal factors for recent revenue decline',
  },
  {
    id: 'coverage_gaps',
    icon: Users,
    label: 'Outlets Below Coverage Target',
    desc: 'Outlets with <80% staff coverage',
    query_type: 'pattern_detect',
    query_context: 'Find outlets with staff coverage below 80% target',
  },
  {
    id: 'top_wastage',
    icon: Activity,
    label: 'Top 5 Wastage Sources',
    desc: 'Highest waste-causing entities',
    query_type: 'anomaly_scan',
    query_context: 'Identify top 5 sources of wastage in the business',
  },
  {
    id: 'margin_analysis',
    icon: Target,
    label: 'Compare Margins: This Week vs Last',
    desc: 'Week-over-week margin comparison',
    query_type: 'margin_analysis',
    query_context: 'Compare profit margins this week vs last week',
  },
  {
    id: 'discount_patterns',
    icon: DollarSign,
    label: 'Find Unusual Discount Patterns',
    desc: 'Anomalous discounting behavior',
    query_type: 'pattern_detect',
    query_context: 'Detect unusual discount patterns across outlets and SKUs',
  },
];

export default function InsightsPage() {
  const searchParams = useSearchParams();
  const preselectedQuery = searchParams.get('query');

  const [selectedQuery, setSelectedQuery] = useState<string | null>(
    preselectedQuery
  );
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [showBriefing, setShowBriefing] = useState(false);
  const [streamingText, setStreamingText] = useState('');

  useEffect(() => {
    if (preselectedQuery) {
      runQuery(preselectedQuery);
    }
  }, [preselectedQuery]);

  const runQuery = async (queryId: string) => {
    const query = GUIDED_QUERIES.find((q) => q.id === queryId);
    if (!query) return;

    setSelectedQuery(queryId);
    setIsLoading(true);
    setResult(null);
    setStreamingText('');

    const stages = [
      'Recalling memories...',
      'Analyzing graph communities...',
      'Building briefing...',
      'Narrating...',
    ];

    for (const stage of stages) {
      setStreamingText(stage);
      await new Promise((r) => setTimeout(r, 500));
    }

    try {
      const res = await fetch('/api/sage/reason', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: 'default',
          query_type: query.query_type,
          query_context: query.query_context,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        setResult(data);
      }
    } catch (err) {
      console.error('Query failed:', err);
    } finally {
      setIsLoading(false);
      setStreamingText('');
    }
  };

  const copyAction = async (text: string) => {
    await navigator.clipboard.writeText(text);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif italic text-2xl text-cream flex items-center gap-3">
          <Zap className="text-amber" size={28} />
          Guided Insights
        </h1>
        <p className="text-cream-muted mt-1">
          Select a pre-built query to analyze your business
        </p>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Query Buttons */}
        <div className="col-span-3 space-y-2">
          {GUIDED_QUERIES.map((query) => {
            const Icon = query.icon;
            const isActive = selectedQuery === query.id;

            return (
              <motion.button
                key={query.id}
                onClick={() => runQuery(query.id)}
                whileHover={{ x: 4 }}
                className={`w-full p-4 rounded-lg text-left transition-all border ${
                  isActive
                    ? 'bg-verd/10 border-verd/30'
                    : 'bg-ink-800 border-transparent hover:border-verd/20 hover:bg-verd/5'
                }`}
              >
                <Icon
                  size={24}
                  className={`mb-2 ${isActive ? 'text-verd' : 'text-cream-muted'}`}
                />
                <p className={`font-medium text-sm ${isActive ? 'text-cream' : 'text-cream-dim'}`}>
                  {query.label}
                </p>
                <p className="font-mono text-[9px] text-cream-muted mt-1">
                  {query.desc}
                </p>
              </motion.button>
            );
          })}
        </div>

        {/* Results Panel */}
        <div className="col-span-6">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <Card className="min-h-[400px] flex flex-col items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
                  >
                    <Brain size={48} className="text-verd" />
                  </motion.div>
                  <p className="text-cream mt-4 font-medium">{streamingText}</p>
                  <div className="mt-4 flex gap-2">
                    {['DataTrust', 'Memory', 'Graph', 'Briefing'].map((step, i) => (
                      <span
                        key={step}
                        className={`w-2 h-2 rounded-full ${
                          i < 3 ? 'bg-verd' : 'bg-ink-600'
                        }`}
                      />
                    ))}
                  </div>
                </Card>
              </motion.div>
            ) : result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <Card>
                  {/* Urgency Banner */}
                  {result.narration && (
                    <div
                      className={`-mx-5 -mt-5 px-5 py-3 mb-4 ${
                        result.narration.urgency === 'CRITICAL'
                          ? 'bg-signal-red'
                          : result.narration.urgency === 'HIGH'
                          ? 'bg-amber'
                          : result.narration.urgency === 'MEDIUM'
                          ? 'bg-signal-blue'
                          : 'bg-ink-700'
                      }`}
                    >
                      <span
                        className={`font-mono text-xs uppercase ${
                          result.narration.urgency === 'HIGH' ? 'text-ink' : 'text-white'
                        }`}
                      >
                        {result.narration.urgency} Priority
                      </span>
                    </div>
                  )}

                  {/* Headline */}
                  {result.narration && (
                    <h2 className="font-serif text-2xl text-cream mb-2">
                      {result.narration.headline}
                    </h2>
                  )}

                  {/* Impact Metric */}
                  {result.narration?.impact && (
                    <div className="mb-4">
                      <p className="metric">{result.narration.impact}</p>
                      <p className="label mt-1">Estimated Impact</p>
                    </div>
                  )}

                  {/* Summary */}
                  {result.narration && (
                    <p className="text-cream-dim leading-relaxed mb-6">
                      {result.narration.summary}
                    </p>
                  )}

                  {/* Source Trace */}
                  <div className="p-3 bg-ink-800 rounded-md mb-4">
                    <p className="font-mono text-[10px] text-cream-muted">
                      SAGE reasoning: {result.reasoning_steps?.length || 0} steps ·{' '}
                      {result.context_briefing?.graph_evidence?.communities_analyzed || 0} community summaries ·{' '}
                      {result.context_briefing?.memory_evidence?.memories_recalled || 0} memories recalled ·{' '}
                      confidence {((result.confidence || 0) * 100).toFixed(0)}%
                    </p>
                  </div>

                  {/* Confidence */}
                  <div className="mb-6">
                    <ConfidenceBar value={result.confidence || 0} />
                  </div>

                  {/* Actions */}
                  {result.narration?.actions && result.narration.actions.length > 0 && (
                    <div className="space-y-2">
                      <p className="label">Recommended Actions</p>
                      {result.narration.actions.map((action: string, i: number) => (
                        <div
                          key={i}
                          className="flex items-start gap-3 p-3 bg-ink-800 rounded-md group"
                        >
                          <span className="text-verd font-mono text-sm">{i + 1}</span>
                          <p className="flex-1 font-mono text-xs text-cream-dim">
                            {action}
                          </p>
                          <button
                            onClick={() => copyAction(action)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Copy size={14} className="text-cream-muted hover:text-cream" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <Card className="min-h-[400px] flex flex-col items-center justify-center text-center">
                  <div className="relative mb-6">
                    <Brain size={64} className="text-ink-600" />
                    <motion.div
                      className="absolute inset-0"
                      animate={{
                        opacity: [0.2, 0.5, 0.2],
                      }}
                      transition={{ duration: 3, repeat: Infinity }}
                    >
                      {[...Array(8)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute w-1 h-1 bg-verd/30 rounded-full"
                          style={{
                            left: '50%',
                            top: '50%',
                            transform: `rotate(${i * 45}deg) translateY(-40px)`,
                          }}
                        />
                      ))}
                    </motion.div>
                  </div>
                  <p className="font-serif italic text-xl text-cream mb-2">
                    Select a query to begin
                  </p>
                  <p className="text-cream-muted text-sm">
                    SAGE will analyze your business graph and provide actionable insights
                  </p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Context Briefing Panel */}
        <div className="col-span-3">
          <Card className="sticky top-6">
            <CardHeader>
              <CardTitle className="text-sm">What SAGE Sent to Claude</CardTitle>
              <button
                onClick={() => setShowBriefing(!showBriefing)}
                className="p-1 hover:bg-white/5 rounded"
              >
                <ChevronDown
                  size={14}
                  className={`text-cream-muted transition-transform ${
                    showBriefing ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </CardHeader>

            {result?.context_briefing ? (
              <AnimatePresence>
                {showBriefing && (
                  <motion.pre
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-auto max-h-96 text-[9px] font-mono text-cream-muted bg-ink p-3 rounded"
                  >
                    {JSON.stringify(result.context_briefing, null, 2)}
                  </motion.pre>
                )}
              </AnimatePresence>
            ) : (
              <p className="text-cream-muted text-sm text-center py-8">
                Run a query to see the context briefing
              </p>
            )}

            <div className="mt-4 p-3 bg-ink-800 rounded-md">
              <p className="font-mono text-[9px] text-center text-cream-muted">
                <span className="text-verd">SAGE Engine</span> · LangGraph + GraphRAG + Mem0
                <br />
                Narrated by <span className="text-amber">Claude</span>
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
