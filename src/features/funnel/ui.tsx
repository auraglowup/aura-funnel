import type { ReactNode } from 'react';

export function StepTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-6 text-center md:mb-8">
      <h1 className="text-[26px] leading-[1.15] font-black tracking-[-0.6px] text-ink-ob md:text-[34px] md:tracking-[-1px]">{children}</h1>
      {sub && <p className="mx-auto mt-2 max-w-md text-sm leading-snug text-ink-ob-sub md:text-[16px]">{sub}</p>}
    </div>
  );
}

/** Step body with an optional bottom action area (sticky on phones, inline on desktop). */
export function StepLayout({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col">
      <div className="flex-1 px-6 pt-2 pb-6 md:flex-none">{children}</div>
      {footer && (
        <div className="sticky bottom-0 bg-gradient-to-t from-canvas via-canvas to-canvas/0 px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:static md:mx-auto md:w-full md:max-w-sm md:bg-none md:pt-2">
          {footer}
        </div>
      )}
    </div>
  );
}
