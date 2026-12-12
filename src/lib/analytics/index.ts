/**
 * Analytics facade (port of the mobile AnalyticsService, extended per §15).
 * Ships with a console sink only. PostHog / GA4 / Meta / TikTok sinks are added
 * once keys exist AND only after cookie consent (§14.6).
 */
import { contractProblems } from './contract';

export type AnalyticsEvent =
  | 'ob_step_viewed'
  | 'ob_step_answered'
  | 'ob_step_skipped'
  | 'ob_selfie_action'
  | 'ob_permission_granted'
  | 'ob_permission_denied'
  | 'ob_completed'
  | 'paywall_viewed'
  | 'checkout_started'
  | 'purchase_success'
  | 'purchase_failed'
  | 'purchase_cancel'
  | 'account_created'
  | 'app_download_clicked'
  | 'face_harmony_started'
  | 'face_harmony_succeeded'
  | 'face_harmony_failed'
  | 'generation_started'
  | 'generation_succeeded'
  | 'generation_failed';

export type AnalyticsProps = Record<string, string | number | boolean | null | undefined | readonly string[]>;

export interface AnalyticsSink {
  /**
   * Consent category the sink needs (§14.6). Product analytics (PostHog/GA4)
   * → 'analytics'; ad pixels (Meta/TikTok) → 'marketing'. Omitted = local only.
   */
  requires?: 'analytics' | 'marketing';
  track(event: AnalyticsEvent, props?: AnalyticsProps): void;
}

type ConsentLookup = () => { analytics: boolean; marketing: boolean };
/** Deny until the consent layer says otherwise. */
let consent: ConsentLookup = () => ({ analytics: false, marketing: false });

export function setConsentLookup(fn: ConsentLookup): void {
  consent = fn;
}

const consoleSink: AnalyticsSink = {
  track(event, props) {
    if (process.env.NODE_ENV !== 'production') console.info('[analytics]', event, props ?? {});
  },
};

const sinks: AnalyticsSink[] = [consoleSink];

export function registerAnalyticsSink(sink: AnalyticsSink): () => void {
  sinks.push(sink);
  return () => {
    const i = sinks.indexOf(sink);
    if (i >= 0) sinks.splice(i, 1);
  };
}

export function track(event: AnalyticsEvent, props?: AnalyticsProps): void {
  if (process.env.NODE_ENV === 'development') {
    const problems = contractProblems(event, props);
    if (problems.length) console.warn(`[analytics] ${event}: ${problems.join(', ')}`);
  }
  const allowed = consent();
  for (const s of sinks) {
    if (s.requires && !allowed[s.requires]) continue;
    try {
      s.track(event, props);
    } catch {
      // analytics must never break the funnel
    }
  }
}
