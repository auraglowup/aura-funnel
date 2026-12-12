'use client';

import { Camera, ImagePlus, RefreshCw, ScanFace } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { usePhotoPicker } from '@/components/selfie/use-photo-picker';
import { Button } from '@/components/ui/button';
import { ConsentCheck } from '@/components/ui/consent-check';
import { FH_ERROR_KEY, useFaceHarmony } from '@/features/face-harmony/use-face-harmony';
import { useRouter } from '@/i18n/navigation';
import { track } from '@/lib/analytics';
import { classifyFaceHarmonyError } from '@/lib/api/errors';
import { blobToBase64 } from '@/lib/image/normalize';
import { loadSelfie, saveSelfie } from '@/lib/image/selfie-store';
import { useOnboarding } from '@/lib/stores/onboarding';
import { FunnelFrame, Placeholder } from './funnel-frame';
import { clearScan, saveScan } from './scan-store';
import { StepLayout, StepTitle } from './ui';
import { useFunnelGuard } from './use-funnel-guard';

interface Photo {
  base64: string;
  url: string;
}

/** The scan never feels instant: a too-fast answer looks like nothing happened (sima: 6–10 s). */
const MIN_SCAN_MS = 6500;
const LABELS = ['fhAnalyzingStep1', 'webScanLabelSymmetry', 'fhAnalyzingStep2', 'webScanLabelThirds', 'fhAnalyzingStep3'] as const;

/** Decorative landmark points over the oval (percent of the frame). Not measured from the photo. */
const POINTS: [number, number][] = [
  [50, 24], [36, 40], [64, 40], [43, 41], [57, 41], [50, 52], [44, 58], [56, 58], [50, 63], [40, 68], [60, 68], [50, 74], [30, 52], [70, 52], [50, 82],
];

