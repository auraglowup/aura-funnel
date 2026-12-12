'use client';

import { track } from '@/lib/analytics';
import { useOnboarding } from '@/lib/stores/onboarding';
import { setOnboardedCookie } from '@/lib/onboarded-cookie';
import { useSettings } from '@/lib/stores/settings';
import { postOnboardingDestination } from './profile';

/** completeOnboarding() (§8.2): mark done in both stores, log, and return where to go next. */
export function completeOnboarding(): string {
  const ob = useOnboarding.getState();
  ob.complete();
  useSettings.getState().completeOnboarding();
  setOnboardedCookie();
  track('ob_completed');
  return postOnboardingDestination(ob.faceHarmonyPicks, ob.category);
}
