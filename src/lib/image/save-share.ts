/**
 * Save / share for result images (§8.5). Signed URLs expire after ~1 h, so callers pass
 * a function that returns a FRESH url (re-fetches the job) — fixes §13 #15.
 */
import { isIOS } from './browser';

export type SaveOutcome = 'downloaded' | 'shared' | 'opened' | 'cancelled';
export type ShareOutcome = 'shared' | 'copied' | 'cancelled' | 'failed';

const isAbort = (e: unknown) => e instanceof DOMException && e.name === 'AbortError';

export async function saveImage(getUrl: () => Promise<string>, filename: string): Promise<SaveOutcome> {
  const url = await getUrl();
  let blob: Blob;
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    blob = await res.blob();
  } catch {
    // CORS or network: let the browser handle it (long-press / "save image").
    window.open(url, '_blank', 'noopener');
    return 'opened';
  }
  const file = new File([blob], filename, { type: blob.type || 'image/jpeg' });
  // iOS Safari: downloads don't reach Photos; the share sheet has "Save Image".
  if (isIOS(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if (isAbort(e)) return 'cancelled';
    }
  }
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = href;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 10_000);
  return 'downloaded';
}

export async function shareLink(getUrl: () => Promise<string>, title: string): Promise<ShareOutcome> {
  const url = await getUrl();
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (e) {
      if (isAbort(e)) return 'cancelled';
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    return 'copied';
  } catch {
    return 'failed';
  }
}
