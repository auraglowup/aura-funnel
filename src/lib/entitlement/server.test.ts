import { describe, expect, it } from 'vitest';
import { applyEntitlementToQuery, applyEntitlementToUpstream, resolveEntitlement, stripPremiumFlags } from './server';

describe('resolveEntitlement', () => {
  it('fails closed while the billing provider is pending', async () => {
    const e = await resolveEntitlement({ deviceId: 'd', userId: null });
    expect(e).toMatchObject({ isPro: false, source: 'none', reason: 'billing_provider_pending' });
  });
});

describe('premium flag helpers', () => {
  it('strips every casing variant', () => {
    expect(stripPremiumFlags({ a: 1, isPremium: true, is_premium: true, ISPREMIUM: 1, premium: true })).toEqual({
      a: 1,
      premium: true,
    });
  });
  it('apply* always sets the server value', () => {
    const e = { isPro: false, source: 'none' as const, checkedAt: '' };
    expect(applyEntitlementToUpstream({ isPremium: true }, e)).toEqual({ isPremium: false });
    expect(applyEntitlementToQuery(new URLSearchParams('isPremium=true&x=1'), e).toString()).toBe(
      'x=1&isPremium=false',
    );
  });
});
