import { COOKIES, DEVICE_ID_MAX_AGE_SECONDS } from '@/config/app';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const isValidDeviceId = (v: string | undefined | null): v is string => !!v && UUID_V4.test(v);

export function resolveDeviceId(cookieValue: string | undefined): { deviceId: string; isNew: boolean } {
  if (isValidDeviceId(cookieValue)) return { deviceId: cookieValue.toLowerCase(), isNew: false };
  return { deviceId: crypto.randomUUID(), isNew: true };
}

/**
 * Whether the browser reached us over HTTPS (directly or via the hosting proxy).
 * Cookies get `Secure` only then: Safari drops Secure cookies on http://localhost,
 * which would mint a new deviceId on every request of a local production build.
 */
export function isHttpsRequest(req: { headers: Headers; nextUrl?: { protocol: string } }): boolean {
  const forwarded = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
  if (forwarded) return forwarded === 'https';
  return req.nextUrl?.protocol === 'https:';
}

/** httpOnly so page scripts can never read or forge it (§3, §7). */
export const deviceIdCookie = (deviceId: string, secure: boolean) => ({
  name: COOKIES.deviceId,
  value: deviceId,
  httpOnly: true,
  secure,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: DEVICE_ID_MAX_AGE_SECONDS,
});
