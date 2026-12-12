import { DECISIONS, type BillingPeriod, type Decision, type PricingPlan } from '@/config/pending-decisions';

const ORDER: BillingPeriod[] = ['weekly', 'monthly', 'yearly'];

/** Plans shown on the web paywall, ordered weekly → monthly → yearly (§8.10). Empty while pending. */
export function webPlans(decision: Decision<readonly PricingPlan[]> = DECISIONS.webPricingPlans): PricingPlan[] {
  if (decision.status !== 'decided') return [];
  return [...decision.value].sort((a, b) => ORDER.indexOf(a.period) - ORDER.indexOf(b.period));
}

/** Default selection = monthly if offered, else the first plan. */
export function defaultPlanId(plans: readonly PricingPlan[]): string | null {
  return (plans.find((p) => p.period === 'monthly') ?? plans[0])?.id ?? null;
}

export function formatPrice(amountMinor: number, currency: string, locale: string): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amountMinor / 100);
}

export const BILLED_KEY: Record<BillingPeriod, string> = {
  weekly: 'pwBilledWeekly',
  monthly: 'pwBilledMonthly',
  yearly: 'pwBilledYearly',
};

export const PLAN_LABEL_KEY: Record<BillingPeriod, string> = {
  weekly: 'pwPlanWeekly',
  monthly: 'pwPlanMonthly',
  yearly: 'pwPlanYearly',
};

export const PER_KEY: Record<BillingPeriod, string> = {
  weekly: 'pwPerWeek',
  monthly: 'pwPerMonth',
  yearly: 'pwPerYear',
};

export type PaywallSource = 'onboarding' | 'credits' | 'preview' | 'studio' | 'account';
export const PAYWALL_SOURCES: readonly PaywallSource[] = ['onboarding', 'credits', 'preview', 'studio', 'account'];

/** Hard paywall: no close button, no Escape (the preview needs Pro, §19 previewRequiresPro). */
export const isHardPaywall = (s: PaywallSource): boolean => s === 'preview';
export const toPaywallSource = (v: string | null | undefined): PaywallSource =>
  (PAYWALL_SOURCES as readonly string[]).includes(v ?? '') ? (v as PaywallSource) : 'studio';
