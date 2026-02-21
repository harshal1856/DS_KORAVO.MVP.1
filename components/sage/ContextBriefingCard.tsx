'use client';

import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Badge, PriorityBadge } from '@/components/ui/Badge';
import { ConfidenceBar } from '@/components/ui/ConfidenceBar';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';
import { useState } from 'react';

interface ContextBriefing {
  briefing_id: string;
  query_type: string;
  hypothesis: string;
  confidence: number;
  graph_evidence: {
    communities_analyzed: number;
    anomalies_found: number;
    causal_chains: number;
  };
  memory_evidence: {
    memories_recalled: number;
    lessons_applied: number;
    top_lessons: string[];
  };
  anomalies: any[];
  patterns: any[];
  recommended_actions: any[];
  suppression_flags: string[];
  generated_at: string;
}

interface ContextBriefingCardProps {
  briefing: ContextBriefing;
  showRaw?: boolean;
}

export function ContextBriefingCard({ briefing, showRaw = false }: ContextBriefingCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(JSON.stringify(briefing, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card variant="verd" className="relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-verd via-verd/50 to-transparent" />
      
      <CardHeader>
        <div>
          <CardLabel variant="verd">SAGE Reasoning</CardLabel>
          <CardTitle className="mt-1">Context Briefing</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] text-cream-muted">
            {briefing.briefing_id}
          </span>
          <button
            onClick={handleCopy}
            className="p-1.5 rounded hover:bg-white/5 transition-colors"
          >
            {copied ? (
              <Check size={14} className="text-verd" />
            ) : (
              <Copy size={14} className="text-cream-muted" />
            )}
          </button>
        </div>
      </CardHeader>

      {/* Hypothesis */}
      <div className="mb-4">
        <p className="text-cream-dim text-sm leading-relaxed">
          {briefing.hypothesis || 'No hypothesis formed yet'}
        </p>
      </div>

      {/* Confidence */}
      <div className="mb-4">
        <ConfidenceBar value={briefing.confidence} />
      </div>

      {/* Evidence Summary */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        <EvidenceItem
          label="Communities"
          value={briefing.graph_evidence.communities_analyzed}
        />
        <EvidenceItem
          label="Anomalies"
          value={briefing.graph_evidence.anomalies_found}
          highlight={briefing.graph_evidence.anomalies_found > 0}
        />
        <EvidenceItem
          label="Lessons Applied"
          value={briefing.memory_evidence.lessons_applied}
        />
      </div>

      {/* Patterns */}
      {briefing.patterns.length > 0 && (
        <div className="mb-4">
          <p className="label mb-2">Detected Patterns</p>
          <div className="flex flex-wrap gap-2">
            {briefing.patterns.map((p, i) => (
              <Badge key={i} variant={p.status === 'TRIGGERED' ? 'warn' : 'ghost'}>
                {p.label}
              </Badge>
            ))}
          </div>
        </div>
      )}

      {/* Suppression Flags */}
      {briefing.suppression_flags.length > 0 && (
        <div className="mb-4 p-3 bg-amber/5 border border-amber/20 rounded-md">
          <p className="label label-amber mb-2">Suppression Flags</p>
          <ul className="space-y-1">
            {briefing.suppression_flags.map((flag, i) => (
              <li key={i} className="font-mono text-[11px] text-amber">
                ⚠ {flag}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Recommended Actions */}
      {briefing.recommended_actions.length > 0 && (
        <div className="mb-4">
          <p className="label mb-2">Recommended Actions</p>
          <div className="space-y-2">
            {briefing.recommended_actions.slice(0, 3).map((action, i) => (
              <div
                key={i}
                className="flex items-start gap-2 p-2 bg-ink-800 rounded-md"
              >
                <PriorityBadge priority={action.priority} />
                <span className="font-mono text-[11px] text-cream-dim flex-1">
                  {action.action}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expandable Raw JSON */}
      {showRaw && (
        <div className="border-t border-white/5 pt-4 mt-4">
          <button
            onClick={() => setExpanded(!expanded)}
            className="flex items-center gap-2 text-cream-muted hover:text-cream transition-colors"
          >
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            <span className="font-mono text-[10px] uppercase">Raw Briefing</span>
          </button>
          {expanded && (
            <motion.pre
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              className="mt-3 p-3 bg-ink overflow-auto max-h-96 rounded text-[10px] font-mono text-cream-muted"
            >
              {JSON.stringify(briefing, null, 2)}
            </motion.pre>
          )}
        </div>
      )}
    </Card>
  );
}

function EvidenceItem({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: number;
  highlight?: boolean;
}) {
  return (
    <div className="text-center p-2 bg-ink-800 rounded-md">
      <p className={cn('metric-sm', highlight && 'text-amber')}>{value}</p>
      <p className="label mt-1">{label}</p>
    </div>
  );
}
