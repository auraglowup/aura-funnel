export type InAppBrowser = 'instagram' | 'facebook' | 'tiktok' | 'snapchat' | 'line' | 'webview';

/** In-app browsers (Instagram, Facebook, TikTok…) often block getUserMedia on iOS (§9.5, §18). */
export function detectInAppBrowser(ua: string): InAppBrowser | null {
  if (/Instagram/i.test(ua)) return 'instagram';
  if (/FBAN|FBAV|FB_IAB|FB4A|FBIOS/i.test(ua)) return 'facebook';
  if (/musical_ly|BytedanceWebview|TikTok|trill_/i.test(ua)) return 'tiktok';
  if (/Snapchat/i.test(ua)) return 'snapchat';
  if (/\bLine\//i.test(ua)) return 'line';
  // Android System WebView (other apps' embedded browsers).
  if (/Android/.test(ua) && /; wv\)/.test(ua)) return 'webview';
  return null;
}

export const isAndroid = (ua: string) => /Android/i.test(ua);

/**
 * A URL that asks the OS to open `href` in the real browser, or null where no
 * reliable scheme exists (then: copy the link / "⋯ → Open in browser").
 * Android: Chrome intent. iOS 17+: `x-safari-https`, honoured by most in-app browsers.
 */
export function externalBrowserUrl(href: string, ua: string): string | null {
  let u: URL;
  try {
    u = new URL(href);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:') return null;
  const rest = `${u.host}${u.pathname}${u.search}`;
  if (isAndroid(ua)) return `intent://${rest}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(href)};end`;
  if (isIOS(ua)) return `x-safari-https://${rest}`;
  return null;
}

export const isIOS = (ua: string) => /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && /Mobile/.test(ua));

export type CameraSupport = 'ok' | 'insecure' | 'unsupported' | 'in_app_blocked';

export function cameraSupport(env: { ua: string; isSecureContext: boolean; hasGetUserMedia: boolean }): CameraSupport {
  if (!env.isSecureContext) return 'insecure';
  if (!env.hasGetUserMedia) return 'unsupported';
  if (detectInAppBrowser(env.ua) && isIOS(env.ua)) return 'in_app_blocked';
  return 'ok';
}
