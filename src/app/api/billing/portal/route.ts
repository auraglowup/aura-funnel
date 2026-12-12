import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { COOKIES } from '@/config/app';
import { BillingNotConfiguredError, createPortalSession } from '@/lib/billing/server';
import { resolveDeviceId } from '@/lib/server/device-id';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ locale: z.enum(['en', 'tr']) });

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  const jar = await cookies();
  const { deviceId } = resolveDeviceId(jar.get(COOKIES.deviceId)?.value);
  const prefix = parsed.data.locale === 'en' ? '' : `/${parsed.data.locale}`;
  try {
    const { url } = await createPortalSession({ deviceId, returnUrl: `${req.nextUrl.origin}${prefix}/account` });
    return NextResponse.json({ url });
  } catch (e) {
    if (e instanceof BillingNotConfiguredError) {
      return NextResponse.json({ error: 'Billing portal not configured', code: 'BILLING_NOT_CONFIGURED' }, { status: 503 });
    }
    throw e;
  }
}
