import { Check } from 'lucide-react';

/** Explicit consent checkbox (AI processing / ownership / 18+, §14). */
export function ConsentCheck({
  checked,
  onChange,
  label,
  disabled,
  id,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
  id: string;
}) {
  return (
    <label
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-sm border border-border bg-surface p-3.5 ${disabled ? 'opacity-60' : ''}`}
    >
      <span className="relative mt-0.5 flex size-[22px] shrink-0">
        <input
          id={id}
          type="checkbox"
          className="peer absolute inset-0 cursor-pointer appearance-none rounded-[6px] border-[1.6px] border-ink/25 checked:border-primary checked:bg-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-strong"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
        />
        <Check
          className="pointer-events-none absolute inset-0 m-auto hidden size-3.5 text-white peer-checked:block"
          strokeWidth={3}
          aria-hidden
        />
      </span>
      <span className="text-[13.5px] leading-snug font-semibold text-ink">{label}</span>
    </label>
  );
}
