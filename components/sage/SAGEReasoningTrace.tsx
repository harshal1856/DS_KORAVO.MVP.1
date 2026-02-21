'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Badge, GapBadge, StatusBadge } from '@/components/ui/Badge';
import { formatRelativeTime } from '@/lib/utils';

interface ReasoningStep {
  agent: string;
  gap: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  findings: string[];
  confidence_impact: number;
  timestamp?: string;
}

interface SAGEReasoningTraceProps {
  steps: ReasoningStep[];
  activeAgent?: string;
  className?: string;
}

export function SAGEReasoningTrace({ steps, activeAgent, className }: SAGEReasoningTraceProps) {
  return (
    <div className={cn('space-y-0', className)}>
      <AnimatePresence mode="popLayout">
        {steps.map((step, i) => (
          <motion.div
            key={`${step.agent}-${i}`}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3 }}
            className={cn(
              'reasoning-step',
              step.status === 'PASS' && 'done',
              step.status === 'WARN' && 'warn',
              activeAgent === step.agent && 'active'
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-mono text-xs text-cream font-medium">
                    {step.agent}
                  </span>
                  <GapBadge gap={step.gap} />
                  <StatusBadge status={step.status} />
                  {step.confidence_impact !== 0 && (
                    <span
                      className={cn(
                        'font-mono text-[10px]',
                        step.confidence_impact > 0 ? 'text-verd' : 'text-amber'
                      )}
                    >
                      {step.confidence_impact > 0 ? '+' : ''}
                      {(step.confidence_impact * 100).toFixed(0)}%
                    </span>
                  )}
                </div>
                <ul className="space-y-1">
                  {step.findings.map((finding, fi) => (
                    <li
                      key={fi}
                      className="font-mono text-[11px] text-cream-dim flex items-start gap-2"
                    >
                      <span className="text-cream-muted">↳</span>
                      <span className="flex-1">{finding}</span>
                    </li>
                  ))}
                </ul>
              </div>
              {step.timestamp && (
                <span className="font-mono text-[9px] text-cream-muted shrink-0">
                  {formatRelativeTime(step.timestamp)}
                </span>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>

      {activeAgent && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="reasoning-step active"
        >
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-verd font-medium">
              {activeAgent}
            </span>
            <span className="font-mono text-[10px] text-cream-muted animate-pulse">
              Processing...
            </span>
          </div>
        </motion.div>
      )}
    </div>
  );
}

export function ReasoningStageIndicator({
  stages,
  currentStage,
}: {
  stages: string[];
  currentStage: number;
}) {
  return (
    <div className="flex items-center gap-1">
      {stages.map((stage, i) => (
        <div key={stage} className="flex items-center">
          <motion.div
            className={cn(
              'flex items-center gap-1.5 px-2 py-1 rounded-md transition-colors',
              i < currentStage && 'bg-verd/10',
              i === currentStage && 'bg-verd/20 border border-verd/30',
              i > currentStage && 'bg-ink-800'
            )}
            initial={false}
            animate={{
              scale: i === currentStage ? 1.05 : 1,
            }}
          >
            <span
              className={cn(
                'dot',
                i < currentStage && 'bg-verd',
                i === currentStage && 'dot-verd',
                i > currentStage && 'bg-ink-600'
              )}
            />
            <span
              className={cn(
                'font-mono text-[9px] uppercase',
                i <= currentStage ? 'text-cream-dim' : 'text-cream-muted'
              )}
            >
              {stage}
            </span>
          </motion.div>
          {i < stages.length - 1 && (
            <div
              className={cn(
                'w-4 h-px mx-1',
                i < currentStage ? 'bg-verd/50' : 'bg-ink-600'
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}
