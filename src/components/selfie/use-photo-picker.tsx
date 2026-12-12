'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { track } from '@/lib/analytics';
import { ImageNormalizeError, normalizeImage, type NormalizedImage } from '@/lib/image/normalize';
import { SelfieCamera } from './selfie-camera';

export type PickError = 'webImgTooLarge' | 'webImgUnsupported';

/**
 * Camera-or-upload photo picking (§9). Returns a normalized JPEG ready for the API.
 * The camera permission prompt only appears when the user taps "take a selfie".
 */
export function usePhotoPicker(onPicked: (img: NormalizedImage) => void): {
  openCamera: () => void;
  openUpload: () => void;
  processing: boolean;
  error: PickError | null;
  ui: ReactNode;
} {
  const inputRef = useRef<HTMLInputElement>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<PickError | null>(null);

  const process = useCallback(
    async (blob: Blob) => {
      setProcessing(true);
      setError(null);
      try {
        onPicked(await normalizeImage(blob));
      } catch (e) {
        setError(e instanceof ImageNormalizeError && e.kind === 'too_large' ? 'webImgTooLarge' : 'webImgUnsupported');
      } finally {
        setProcessing(false);
      }
    },
    [onPicked],
  );

  const openUpload = useCallback(() => {
    setCameraOpen(false);
    inputRef.current?.click();
  }, []);

  const ui = (
    <>
      {/* No `capture` attribute, so users can also pick from their library (§9.2). */}
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) void process(file);
        }}
      />
      {cameraOpen && (
        <SelfieCamera
          onClose={() => setCameraOpen(false)}
          onUpload={openUpload}
          onCapture={(blob) => {
            setCameraOpen(false);
            track('ob_permission_granted', { permission: 'camera' });
            void process(blob);
          }}
        />
      )}
    </>
  );

  return { openCamera: () => setCameraOpen(true), openUpload, processing, error, ui };
}
