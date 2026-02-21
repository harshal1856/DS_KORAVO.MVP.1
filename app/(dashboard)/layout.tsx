'use client';

import { Sidebar } from '@/components/layout/Sidebar';
import { StatusStrip } from '@/components/layout/StatusStrip';
import { useEffect, useState } from 'react';

interface GraphStats {
  total_nodes: number;
  total_edges: number;
  communities: number;
  anomaly_nodes: number;
  last_built: string | null;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [stats, setStats] = useState<GraphStats>({
    total_nodes: 0,
    total_edges: 0,
    communities: 0,
    anomaly_nodes: 0,
    last_built: null,
  });
  const [lessonsCount, setLessonsCount] = useState(0);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [graphRes, memoryRes] = await Promise.all([
          fetch('/api/graph/stats'),
          fetch('/api/memory/notebook?client_id=default'),
        ]);

        if (graphRes.ok) {
          const graphData = await graphRes.json();
          setStats(graphData);
        }

        if (memoryRes.ok) {
          const memoryData = await memoryRes.json();
          setLessonsCount(memoryData.total_lessons || 0);
        }
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen bg-ink">
      <Sidebar
        graphNodes={stats.total_nodes}
        lessonsCount={lessonsCount}
        sageStatus={stats.total_nodes > 0 ? 'LIVE' : 'IDLE'}
      />
      <main className="ml-60 flex flex-col min-h-screen">
        <div className="flex-1 p-6">{children}</div>
        <StatusStrip
          stats={{
            nodes: stats.total_nodes,
            edges: stats.total_edges,
            communities: stats.communities,
            anomalies: stats.anomaly_nodes,
            lessons: lessonsCount,
            lastBuilt: stats.last_built || undefined,
          }}
        />
      </main>
    </div>
  );
}
