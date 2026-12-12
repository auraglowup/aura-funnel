import 'server-only';

/**
 * Server-side checkout creation. Provider (RevenueCat Web Billing vs Stripe) and
 * plans are pending decisions — until both are decided, checkout is refused.
 * Entitlement is NEVER granted here; it comes from provider webhooks → backend (§10).
 */
import { DECISIONS, type PricingPlan } from '@/config/pending-decisions';

export class BillingNotConfiguredError extends Error {
  constructor() {
    super('BILLING_NOT_CONFIGURED');
  }
}

export interface CheckoutRequest {
  planId: string;
  deviceId: string;
  locale: string;
  successUrl: string;
  cancelUrl: string;
  /** First-touch attribution, forwarded as provider metadata (§15). */
  attribution: Record<string, string>;
}

export function findPlan(planId: string): PricingPlan | null {
  const d = DECISIONS.webPricingPlans;
  return d.status === 'decided' ? (d.value.find((p) => p.id === planId) ?? null) : null;
}

export async function createCheckout(req: CheckoutRequest): Promise<{ url: string }> {
  if (DECISIONS.billingProvider.status !== 'decided' || !findPlan(req.planId)) throw new BillingNotConfiguredError();
  // Provider adapter goes here once decided (Stripe Checkout Session / RevenueCat Web Billing link).
  throw new BillingNotConfiguredError();
}

/**
 * Customer portal for "Manage subscription" (§13: mobile always opened the App
 * Store). Web subscribers manage billing with the web provider; App Store
 * subscribers are pointed to the App Store by the client.
 */
export async function createPortalSession(req: { deviceId: string; returnUrl: string }): Promise<{ url: string }> {
  if (DECISIONS.billingProvider.status !== 'decided' || !req.deviceId) throw new BillingNotConfiguredError();
  // Provider adapter goes here once decided (Stripe Billing Portal / RevenueCat customer portal).
  throw new BillingNotConfiguredError();
}
