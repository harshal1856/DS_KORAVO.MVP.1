'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { EntityMemoryCard } from '@/components/memory/EntityMemoryCard';
import { NotebookPanel } from '@/components/memory/NotebookPanel';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Search, BookOpen, Brain, TrendingUp } from 'lucide-react';

interface EntitySummary {
  entity_id: string;
  entity_type: string;
  total_observations: number;
  total_lessons: number;
  notebook_mentions: number;
  memories: any[];
  lessons: any[];
  recent_notes: any[];
}

export default function MemoryPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('ALL');
  const [selectedEntity, setSelectedEntity] = useState<EntitySummary | null>(null);
  const [recentEntities, setRecentEntities] = useState<string[]>([]);
  const [notebook, setNotebook] = useState({ notes: [], lessons: [], total_lessons: 0 });
  const [stats, setStats] = useState({ observations: 0, lessons: 0, hitRate: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNotebook();
    fetchGraphEntities();
  }, []);

  const fetchNotebook = async () => {
    try {
      const res = await fetch('/api/memory/notebook?client_id=default');
      if (res.ok) {
        const data = await res.json();
        setNotebook(data);
        
        const totalApplied = data.lessons.reduce(
          (sum: number, l: any) => sum + (l.applied_count || 0),
          0
        );
        const hitRate =
          data.total_lessons > 0
            ? (totalApplied / Math.max(data.total_lessons, 1)) * 100
            : 0;

        setStats({
          observations: data.notes.length,
          lessons: data.total_lessons,
          hitRate: Math.min(hitRate, 100),
        });
      }
    } catch (err) {
      console.error('Failed to fetch notebook:', err);
    }
  };

  const fetchGraphEntities = async () => {
    try {
      const res = await fetch('/api/graph/visualization');
      if (res.ok) {
        const data = await res.json();
        const entityIds = data.nodes?.slice(0, 10).map((n: any) => n.id) || [];
        setRecentEntities(entityIds);
      }
    } catch (err) {
      console.error('Failed to fetch entities:', err);
    }
  };

  const searchEntity = async () => {
    if (!searchQuery.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(
        `/api/memory/entity?client_id=default&entity_id=${encodeURIComponent(searchQuery)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSelectedEntity(data);
        if (!recentEntities.includes(searchQuery)) {
          setRecentEntities((prev) => [searchQuery, ...prev.slice(0, 9)]);
        }
      }
    } catch (err) {
      console.error('Failed to search entity:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadEntity = async (entityId: string) => {
    setSearchQuery(entityId);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/memory/entity?client_id=default&entity_id=${encodeURIComponent(entityId)}`
      );
      if (res.ok) {
        const data = await res.json();
        setSelectedEntity(data);
      }
    } catch (err) {
      console.error('Failed to load entity:', err);
    } finally {
      setLoading(false);
    }
  };

  const ENTITY_TYPES = ['ALL', 'SKU', 'Outlet', 'Region', 'WasteSink', 'Exception'];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-serif italic text-2xl text-cream flex items-center gap-3">
          <BookOpen className="text-signal-purple" size={28} />
          Memory Browser
        </h1>
        <p className="text-cream-muted mt-1">
          Explore what SAGE remembers about your business entities
        </p>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-verd/10 flex items-center justify-center">
              <BookOpen size={18} className="text-verd" />
            </div>
            <div>
              <p className="metric-sm">{stats.observations}</p>
              <p className="label">Observations</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-signal-purple/10 flex items-center justify-center">
              <Brain size={18} className="text-signal-purple" />
            </div>
            <div>
              <p className="metric-sm">{stats.lessons}</p>
              <p className="label">Lessons</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber/10 flex items-center justify-center">
              <TrendingUp size={18} className="text-amber" />
            </div>
            <div>
              <p className="metric-sm">{stats.hitRate.toFixed(0)}%</p>
              <p className="label">Lesson Hit Rate</p>
            </div>
          </div>
        </Card>
        <Card className="!p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-signal-blue/10 flex items-center justify-center">
              <Search size={18} className="text-signal-blue" />
            </div>
            <div>
              <p className="metric-sm">{recentEntities.length}</p>
              <p className="label">Tracked Entities</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-12 gap-6">
        {/* Search Panel */}
        <div className="col-span-3 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Entity Search</CardTitle>
            </CardHeader>

            {/* Search Input */}
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchEntity()}
                placeholder="Enter entity ID..."
                className="flex-1 p-2.5 bg-ink-800 border border-ink-600 rounded-md font-mono text-sm text-cream focus:outline-none focus:border-verd/50"
              />
              <Button onClick={searchEntity} loading={loading} size="sm">
                <Search size={14} />
              </Button>
            </div>

            {/* Type Filter */}
            <div className="flex flex-wrap gap-1 mb-4">
              {ENTITY_TYPES.map((type) => (
                <button
                  key={type}
                  onClick={() => setSelectedType(type)}
                  className={`px-2 py-1 rounded font-mono text-[10px] transition-colors ${
                    selectedType === type
                      ? 'bg-verd/20 text-verd'
                      : 'bg-ink-800 text-cream-muted hover:text-cream'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            {/* Recent Entities */}
            <div>
              <p className="label mb-2">Recent Entities</p>
              <div className="space-y-1 max-h-64 overflow-y-auto">
                {recentEntities
                  .filter(
                    (e) =>
                      selectedType === 'ALL' ||
                      e.toLowerCase().includes(selectedType.toLowerCase())
                  )
                  .map((entityId) => (
                    <button
                      key={entityId}
                      onClick={() => loadEntity(entityId)}
                      className={`w-full text-left p-2 rounded font-mono text-xs transition-colors ${
                        selectedEntity?.entity_id === entityId
                          ? 'bg-verd/10 text-verd'
                          : 'bg-ink-800 text-cream-dim hover:bg-ink-700'
                      }`}
                    >
                      {entityId}
                    </button>
                  ))}
                {recentEntities.length === 0 && (
                  <p className="text-cream-muted text-sm text-center py-4">
                    No entities tracked yet
                  </p>
                )}
              </div>
            </div>
          </Card>
        </div>

        {/* Entity Profile */}
        <div className="col-span-5">
          {selectedEntity ? (
            <motion.div
              key={selectedEntity.entity_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <EntityMemoryCard
                entityId={selectedEntity.entity_id}
                entityType={selectedEntity.entity_type}
                totalObservations={selectedEntity.total_observations}
                totalLessons={selectedEntity.total_lessons}
                memories={selectedEntity.memories}
                lessons={selectedEntity.lessons}
              />
            </motion.div>
          ) : (
            <Card className="h-full flex items-center justify-center">
              <div className="text-center">
                <Search size={48} className="text-ink-600 mx-auto mb-4" />
                <p className="text-cream-muted">
                  Search for an entity to view its memory profile
                </p>
              </div>
            </Card>
          )}
        </div>

        {/* Notebook Panel */}
        <div className="col-span-4">
          <NotebookPanel
            notes={notebook.notes}
            lessons={notebook.lessons}
            totalLessons={notebook.total_lessons}
          />
        </div>
      </div>
    </div>
  );
}
