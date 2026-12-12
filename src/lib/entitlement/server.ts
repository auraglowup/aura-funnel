import 'server-only';

/**
 * THE ONLY PLACE that decides whether a user is Pro (guideline §5, §10, §13 #1).
 *
 * - Never reads premium state from the request (body, query, headers, localStorage mirror).
 * - Fails closed: any missing configuration or lookup error → not pro.
 * - The BFF calls `applyEntitlementToUpstream` to overwrite whatever the client sent.
 */
import { DECISIONS } from '@/config/pending-decisions';
import type { Entitlement, Identity } from './types';

const notPro = (reason: Entitlement['reason']): Entitlement => ({
  isPro: false,
  source: 'none',
  reason,
  checkedAt: new Date().toISOString(),
});

export async function resolveEntitlement(identity: Identity): Promise<Entitlement> {
  const billing = DECISIONS.billingProvider;
  if (billing.status !== 'decided') return notPro('billing_provider_pending');

  try {
    // Provider adapters (RevenueCat / Stripe webhooks → backend entitlements table)
    // are wired once billingProvider + authProvider are decided. Until then: closed.
    void identity;
    return notPro('no_active_subscription');
  } catch {
    return notPro('lookup_failed');
  }
}

/** Upstream field names the legacy mobile API reads for premium state. */
const PREMIUM_KEY = /^is_?premium$/i;

/** Drop every client-supplied premium flag (any casing / snake_case). */
export function stripPremiumFlags<T extends Record<string, unknown>>(obj: T): T {
  const out = { ...obj };
  for (const k of Object.keys(out)) if (PREMIUM_KEY.test(k)) delete out[k];
  return out;
}

/**
 * Overwrite the premium flag sent upstream with the server-derived value.
 * The legacy backend still trusts this field (§5.1) — so it must come from here.
 */
export function applyEntitlementToUpstream(
  payload: Record<string, unknown>,
  entitlement: Entitlement,
): Record<string, unknown> {
  return { ...stripPremiumFlags(payload), isPremium: entitlement.isPro };
}

export function applyEntitlementToQuery(query: URLSearchParams, entitlement: Entitlement): URLSearchParams {
  const out = new URLSearchParams();
  for (const [k, v] of query) if (!PREMIUM_KEY.test(k)) out.append(k, v);
  out.set('isPremium', String(entitlement.isPro));
  return out;
}
