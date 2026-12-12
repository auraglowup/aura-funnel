'use client';

import { useEffect, useState } from 'react';
import { useRouter } from '@/i18n/navigation';
import { useOnboarding } from '@/lib/stores/onboarding';
import { useHydrated } from '@/lib/stores/persist';
import { firstUnanswered, quizPath } from './quiz';
import { readScan, type ScanState } from './scan-store';

/**
 * Post-quiz screens can't be deep-linked past what they need:
 *  - 'photo' (photo guide, scan): every quiz question answered;
 *  - 'scanned' (processing, result): a Face Harmony result in this tab.
 * Returns null while hydrating or redirecting.
 */
export function useFunnelGuard(stage: 'photo'): { ok: boolean };
export function useFunnelGuard(stage: 'scanned'): { ok: boolean; scan: ScanState | null };
export function useFunnelGuard(stage: 'photo' | 'scanned') {
  const router = useRouter();
  const ready = useHydrated(useOnboarding);
  const [state, setState] = useState<{ ok: boolean; scan: ScanState | null }>({ ok: false, scan: null });

  useEffect(() => {
    if (!ready) return;
    const missing = firstUnanswered(useOnboarding.getState());
    if (missing) {
      router.replace(quizPath(missing.id));
      return;
    }
    if (stage === 'scanned') {
      const scan = readScan();
      if (!scan) {
        router.replace('/scan');
        return;
      }
      setState({ ok: true, scan });
      return;
    }
    setState({ ok: true, scan: null });
  }, [ready, stage, router]);

  return state;
}
