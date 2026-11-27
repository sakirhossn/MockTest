import React from 'react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'brand' | 'mint' | 'warning' | 'danger' | 'neutral' | 'outline';
  size?: 'xs' | 'sm' | 'md';
  dot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = 'neutral',
  size = 'sm',
  dot = false,
  className = '',
  ...props
}) => {
  const sizeStyles = {
    xs: 'px-2 py-0.5 text-[10px] gap-1',
    sm: 'px-2.5 py-1 text-xs gap-1.5',
    md: 'px-3 py-1.5 text-xs gap-2 font-semibold',
  };

  const variantStyles = {
    brand:
      'bg-brand-50 text-brand-700 border border-brand-200/80 dark:bg-brand-950/50 dark:text-brand-300 dark:border-brand-800/60',
    mint:
      'bg-mint-50 text-mint-700 border border-mint-200/80 dark:bg-mint-950/50 dark:text-mint-300 dark:border-mint-800/60',
    warning:
      'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
    danger:
      'bg-rose-50 text-rose-700 border border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
    neutral:
      'bg-navy-100 text-navy-700 border border-navy-200/80 dark:bg-navy-800 dark:text-navy-300 dark:border-navy-700/60',
    outline:
      'bg-transparent text-navy-600 border border-navy-300 dark:text-navy-400 dark:border-navy-700',
  };

  const dotColors = {
    brand: 'bg-brand-500',
    mint: 'bg-mint-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    neutral: 'bg-navy-400',
    outline: 'bg-navy-400',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${dotColors[variant]}`} />}
      {children}
    </span>
  );
};
