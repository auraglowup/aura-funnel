'use client';

import { Apple, Play, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { APP_STORE_URL } from '@/config/app';
import { DECISIONS, decidedValue } from '@/config/pending-decisions';
import { Link, usePathname } from '@/i18n/navigation';
import { track } from '@/lib/analytics';

/** Play Store link only once the package name is decided (pending-decisions → playStorePackage). */
const playPackage = decidedValue(DECISIONS.playStorePackage);
const PLAY_URL = playPackage
  ? `https://play.google.com/store/apps/details?id=${encodeURIComponent(playPackage)}`
  : null;

/**
 * App download page (§5.3): store badges, a QR code on desktop pointing back to this
 * page so the phone picks the right store, and "log in with the same account".
 */
export function GetTheApp() {
  const t = useTranslations();
  const pathname = usePathname();
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    const url = `${window.location.origin}${window.location.pathname}`;
    // Loaded on demand: the QR encoder is only needed for desktop visitors of this page.
    import('qrcode')
      .then(({ default: QRCode }) => QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#3D1530', light: '#FFFFFF' } }))
      .then(setQr)
      .catch(() => setQr(null));
  }, [pathname]);

  const click = (store: 'app_store' | 'play_store') =>
    track('app_download_clicked', { store, placement: 'get_the_app' });

  return (
    <div className="flex flex-col items-center text-center">
      <span className="flex size-16 items-center justify-center rounded-md bg-gradient-brand text-white shadow-raised">
        <Smartphone className="size-8" aria-hidden />
      </span>
      <h1 className="mt-5 text-[28px] leading-tight font-black tracking-[-0.6px]">{t('webGetAppTitle')}</h1>
      <p className="mt-2 text-page-subtitle">{t('webGetAppSub')}</p>

      <div className="mt-8 flex w-full flex-col gap-3">
        <a
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener"
          onClick={() => click('app_store')}
          className={buttonClass('primary', true, '!bg-ink')}
        >
          <Apple className="size-5" aria-hidden />
          {t('webAppStore')}
        </a>
        {PLAY_URL && (
          <a
            href={PLAY_URL}
            target="_blank"
            rel="noopener"
            onClick={() => click('play_store')}
            className={buttonClass('primary', true, '!bg-ink')}
          >
            <Play className="size-5" aria-hidden />
            {t('webPlayStore')}
          </a>
        )}
      </div>
      <p className="mt-4 text-[13.5px] leading-snug text-ink-sub">{t('webGetAppSameAccount')}</p>

      {qr && (
        <div className="mt-8 hidden flex-col items-center md:flex">
          <div
            className="size-44 rounded-sm bg-surface p-2 shadow-card [&_svg]:h-full [&_svg]:w-full"
            role="img"
            aria-label={t('webGetAppQr')}
            dangerouslySetInnerHTML={{ __html: qr }}
          />
          <p className="mt-2 text-caption">{t('webGetAppQr')}</p>
        </div>
      )}

      <Link href="/app" className={buttonClass('ghost', true, 'mt-6')}>
        {t('webGetAppContinueWeb')}
      </Link>
    </div>
  );
}
