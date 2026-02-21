'use client';

import { motion } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ConfidenceBar } from '@/components/ui/ConfidenceBar';
import { formatRelativeTime } from '@/lib/utils';
import { BookOpen, Brain, AlertTriangle } from 'lucide-react';

interface Memory {
  memory_id: string;
  content: string;
  score: number;
  created_at: string;
}

interface Lesson {
  lesson_id: string;
  lesson: string;
  lesson_type: string;
  impact: string;
  applied_count: number;
}

interface EntityMemoryCardProps {
  entityId: string;
  entityType: string;
  totalObservations: number;
  totalLessons: number;
  riskScore?: number;
  memories: Memory[];
  lessons: Lesson[];
}

export function EntityMemoryCard({
  entityId,
  entityType,
  totalObservations,
  totalLessons,
  riskScore = 0,
  memories,
  lessons,
}: EntityMemoryCardProps) {
  return (
    <Card className="h-full">
      <CardHeader>
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={getTypeVariant(entityType)}>{entityType}</Badge>
            {riskScore > 0.6 && (
              <Badge variant="crit" dot>
                High Risk
              </Badge>
            )}
          </div>
          <CardTitle>{entityId}</CardTitle>
        </div>
        {riskScore > 0 && (
          <div className="w-20">
            <ConfidenceBar value={1 - riskScore} showLabel={false} size="sm" />
            <span className="label block text-right mt-1">
              Risk: {(riskScore * 100).toFixed(0)}%
            </span>
          </div>
        )}
      </CardHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="flex items-center gap-2 p-2 bg-ink-800 rounded-md">
          <BookOpen size={14} className="text-verd" />
          <div>
            <p className="font-mono text-sm text-cream">{totalObservations}</p>
            <p className="label">Observations</p>
          </div>
        </div>
        <div className="flex items-center gap-2 p-2 bg-ink-800 rounded-md">
          <Brain size={14} className="text-signal-purple" />
          <div>
            <p className="font-mono text-sm text-cream">{totalLessons}</p>
            <p className="label">Lessons</p>
          </div>
        </div>
      </div>

      {/* Recent Memories */}
      {memories.length > 0 && (
        <div className="mb-4">
          <p className="label mb-2">Recent Memories</p>
          <div className="space-y-2 max-h-48 overflow-y-auto">
            {memories.slice(0, 5).map((memory, i) => (
              <motion.div
                key={memory.memory_id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="memory-note"
              >
                <div className="note-date">
                  {memory.created_at && formatRelativeTime(memory.created_at)}
                </div>
                <p className="text-cream-dim">{memory.content}</p>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Lessons */}
      {lessons.length > 0 && (
        <div>
          <p className="label mb-2">Applied Lessons</p>
          <div className="space-y-2">
            {lessons.slice(0, 3).map((lesson, i) => (
              <motion.div
                key={lesson.lesson_id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="lesson-card"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="lesson-id">{lesson.lesson_id}</span>
                  <Badge variant="ghost">Applied {lesson.applied_count}x</Badge>
                </div>
                <p>{lesson.lesson}</p>
                {lesson.impact && (
                  <p className="mt-1 text-[10px] text-signal-purple">
                    Impact: {lesson.impact}
                  </p>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}

function getTypeVariant(type: string): 'live' | 'warn' | 'crit' | 'ghost' | 'info' {
  switch (type) {
    case 'SKU':
      return 'warn';
    case 'Outlet':
      return 'info';
    case 'WasteSink':
      return 'crit';
    case 'Exception':
      return 'crit';
    default:
      return 'ghost';
  }
}
