'use client';

import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface BadgeProps {
  children: ReactNode;
  variant?: 'live' | 'warn' | 'crit' | 'ghost' | 'info' | 'amber' | 'blue' | 'purple' | 'red';
  className?: string;
  dot?: boolean;
}

export function Badge({ children, variant = 'ghost', className, dot = false }: BadgeProps) {
  return (
    <span
      className={cn(
        'badge',
        variant === 'live' && 'badge-live',
        variant === 'warn' && 'badge-warn',
        variant === 'crit' && 'badge-crit',
        variant === 'ghost' && 'badge-ghost',
        variant === 'info' && 'bg-signal-blue/10 text-signal-blue border border-signal-blue/20',
        variant === 'amber' && 'bg-amber/10 text-amber border border-amber/20',
        variant === 'blue' && 'bg-signal-blue/10 text-signal-blue border border-signal-blue/20',
        variant === 'purple' && 'bg-signal-purple/10 text-signal-purple border border-signal-purple/20',
        variant === 'red' && 'bg-signal-red/10 text-signal-red border border-signal-red/20',
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            'dot',
            variant === 'live' && 'dot-verd',
            variant === 'warn' && 'dot-amber',
            variant === 'crit' && 'dot-red',
            variant === 'ghost' && 'bg-cream-muted',
            variant === 'info' && 'bg-signal-blue'
          )}
        />
      )}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const variant = 
    status === 'PASS' ? 'live' :
    status === 'WARN' ? 'warn' :
    status === 'FAIL' ? 'crit' :
    'ghost';
  
  return <Badge variant={variant}>{status}</Badge>;
}

export function GapBadge({ gap }: { gap: number }) {
  const colors: Record<number, string> = {
    1: 'bg-signal-blue/10 text-signal-blue border-signal-blue/20',
    2: 'bg-signal-purple/10 text-signal-purple border-signal-purple/20',
    3: 'bg-amber-glow text-amber border-amber-border',
    4: 'bg-verd-glow text-verd border-verd-border',
    5: 'bg-amber-glow text-amber border-amber-border',
    6: 'bg-verd-glow text-verd border-verd-border',
  };

  return (
    <span className={cn('badge border', colors[gap] || colors[1])}>
      GAP {gap}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const variant =
    priority === 'CRITICAL' ? 'crit' :
    priority === 'HIGH' ? 'warn' :
    priority === 'MEDIUM' ? 'info' :
    'ghost';

  return <Badge variant={variant}>{priority}</Badge>;
}
