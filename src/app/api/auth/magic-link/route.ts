import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { AuthNotConfiguredError, sendMagicLink } from '@/lib/auth/server';
import { safeNextPath } from '@/lib/gate';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ email: z.string().email().max(254), next: z.string().max(500).optional() });

export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid email', code: 'INVALID_EMAIL' }, { status: 400 });
  try {
    await sendMagicLink(parsed.data.email, `${req.nextUrl.origin}${safeNextPath(parsed.data.next, '/get-the-app')}`);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof AuthNotConfiguredError) {
      return NextResponse.json({ error: 'Sign-in not configured', code: 'AUTH_NOT_CONFIGURED' }, { status: 503 });
    }
    throw e;
  }
}
