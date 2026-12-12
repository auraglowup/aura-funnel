'use client';

import { Camera, RefreshCw, SwitchCamera, Upload, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { track } from '@/lib/analytics';
import { cameraSupport } from '@/lib/image/browser';
import { OpenInBrowser } from '@/components/ui/open-in-browser';

type CamError = 'denied' | 'not_found' | 'unavailable' | 'insecure' | 'in_app_blocked';

const ERROR_KEY: Record<CamError, string> = {
  denied: 'webCamDeniedHelp',
  not_found: 'webCamNotFound',
  unavailable: 'camUnavailable',
  insecure: 'webCamInsecure',
  in_app_blocked: 'webCamInAppBrowser',
};

/**
 * Mirrored selfie camera (§9.1). The preview is mirrored for the front camera and
 * the captured photo is mirrored too, so the result matches what the user saw.
 */
export function SelfieCamera({
  onCapture,
  onClose,
  onUpload,
}: {
  onCapture: (blob: Blob) => void;
  onClose: () => void;
  onUpload: () => void;
}) {
  const t = useTranslations();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<'user' | 'environment'>('user');
  const [error, setError] = useState<CamError | null>(null);
  const [starting, setStarting] = useState(true);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => {
    if (shot) return;
    const support = cameraSupport({
      ua: navigator.userAgent,
      isSecureContext: window.isSecureContext,
      hasGetUserMedia: !!navigator.mediaDevices?.getUserMedia,
    });
    if (support !== 'ok') {
      setError(support === 'unsupported' ? 'not_found' : support);
      setStarting(false);
      return;
    }
    let cancelled = false;
    setStarting(true);
    setError(null);
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1920 } }, audio: false })
      .then((stream) => {
        if (cancelled) return stream.getTracks().forEach((tr) => tr.stop());
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        const name = e instanceof DOMException ? e.name : '';
        if (name === 'NotAllowedError') track('ob_permission_denied', { permission: 'camera' });
        setError(
          name === 'NotAllowedError' || name === 'SecurityError'
            ? 'denied'
            : name === 'NotFoundError' || name === 'OverconstrainedError'
              ? 'not_found'
              : 'unavailable',
        );
      })
      .finally(() => !cancelled && setStarting(false));
    return () => {
      cancelled = true;
      stop();
    };
  }, [facing, shot, stop]);

  useEffect(() => () => stop(), [stop]);
  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const capture = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (facing === 'user') {
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        stop();
        setShot({ blob, url: URL.createObjectURL(blob) });
      },
      'image/jpeg',
      0.92,
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('camTitle')}
      className="fixed inset-0 z-50 flex flex-col bg-black text-white animate-step"
    >
      <div className="flex items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2">
        <button
          type="button"
          onClick={onClose}
          aria-label={t('webClose')}
          className="flex size-11 items-center justify-center rounded-full bg-white/10"
        >
          <X className="size-5" />
        </button>
        <p className="text-base font-bold">{shot ? t('camReviewTitle') : t('camTitle')}</p>
        <span className="size-11" />
      </div>

      <div className="relative mx-auto flex w-full max-w-md flex-1 items-center justify-center overflow-hidden">
        {shot ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={shot.url} alt="" className="h-full w-full object-cover" />
        ) : error ? (
          <div className="px-8 text-center">
            <Camera className="mx-auto mb-4 size-10 text-white/60" aria-hidden />
            <p className="text-[15px] leading-snug text-white/85" role="alert">
              {t(ERROR_KEY[error])}
            </p>
            {(error === 'in_app_blocked' || error === 'denied') && <OpenInBrowser tone="dark" />}
          </div>
        ) : (
          <>
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="h-full w-full object-cover"
              style={{ transform: facing === 'user' ? 'scaleX(-1)' : undefined }}
            />
            <svg
              className="pointer-events-none absolute inset-0 h-full w-full"
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden
            >
              <defs>
                <mask id="oval">
                  <rect width="100" height="100" fill="white" />
                  <ellipse cx="50" cy="46" rx="30" ry="27" fill="black" />
                </mask>
              </defs>
              <rect width="100" height="100" fill="rgb(0 0 0 / 0.45)" mask="url(#oval)" />
              <ellipse
                cx="50"
                cy="46"
                rx="30"
                ry="27"
                fill="none"
                stroke="#FF788D"
                strokeWidth="0.6"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {starting && <p className="absolute text-sm text-white/70">{t('webLoading')}</p>}
          </>
        )}
      </div>

      <div className="mx-auto w-full max-w-md px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        {shot ? (
          <>
            <p className="mb-4 text-center text-sm text-white/70">{t('camReviewHint')}</p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                className="!border-white/25 !bg-transparent !text-white"
                icon={<RefreshCw className="size-4" />}
                onClick={() => setShot(null)}
              >
                {t('camRetake')}
              </Button>
              <Button onClick={() => onCapture(shot.blob)}>{t('camUsePhoto')}</Button>
            </div>
          </>
        ) : error ? (
          <Button icon={<Upload className="size-5" />} onClick={onUpload}>
            {t('webCamUpload')}
          </Button>
        ) : (
          <>
            <p className="mb-4 text-center text-sm text-white/70">{t('camHint')}</p>
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onUpload}
                aria-label={t('webCamUpload')}
                className="flex size-12 items-center justify-center rounded-full bg-white/10"
              >
                <Upload className="size-5" />
              </button>
              <button
                type="button"
                onClick={capture}
                disabled={starting}
                aria-label={t('webCamCapture')}
                className="size-[74px] rounded-full border-4 border-white bg-primary shadow-raised disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
                aria-label={t('webCamSwitch')}
                className="flex size-12 items-center justify-center rounded-full bg-white/10"
              >
                <SwitchCamera className="size-5" />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
