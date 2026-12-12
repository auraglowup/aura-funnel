'use client';

import { RotateCcw, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { ConfirmSheet } from '@/components/ui/sheet';
import { useToast } from '@/components/ui/toast';
import { Link, useRouter } from '@/i18n/navigation';
import { aestheticApi } from '@/lib/api/aesthetic';
import { proceduresApi } from '@/lib/api/procedures';
import { resetApp } from '@/lib/app-data';
import { deleteAllResults } from '@/lib/delete-results';
import { useEntitlement } from '@/lib/entitlement/client';

export function AccountView() {
  const t = useTranslations();
  const { data, isLoading } = useEntitlement();
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-md bg-surface p-5 shadow-soft">
        <p className="text-caption">{t('webAccountPlan')}</p>
        {isLoading ? (
          <div className="mt-1 h-6 w-24 animate-pulse rounded-xs bg-track" aria-busy="true" />
        ) : (
          <p className="mt-0.5 text-section-title">{data?.isPro ? t('webAccountPro') : t('webAccountFree')}</p>
        )}
      </div>
      <div className="rounded-md bg-surface p-5 shadow-soft">
        <p className="text-body">{t('webAccountSignedOut')}</p>
        <Link href="/login" className={buttonClass('primary', true, 'mt-4')}>
          {t('webLoginTitle')}
        </Link>
      </div>
      <Link href="/get-the-app" className={buttonClass('soft')}>
        {t('webGetAppTitle')}
      </Link>
      <DataActions />
    </div>
  );
}

/** §14.5: delete every result on our servers; start the funnel over on this device. */
function DataActions() {
  const t = useTranslations();
  const router = useRouter();
  const toast = useToast();
  const [confirm, setConfirm] = useState<'delete' | 'reset' | null>(null);
  const [busy, setBusy] = useState(false);

  const deleteResults = async () => {
    setConfirm(null);
    setBusy(true);
    try {
      const r = await deleteAllResults([
        {
          page: async () => {
            const res = await proceduresApi.list({ limit: 50, offset: 0 });
            return { ids: res.previews.map((p) => p.previewId), total: res.total };
          },
          remove: (id) => proceduresApi.remove(id),
        },
        {
          page: async () => {
            const res = await aestheticApi.list({ limit: 50, offset: 0 });
            return { ids: res.jobs.map((j) => j.jobId), total: res.total };
          },
          remove: (id) => aestheticApi.remove(id),
        },
      ]);
      if (r.failed > 0) toast.show(t('webSetDeleteResultsPartial', { count: r.deleted, failed: r.failed }), 'error');
      else toast.show(t('webSetDeleteResultsDone', { count: r.deleted }), 'success');
    } catch {
      toast.show(t('webSetResetFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const startOver = async () => {
    setConfirm(null);
    await resetApp();
    router.replace('/start');
  };

  const row = 'flex w-full items-center gap-3 rounded-sm px-3 py-3 text-left hover:bg-tint/60 disabled:opacity-50';
  return (
    <section className="mt-2 rounded-md bg-surface p-2 shadow-soft" aria-labelledby="account-data">
      <h2 id="account-data" className="px-3 pt-3 pb-1 text-caption font-bold">
        {t('webAccountData')}
      </h2>
      <button type="button" className={row} disabled={busy} onClick={() => setConfirm('delete')}>
        <Trash2 className="size-5 shrink-0 text-danger" aria-hidden />
        <span>
          <span className="block text-[15px] font-bold">{t('webSetDeleteResults')}</span>
          <span className="block text-caption">{t('webSetDeleteResultsSub')}</span>
        </span>
      </button>
      <button type="button" className={row} disabled={busy} onClick={() => setConfirm('reset')}>
        <RotateCcw className="size-5 shrink-0 text-ink-sub" aria-hidden />
        <span>
          <span className="block text-[15px] font-bold">{t('webAccountStartOver')}</span>
          <span className="block text-caption">{t('webAccountStartOverBody')}</span>
        </span>
      </button>
      {confirm === 'delete' && (
        <ConfirmSheet
          title={t('webSetDeleteResultsTitle')}
          body={t('webSetDeleteResultsBody')}
          cancelLabel={t('cancel')}
          confirmLabel={t('webSetDeleteResults')}
          onClose={() => setConfirm(null)}
          onConfirm={deleteResults}
        />
      )}
      {confirm === 'reset' && (
        <ConfirmSheet
          title={t('webAccountStartOver')}
          body={t('webAccountStartOverBody')}
          cancelLabel={t('cancel')}
          confirmLabel={t('webAccountStartOver')}
          onClose={() => setConfirm(null)}
          onConfirm={startOver}
        />
      )}
      {toast.ui}
    </section>
  );
}
