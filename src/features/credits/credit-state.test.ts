import { describe, expect, it } from 'vitest';
import { isHardPaywall } from '@/features/paywall/plans';
import { generationErrorAction } from '@/lib/api/errors';
import { needsPaywallBeforeGenerate } from './credit-state';

describe('hard paywall before the preview (previewRequiresPro)', () => {
  it('anything but server-confirmed Pro opens the paywall, credits or not', () => {
    expect(needsPaywallBeforeGenerate({ unlimited: false, credits: 1 }, true)).toBe(true);
    expect(needsPaywallBeforeGenerate({ unlimited: false, credits: null }, true)).toBe(true);
    expect(needsPaywallBeforeGenerate({ unlimited: true, credits: 0 }, true)).toBe(false);
  });

  it('falls back to the credit rule when previews are not Pro-only', () => {
    expect(needsPaywallBeforeGenerate({ unlimited: false, credits: 1 }, false)).toBe(false);
    expect(needsPaywallBeforeGenerate({ unlimited: false, credits: 0 }, false)).toBe(true);
  });

  it('PRO_REQUIRED from the BFF opens the paywall; only the preview paywall is hard', () => {
    expect(generationErrorAction('PRO_REQUIRED')).toEqual({ kind: 'paywall' });
    expect(isHardPaywall('preview')).toBe(true);
    expect(isHardPaywall('studio')).toBe(false);
    expect(isHardPaywall('onboarding')).toBe(false);
  });
});
