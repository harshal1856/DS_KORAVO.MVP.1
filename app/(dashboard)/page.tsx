'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { TopBar } from '@/components/layout/TopBar';
import { MetricCard } from '@/components/ui/Metric';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { SAGEReasoningTrace } from '@/components/sage/SAGEReasoningTrace';
import { NotebookPanel } from '@/components/memory/NotebookPanel';
import { Badge, PriorityBadge } from '@/components/ui/Badge';
import { ConfidenceGauge } from '@/components/ui/ConfidenceBar';
import { Button } from '@/components/ui/Button';
import { formatRelativeTime, getTimeGreeting } from '@/lib/utils';
import {
  AlertTriangle,
  TrendingDown,
  Users,
  Zap,
  Activity,
  Target,
} from 'lucide-react';
import Link from 'next/link';

interface DashboardData {
  graphStats: {
    total_nodes: number;
    total_edges: number;
    communities: number;
    anomaly_nodes: number;
  };
  lastCycle: {
    reasoning_steps: any[];
    confidence: number;
    thread_id: string;
    timestamp: string;
    narration?: {
      headline: string;
      summary: string;
      urgency: string;
      actions: string[];
    };
  } | null;
  notebook: {
    notes: any[];
    lessons: any[];
    total_lessons: number;
  };
  patterns: any[];
}

const GUIDED_QUERIES = [
  { icon: AlertTriangle, label: 'Expiring Stock', sub: 'This week', query: 'expiring_stock' },
  { icon: TrendingDown, label: 'Revenue Drop', sub: 'Causal trace', query: 'revenue_drop' },
  { icon: Users, label: 'Coverage Gaps', sub: 'By outlet', query: 'coverage_gaps' },
  { icon: Activity, label: 'Top Wastage', sub: 'Sources', query: 'top_wastage' },
  { icon: Target, label: 'Margin Analysis', sub: 'This vs last week', query: 'margin_analysis' },
  { icon: Zap, label: 'Discount Patterns', sub: 'Anomalies', query: 'discount_patterns' },
];

