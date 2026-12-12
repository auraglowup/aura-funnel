import { describe, expect, it } from 'vitest';
import { assignVariant, resolveVariant } from './assign';

const exp = { id: 'paywall_test', variants: [{ id: 'control', weight: 50 }, { id: 'b', weight: 50 }, { id: 'off', weight: 0 }] };

describe('experiment assignment', () => {
  it('is deterministic per seed', () => {
    const seed = '3f0c1c1e-8f7a-4b7e-9c55-0d5a2f6f1a11';
    expect(assignVariant(exp, seed)).toBe(assignVariant(exp, seed));
  });

  it('splits roughly by weight and never picks a zero-weight variant', () => {
    const counts: Record<string, number> = {};
    for (let i = 0; i < 20000; i++) {
      const v = assignVariant(exp, `device-${i}`);
      counts[v] = (counts[v] ?? 0) + 1;
    }
    expect(counts.off).toBeUndefined();
    expect(counts.control / 20000).toBeGreaterThan(0.47);
    expect(counts.control / 20000).toBeLessThan(0.53);
  });

  it('falls back to control when nothing is live', () => {
    expect(assignVariant({ id: 'x', variants: [{ id: 'a', weight: 0 }] }, 's')).toBe('control');
  });

  it('keeps a valid cookie, replaces an unknown one, honours QA overrides only when allowed', () => {
    expect(resolveVariant(exp, { seed: 's', cookie: 'b', allowOverride: false })).toEqual({ variant: 'b', changed: false });
    expect(resolveVariant(exp, { seed: 's', cookie: 'off', allowOverride: false }).changed).toBe(true);
    expect(resolveVariant(exp, { seed: 's', cookie: 'b', override: 'control', allowOverride: false }).variant).toBe('b');
    expect(resolveVariant(exp, { seed: 's', cookie: 'b', override: 'control', allowOverride: true })).toEqual({ variant: 'control', changed: true });
    expect(resolveVariant(exp, { seed: 's', cookie: 'b', override: 'nope', allowOverride: true }).variant).toBe('b');
  });
});
