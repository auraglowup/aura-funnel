import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { COOKIES } from '@/config/app';
import { resolveEntitlement } from '@/lib/entitlement/server';
import { deviceIdCookie, isHttpsRequest, resolveDeviceId } from '@/lib/server/device-id';

export const dynamic = 'force-dynamic';

/** Read-only, server-derived entitlement for display. Never cached. */
export async function GET(req: NextRequest) {
  const jar = await cookies();
  const { deviceId, isNew } = resolveDeviceId(jar.get(COOKIES.deviceId)?.value);
  const entitlement = await resolveEntitlement({ deviceId, userId: null });
  const res = NextResponse.json(entitlement, { headers: { 'Cache-Control': 'no-store' } });
  if (isNew) res.cookies.set(deviceIdCookie(deviceId, isHttpsRequest(req)));
  return res;
}
