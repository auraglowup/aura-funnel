import 'server-only';

/**
 * Account system adapter. The provider (Supabase Auth vs Clerk) is a pending
 * decision (§19 Q2); until it is decided there are no sessions and sign-in is refused.
 */
import { DECISIONS } from '@/config/pending-decisions';

export class AuthNotConfiguredError extends Error {
  constructor() {
    super('AUTH_NOT_CONFIGURED');
  }
}

export interface Session {
  userId: string;
  email: string | null;
}

export async function getSession(): Promise<Session | null> {
  if (DECISIONS.authProvider.status !== 'decided') return null;
  return null;
}

export async function sendMagicLink(email: string, redirectTo: string): Promise<void> {
  void email;
  void redirectTo;
  throw new AuthNotConfiguredError();
}
