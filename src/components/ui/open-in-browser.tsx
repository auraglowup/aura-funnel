'use client';

import { Copy, ExternalLink } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { detectInAppBrowser, externalBrowserUrl } from '@/lib/image/browser';

/**
 * Shown inside Instagram/TikTok/… browsers where a feature is blocked (§18):
 * "Open in browser" where the OS supports it, otherwise copy the link.
 * Note: the real browser has its own storage, so progress here doesn't carry over.
 */
export function OpenInBrowser({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const t = useTranslations();
  const [env, setEnv] = useState<{ external: string | null; href: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const ua = navigator.userAgent;
    if (!detectInAppBrowser(ua)) return;
    setEnv({ external: externalBrowserUrl(location.href, ua), href: location.href });
  }, []);

  if (!env) return null;
  const btn =
    tone === 'dark'
      ? 'bg-white/15 text-white hover:bg-white/25'
      : 'bg-surface text-ink shadow-soft hover:bg-tint';
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2">
      {env.external && (
        <a href={env.external} className={`inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-[13.5px] font-bold ${btn}`}>
          <ExternalLink className="size-4" aria-hidden />
          {t('webOpenInBrowser')}
        </a>
      )}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(env.href);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
        className={`inline-flex min-h-11 items-center gap-2 rounded-pill px-4 text-[13.5px] font-bold ${btn}`}
      >
        <Copy className="size-4" aria-hidden />
        {copied ? t('webLinkCopied') : t('webCopyLink')}
      </button>
    </div>
  );
}
