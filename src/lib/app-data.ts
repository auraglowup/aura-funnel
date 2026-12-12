'use client';

/**
 * Data actions (settings_repository.dart), offered on /account.
 *  - clear: every user-data key except the settings key (language, onboarding status).
 *  - reset: everything, then back to onboarding.
 * Both keep first-touch attribution and the cross-tab job lock: they are not user
 * content, and dropping the lock mid-generation would allow a second job.
 */
import { ATTRIBUTION_KEY } from '@/lib/attribution';
import { deleteSelfie, ONBOARDING_SELFIE_KEY } from '@/lib/image/selfie-store';
import { JOB_LOCK_KEY } from '@/lib/jobs/job-lock';
import { clearOnboardedCookie } from '@/lib/onboarded-cookie';
import { useOnboarding } from '@/lib/stores/onboarding';
import { DEFAULT_SETTINGS, SETTINGS_KEY, useSettings } from '@/lib/stores/settings';

const ALWAYS_KEEP = [ATTRIBUTION_KEY, JOB_LOCK_KEY];

export function keysToRemove(keys: readonly string[], mode: 'clear' | 'reset'): string[] {
  const keep = new Set(mode === 'clear' ? [...ALWAYS_KEEP, SETTINGS_KEY] : ALWAYS_KEEP);
  return keys.filter((k) => !keep.has(k));
}

function wipe(mode: 'clear' | 'reset') {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => !!k);
    for (const k of keysToRemove(keys, mode)) localStorage.removeItem(k);
  } catch {
    // storage blocked — nothing persisted to clear
  }
}

export async function clearAppData(): Promise<void> {
  wipe('clear');
  await deleteSelfie(ONBOARDING_SELFIE_KEY);
  useOnboarding.getState().reset();
}

/** Wipes everything and drops the disclaimer gate (never the under-18 block). Caller navigates to onboarding. */
export async function resetApp(): Promise<void> {
  wipe('reset');
  await deleteSelfie(ONBOARDING_SELFIE_KEY);
  useOnboarding.getState().reset();
  useSettings.setState({ ...DEFAULT_SETTINGS });
  clearOnboardedCookie();
  await fetch('/api/gate', { method: 'DELETE' }).catch(() => undefined);
}
