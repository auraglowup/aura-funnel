'use client';

import { useEffect, useState } from 'react';
import { EXPERIMENTS, type ExperimentKey } from '@/config/experiments';
import { readCookie } from '@/lib/consent/consent';
import { experimentCookie, isKnownVariant } from './assign';

/** Variant assigned by the middleware; 'control' until read (or if cookies are blocked). */
export function readVariant(key: ExperimentKey): string {
  const exp = EXPERIMENTS[key];
  if (typeof document === 'undefined') return 'control';
  const v = readCookie(document.cookie, experimentCookie(exp));
  return isKnownVariant(exp, v) ? v : 'control';
}

export function useExperiment(key: ExperimentKey): { experiment: string; variant: string; ready: boolean } {
  const [variant, setVariant] = useState<string | null>(null);
  useEffect(() => setVariant(readVariant(key)), [key]);
  return { experiment: EXPERIMENTS[key].id, variant: variant ?? 'control', ready: variant !== null };
}
