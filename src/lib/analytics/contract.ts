import type { AnalyticsEvent } from './index';

/**
 * Tracking plan (§15): props every event must carry. `track()` warns in
 * development when one is missing, and the contract test keeps this list in
 * step with the event union.
 */
export const EVENT_CONTRACT: Record<AnalyticsEvent, readonly string[]> = {
  ob_step_viewed: ['step'],
  ob_step_answered: ['step', 'answer'],
  ob_step_skipped: ['step'],
  ob_selfie_action: ['action'],
  ob_permission_granted: ['permission'],
  ob_permission_denied: ['permission'],
  ob_completed: [],
  paywall_viewed: ['source', 'plans_shown', 'paywall_variant'],
  checkout_started: ['plan', 'price', 'currency', 'source', 'paywall_variant'],
  purchase_success: ['plan', 'price', 'currency'],
  purchase_failed: ['plan', 'reason'],
  purchase_cancel: ['source'],
  account_created: ['method'],
  app_download_clicked: ['store', 'placement'],
  face_harmony_started: ['source'],
  face_harmony_succeeded: ['source', 'duration_ms'],
  face_harmony_failed: ['source', 'error_kind'],
  generation_started: ['kind'],
  generation_succeeded: ['kind', 'duration_ms'],
  generation_failed: ['kind', 'error_code', 'duration_ms'],
};

/** Props that must never be sent (PII / secrets). */
export const FORBIDDEN_PROPS = ['email', 'deviceId', 'device_id', 'imageBase64', 'image', 'name', 'phone', 'token'] as const;

export function contractProblems(event: AnalyticsEvent, props: Record<string, unknown> = {}): string[] {
  const missing = EVENT_CONTRACT[event].filter((k) => !(k in props)).map((k) => `missing "${k}"`);
  const forbidden = Object.keys(props)
    .filter((k) => (FORBIDDEN_PROPS as readonly string[]).includes(k))
    .map((k) => `forbidden "${k}"`);
  return [...missing, ...forbidden];
}
