/** Pure credit display logic (credit_service.dart + §6.5, §13 #11: no fake "1" before load). */

export interface CreditSnapshot {
  loading: boolean;
  /** Pro, per the SERVER entitlement — display only. */
  unlimited: boolean;
  /** null until the first successful fetch */
  credits: number | null;
}

export type CreditBannerState = 'loading' | 'pro' | 'empty' | 'ready';

export function creditBannerState(s: CreditSnapshot): CreditBannerState {
  if (s.unlimited) return 'pro';
  if (s.loading || s.credits === null) return 'loading';
  return s.credits > 0 ? 'ready' : 'empty';
}

/**
 * Pre-flight before a generation (§6.5). Unknown credits (fetch failed) do not block:
 * the backend still answers CREDIT_REQUIRED, which opens the paywall.
 */
export function shouldOpenPaywall(s: { unlimited: boolean; credits: number | null }): boolean {
  return !s.unlimited && s.credits !== null && s.credits <= 0;
}

/**
 * Pre-flight with the hard paywall: when previews need Pro, anything but a
 * server-confirmed Pro opens the paywall (the BFF refuses the start anyway).
 */
export function needsPaywallBeforeGenerate(s: { unlimited: boolean; credits: number | null }, previewRequiresPro: boolean): boolean {
  return previewRequiresPro ? !s.unlimited : shouldOpenPaywall(s);
}

export type GenerateLabel = 'pro' | 'credit' | 'none';
export function generateLabel(s: CreditSnapshot): GenerateLabel {
  if (s.unlimited) return 'pro';
  return (s.credits ?? 0) > 0 ? 'credit' : 'none';
}
