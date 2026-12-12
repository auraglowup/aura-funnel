'use client';

import { Check, ShieldCheck, X } from 'lucide-react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { FunnelFrame, Placeholder } from './funnel-frame';
import { StepLayout, StepTitle } from './ui';
import { useFunnelGuard } from './use-funnel-guard';

const GOOD = ['/assets/images/guide_good_1.webp', '/assets/images/guide_good_2.webp', '/assets/images/guide_good_3.webp'];
const BAD = ['/assets/images/guide_bad_1.webp', '/assets/images/guide_bad_2.webp', '/assets/images/guide_bad_3.webp'];
const TIPS = ['sgTip1', 'sgTip2', 'sgTip3', 'sgTip4', 'sgTip5'] as const;

function Examples({ title, images, good }: { title: string; images: string[]; good: boolean }) {
  const Mark = good ? Check : X;
  return (
    <section className="mt-5">
      <h2 className={`mb-2 text-[13px] font-extrabold ${good ? 'text-success' : 'text-danger'}`}>{title}</h2>
      <ul className="grid grid-cols-3 gap-2">
        {images.map((src) => (
          <li key={src} className="relative aspect-[3/4] overflow-hidden rounded-sm bg-tint">
            <Image src={src} alt="" fill sizes="(min-width: 600px) 180px, 30vw" className="object-cover" />
            <span
              aria-hidden
              className={`absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full text-white shadow-soft ${good ? 'bg-success' : 'bg-danger'}`}
            >
              <Mark className="size-3.5" strokeWidth={3} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Photo tips before the scan (sima /photo-guide): fewer failed analyses, more trust. */
export function PhotoGuide() {
  const t = useTranslations();
  const router = useRouter();
  const { ok } = useFunnelGuard('photo');
  useEffect(() => {
    if (ok) track('ob_step_viewed', { step: 'photo_guide' });
  }, [ok]);

  return (
    <FunnelFrame>
      <main className="flex flex-1 flex-col pt-4 animate-step">
        {!ok ? (
          <Placeholder />
        ) : (
          <StepLayout footer={<Button onClick={() => router.push('/scan')}>{t('webPgCta')}</Button>}>
            <StepTitle sub={t('webPgSub')}>{t('webPgTitle')}</StepTitle>
            <ul className="flex flex-col gap-2 rounded-md bg-surface p-4 shadow-soft">
              {TIPS.map((k) => (
                <li key={k} className="flex items-center gap-2.5 text-[14px] font-semibold">
                  <Check className="size-4 shrink-0 text-primary-strong" strokeWidth={3} aria-hidden />
                  {t(k)}
                </li>
              ))}
            </ul>
            <Examples title={t('sgGoodExamples')} images={GOOD} good />
            <Examples title={t('sgBadExamples')} images={BAD} good={false} />
            <p className="mt-5 flex gap-2.5 rounded-sm bg-tint p-3.5 text-[13px] leading-snug text-ink">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary-strong" aria-hidden />
              {t('webPermPrivacyBody')}
            </p>
          </StepLayout>
        )}
      </main>
    </FunnelFrame>
  );
}