/** The user's own photo being scanned (sima "wow" moment). */
export function ScanAnimation({ photoUrl }: { photoUrl: string }) {
  const t = useTranslations();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % LABELS.length), 1600);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="flex flex-col items-center" role="status" aria-live="polite" aria-label={t('fhAnalyzingTitle')}>
      <div className="relative aspect-[3/4] w-full max-w-[300px] overflow-hidden rounded-[32px] bg-ink shadow-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob */}
        <img src={photoUrl} alt="" className="h-full w-full object-cover opacity-90" />
        <span aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_42%_46%_at_50%_50%,transparent_70%,rgb(20_10_30/0.55))]" />
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <ellipse cx="50" cy="52" rx="29" ry="36" fill="none" stroke="white" strokeOpacity="0.7" strokeWidth="0.5" strokeDasharray="2 1.5" />
          <line x1="50" y1="14" x2="50" y2="90" stroke="white" strokeOpacity="0.35" strokeWidth="0.3" strokeDasharray="1 1" className="animate-[fade-in_0.6s_ease-out_1.8s_both]" />
          {[40, 58, 74].map((y, k) => (
            <line key={y} x1="24" y1={y} x2="76" y2={y} stroke="white" strokeOpacity="0.35" strokeWidth="0.3" strokeDasharray="1 1" className="animate-[fade-in_0.6s_ease-out_both]" style={{ animationDelay: `${2200 + k * 350}ms` }} />
          ))}
        </svg>
        {POINTS.map(([x, y], k) => (
          <span
            key={k}
            aria-hidden
            className="absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_8px_2px_rgb(255_120_141/0.8)] animate-[fade-in_0.35s_ease-out_both]"
            style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${300 + k * 120}ms` }}
          />
        ))}
        <span aria-hidden className="absolute inset-x-0 h-0.5 bg-white shadow-[0_0_14px_5px_rgb(255_120_141/0.75)] [animation:scan_2.4s_ease-in-out_infinite]" />
        <span className="absolute inset-x-4 bottom-4 flex items-center justify-center gap-2 rounded-pill bg-white/90 px-3 py-2 text-[13px] font-bold text-ink backdrop-blur">
          <ScanFace className="size-4 shrink-0 text-primary-strong" aria-hidden />
          <span key={i} className="animate-[fade-in_0.3s_ease-out]">
            {t(LABELS[i])}
          </span>
        </span>
      </div>
      <p className="mt-5 text-[20px] font-black tracking-[-0.3px]">{t('fhAnalyzingTitle')}</p>
      <p className="mt-1 text-[13.5px] text-ink-ob-sub">{t('webScanWait')}</p>
    </div>
  );
}

/** Face Harmony on the user's selfie: mandatory, free, then /processing. */
export function Scan() {
  const t = useTranslations();
  const router = useRouter();
  const { ok } = useFunnelGuard('photo');
  const selfieKey = useOnboarding((s) => s.selfieBlobKey);
  const setSelfieKey = useOnboarding((s) => s.setSelfieBlobKey);
  const analysis = useFaceHarmony('onboarding');
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [consent, setConsent] = useState(false);
  const [scanning, setScanning] = useState(false);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (ok) track('ob_step_viewed', { step: 'face_harmony' });
  }, [ok]);

  const applyPhoto = (blob: Blob, base64: string) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = URL.createObjectURL(blob);
    setPhoto({ base64, url: urlRef.current });
    setConsent(false); // a new photo always needs fresh consent
    analysis.reset();
  };
  useEffect(() => () => void (urlRef.current && URL.revokeObjectURL(urlRef.current)), []);

  // Reuse the selfie from an earlier visit (consent is still asked again).
  useEffect(() => {
    if (!selfieKey) return;
    let cancelled = false;
    void loadSelfie(selfieKey).then(async (blob) => {
      if (!blob || cancelled) return;
      const b64 = await blobToBase64(blob);
      if (cancelled || urlRef.current) return;
      urlRef.current = URL.createObjectURL(blob);
      setPhoto({ base64: b64, url: urlRef.current });
    });
    return () => {
      cancelled = true;
    };
  }, [selfieKey]);

  const picker = usePhotoPicker((img) => {
    applyPhoto(img.blob, img.base64);
    track('ob_selfie_action', { action: 'taken' });
    // The catalog starts from this photo (ownership is confirmed again there).
    void saveSelfie(img.blob).then((key) => key && setSelfieKey(key));
  });

  const analyze = async () => {
    if (!photo || !consent || scanning) return;
    setScanning(true);
    clearScan();
    const started = Date.now();
    try {
      const result = await analysis.mutateAsync(photo.base64);
      const wait = MIN_SCAN_MS - (Date.now() - started);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      saveScan({ result, processed: false });
      router.replace('/processing');
    } catch {
      setScanning(false); // error shown below; the photo stays for a retry
    }
  };

  const errorKey = analysis.error ? FH_ERROR_KEY[classifyFaceHarmonyError(analysis.error)] : null;

  return (
    <FunnelFrame back={!scanning}>
      <main className="flex flex-1 flex-col pt-4 animate-step">
        {!ok ? (
          <Placeholder />
        ) : scanning && photo ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 pb-10">
            <ScanAnimation photoUrl={photo.url} />
          </div>
        ) : (
          <StepLayout
            footer={
              photo ? (
                <div className="flex flex-col gap-2.5">
                  <ConsentCheck id="fh-consent" checked={consent} onChange={setConsent} label={t('fhConsentText')} />
                  <Button icon={<ScanFace className="size-5" />} disabled={!consent} onClick={analyze}>
                    {errorKey ? t('webRetry') : t('webScanStart')}
                  </Button>
                </div>
              ) : undefined
            }
          >
            {picker.ui}
            <StepTitle sub={t('fhObSubtitle')}>{t('webScanTitle')}</StepTitle>
            {!photo ? (
              <>
                <button
                  type="button"
                  onClick={picker.openCamera}
                  disabled={picker.processing}
                  className="relative mx-auto flex aspect-[3/4] w-full max-w-[280px] flex-col items-center justify-center gap-2 rounded-[32px] border-2 border-dashed border-primary/35 bg-surface"
                >
                  <span aria-hidden className="absolute inset-[14%_18%] rounded-[50%] border-2 border-dashed border-primary/25" />
                  <span className="relative flex size-16 items-center justify-center rounded-full bg-gradient-brand text-white shadow-raised">
                    <Camera className="size-7" aria-hidden />
                  </span>
                  <span className="relative text-[16px] font-bold">{picker.processing ? t('webImgProcessing') : t('fhObTakeSelfie')}</span>
                  <span className="relative text-[13px] text-ink-ob-sub">{t('fhObPhotoHint')}</span>
                </button>
                <Button variant="ghost" className="mt-3" icon={<ImagePlus className="size-4" />} onClick={picker.openUpload}>
                  {t('fhObPickGallery')}
                </Button>
              </>
            ) : (
              <div className="flex flex-col items-center">
                <div className="relative aspect-[3/4] w-full max-w-[260px] overflow-hidden rounded-[32px] shadow-raised">
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob */}
                  <img src={photo.url} alt="" className="h-full w-full object-cover" />
                  <span aria-hidden className="absolute inset-[10%_16%] rounded-[50%] border-2 border-dashed border-white/80" />
                </div>
                <Button
                  variant="ghost"
                  block={false}
                  className="mt-2"
                  icon={<RefreshCw className="size-4" />}
                  disabled={picker.processing}
                  onClick={picker.openCamera}
                >
                  {t('fhObRetake')}
                </Button>
                {errorKey && (
                  <p role="alert" className="mt-2 w-full rounded-sm bg-surface p-3.5 text-center text-[13.5px] font-semibold text-danger">
                    {t(errorKey)}
                  </p>
                )}
              </div>
            )}
            {picker.error && (
              <p role="alert" className="mt-3 text-center text-[13px] font-semibold text-danger">
                {t(picker.error)}
              </p>
            )}
            <p className="mt-3 text-center text-[12.5px] font-semibold text-ink-ob-sub">{t('fhFreeHint')}</p>
          </StepLayout>
        )}
      </main>
    </FunnelFrame>
  );
}
