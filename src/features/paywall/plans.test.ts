import { describe, expect, it } from 'vitest';
import type { Decision, PricingPlan } from '@/config/pending-decisions';
import { defaultPlanId, formatPrice, toPaywallSource, webPlans } from './plans';

const plan = (id: string, period: PricingPlan['period']): PricingPlan => ({
  id,
  period,
  amountMinor: 999,
  currency: 'USD',
  providerProductId: `p_${id}`,
});

describe('paywall plans', () => {
  it('shows nothing while pricing is pending', () => {
    expect(webPlans()).toEqual([]);
    expect(defaultPlanId([])).toBeNull();
  });
  it('orders weekly → monthly → yearly and defaults to monthly', () => {
    const d: Decision<readonly PricingPlan[]> = {
      status: 'decided',
      value: [plan('y', 'yearly'), plan('w', 'weekly'), plan('m', 'monthly')],
      decidedAt: '2026-12-04',
    };
    const plans = webPlans(d);
    expect(plans.map((p) => p.period)).toEqual(['weekly', 'monthly', 'yearly']);
    expect(defaultPlanId(plans)).toBe('m');
    expect(defaultPlanId([plan('y', 'yearly')])).toBe('y');
  });
  it('formats minor units per locale', () => {
    expect(formatPrice(999, 'USD', 'en')).toBe('$9.99');
    expect(formatPrice(14999, 'TRY', 'tr')).toMatch(/149,99/);
  });
  it('normalizes the source param', () => {
    expect(toPaywallSource('credits')).toBe('credits');
    expect(toPaywallSource('<script>')).toBe('studio');
  });
});
