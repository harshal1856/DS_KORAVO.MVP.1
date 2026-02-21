'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface ConfidenceBarProps {
  value: number;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function ConfidenceBar({ value, showLabel = true, size = 'md' }: ConfidenceBarProps) {
  const percentage = Math.min(100, Math.max(0, value * 100));
  const level = value >= 0.8 ? 'high' : value >= 0.5 ? 'medium' : 'low';

  return (
    <div className="space-y-1">
      {showLabel && (
        <div className="flex justify-between items-center">
          <span className="label">Confidence</span>
          <span
            className={cn(
              'font-mono text-xs',
              level === 'high' && 'text-verd',
              level === 'medium' && 'text-amber',
              level === 'low' && 'text-signal-red'
            )}
          >
            {percentage.toFixed(0)}%
          </span>
        </div>
      )}
      <div
        className={cn(
          'conf-bar-track',
          size === 'sm' && 'h-1',
          size === 'md' && 'h-2',
          size === 'lg' && 'h-3'
        )}
      >
        <motion.div
          className={cn(
            'conf-bar-fill',
            level === 'high' && 'conf-high',
            level === 'medium' && 'conf-medium',
            level === 'low' && 'conf-low'
          )}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: [0.19, 1, 0.22, 1] }}
        />
      </div>
    </div>
  );
}

export function ConfidenceGauge({ value, size = 120 }: { value: number; size?: number }) {
  const percentage = Math.min(100, Math.max(0, value * 100));
  const level = value >= 0.8 ? 'high' : value >= 0.5 ? 'medium' : 'low';
  const rotation = (percentage / 100) * 180 - 90;

  const strokeColor =
    level === 'high' ? '#2DD4A0' : level === 'medium' ? '#F0A500' : '#F0524F';

  return (
    <div className="relative" style={{ width: size, height: size / 2 + 20 }}>
      <svg
        width={size}
        height={size / 2 + 10}
        viewBox={`0 0 ${size} ${size / 2 + 10}`}
      >
        {/* Background arc */}
        <path
          d={`M 10 ${size / 2} A ${size / 2 - 10} ${size / 2 - 10} 0 0 1 ${size - 10} ${size / 2}`}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {/* Value arc */}
        <motion.path
          d={`M 10 ${size / 2} A ${size / 2 - 10} ${size / 2 - 10} 0 0 1 ${size - 10} ${size / 2}`}
          fill="none"
          stroke={strokeColor}
          strokeWidth="8"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: percentage / 100 }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-end pb-2">
        <span className="metric text-2xl">{percentage.toFixed(0)}%</span>
        <span className="label mt-1">SAGE Confidence</span>
      </div>
    </div>
  );
}
