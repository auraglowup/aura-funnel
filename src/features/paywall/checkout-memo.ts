'use client';

/**
 * The plan chosen at checkout, kept for the tab so `purchase_success` on the
 * return page can carry plan / price / currency (§15). Not a source of truth
 * for anything else; entitlement comes only from the server.
 */
const KEY = 'aura_checkout_plan_v1';

export interface CheckoutMemo {
  plan: string;
  price: number;
  currency: string;
  paywall_variant: string;
  /** Same-origin path to continue at after a confirmed purchase (the preview screen). */
  returnTo?: string;
}

/** Same-origin path only (no `//host`, `/\\host`, schemes or header injection). */
export const safeReturn = (v: unknown): string | undefined =>
  typeof v === 'string' && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/\\') && !/[\r\n]/.test(v) ? v : undefined;

export function rememberCheckout(m: CheckoutMemo): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    // ignore
  }
}

export function takeCheckout(): CheckoutMemo | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const v = raw ? (JSON.parse(raw) as Partial<CheckoutMemo>) : null;
    return v && typeof v.plan === 'string' && typeof v.price === 'number' && typeof v.currency === 'string'
      ? {
          plan: v.plan,
          price: v.price,
          currency: v.currency,
          paywall_variant: String(v.paywall_variant ?? 'unknown'),
          returnTo: safeReturn(v.returnTo),
        }
      : null;
  } catch {
    return null;
  }
}
