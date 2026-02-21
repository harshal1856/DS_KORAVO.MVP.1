'use client';

import { motion } from 'framer-motion';
import { cn, formatNumber } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number | string;
  delta?: number;
  deltaLabel?: string;
  trend?: 'up' | 'down' | 'neutral';
  format?: 'number' | 'currency' | 'percentage' | 'none';
  sparkline?: number[];
}

export function MetricCard({
  label,
  value,
  delta,
  deltaLabel = 'vs yesterday',
  trend,
  format = 'number',
  sparkline,
}: MetricCardProps) {
  const formattedValue =
    format === 'number' && typeof value === 'number'
      ? formatNumber(value)
      : format === 'currency' && typeof value === 'number'
      ? `₹${formatNumber(value)}`
      : format === 'percentage' && typeof value === 'number'
      ? `${(value * 100).toFixed(0)}%`
      : value;

  const TrendIcon =
    trend === 'up' ? TrendingUp : trend === 'down' ? TrendingDown : Minus;
  const trendColor =
    trend === 'up' ? 'text-verd' : trend === 'down' ? 'text-signal-red' : 'text-cream-muted';

  return (
    <motion.div
      className="card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <p className="label mb-2">{label}</p>
      <div className="flex items-end justify-between">
        <div>
          <p className="metric">{formattedValue}</p>
          {delta !== undefined && (
            <div className="flex items-center gap-1 mt-2">
              <TrendIcon size={12} className={trendColor} />
              <span className={cn('font-mono text-xs', trendColor)}>
                {delta > 0 ? '+' : ''}
                {delta.toFixed(1)}%
              </span>
              <span className="font-mono text-[9px] text-cream-muted">{deltaLabel}</span>
            </div>
          )}
        </div>
        {sparkline && sparkline.length > 0 && (
          <Sparkline data={sparkline} trend={trend} />
        )}
      </div>
    </motion.div>
  );
}

function Sparkline({ data, trend }: { data: number[]; trend?: 'up' | 'down' | 'neutral' }) {
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  const height = 40;
  const width = 80;

  const points = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / range) * height;
      return `${x},${y}`;
    })
    .join(' ');

  const strokeColor =
    trend === 'up' ? '#2DD4A0' : trend === 'down' ? '#F0524F' : '#5B9CF6';

  return (
    <svg width={width} height={height} className="opacity-60">
      <motion.polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1 }}
      />
    </svg>
  );
}
