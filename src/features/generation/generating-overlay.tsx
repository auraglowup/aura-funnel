'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const STATUS: Record<'procedure' | 'aesthetic', string[]> = {
  procedure: ['webGenProc1', 'webGenProc2', 'webGenProc3', 'webGenProc4'],
  aesthetic: ['webGenLook1', 'webGenLook2', 'webGenLook3', 'webGenLook4'],
};

/** Eases toward 92 % over the estimate and keeps creeping after it, never reaching 100 %. */
export function overlayProgress(elapsedMs: number, estimatedSeconds: number): number {
  const x = elapsedMs / (Math.max(1, estimatedSeconds) * 1000);
  return x <= 1 ? 0.92 * (1 - (1 - x) ** 2) : Math.min(0.98, 0.92 + 0.06 * (1 - Math.exp(-(x - 1))));
}

/**
 * generating_overlay.dart: rings around the photo, rotating status (every 6 s),
 * a progress bar timed to `estimatedSeconds` and an ETA line.
 */
export function GeneratingOverlay({
  variant,
  estimatedSeconds,
  photoUrl,
}: {
  variant: 'procedure' | 'aesthetic';
  estimatedSeconds: number;
  photoUrl: string | null;
}) {
  const t = useTranslations();
  const steps = STATUS[variant];
  const [started] = useState(() => Date.now());
  const [now, setNow] = useState(started);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const elapsed = now - started;
  const step = Math.min(Math.floor(elapsed / 6000), steps.length - 1);
  const title = t(variant === 'procedure' ? 'webGenTitleProc' : 'webGenTitleLook');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-6 backdrop-blur-sm animate-step"
    >
      <div className="w-full max-w-sm rounded-lg bg-surface px-7 py-8 text-center shadow-card">
        <div className="relative mx-auto size-40">
          <span className="absolute inset-3 rounded-full bg-primary/10 [animation:pulse-ring_2s_ease-out_infinite]" />
          <span className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-primary border-r-lilac [animation:spin-slow_2.4s_linear_infinite]" />
          <span className="absolute inset-3 rounded-full border-2 border-transparent border-b-primary/60 [animation:spin-slow_3.6s_linear_infinite_reverse]" />
          <div className="absolute inset-[22px] overflow-hidden rounded-full bg-tint">
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob
              <img src={photoUrl} alt="" className="h-full w-full object-cover" />
            )}
          </div>
        </div>
        <p className="mt-6 text-section-title text-ink">{title}</p>
        <p className="mt-2 min-h-5 text-body" role="status" aria-live="polite">
          {t(steps[step])}
        </p>
        <div className="relative mt-5 h-1.5 overflow-hidden rounded-pill bg-track">
          <span
            className="absolute inset-y-0 left-0 rounded-pill bg-gradient-brand transition-[width] duration-500"
            style={{ width: `${overlayProgress(elapsed, estimatedSeconds) * 100}%` }}
          />
          <span className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent [animation:shimmer_1.4s_linear_infinite]" />
        </div>
        <p className="mt-2 text-[11px] text-ink-faint">{t('webGenEta', { seconds: estimatedSeconds })}</p>
      </div>
    </div>
  );
}
