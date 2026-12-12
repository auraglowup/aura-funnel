'use client';

import { COOKIES } from '@/config/app';

/**
 * Readable first-party flag set when the funnel is finished, so the middleware can
 * route /app visits back to /start before that. Not a security boundary.
 */
export function setOnboardedCookie(): void {
  const secure = location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${COOKIES.onboarded}=1; Path=/; Max-Age=${60 * 60 * 24 * 365}; SameSite=Lax${secure}`;
}

export function clearOnboardedCookie(): void {
  document.cookie = `${COOKIES.onboarded}=; Path=/; Max-Age=0; SameSite=Lax`;
}
