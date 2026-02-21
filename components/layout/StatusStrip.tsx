'use client';

import { cn } from '@/lib/utils';

interface StatusStripProps {
  stats: {
    nodes: number;
    edges: number;
    communities: number;
    anomalies: number;
    lessons: number;
    lastBuilt?: string;
  };
}

export function StatusStrip({ stats }: StatusStripProps) {
  return (
    <div className="h-8 bg-ink-900 border-t border-white/5 flex items-center px-6 gap-6">
      <StatusItem label="NODES" value={stats.nodes.toLocaleString()} status="live" />
      <StatusItem label="EDGES" value={stats.edges.toLocaleString()} status="live" />
      <StatusItem label="COMMUNITIES" value={stats.communities.toString()} status="live" />
      <StatusItem
        label="ANOMALIES"
        value={stats.anomalies.toString()}
        status={stats.anomalies > 0 ? 'warn' : 'live'}
      />
      <StatusItem label="LESSONS" value={stats.lessons.toString()} status="live" />
      {stats.lastBuilt && (
        <span className="font-mono text-[9px] text-cream-muted ml-auto">
          Graph built: {new Date(stats.lastBuilt).toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}

function StatusItem({
  label,
  value,
  status,
}: {
  label: string;
  value: string;
  status: 'live' | 'warn' | 'error';
}) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={cn(
          'dot',
          status === 'live' && 'dot-verd',
          status === 'warn' && 'dot-amber',
          status === 'error' && 'dot-red'
        )}
      />
      <span className="font-mono text-[9px] uppercase text-cream-muted">{label}:</span>
      <span className="font-mono text-[10px] text-cream-dim">{value}</span>
    </div>
  );
}
