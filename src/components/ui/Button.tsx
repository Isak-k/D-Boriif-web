import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Spinner } from './Spinner';

type Variant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-brand-500 text-white hover:bg-brand-400 focus:ring-brand-500/40 disabled:bg-brand-700',
  secondary:
    'bg-ink-750 text-slate-100 hover:bg-ink-700 focus:ring-brand-500/30 border border-ink-700',
  outline:
    'bg-transparent text-ice-400 border border-ice-400/50 hover:bg-ice-400/10 focus:ring-ice-400/30',
  ghost: 'bg-transparent text-slate-300 hover:bg-ink-800 focus:ring-brand-500/20',
  danger: 'bg-danger-500 text-white hover:bg-danger-400 focus:ring-danger-500/40',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  leftIcon,
  fullWidth = false,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-lg font-semibold transition
        focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-70
        ${variantClasses[variant]} ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Spinner className="h-4 w-4" /> : leftIcon}
      {children}
    </button>
  );
}
