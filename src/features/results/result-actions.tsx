'use client';

import { Download, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { saveImage, shareLink } from '@/lib/image/save-share';

/** Save + Share row. `freshUrl` re-fetches the job so an expired signed URL never fails silently (§13 #15). */
export function ResultActions({ freshUrl, filename }: { freshUrl: () => Promise<string | null>; filename: string }) {
  const t = useTranslations();
  const toast = useToast();
  const [busy, setBusy] = useState<'save' | 'share' | null>(null);

  const need = async () => {
    const u = await freshUrl();
    if (!u) throw new Error('no url');
    return u;
  };

  const save = async () => {
    setBusy('save');
    try {
      const r = await saveImage(need, filename);
      if (r === 'downloaded' || r === 'shared') toast.show(t('aeSaveSuccess'), 'success');
      else if (r === 'opened') toast.show(t('webSaveOpened'));
    } catch {
      toast.show(t('aeSaveError'), 'error');
    } finally {
      setBusy(null);
    }
  };

  const share = async () => {
    setBusy('share');
    try {
      const r = await shareLink(need, t('appName'));
      if (r === 'copied') toast.show(t('webLinkCopied'), 'success');
      else if (r === 'failed') toast.show(t('aeSaveError'), 'error');
    } catch {
      toast.show(t('aeSaveError'), 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <div className="flex gap-2.5">
        <Button icon={<Download className="size-4" />} loading={busy === 'save'} disabled={busy !== null} onClick={save}>
          {t('aeSave')}
        </Button>
        <Button
          variant="outline"
          icon={<Share2 className="size-4" />}
          loading={busy === 'share'}
          disabled={busy !== null}
          onClick={share}
        >
          {t('aeShare')}
        </Button>
      </div>
      <p className="mt-2 text-center text-[11px] text-ink-faint">{t('webShareExpiry')}</p>
      {toast.ui}
    </>
  );
}
