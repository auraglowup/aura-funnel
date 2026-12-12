import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'soft' | 'outline' | 'ghost';

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-primary text-white shadow-raised hover:brightness-[1.03] active:brightness-95 disabled:bg-primary/30 disabled:shadow-none',
  soft: 'bg-border text-ink hover:brightness-[0.98] disabled:opacity-50',
  outline: 'border border-ink/15 bg-surface text-ink hover:bg-tint disabled:opacity-50',
  ghost: 'text-ink/55 hover:text-ink disabled:opacity-40',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  loading?: boolean;
  icon?: ReactNode;
  block?: boolean;
}

export function buttonClass(variant: Variant = 'primary', block = true, extra = ''): string {
  const size = variant === 'ghost' ? 'min-h-11 px-3 text-sm font-medium' : 'min-h-[54px] px-5 text-base font-bold';
  return `inline-flex items-center justify-center gap-2 rounded-[16px] transition-[filter,background-color,opacity] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong disabled:cursor-not-allowed ${size} ${VARIANTS[variant]} ${block ? 'w-full' : ''} ${extra}`;
}

/** Filled buttons: radius 14–16, min-height 52 (§11). */
export function Button({
  variant = 'primary',
  loading = false,
  icon,
  block = true,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, block, className)}
      {...rest}
    >
      {loading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
}
