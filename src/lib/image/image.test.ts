import { describe, expect, it } from 'vitest';
import { cameraSupport, detectInAppBrowser, externalBrowserUrl } from './browser';
import { assertUploadSize, computeTargetSize, ImageNormalizeError, isHeic, stripDataUrlPrefix } from './normalize';

describe('computeTargetSize (§9.3)', () => {
  it('caps the longest edge at 1536 and keeps aspect ratio', () => {
    expect(computeTargetSize(4032, 3024)).toEqual({ width: 1536, height: 1152 });
    expect(computeTargetSize(3024, 4032)).toEqual({ width: 1152, height: 1536 });
  });
  it('never upscales', () => {
    expect(computeTargetSize(800, 600)).toEqual({ width: 800, height: 600 });
    expect(computeTargetSize(1536, 1536)).toEqual({ width: 1536, height: 1536 });
  });
  it('rejects empty images', () => {
    expect(() => computeTargetSize(0, 10)).toThrow(ImageNormalizeError);
  });
});

describe('upload helpers', () => {
  it('strips the data URL prefix (API wants raw base64)', () => {
    expect(stripDataUrlPrefix('data:image/jpeg;base64,AAAA')).toBe('AAAA');
    expect(stripDataUrlPrefix('AAAA')).toBe('AAAA');
  });
  it('rejects files over 15 MB before decoding', () => {
    expect(() => assertUploadSize(new Blob([new Uint8Array(16)]), 15)).toThrow(ImageNormalizeError);
    expect(() => assertUploadSize(new Blob([new Uint8Array(15)]), 15)).not.toThrow();
  });
  it('detects HEIC by type or extension', () => {
    expect(isHeic(new Blob([], { type: 'image/heic' }))).toBe(true);
    expect(isHeic(Object.assign(new Blob([]), { name: 'IMG_1.HEIF' }))).toBe(true);
    expect(isHeic(new Blob([], { type: 'image/jpeg' }))).toBe(false);
  });
});

const IG_IOS =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 320.0';
const TT_ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36 musical_ly_2023';
const SAFARI =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1';

describe('camera support (§9.5)', () => {
  it('detects in-app browsers', () => {
    expect(detectInAppBrowser(IG_IOS)).toBe('instagram');
    expect(detectInAppBrowser(TT_ANDROID)).toBe('tiktok');
    expect(detectInAppBrowser(SAFARI)).toBeNull();
  });
  it('blocks the camera for iOS in-app browsers and insecure contexts', () => {
    expect(cameraSupport({ ua: IG_IOS, isSecureContext: true, hasGetUserMedia: true })).toBe('in_app_blocked');
    expect(cameraSupport({ ua: TT_ANDROID, isSecureContext: true, hasGetUserMedia: true })).toBe('ok');
    expect(cameraSupport({ ua: SAFARI, isSecureContext: false, hasGetUserMedia: true })).toBe('insecure');
    expect(cameraSupport({ ua: SAFARI, isSecureContext: true, hasGetUserMedia: false })).toBe('unsupported');
  });
});

describe('in-app browsers (§18)', () => {
  it('detects more embedded browsers', () => {
    expect(detectInAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]')).toBe('facebook');
    expect(detectInAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 Snapchat/12.80')).toBe('snapchat');
    expect(detectInAppBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBe('webview');
    expect(detectInAppBrowser('Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBeNull();
  });
  it('builds an open-in-browser URL per platform', () => {
    const href = 'https://glow.example/tr/start/age?utm_source=ig';
    expect(externalBrowserUrl(href, TT_ANDROID)).toBe(
      `intent://glow.example/tr/start/age?utm_source=ig#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`,
    );
    expect(externalBrowserUrl(href, IG_IOS)).toBe('x-safari-https://glow.example/tr/start/age?utm_source=ig');
    expect(externalBrowserUrl(href, 'Mozilla/5.0 (Windows NT 10.0)')).toBeNull();
    expect(externalBrowserUrl('http://localhost:3000/x', IG_IOS)).toBeNull();
  });
});
