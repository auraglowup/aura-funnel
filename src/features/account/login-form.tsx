'use client';

import { Mail } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';

type Status = 'idle' | 'sending' | 'sent' | 'invalid' | 'unavailable' | 'failed';

/**
 * Email magic link + Apple/Google (§4, §5.3). The provider is a pending decision,
 * so the server answers AUTH_NOT_CONFIGURED until it is wired.
 */
export function LoginForm() {
  const t = useTranslations();
  const next = useSearchParams().get('next') ?? undefined;
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setStatus('invalid');
    setStatus('sending');
    try {
      const res = await fetch('/api/auth/magic-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, next }),
      });
      const body = (await res.json().catch(() => ({}))) as { code?: string };
      if (res.ok) return setStatus('sent');
      setStatus(
        body.code === 'AUTH_NOT_CONFIGURED' ? 'unavailable' : body.code === 'INVALID_EMAIL' ? 'invalid' : 'failed',
      );
    } catch {
      setStatus('failed');
    }
  };

  const message: Partial<Record<Status, string>> = {
    invalid: 'webEmailInvalid',
    unavailable: 'webAuthUnavailable',
    failed: 'aeErrGeneric',
  };

  return (
    <div className="flex flex-col gap-3">
      <Button variant="outline" onClick={() => setStatus('unavailable')}>
        {t('webLoginApple')}
      </Button>
      <Button variant="outline" onClick={() => setStatus('unavailable')}>
        {t('webLoginGoogle')}
      </Button>
      <p className="my-1 text-center text-caption">{t('webLoginOr')}</p>
      <form onSubmit={submit} noValidate className="flex flex-col gap-3">
        <label htmlFor="email" className="text-label">
          {t('webEmailLabel')}
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={t('webEmailPlaceholder')}
          aria-invalid={status === 'invalid' || undefined}
          className="min-h-[52px] rounded-button border border-border bg-surface px-4 text-base text-ink outline-none focus:border-primary-strong"
        />
        <Button type="submit" loading={status === 'sending'} icon={<Mail className="size-5" />}>
          {t('webLoginSend')}
        </Button>
      </form>
      {message[status] && (
        <p role="alert" className="text-center text-[13px] font-semibold text-danger">
          {t(message[status]!)}
        </p>
      )}
    </div>
  );
}
