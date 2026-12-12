import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { COOKIES } from '@/config/app';
import { BLOCKED_COOKIE, GATE_COOKIE_VALUE } from '@/lib/gate';
import { isHttpsRequest } from '@/lib/server/device-id';

const ONE_YEAR = 60 * 60 * 24 * 365;
const bodySchema = z.object({ action: z.enum(['accept', 'block']) });

const cookie = (name: string, secure: boolean) => ({
  name,
  value: GATE_COOKIE_VALUE,
  httpOnly: true,
  secure,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: ONE_YEAR,
});

/** Records the disclaimer + 18+ answer as httpOnly cookies the middleware enforces (§8.1). */
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid body' }, { status: 400 });

  const res = NextResponse.json({ ok: true });
  if (parsed.data.action === 'block') {
    res.cookies.set(cookie(BLOCKED_COOKIE, isHttpsRequest(req)));
    res.cookies.delete(COOKIES.gate);
  } else {
    if (req.cookies.get(BLOCKED_COOKIE)?.value === GATE_COOKIE_VALUE) {
      return NextResponse.json({ error: 'Blocked' }, { status: 403 });
    }
    res.cookies.set(cookie(COOKIES.gate, isHttpsRequest(req)));
  }
  return res;
}

/** "Reset app": forget the disclaimer acceptance so onboarding shows it again. The under-18 block is never cleared. */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIES.gate);
  return res;
}
