'use client';

import { useEffect, useState } from 'react';
import { loadSelfie } from '@/lib/image/selfie-store';
import { useOnboarding } from '@/lib/stores/onboarding';

/** Object URL of the funnel selfie (IndexedDB, this device only), or null. */
export function useSelfieUrl(): string | null {
  const key = useOnboarding((s) => s.selfieBlobKey);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    let created: string | null = null;
    void loadSelfie(key).then((blob) => {
      if (!blob || cancelled) return;
      created = URL.createObjectURL(blob);
      setUrl(created);
    });
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [key]);
  return url;
}
