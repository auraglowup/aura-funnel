'use client';

import { Info, ShieldCheck } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConsentCheck } from '@/components/ui/consent-check';
import { safeNextPath } from '@/lib/gate';
import { hardNavigate } from '@/lib/hard-navigate';
import { useSettings } from '@/lib/stores/settings';

async function postGate(action: 'accept' | 'block') {
  const res = await fetch('/api/gate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

/** Medical disclaimer + 18+ gate (§8.1, §14.1). Accept stays disabled until 18+ is confirmed. */
export function DisclaimerScreen() {
  const t = useTranslations();
  const locale = useLocale();
  const next = safeNextPath(useSearchParams().get('next'));
  const accept = useSettings((s) => s.acceptDisclaimer);
  const [confirmed, setConfirmed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const onAccept = async () => {
    setSaving(true);
    setFailed(false);
    try {
      await postGate('accept');
      accept();
      hardNavigate(next, locale);
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  const onUnder18 = async () => {
    await postGate('block').catch(() => {});
    hardNavigate('/blocked', locale);
  };

  return (
    <main className="flex min-h-dvh flex-col bg-canvas text-ink-ob">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] animate-step">
        <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-primary/12 text-primary-strong">
          <ShieldCheck className="size-7" aria-hidden />
        </span>
        <h1 className="mt-5 text-[28px] leading-[1.1] font-black tracking-[-0.6px]">{t('disclaimerScreenTitle')}</h1>

        <div className="mt-6 flex gap-3 rounded-[14px] border border-[#FFCC80]/60 bg-[#FFF8F0] p-4">
          <Info className="mt-0.5 size-[18px] shrink-0 text-[#7B4F00]" aria-hidden />
          <p className="text-[13.5px] leading-[1.55] text-[#4A3000]">{t('disclaimerMedical')}</p>
        </div>

        <div className="mt-5">
          <ConsentCheck id="age-gate" checked={confirmed} onChange={setConfirmed} label={t('disclaimerAgeGate')} />
        </div>

        <div className="mt-auto pt-8">
          {failed && (
            <p role="alert" className="mb-3 text-center text-[13px] font-semibold text-danger">
              {t('aeErrGeneric')}
            </p>
          )}
          <Button disabled={!confirmed} loading={saving} onClick={onAccept}>
            {t('disclaimerAccept')}
          </Button>
          <Button variant="ghost" className="mt-2" onClick={onUnder18}>
            {t('disclaimerUnder18Exit')}
          </Button>
        </div>
      </div>
    </main>
  );
}
