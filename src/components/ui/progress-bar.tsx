/** Thin quiz progress bar under the funnel header. */
export function ProgressBar({ index, total, label }: { index: number; total: number; label?: string }) {
  const pct = Math.round((index / total) * 100);
  return (
    <div
      className="h-1 w-full bg-ink-ob/[0.07]"
      role="progressbar"
      aria-valuenow={index}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-label={label ?? `${index} / ${total}`}
    >
      <div
        className="h-full rounded-r-[3px] bg-gradient-to-r from-primary to-primary-strong transition-[width] duration-[380ms] ease-out"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
