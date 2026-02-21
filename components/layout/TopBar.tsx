'use client';

import { motion } from 'framer-motion';
import { RefreshCw, Settings, Bell } from 'lucide-react';
import { getTimeGreeting, formatRelativeTime } from '@/lib/utils';

interface TopBarProps {
  lastSageCycle?: string;
  onRunAnalysis?: () => void;
  isRunning?: boolean;
}

export function TopBar({ lastSageCycle, onRunAnalysis, isRunning }: TopBarProps) {
  const greeting = getTimeGreeting();
  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  return (
    <header className="h-16 border-b border-white/5 bg-ink-900/50 backdrop-blur-sm flex items-center justify-between px-6">
      {/* Greeting */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <h2 className="font-serif italic text-xl text-cream">
          {greeting}, here is your business intelligence as of {currentTime}
        </h2>
      </motion.div>

      {/* Actions */}
      <div className="flex items-center gap-4">
        {lastSageCycle && (
          <span className="font-mono text-[10px] text-cream-muted">
            Last SAGE cycle: {formatRelativeTime(lastSageCycle)}
          </span>
        )}

        <button
          onClick={onRunAnalysis}
          disabled={isRunning}
          className="btn btn-verd disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <RefreshCw size={14} className={isRunning ? 'animate-spin' : ''} />
          {isRunning ? 'Running...' : 'Run Analysis'}
        </button>

        <button className="p-2 rounded-md hover:bg-white/5 transition-colors">
          <Bell size={18} className="text-cream-muted hover:text-cream" />
        </button>

        <button className="p-2 rounded-md hover:bg-white/5 transition-colors">
          <Settings size={18} className="text-cream-muted hover:text-cream" />
        </button>
      </div>
    </header>
  );
}
