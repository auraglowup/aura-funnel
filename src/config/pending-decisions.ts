/**
 * OPEN PRODUCT / BACKEND DECISIONS — single source of truth.
 *
 * Every item here is an open question from WEB2APP_REACT_GUIDELINE.md §19 (or a
 * discrepancy found in the Flutter source). Values are intentionally NOT guessed.
 * When a decision is made, flip the entry to `{ status: 'decided', value, decidedAt }`
 * and the rest of the app picks it up. Nothing else in the codebase may hardcode
 * these values.
 */

export interface PendingDecision<T> {
  readonly status: 'pending';
  readonly question: string;
  /** Options mentioned in the guideline/source — listed, not chosen. */
  readonly candidates?: readonly T[];
  /** Where the question comes from. */
  readonly source: string;
}

export interface MadeDecision<T> {
  readonly status: 'decided';
  readonly value: T;
  /** ISO date the decision was made. */
  readonly decidedAt: string;
  readonly note?: string;
}

export type Decision<T> = PendingDecision<T> | MadeDecision<T>;

export type AuthProviderId = 'supabase' | 'clerk';
export type BillingProviderId = 'revenuecat_web_billing' | 'stripe';
export type BillingPeriod = 'weekly' | 'monthly' | 'yearly';

export interface PricingPlan {
  id: string;
  period: BillingPeriod;
  /** Price in minor units (e.g. cents). */
  amountMinor: number;
  currency: string;
  trialDays?: number;
  /** Provider-side identifier (Stripe price id / RevenueCat product id). */
  providerProductId: string;
}

export const DECISIONS = {
  maxProceduresPerPreview: {
    status: 'pending',
    question: 'Max procedures per preview: backend docs say 3, mobile UI allows 6. Which one does the backend enforce?',
    candidates: [3, 6],
    source: '§6.3 rule 3, §13 #2, §19 Q1',
  } as Decision<number>,

  authProvider: {
    status: 'pending',
    question:
      'Who owns the account system: existing Supabase project, Clerk, or another provider? When will mobile add sign-in?',
    candidates: ['supabase', 'clerk'],
    source: '§4, §5, §19 Q2',
  } as Decision<AuthProviderId>,

  billingProvider: {
    status: 'pending',
    question: 'RevenueCat Web Billing or direct Stripe Checkout + Customer Portal?',
    candidates: ['revenuecat_web_billing', 'stripe'],
    source: '§4, §10, §19 Q3',
  } as Decision<BillingProviderId>,

  webPricingPlans: {
    status: 'pending',
    question: 'Web plans, prices, currencies and trials (same as Android weekly/monthly/yearly or different)?',
    source: '§10, §19 Q4',
  } as Decision<readonly PricingPlan[]>,

  freeCreditsScope: {
    status: 'pending',
    question:
      'Do free users get 1 credit like mobile? Scoped per device or per account? (Web previews are Pro-only now, see previewRequiresPro; still open for mobile.)',
    candidates: ['device', 'account'],
    source: '§19 Q5',
  } as Decision<'device' | 'account'>,

  previewRequiresPro: {
    status: 'decided',
    value: true,
    decidedAt: '2026-12-05',
    note: 'Product owner: the web is a funnel. Face Harmony stays free; every procedure preview needs Pro (hard paywall). Enforced in the BFF.',
  } as Decision<boolean>,

  leadCapture: {
    status: 'pending',
    question:
      'Web funnel e-mail step (sima pattern, after /processing): which ESP/CRM stores the lead (and the separate marketing opt-in), and is it approved under KVKK/GDPR? The /email screen is built but skipped until this is decided.',
    candidates: ['loops', 'customer.io', 'klaviyo', 'resend'],
    source: 'Funnel redesign 2026-12-05 (sima-funnel §4.7)',
  } as Decision<string>,

  funnelUpsells: {
    status: 'pending',
    question: 'Post-purchase one-click upsells (sima /upsell): which products, prices and provider support? Not built until decided.',
    source: 'Funnel redesign 2026-12-05 (sima-funnel §4.11)',
  } as Decision<readonly string[]>,

  paywallTrustContent: {
    status: 'pending',
    question:
      'Paywall trust blocks: real reviews (with permission), real usage numbers, a refund guarantee policy, a server-side offer timer. None are shown until each has a real source.',
    source: 'Funnel redesign 2026-12-05 (sima-funnel §4.9); legal',
  } as Decision<boolean>,

  habitsServerSync: {
    status: 'pending',
    question: 'Should habits sync to the server in v1, or stay local until v2?',
    candidates: [true, false],
    source: '§19 Q6',
  } as Decision<boolean>,

  publicSharePage: {
    status: 'pending',
    question: 'Should Share produce a public expiring share page instead of a raw signed URL?',
    candidates: [true, false],
    source: '§19 Q7',
  } as Decision<boolean>,

  legalSignOff: {
    status: 'pending',
    question: 'Legal sign-off on paywall copy, disclaimer and privacy policy update (web + AI processors + payments).',
    source: '§14, §19 Q8',
  } as Decision<boolean>,

  supportEmail: {
    status: 'pending',
    question: 'Support alias to replace the personal address hardcoded in the mobile app.',
    source: '§8.9, §13 #14',
  } as Decision<string>,

  playStorePackage: {
    status: 'pending',
    question:
      'Android package differs in the Flutter source: build.gradle applicationId vs the Play Store link in settings_screen.dart. Which is the live listing?',
    candidates: ['com.tuna.auraglow', 'com.tunahanoguz.auraglowup'],
    source: 'android/app/build.gradle.kts:27, lib/features/settings/settings_screen.dart:20',
  } as Decision<string>,

  stagingApiBase: {
    status: 'pending',
    question: 'Is there a staging backend? Only production (fal-proxy-nine.vercel.app) is known.',
    source: '§17 Phase 0 exit criteria',
  } as Decision<string>,
} as const;

export type DecisionKey = keyof typeof DECISIONS;

export function decidedValue<T>(d: Decision<T>): T | undefined {
  return d.status === 'decided' ? d.value : undefined;
}

export function pendingDecisions(): Array<{ key: DecisionKey; question: string; source: string }> {
  return (Object.keys(DECISIONS) as DecisionKey[])
    .filter((k) => DECISIONS[k].status === 'pending')
    .map((k) => {
      const d = DECISIONS[k] as PendingDecision<unknown>;
      return { key: k, question: d.question, source: d.source };
    });
}

/**
 * Temporary ceiling while `maxProceduresPerPreview` is pending: the STRICTEST
 * candidate, so the UI never lets users exceed what the backend may enforce.
 * Approved as a provisional safeguard — not a product decision.
 */
const MAX_PROCEDURES_PROVISIONAL_CEILING = 3;

export function maxProceduresPerPreview(decision: Decision<number> = DECISIONS.maxProceduresPerPreview): {
  value: number;
  provisional: boolean;
} {
  if (decision.status === 'decided') return { value: decision.value, provisional: false };
  const candidates = decision.candidates ?? [MAX_PROCEDURES_PROVISIONAL_CEILING];
  return { value: Math.min(MAX_PROCEDURES_PROVISIONAL_CEILING, ...candidates), provisional: true };
}
