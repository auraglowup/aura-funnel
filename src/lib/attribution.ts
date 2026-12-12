/** First-touch attribution captured on landing (§5.3, §15). Stored locally; sent with checkout. */
export const ATTRIBUTION_KEY = 'aura_attribution_v1';

const PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'ttclid', 'gclid'];

export function parseAttribution(search: string, referrer: string): Record<string, string> {
  const q = new URLSearchParams(search);
  const out: Record<string, string> = {};
  for (const p of PARAMS) {
    const v = q.get(p);
    if (v) out[p] = v.slice(0, 500);
  }
  if (referrer) {
    try {
      out.referrer_host = new URL(referrer).host;
    } catch {
      // ignore malformed referrer
    }
  }
  return out;
}

/** Keep the first touch that actually carries campaign data. */
export function captureAttribution(): void {
  try {
    if (localStorage.getItem(ATTRIBUTION_KEY)) return;
    const a = parseAttribution(location.search, document.referrer);
    if (Object.keys(a).some((k) => k !== 'referrer_host') || a.referrer_host) {
      localStorage.setItem(ATTRIBUTION_KEY, JSON.stringify({ ...a, landed_at: new Date().toISOString() }));
    }
  } catch {
    // storage unavailable
  }
}

export function readAttribution(): Record<string, string> {
  try {
    const raw = localStorage.getItem(ATTRIBUTION_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}
