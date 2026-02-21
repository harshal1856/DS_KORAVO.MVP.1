'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Database,
  Brain,
  BookOpen,
  Share2,
  Cpu,
  Zap,
  FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/', icon: LayoutGrid, label: 'Command HQ', sub: 'Live overview' },
  { href: '/ingest', icon: Database, label: 'Data Ingest', sub: 'CSV · API · DB' },
  { href: '/sage', icon: Brain, label: 'SAGE Reasoning', sub: 'Live trace' },
  { href: '/memory', icon: BookOpen, label: 'Memory', sub: 'Notes · Lessons' },
  { href: '/graph', icon: Share2, label: 'Business Graph', sub: 'Communities' },
  { href: '/agents', icon: Cpu, label: 'Agent Pipeline', sub: '9 agents' },
  { href: '/insights', icon: Zap, label: 'Insights', sub: 'Guided discovery' },
  { href: '/reports', icon: FileText, label: 'Reports', sub: 'Executive PDF' },
];

interface SidebarProps {
  graphNodes?: number;
  lessonsCount?: number;
  sageStatus?: 'LIVE' | 'IDLE' | 'PROCESSING';
}

export function Sidebar({ graphNodes = 0, lessonsCount = 0, sageStatus = 'LIVE' }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="fixed left-0 top-0 h-screen w-60 bg-ink-900 border-r border-white/5 flex flex-col z-50">
      {/* Logo */}
      <div className="p-5 border-b border-white/5">
        <h1 className="font-serif italic text-[22px] text-cream tracking-tight">
          KORAVO
        </h1>
        <p className="font-mono text-[9px] uppercase tracking-[0.15em] text-cream-muted mt-0.5">
          F&B Intelligence
        </p>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 overflow-y-auto">
        <ul className="space-y-1">
          {NAV.map((item, i) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <motion.li
                key={item.href}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
              >
                <Link
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-md transition-all duration-200 group',
                    isActive
                      ? 'bg-verd-glow border-l-2 border-verd'
                      : 'hover:bg-white/[0.03] border-l-2 border-transparent'
                  )}
                >
                  <Icon
                    size={20}
                    className={cn(
                      'transition-colors',
                      isActive ? 'text-verd' : 'text-cream-muted group-hover:text-cream-dim'
                    )}
                  />
                  <div className="flex-1 min-w-0">
                    <p
                      className={cn(
                        'text-[13px] font-medium truncate transition-colors',
                        isActive ? 'text-cream' : 'text-cream-dim group-hover:text-cream'
                      )}
                    >
                      {item.label}
                    </p>
                    <p className="font-mono text-[9px] text-cream-muted truncate">
                      {item.sub}
                    </p>
                  </div>
                </Link>
              </motion.li>
            );
          })}
        </ul>
      </nav>

      {/* Status Strip */}
      <div className="p-4 border-t border-white/5 space-y-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] uppercase text-cream-muted">SAGE:</span>
          <span
            className={cn(
              'dot',
              sageStatus === 'LIVE' ? 'dot-verd' : sageStatus === 'PROCESSING' ? 'dot-amber' : 'bg-ink-500'
            )}
          />
          <span className="font-mono text-[9px] text-verd">{sageStatus}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] uppercase text-cream-muted">GRAPH:</span>
          <span className="dot dot-verd" />
          <span className="font-mono text-[9px] text-cream-dim">
            {graphNodes.toLocaleString()} nodes
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[9px] uppercase text-cream-muted">MEM:</span>
          <span className="dot dot-verd" />
          <span className="font-mono text-[9px] text-cream-dim">
            {lessonsCount} lessons
          </span>
        </div>
      </div>
    </aside>
  );
}
