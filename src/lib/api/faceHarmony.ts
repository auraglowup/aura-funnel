import { TIMEOUTS } from '@/config/app';
import { request } from './client';
import { faceHarmonyResultSchema } from './schemas';
import type { Locale } from './types';

export const faceHarmonyApi = {
  /** Synchronous and slow — up to 120 s (§6.4). Free, uses no credits. */
  analyze: (input: { lang: Locale; imageBase64: string }, signal?: AbortSignal) =>
    request('/face-harmony', faceHarmonyResultSchema, {
      method: 'POST',
      json: { ...input, imageMime: 'image/jpeg' },
      timeoutMs: TIMEOUTS.faceHarmonyMs,
      signal,
    }),
};
