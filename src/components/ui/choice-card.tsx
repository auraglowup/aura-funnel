import { Check } from 'lucide-react';
import type { ReactNode } from 'react';

/** Large tap target for single/multi-select questions (port of ob_choice_card.dart). */
export function ChoiceCard({
  label,
  subtitle,
  leading,
  selected,
  multi = false,
  onClick,
}: {
  label: string;
  subtitle?: string;
  leading?: ReactNode;
  selected: boolean;
  multi?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role={multi ? 'checkbox' : 'radio'}
      aria-checked={selected}
      onClick={onClick}
      className={`flex w-full items-center gap-3.5 rounded-[18px] border-[1.5px] bg-surface px-4 py-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong ${
        selected ? 'border-primary bg-tint shadow-soft' : 'border-ink-ob/[0.08] hover:border-primary/40'
      }`}
    >
      {leading && (
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xs bg-tint text-primary-strong">
          {leading}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15.5px] font-bold text-ink-ob">{label}</span>
        {subtitle && <span className="mt-0.5 block text-[13px] text-ink-ob-sub">{subtitle}</span>}
      </span>
      <span
        aria-hidden
        className={`flex size-6 shrink-0 items-center justify-center border-[1.6px] transition-colors ${
          multi ? 'rounded-[7px]' : 'rounded-full'
        } ${selected ? 'border-primary bg-primary text-white' : 'border-ink-ob/20'}`}
      >
        {selected && <Check className="size-3.5" strokeWidth={3} />}
      </span>
    </button>
  );
}
