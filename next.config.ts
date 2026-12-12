import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';
import { securityHeaders } from './src/config/security-headers.mjs';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { formats: ['image/avif', 'image/webp'] },
  async headers() {
    const mediaOrigins = (process.env.NEXT_PUBLIC_MEDIA_ORIGINS ?? 'https://*.supabase.co').split(/[\s,]+/).filter(Boolean);
    const dev = process.env.NODE_ENV !== 'production';
    return [
      { source: '/:path*', headers: securityHeaders({ dev, mediaOrigins }) },
      // Behind the HTTPS proxy (Vercel etc.): same headers plus HSTS and
      // upgrade-insecure-requests. The later rule overrides the same keys.
      {
        source: '/:path*',
        has: [{ type: 'header', key: 'x-forwarded-proto', value: 'https' }],
        headers: securityHeaders({ dev, mediaOrigins, https: true }),
      },
    ];
  },
};

export default withNextIntl(nextConfig);
