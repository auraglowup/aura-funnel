/**
 * Security headers for every response (Phase 4 hardening).
 *
 * CSP notes:
 * - Next.js injects inline bootstrap scripts, so script-src needs 'unsafe-inline'
 *   until we move to per-request nonces (middleware). 'unsafe-eval' only in dev.
 * - Result images are short-lived signed URLs on the media host (Supabase
 *   Storage); `save` fetches them, so the host is in img-src and connect-src.
 * - Ad pixels / product analytics need their hosts added here when a sink is
 *   wired (and only load after consent, §14.6).
 * - `upgrade-insecure-requests` and HSTS only when the request really came over
 *   HTTPS (`https: true`). Safari upgrades even http://localhost, which breaks
 *   every asset of a local production build.
 */
export function securityHeaders({ dev, mediaOrigins, https = false }) {
  const media = mediaOrigins.join(' ');
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${media}`,
    "font-src 'self' data:",
    `connect-src 'self' ${media}${dev ? ' ws:' : ''}`,
    "media-src 'self' blob:",
    "worker-src 'self' blob:",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    ...(https && !dev ? ['upgrade-insecure-requests'] : []),
  ].join('; ');

  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    // Camera for the selfie flow on our own origin only.
    { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=(self), interest-cohort=()' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
    ...(https && !dev ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }] : []),
  ];
}
