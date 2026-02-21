'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Card, CardHeader, CardTitle, CardLabel } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { formatRelativeTime } from '@/lib/utils';
import { BookOpen, Brain } from 'lucide-react';

interface Note {
  timestamp: string;
  entity_id: string;
  entity_type: string;
  note: string;
  confidence: number;
}

interface Lesson {
  lesson_id: string;
  lesson: string;
  lesson_type: string;
  timestamp: string;
}

interface NotebookPanelProps {
  notes: Note[];
  lessons: Lesson[];
  totalLessons: number;
}

export function NotebookPanel({ notes, lessons, totalLessons }: NotebookPanelProps) {
  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <div>
          <CardLabel variant="verd">SAGE Notebook</CardLabel>
          <CardTitle className="mt-1 flex items-center gap-2">
            <BookOpen size={18} className="text-verd" />
            Business Notes
          </CardTitle>
        </div>
        <Badge variant="live" dot>
          {totalLessons} lessons
        </Badge>
      </CardHeader>

      <div className="flex-1 overflow-y-auto space-y-4">
        {/* Notes Section */}
        <div>
          <p className="label mb-2">Recent Observations</p>
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {notes.slice(0, 10).map((note, i) => (
                <motion.div
                  key={`${note.timestamp}-${i}`}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                  className="p-3 bg-ink-800 rounded-md border-l-2 border-verd/50"
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="ghost">{note.entity_type}</Badge>
                      <span className="font-mono text-[10px] text-cream">
                        {note.entity_id}
                      </span>
                    </div>
                    <span className="font-mono text-[9px] text-cream-muted">
                      {formatRelativeTime(note.timestamp)}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-verd leading-relaxed">
                    {note.note}
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="label">Confidence:</span>
                    <span className="font-mono text-[10px] text-cream-dim">
                      {(note.confidence * 100).toFixed(0)}%
                    </span>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {notes.length === 0 && (
              <p className="text-cream-muted text-sm text-center py-4">
                No recent observations
              </p>
            )}
          </div>
        </div>

        {/* Lessons Section */}
        <div>
          <p className="label mb-2">Recent Lessons</p>
          <div className="space-y-2">
            <AnimatePresence mode="popLayout">
              {lessons.slice(0, 5).map((lesson, i) => (
                <motion.div
                  key={lesson.lesson_id}
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                  className="lesson-card"
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="lesson-id">{lesson.lesson_id}</span>
                    <Badge variant="ghost">{lesson.lesson_type}</Badge>
                  </div>
                  <p className="text-cream-dim text-sm">{lesson.lesson}</p>
                </motion.div>
              ))}
            </AnimatePresence>
            {lessons.length === 0 && (
              <p className="text-cream-muted text-sm text-center py-4">
                No lessons learned yet
              </p>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
