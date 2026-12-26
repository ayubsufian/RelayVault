import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RedemptionPage } from './RedemptionPage';
import { ThemeProvider } from '../app/providers/ThemeProvider';
import { LanguageProvider } from '../app/providers/LanguageProvider';

const token = 'a'.repeat(43);
const handoff = {
  title: 'Instructions for Lee',
  instructions: 'Call Mira before entering the house.',
  expiresAt: '2026-12-04T09:00:00.000Z',
  viewedAt: '2026-12-03T09:00:00.000Z',
};

describe('one-time redemption', () => {
  it('opens successfully with no-store and shows the instructions only after confirmation', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Handoff redeemed successfully', handoff }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
    renderRedemptionPage(token);

    expect(screen.queryByText(handoff.instructions)).toBeNull();
    await userClickOpen();
    expect(await screen.findByText(handoff.instructions)).toBeTruthy();
    const [url, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toContain('/handoffs/redeem/' + token);
    expect(request.method).toBe('POST');
    expect(request.cache).toBe('no-store');
    expect(request.credentials).toBe('include');
  });

  it('clears sensitive instructions on page exit', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ handoff }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    renderRedemptionPage(token);
    await userClickOpen();
    expect(await screen.findByText(handoff.instructions)).toBeTruthy();
    fireEvent(window, new Event('pagehide'));
    await waitFor(() => expect(screen.queryByText(handoff.instructions)).toBeNull());
  });

  it('shows the combined unavailable state reported by the API', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'HANDOFF_UNAVAILABLE', requestId: 'redeem-1' } }), {
          status: 410,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    renderRedemptionPage(token);
    await userClickOpen();
    expect(await screen.findByRole('heading', { name: 'This link is unavailable' })).toBeTruthy();
    expect(screen.getByText(/may have expired, been revoked, or already been opened/)).toBeTruthy();
    expect(screen.getByText('redeem-1')).toBeTruthy();
  });

  it('does not claim a server 404 means the redemption token itself is invalid', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'REQUEST_FAILED', requestId: 'route-404' } }), {
          status: 404,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    renderRedemptionPage(token);
    await userClickOpen();
    expect(await screen.findByRole('heading', { name: 'Open instructions' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'This link is invalid' })).toBeNull();
    expect(screen.getByText('route-404')).toBeTruthy();
  });

  it('shows a distinct decryption failure state without revealing backend details', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ error: { code: 'HANDOFF_DECRYPTION_FAILED', message: 'ciphertext details' } }), {
          status: 500,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    );
    renderRedemptionPage(token);
    await userClickOpen();
    expect(await screen.findByRole('heading', { name: 'The instructions could not be opened' })).toBeTruthy();
    expect(screen.queryByText('ciphertext details')).toBeNull();
    expect(screen.getByText(/the opening did not complete, so the link may still be available/i)).toBeTruthy();
    expect(screen.queryByText(/one-time opening was used/i)).toBeNull();
  });

  it('rejects an incomplete token before making a redemption request', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    renderRedemptionPage('short');
    await userClickOpen();
    expect(await screen.findByRole('heading', { name: 'This link is invalid' })).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

async function userClickOpen() {
  const { default: userEvent } = await import('@testing-library/user-event');
  await userEvent.setup().click(screen.getByRole('button', { name: 'Open instructions' }));
}

function renderRedemptionPage(pageToken: string) {
  return render(
    <LanguageProvider>
      <ThemeProvider>
        <RedemptionPage token={pageToken} />
      </ThemeProvider>
    </LanguageProvider>,
  );
}