export default function CommandHQ() {
  const [data, setData] = useState<DashboardData>({
    graphStats: { total_nodes: 0, total_edges: 0, communities: 0, anomaly_nodes: 0 },
    lastCycle: null,
    notebook: { notes: [], lessons: [], total_lessons: 0 },
    patterns: [],
  });
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [graphRes, notebookRes] = await Promise.all([
        fetch('/api/graph/stats'),
        fetch('/api/memory/notebook?client_id=default'),
      ]);

      const graphStats = graphRes.ok ? await graphRes.json() : data.graphStats;
      const notebook = notebookRes.ok ? await notebookRes.json() : data.notebook;

      setData((prev) => ({
        ...prev,
        graphStats,
        notebook,
      }));
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    }
  };

  const runAnalysis = async () => {
    setIsRunning(true);
    try {
      const res = await fetch('/api/sage/reason', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: 'default',
          query_type: 'anomaly_scan',
          query_context: 'Find all anomalies and risks in the business',
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setData((prev) => ({
          ...prev,
          lastCycle: {
            reasoning_steps: result.reasoning_steps || [],
            confidence: result.confidence || 0,
            thread_id: result.thread_id || '',
            timestamp: new Date().toISOString(),
            narration: result.narration,
          },
          patterns: result.context_briefing?.patterns || [],
        }));
        fetchDashboardData();
      }
    } catch (err) {
      console.error('Analysis failed:', err);
    } finally {
      setIsRunning(false);
    }
  };

  const greeting = getTimeGreeting();
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-serif italic text-2xl text-cream">
            {greeting}, here is your business intelligence as of {currentTime}
          </h1>
        </motion.div>
        <div className="flex items-center gap-4">
          {data.lastCycle && (
            <span className="font-mono text-[10px] text-cream-muted">
              Last SAGE cycle: {formatRelativeTime(data.lastCycle.timestamp)}
            </span>
          )}
          <Button onClick={runAnalysis} loading={isRunning}>
            Run Analysis
          </Button>
        </div>
      </div>

      {/* Hero Metrics */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard
          label="Coverage"
          value={0.87}
          format="percentage"
          delta={2.3}
          trend="up"
          sparkline={[85, 86, 84, 87, 86, 88, 87]}
        />
        <MetricCard
          label="Active Anomalies"
          value={data.graphStats.anomaly_nodes}
          format="number"
          delta={data.graphStats.anomaly_nodes > 5 ? 15 : -10}
          trend={data.graphStats.anomaly_nodes > 5 ? 'up' : 'down'}
          sparkline={[3, 5, 4, 6, 8, 7, data.graphStats.anomaly_nodes]}
        />
        <MetricCard
          label="SAGE Confidence"
          value={data.lastCycle?.confidence || 0}
          format="percentage"
          delta={5}
          trend="up"
          sparkline={[0.7, 0.75, 0.8, 0.78, 0.85, 0.87, data.lastCycle?.confidence || 0]}
        />
        <MetricCard
          label="Lessons Learned"
          value={data.notebook.total_lessons}
          format="number"
          delta={data.notebook.total_lessons > 0 ? 20 : 0}
          trend="up"
          sparkline={[10, 15, 20, 25, 30, 35, data.notebook.total_lessons]}
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-12 gap-6">
        {/* SAGE Reasoning Trace */}
        <div className="col-span-8">
          <Card>
            <CardHeader>
              <div>
                <CardLabel variant="verd">Latest SAGE Cycle</CardLabel>
                <CardTitle className="mt-1">Reasoning Trace</CardTitle>
              </div>
              {data.lastCycle && (
                <span className="font-mono text-[9px] text-cream-muted">
                  {data.lastCycle.thread_id}
                </span>
              )}
            </CardHeader>

            {data.lastCycle?.reasoning_steps && data.lastCycle.reasoning_steps.length > 0 ? (
              <SAGEReasoningTrace steps={data.lastCycle.reasoning_steps} />
            ) : (
              <div className="text-center py-12">
                <p className="text-cream-muted">No reasoning cycles yet</p>
                <Button onClick={runAnalysis} className="mt-4" loading={isRunning}>
                  Run First Analysis
                </Button>
              </div>
            )}

            {/* Narration */}
            {data.lastCycle?.narration && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 bg-ink-800 rounded-lg border-l-2 border-amber"
              >
                <div className="flex items-center gap-2 mb-2">
                  <PriorityBadge priority={data.lastCycle.narration.urgency} />
                  <span className="font-serif text-lg text-cream">
                    {data.lastCycle.narration.headline}
                  </span>
                </div>
                <p className="text-cream-dim text-sm leading-relaxed">
                  {data.lastCycle.narration.summary}
                </p>
                {data.lastCycle.narration.actions.length > 0 && (
                  <div className="mt-3 space-y-1">
                    {data.lastCycle.narration.actions.map((action, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <span className="text-verd">→</span>
                        <span className="font-mono text-xs text-cream-dim">{action}</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </Card>
        </div>

        {/* Business Notebook */}
        <div className="col-span-4">
          <NotebookPanel
            notes={data.notebook.notes}
            lessons={data.notebook.lessons}
            totalLessons={data.notebook.total_lessons}
          />
        </div>
      </div>

      {/* Pattern Detection Cards */}
      <div className="grid grid-cols-3 gap-4">
        <PatternCard
          title="Night Shift Gap"
          status={data.patterns.find((p) => p.pattern === 'NIGHT_SHIFT_GAP')?.status || 'MONITORING'}
          value="72%"
          threshold="80%"
          trend={[75, 73, 70, 72, 71, 72]}
          lastTriggered={data.patterns.find((p) => p.pattern === 'NIGHT_SHIFT_GAP')?.timestamp}
        />
        <PatternCard
          title="High Wastage Cluster"
          status={data.patterns.find((p) => p.pattern === 'HIGH_WASTAGE')?.status || 'MONITORING'}
          value="8.2%"
          threshold="5%"
          trend={[6, 7, 8, 7.5, 8, 8.2]}
          lastTriggered={data.patterns.find((p) => p.pattern === 'HIGH_WASTAGE')?.timestamp}
        />
        <PatternCard
          title="Coverage Analysis"
          status="PASS"
          value="87%"
          threshold="85%"
          trend={[84, 85, 86, 87, 86, 87]}
        />
      </div>

      {/* Guided Insights */}
      <Card>
        <CardHeader>
          <CardTitle>Guided Insights</CardTitle>
          <CardLabel>Click to analyze</CardLabel>
        </CardHeader>
        <div className="grid grid-cols-6 gap-3">
          {GUIDED_QUERIES.map((query) => (
            <Link
              key={query.query}
              href={`/insights?query=${query.query}`}
              className="group p-4 bg-ink-800 rounded-lg border border-transparent hover:border-verd/30 hover:bg-verd/5 transition-all"
            >
              <query.icon
                size={24}
                className="text-cream-muted group-hover:text-verd transition-colors mb-2"
              />
              <p className="text-cream text-sm font-medium">{query.label}</p>
              <p className="font-mono text-[9px] text-cream-muted">{query.sub}</p>
            </Link>
          ))}
        </div>
      </Card>

      {/* System Status Panel */}
      <Card>
        <CardHeader>
          <CardTitle>System Status</CardTitle>
          <CardLabel variant="verd">Debug Info</CardLabel>
        </CardHeader>
        <div className="grid grid-cols-4 gap-4">
          <div className="p-4 bg-ink-800 rounded-lg">
            <p className="label mb-2">Graph Nodes</p>
            <p className="metric">{data.graphStats.total_nodes}</p>
          </div>
          <div className="p-4 bg-ink-800 rounded-lg">
            <p className="label mb-2">Graph Edges</p>
            <p className="metric">{data.graphStats.total_edges}</p>
          </div>
          <div className="p-4 bg-ink-800 rounded-lg">
            <p className="label mb-2">Communities</p>
            <p className="metric">{data.graphStats.communities}</p>
          </div>
          <div className="p-4 bg-ink-800 rounded-lg">
            <p className="label mb-2">Lessons Learned</p>
            <p className="metric">{data.notebook.total_lessons}</p>
          </div>
        </div>
        {data.lastCycle?.narration && (
          <div className="mt-4 p-4 bg-verd/10 border border-verd/20 rounded-lg">
            <h4 className="font-serif text-verd mb-2">{data.lastCycle.narration.headline}</h4>
            <p className="text-cream-muted text-sm">{data.lastCycle.narration.summary}</p>
            {data.lastCycle.narration.actions?.length > 0 && (
              <ul className="mt-3 space-y-1">
                {data.lastCycle.narration.actions.map((action, i) => (
                  <li key={i} className="text-cream text-xs font-mono">→ {action}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

function PatternCard({
  title,
  status,
  value,
  threshold,
  trend,
  lastTriggered,
}: {
  title: string;
  status: string;
  value: string;
  threshold: string;
  trend: number[];
  lastTriggered?: string;
}) {
  const isTriggered = status === 'TRIGGERED';

  return (
    <Card variant={isTriggered ? 'amber' : 'default'}>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-serif text-cream">{title}</h3>
        <Badge variant={isTriggered ? 'warn' : 'live'} dot>
          {status}
        </Badge>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <p className="metric-sm">{value}</p>
          <p className="label mt-1">vs {threshold} threshold</p>
        </div>
        <MiniChart data={trend} isWarning={isTriggered} />
      </div>
      {lastTriggered && (
        <p className="font-mono text-[9px] text-cream-muted mt-3">
          Last triggered: {formatRelativeTime(lastTriggered)}
        </p>
      )}
    </Card>
  );
}

function MiniChart({ data, isWarning }: { data: number[]; isWarning: boolean }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  return (
    <svg width="60" height="30">
      {data.map((v, i) => {
        const height = ((v - min) / range) * 25;
        return (
          <rect
            key={i}
            x={i * 10}
            y={30 - height - 2}
            width="6"
            height={height}
            fill={isWarning ? '#F0A500' : '#2DD4A0'}
            opacity={0.6 + (i / data.length) * 0.4}
            rx="1"
          />
        );
      })}
    </svg>
  );
}
