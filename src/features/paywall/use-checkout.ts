'use client';

import { useLocale } from 'next-intl';
import { useEffect, useMemo, useState } from 'react';
import type { PricingPlan } from '@/config/pending-decisions';
import { track } from '@/lib/analytics';
import { readAttribution } from '@/lib/attribution';
import { useExperiment } from '@/lib/experiments/use-experiment';
import { rememberCheckout } from './checkout-memo';
import { defaultPlanId, webPlans, type PaywallSource } from './plans';

export type CheckoutState = 'idle' | 'loading' | 'unavailable' | 'failed';

/**
 * Plan selection + checkout shared by the paywall sheet and the funnel paywall page.
 * Checkout is created server-side (/api/billing/checkout); Pro unlocks only via the
 * server entitlement, never here.
 */
export function useCheckout(source: PaywallSource, returnTo?: string) {
  const locale = useLocale();
  const plans = useMemo(() => webPlans(), []);
  const [planId, setPlanId] = useState(() => defaultPlanId(plans));
  const [state, setState] = useState<CheckoutState>('idle');
  const plan: PricingPlan | null = plans.find((p) => p.id === planId) ?? null;

  // Exposure is logged once the variant is known (the paywall renders by `variant`).
  const { experiment, variant, ready } = useExperiment('paywall');
  useEffect(() => {
    if (ready) track('paywall_viewed', { source, plans_shown: plans.map((p) => p.period), experiment, paywall_variant: variant });
  }, [source, plans, ready, experiment, variant]);

  const checkout = async () => {
    if (!plan) return;
    setState('loading');
    const price = plan.amountMinor / 100;
    track('checkout_started', { plan: plan.period, price, currency: plan.currency, source, experiment, paywall_variant: variant });
    rememberCheckout({ plan: plan.period, price, currency: plan.currency, paywall_variant: variant, returnTo });
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, locale, source, attribution: { ...readAttribution(), [experiment]: variant } }),
      });
      const body = (await res.json().catch(() => ({}))) as { url?: string; code?: string };
      if (res.ok && body.url) {
        window.location.assign(body.url);
        return;
      }
      setState(body.code === 'BILLING_NOT_CONFIGURED' ? 'unavailable' : 'failed');
      track('purchase_failed', { plan: plan.period, reason: body.code ?? `HTTP ${res.status}` });
    } catch {
      setState('failed');
      track('purchase_failed', { plan: plan.period, reason: 'network' });
    }
  };

  return { plans, plan, planId, setPlanId, state, checkout, locale };
}
