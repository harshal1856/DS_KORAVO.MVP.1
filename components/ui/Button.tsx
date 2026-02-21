'use client';

import { cn } from '@/lib/utils';
import { ReactNode, ButtonHTMLAttributes } from 'react';
import { motion } from 'framer-motion';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: 'verd' | 'amber' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  children,
  variant = 'verd',
  size = 'md',
  loading = false,
  icon,
  className,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.98 }}
      className={cn(
        'btn',
        variant === 'verd' && 'btn-verd',
        variant === 'amber' && 'btn-amber',
        variant === 'ghost' && 'btn-ghost',
        variant === 'danger' && 'bg-signal-red text-white hover:bg-red-400',
        size === 'sm' && 'text-[10px] px-3 py-1.5',
        size === 'lg' && 'text-[12px] px-6 py-3',
        (disabled || loading) && 'opacity-50 cursor-not-allowed',
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <span className="animate-spin">⟳</span>
      ) : icon ? (
        icon
      ) : null}
      {children}
    </motion.button>
  );
}
