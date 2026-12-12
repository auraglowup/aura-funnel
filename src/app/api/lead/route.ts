import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

const bodySchema = z.object({ email: z.string().email().max(254), marketingOptIn: z.boolean(), locale: z.enum(['en', 'tr']) });

/**
 * Funnel lead capture (sima /email). No provider is chosen yet (decision
 * leadCapture), so nothing is stored: 503 LEAD_NOT_CONFIGURED. The e-mail is never
 * logged or sent to analytics.
 */
export async function POST(req: NextRequest) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid email', code: 'INVALID_EMAIL' }, { status: 400 });
  // When the leadCapture decision (src/config/pending-decisions.ts) is made, store the lead with the chosen ESP/CRM here
  // (marketing opt-in kept separate, never pre-checked). Until then nothing is stored.
  return NextResponse.json({ error: 'Lead capture not configured', code: 'LEAD_NOT_CONFIGURED' }, { status: 503 });
}
