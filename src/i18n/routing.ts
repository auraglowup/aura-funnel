import { defineRouting } from 'next-intl/routing';
import { DEFAULT_LOCALE, LOCALES } from '@/config/app';

export const routing = defineRouting({
  locales: LOCALES,
  defaultLocale: DEFAULT_LOCALE,
  // en lives at /start, tr at /tr/start (§12). Accept-Language "tr*" picks tr on first visit.
  localePrefix: 'as-needed',
  localeDetection: true,
});
