'use client';

import { faceHarmonyResultSchema } from '@/lib/api/schemas';
import type { FaceHarmonyResult } from '@/lib/api/types';

/**
 * The Face Harmony result between /scan, /processing and /result. Tab-scoped
 * (sessionStorage): it holds no photo, and a new tab starts a new scan.
 */
const KEY = 'aura_funnel_scan_v1';

export interface ScanState {
  result: FaceHarmonyResult;
  /** /processing finished once — Back doesn't replay it. */
  processed: boolean;
}

export function readScan(): ScanState | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as { result?: unknown; processed?: unknown };
    const parsed = faceHarmonyResultSchema.safeParse(v.result);
    return parsed.success ? { result: parsed.data, processed: v.processed === true } : null;
  } catch {
    return null;
  }
}

export function saveScan(s: ScanState): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // storage blocked: the result lives for this page only
  }
}

export function clearScan(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
