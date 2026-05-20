import type { HTMLAttributes, ReactNode } from 'react';

interface Props extends HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'strong' | 'soft';
  children?: ReactNode;
}

/**
 * Wrapper around the `glass`, `glass-strong`, and `glass-soft` utilities
 * that ships the matching radius + edge highlight in a single React node.
 */
export function GlassPanel({ variant = 'default', className = '', children, ...rest }: Props) {
  const cls = variant === 'strong' ? 'glass-strong' : variant === 'soft' ? 'glass-soft' : 'glass';
  return (
    <div className={`${cls} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
