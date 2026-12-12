// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import en from '../../../messages/en.json';
import { DisclaimerScreen } from './disclaimer-screen';

const replace = vi.fn();
let search = new URLSearchParams();
vi.mock('@/lib/hard-navigate', () => ({ hardNavigate: (href: string) => replace(href) }));
vi.mock('next/navigation', () => ({ useSearchParams: () => search }));

const renderScreen = () =>
  render(
    <NextIntlClientProvider locale="en" messages={en}>
      <DisclaimerScreen />
    </NextIntlClientProvider>,
  );

describe('DisclaimerScreen (§8.1)', () => {
  beforeEach(() => {
    replace.mockReset();
    search = new URLSearchParams();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{"ok":true}', { status: 200 })),
    );
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('keeps Accept disabled until 18+ is confirmed, then sets the gate and continues', async () => {
    search = new URLSearchParams({ next: '/quiz/goal' });
    renderScreen();
    const accept = screen.getByRole('button', { name: en.disclaimerAccept });
    expect(accept).toBeDisabled();
    fireEvent.click(screen.getByLabelText(en.disclaimerAgeGate));
    expect(accept).toBeEnabled();
    fireEvent.click(accept);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/quiz/goal'));
    expect(fetch).toHaveBeenCalledWith('/api/gate', expect.objectContaining({ body: '{"action":"accept"}' }));
  });

  it('ignores external next targets', async () => {
    search = new URLSearchParams({ next: '//evil.com' });
    renderScreen();
    fireEvent.click(screen.getByLabelText(en.disclaimerAgeGate));
    fireEvent.click(screen.getByRole('button', { name: en.disclaimerAccept }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/quiz/age'));
  });

  it('under-18 blocks and never continues into the funnel', async () => {
    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: en.disclaimerUnder18Exit }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/blocked'));
    expect(fetch).toHaveBeenCalledWith('/api/gate', expect.objectContaining({ body: '{"action":"block"}' }));
  });
});
