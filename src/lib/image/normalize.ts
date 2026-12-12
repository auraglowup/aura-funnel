/**
 * Shared image normalization (§9.3): EXIF-aware decode, HEIC fallback, longest
 * edge ≤ 1536 px, JPEG q=0.85, base64 WITHOUT the data-URL prefix.
 */
import { IMAGE } from '@/config/app';

export type ImageErrorKind = 'too_large' | 'unsupported';

export class ImageNormalizeError extends Error {
  constructor(public readonly kind: ImageErrorKind) {
    super(kind);
    this.name = 'ImageNormalizeError';
  }
}

export interface NormalizedImage {
  blob: Blob;
  /** Raw base64, no `data:` prefix — the API contract (§6). */
  base64: string;
  width: number;
  height: number;
}

/** Scale (w, h) so the longest edge is ≤ maxEdge; never upscale. */
export function computeTargetSize(width: number, height: number, maxEdge: number = IMAGE.maxEdgePx) {
  if (width <= 0 || height <= 0) throw new ImageNormalizeError('unsupported');
  const longest = Math.max(width, height);
  if (longest <= maxEdge) return { width, height };
  const scale = maxEdge / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function stripDataUrlPrefix(dataUrl: string): string {
  const i = dataUrl.indexOf(',');
  return dataUrl.startsWith('data:') && i >= 0 ? dataUrl.slice(i + 1) : dataUrl;
}

export function isHeic(file: Blob & { name?: string }): boolean {
  return /image\/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name ?? '');
}

export function assertUploadSize(file: Blob, max: number = IMAGE.maxUploadBytes): void {
  if (file.size > max) throw new ImageNormalizeError('too_large');
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(stripDataUrlPrefix(String(reader.result)));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch (err) {
    // Safari decodes HEIC natively; elsewhere convert lazily (§9.3).
    if (!isHeic(file as Blob & { name?: string })) throw err;
    const { default: heic2any } = await import('heic2any');
    const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    return createImageBitmap(Array.isArray(converted) ? converted[0] : converted, { imageOrientation: 'from-image' });
  }
}

export interface NormalizeOptions {
  /** Mirror horizontally (front-camera captures, so the result matches the preview, §9.1). */
  mirror?: boolean;
}

export async function normalizeImage(file: Blob, { mirror = false }: NormalizeOptions = {}): Promise<NormalizedImage> {
  assertUploadSize(file);
  let bitmap: ImageBitmap;
  try {
    bitmap = await decode(file);
  } catch {
    throw new ImageNormalizeError('unsupported');
  }
  const { width, height } = computeTargetSize(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ImageNormalizeError('unsupported');
  if (mirror) {
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, IMAGE.mime, IMAGE.jpegQuality));
  if (!blob) throw new ImageNormalizeError('unsupported');
  return { blob, base64: await blobToBase64(blob), width, height };
}
