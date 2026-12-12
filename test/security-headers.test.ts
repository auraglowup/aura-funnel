import { describe, expect, it } from 'vitest';
import { securityHeaders } from '@/config/security-headers.mjs';

const get = (h: { key: string; value: string }[], k: string) => h.find((x) => x.key === k)?.value;

describe('security headers', () => {
  const prod = securityHeaders({ dev: false, mediaOrigins: ['https://*.supabase.co'], https: true });
  const prodHttp = securityHeaders({ dev: false, mediaOrigins: ['https://*.supabase.co'] });
  const dev = securityHeaders({ dev: true, mediaOrigins: ['https://*.supabase.co'] });

  it('production CSP: no eval, no framing, media host allowed', () => {
    const csp = get(prod, 'Content-Security-Policy')!;
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toMatch(/img-src [^;]*https:\/\/\*\.supabase\.co/);
    expect(csp).toMatch(/connect-src [^;]*https:\/\/\*\.supabase\.co/);
    expect(get(prod, 'Strict-Transport-Security')).toContain('max-age=');
  });

  it('plain http (local production build) never upgrades or pins HTTPS', () => {
    expect(get(prodHttp, 'Content-Security-Policy')).not.toContain('upgrade-insecure-requests');
    expect(get(prodHttp, 'Strict-Transport-Security')).toBeUndefined();
    expect(get(prod, 'Content-Security-Policy')).toContain('upgrade-insecure-requests');
  });

  it('camera only for our origin', () => {
    expect(get(prod, 'Permissions-Policy')).toContain('camera=(self)');
  });

  it('dev keeps eval/HMR and skips HSTS', () => {
    expect(get(dev, 'Content-Security-Policy')).toContain('unsafe-eval');
    expect(get(dev, 'Strict-Transport-Security')).toBeUndefined();
  });
});
