'use client';

import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  variant?: 'default' | 'verd' | 'amber' | 'red';
  glow?: boolean;
  animate?: boolean;
}

export function Card({
  children,
  className,
  variant = 'default',
  glow = false,
  animate = true,
}: CardProps) {
  const Component = animate ? motion.div : 'div';
  const animationProps = animate
    ? {
        initial: { opacity: 0, y: 20 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.4 },
      }
    : {};

  return (
    <Component
      className={cn(
        'card',
        variant === 'verd' && 'card-verd',
        variant === 'amber' && 'card-amber',
        variant === 'red' && 'card-red',
        glow && variant === 'verd' && 'card-glow-verd',
        glow && variant === 'amber' && 'card-glow-amber',
        className
      )}
      {...animationProps}
    >
      {children}
    </Component>
  );
}

export function CardHeader({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex items-center justify-between mb-4', className)}>
      {children}
    </div>
  );
}

export function CardTitle({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <h3 className={cn('font-serif text-cream text-lg', className)}>{children}</h3>
  );
}

export function CardLabel({
  children,
  variant = 'default',
}: {
  children: ReactNode;
  variant?: 'default' | 'verd' | 'amber' | 'red';
}) {
  return (
    <span
      className={cn(
        'label',
        variant === 'verd' && 'label-verd',
        variant === 'amber' && 'label-amber',
        variant === 'red' && 'label-red'
      )}
    >
      {children}
    </span>
  );
}
