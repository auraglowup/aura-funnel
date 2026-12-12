/** Shared entitlement shapes (safe to import on client and server). */

export const PRO_ENTITLEMENT_ID = 'pro'; // one ID across all platforms (§10)

export type EntitlementSource = 'none' | 'revenuecat' | 'stripe';

export interface Entitlement {
  isPro: boolean;
  source: EntitlementSource;
  /** Why the user is not pro, when relevant — for diagnostics only. */
  reason?: 'billing_provider_pending' | 'no_active_subscription' | 'lookup_failed';
  checkedAt: string;
}

export interface Identity {
  deviceId: string;
  /** Null until an auth provider is decided and wired (pending-decisions.ts → authProvider). */
  userId: string | null;
}
