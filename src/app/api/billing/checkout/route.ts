import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { COOKIES } from '@/config/app';
import { BillingNotConfiguredError, createCheckout } from '@/lib/billing/server';
import { resolveDeviceId } from '@/lib/server/device-id';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  planId: z.string().min(1).max(100),
  locale: z.enum(['en', 'tr']),
  source: z.string().max(40).optional(),
  attribution: z.record(z.string().max(500)).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const jar = await cookies();
  const { deviceId } = resolveDeviceId(jar.get(COOKIES.deviceId)?.value);
  const prefix = parsed.data.locale === 'en' ? '' : `/${parsed.data.locale}`;
  const origin = req.nextUrl.origin;
  try {
    const { url } = await createCheckout({
      planId: parsed.data.planId,
      deviceId,
      locale: parsed.data.locale,
      successUrl: `${origin}${prefix}/checkout/success`,
      cancelUrl: `${origin}${prefix}/paywall?source=${encodeURIComponent(parsed.data.source ?? 'settings')}`,
      attribution: parsed.data.attribution ?? {},
    });
    return NextResponse.json({ url });
  } catch (e) {
    if (e instanceof BillingNotConfiguredError) {
      return NextResponse.json({ error: 'Checkout not configured', code: 'BILLING_NOT_CONFIGURED' }, { status: 503 });
    }
    throw e;
  }
}
