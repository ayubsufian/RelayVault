import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider, useSession } from './SessionProvider';
import { getAccessToken, setAccessToken } from '../../lib/session/store';

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const SessionProbe = () => {
  const session = useSession();
  return (
    <div>
      <span role="status">{session.status}</span>
      <button onClick={() => session.signIn('temporary', { id: 'u1', username: 'Mara', email: 'mara@example.test' })}>
        Start session
      </button>
      <button onClick={() => void session.signOut()}>Sign out</button>
      <button onClick={() => void session.signOutAll()}>Sign out all</button>
    </div>
  );
};

describe('SessionProvider', () => {
  beforeEach(() => setAccessToken(null));
  afterEach(() => setAccessToken(null));

  it('clears the in-memory session on logout even if the server session is already gone', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _request?: RequestInit) =>
      String(input).endsWith('/auth/refresh')
        ? jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401)
        : jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 400),
    );
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(<SessionProvider><SessionProbe /></SessionProvider>);
    await screen.findByText('anonymous');
    await user.click(screen.getByRole('button', { name: 'Start session' }));
    expect(screen.getByRole('status').textContent).toBe('authenticated');

    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByText('anonymous');

    const logoutCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/auth/logout'));
    expect(logoutCall?.[1]?.method).toBe('POST');
    expect(getAccessToken()).toBeNull();
  });

  it('closes all sessions with the bearer-authenticated operation', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _request?: RequestInit) =>
      String(input).endsWith('/auth/refresh')
        ? jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401)
        : jsonResponse({ message: 'Logged out from all devices' }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(<SessionProvider><SessionProbe /></SessionProvider>);
    await screen.findByText('anonymous');
    await user.click(screen.getByRole('button', { name: 'Start session' }));
    await user.click(screen.getByRole('button', { name: 'Sign out all' }));
    await screen.findByText('anonymous');

    const logoutAllCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/auth/logout-all'));
    expect(logoutAllCall?.[1]?.method).toBe('POST');
    expect(new Headers(logoutAllCall?.[1]?.headers).get('authorization')).toBe('Bearer temporary');
    expect(getAccessToken()).toBeNull();
  });
});
