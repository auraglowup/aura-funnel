'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

const STEPS = ['fhAnalyzingStep1', 'fhAnalyzingStep2', 'fhAnalyzingStep3'];

/** Full-screen brand moment while Face Harmony runs (§8.4): scan portrait, rings, shimmer bar. */
export function AnalyzingOverlay({ photoUrl }: { photoUrl: string | null }) {
  const t = useTranslations();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => Math.min(n + 1, STEPS.length - 1)), 4000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('fhAnalyzingTitle')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 px-6 backdrop-blur-sm animate-step"
    >
      <div className="w-full max-w-sm rounded-lg bg-surface p-7 text-center shadow-card">
        <div className="relative mx-auto size-40">
          <span className="absolute inset-0 rounded-full bg-gradient-harmony [animation:pulse-ring_1.8s_ease-out_infinite]" />
          <span className="absolute inset-0 rounded-full bg-gradient-harmony [animation:spin-slow_3s_linear_infinite]" />
          <div className="absolute inset-[5px] overflow-hidden rounded-full bg-tint">
            {photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element -- local blob
              <img src={photoUrl} alt="" className="h-full w-full object-cover" />
            )}
            <span className="absolute inset-x-0 h-0.5 bg-white shadow-[0_0_12px_4px_rgb(255_120_141/0.7)] [animation:scan_2.4s_ease-in-out_infinite]" />
          </div>
        </div>
        <p className="mt-6 text-section-title text-ink">{t('fhAnalyzingTitle')}</p>
        <p className="mt-1.5 min-h-5 text-body" role="status" aria-live="polite">
          {t(STEPS[i])}
        </p>
        <div className="relative mt-5 h-1.5 overflow-hidden rounded-pill bg-track">
          <span
            className="absolute inset-y-0 left-0 rounded-pill bg-gradient-harmony transition-[width] duration-700"
            style={{ width: `${((i + 1) / STEPS.length) * 85}%` }}
          />
          <span className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/70 to-transparent [animation:shimmer_1.4s_linear_infinite]" />
        </div>
      </div>
    </div>
  );
}
