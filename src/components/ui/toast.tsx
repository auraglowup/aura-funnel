'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastTone = 'success' | 'error' | 'info';

/** Minimal snackbar (mobile `_snack`). */
export function useToast() {
  const [toast, setToast] = useState<{ text: string; tone: ToastTone; id: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const show = useCallback((text: string, tone: ToastTone = 'info') => {
    clearTimeout(timer.current);
    setToast({ text, tone, id: Date.now() });
    timer.current = setTimeout(() => setToast(null), 3200);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ui = (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] z-[60] flex justify-center px-page-x">
      {toast && (
        <p
          key={toast.id}
          className={`animate-slide-up rounded-pill px-4 py-2.5 text-[13.5px] font-semibold text-white shadow-card ${
            toast.tone === 'success' ? 'bg-success' : toast.tone === 'error' ? 'bg-danger' : 'bg-ink'
          }`}
        >
          {toast.text}
        </p>
      )}
    </div>
  );
  return { show, ui };
}
