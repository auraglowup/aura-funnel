'use client';

import { useMutation } from '@tanstack/react-query';
import { useLocale } from 'next-intl';
import type { Locale } from '@/config/app';
import { classifyFaceHarmonyError, type FaceHarmonyErrorKind } from '@/lib/api/errors';
import { faceHarmonyApi } from '@/lib/api/faceHarmony';
import { track } from '@/lib/analytics';
import { captureException } from '@/lib/monitoring';

export const FH_ERROR_KEY: Record<FaceHarmonyErrorKind, string> = {
  busy: 'fhErrBusy',
  timeout: 'fhErrTimeout',
  network: 'fhErrNetwork',
  failed: 'fhObError',
};

/** Free, synchronous analysis (§6.4). The server returns text in `lang`. */
export function useFaceHarmony(source: 'onboarding' | 'app') {
  const locale = useLocale() as Locale;
  return useMutation({
    mutationFn: async (imageBase64: string) => {
      const started = performance.now();
      track('face_harmony_started', { source });
      try {
        const result = await faceHarmonyApi.analyze({ lang: locale, imageBase64 });
        track('face_harmony_succeeded', { source, duration_ms: Math.round(performance.now() - started) });
        return result;
      } catch (e) {
        const kind = classifyFaceHarmonyError(e);
        track('face_harmony_failed', {
          source,
          error_kind: kind,
          duration_ms: Math.round(performance.now() - started),
        });
        if (kind === 'failed') captureException(e, { feature: 'face_harmony' });
        throw e;
      }
    },
  });
}
