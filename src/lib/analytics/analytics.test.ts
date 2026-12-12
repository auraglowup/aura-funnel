import { afterEach, describe, expect, it, vi } from 'vitest';
import { registerAnalyticsSink, setConsentLookup, track } from './index';

describe('analytics consent gating', () => {
  const offs: (() => void)[] = [];
  afterEach(() => {
    offs.splice(0).forEach((f) => f());
    setConsentLookup(() => ({ analytics: false, marketing: false }));
  });

  it('only sends to sinks whose consent category is granted', () => {
    const local = vi.fn();
    const product = vi.fn();
    const ads = vi.fn();
    offs.push(registerAnalyticsSink({ track: local }));
    offs.push(registerAnalyticsSink({ requires: 'analytics', track: product }));
    offs.push(registerAnalyticsSink({ requires: 'marketing', track: ads }));

    track('paywall_viewed', { source: 'x' });
    expect([local.mock.calls.length, product.mock.calls.length, ads.mock.calls.length]).toEqual([1, 0, 0]);

    setConsentLookup(() => ({ analytics: true, marketing: false }));
    track('paywall_viewed', { source: 'x' });
    expect([local.mock.calls.length, product.mock.calls.length, ads.mock.calls.length]).toEqual([2, 1, 0]);

    setConsentLookup(() => ({ analytics: true, marketing: true }));
    track('paywall_viewed', { source: 'x' });
    expect(ads).toHaveBeenCalledTimes(1);
  });

  it('a throwing sink never breaks the caller', () => {
    offs.push(registerAnalyticsSink({ track: () => { throw new Error('x'); } }));
    expect(() => track('ob_completed')).not.toThrow();
  });
});
