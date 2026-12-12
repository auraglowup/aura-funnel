'use client';

import { getPathname } from '@/i18n/navigation';

/**
 * Full page navigation. Used after the gate cookies change: the client router may
 * have cached the middleware's earlier redirect for the target URL, so a soft
 * navigation could land back on the disclaimer.
 */
export function hardNavigate(href: string, locale: string): void {
  window.location.replace(getPathname({ href, locale }));
}
