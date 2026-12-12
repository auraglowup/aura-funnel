import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIES } from '@/config/app';
import { EXPERIMENT_COOKIE_MAX_AGE_SECONDS, EXPERIMENTS } from '@/config/experiments';
import { routing } from '@/i18n/routing';
import { BLOCKED_COOKIE, gateDecision, splitLocale } from '@/lib/gate';
import { experimentCookie, resolveVariant } from '@/lib/experiments/assign';
import { deviceIdCookie, isHttpsRequest, resolveDeviceId } from '@/lib/server/device-id';

/** `?exp_<id>=<variant>` QA overrides: never in production unless explicitly enabled. */
const ALLOW_EXPERIMENT_OVERRIDE = process.env.NODE_ENV !== 'production' || process.env.EXPERIMENT_OVERRIDES === '1';

const intl = createMiddleware(routing);

export default function middleware(req: NextRequest) {
  // Anonymous-first identity: create the deviceId on the first visit (§5.3).
  const { deviceId, isNew } = resolveDeviceId(req.cookies.get(COOKIES.deviceId)?.value);

  // Disclaimer + 18+ gate (§8.1): deep links into the funnel/app cannot skip it.
  const { locale, path, prefixed } = splitLocale(req.nextUrl.pathname, routing.locales, routing.defaultLocale);
  const decision = gateDecision(path, req.nextUrl.search, {
    gate: req.cookies.get(COOKIES.gate)?.value,
    blocked: req.cookies.get(BLOCKED_COOKIE)?.value,
    onboarded: req.cookies.get(COOKIES.onboarded)?.value,
  });

  let res: NextResponse;
  if (decision.action === 'redirect') {
    const localized = prefixed || locale !== routing.defaultLocale ? `/${locale}${decision.to}` : decision.to;
    res = NextResponse.redirect(new URL(localized, req.url));
  } else {
    res = intl(req);
  }
  if (isNew) res.cookies.set(deviceIdCookie(deviceId, isHttpsRequest(req)));

  // A/B variants, decided here so the first paint already has them (no flicker).
  for (const exp of Object.values(EXPERIMENTS)) {
    const name = experimentCookie(exp);
    const { variant, changed } = resolveVariant(exp, {
      seed: deviceId,
      cookie: req.cookies.get(name)?.value,
      override: req.nextUrl.searchParams.get(`exp_${exp.id}`),
      allowOverride: ALLOW_EXPERIMENT_OVERRIDE,
    });
    if (changed) {
      res.cookies.set({
        name,
        value: variant,
        httpOnly: false, // read by the client to render the variant; not sensitive
        secure: isHttpsRequest(req),
        sameSite: 'lax',
        path: '/',
        maxAge: EXPERIMENT_COOKIE_MAX_AGE_SECONDS,
      });
    }
  }
  return res;
}

export const config = {
  // Pages only: skip API routes, Next internals and static files.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
