import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiRequest, refreshAccessToken } from './client';
import { ApiError } from '../errors/api-error';
import { getAccessToken, setAccessToken } from '../session/store';

const jsonResponse = (body: unknown, status = 200, headers?: Record<string, string>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', ...headers },
  });

describe('API client', () => {
  beforeEach(() => {
    setAccessToken(null);
  });
  afterEach(() => {
    setAccessToken(null);
  });

  it('parses successful JSON and sends cookie credentials and the in-memory bearer token', async () => {
    setAccessToken('short-lived');
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ handoffs: [] }));
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest<{ handoffs: unknown[] }>('/handoffs')).resolves.toEqual({ handoffs: [] });
    const [, request] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(request.credentials).toBe('include');
    expect(new Headers(request.headers).get('authorization')).toBe('Bearer short-lived');
  });

  it('normalizes JSON errors and preserves the body request ID', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          { error: { code: 'HANDOFF_EDIT_CONFLICT', message: 'private backend detail', requestId: 'req.body-1' } },
          409,
          { 'x-request-id': 'req.header-2' },
        ),
      ),
    );

    const request = apiRequest('/handoffs/abc');
    await expect(request).rejects.toMatchObject({
      status: 409,
      code: 'HANDOFF_EDIT_CONFLICT',
      requestId: 'req.body-1',
      message: 'This handoff changed and can no longer be edited. Reload it to see its current state.',
    });
    await expect(request).rejects.not.toThrow('private backend detail');
  });

  it('normalizes non-JSON error responses and keeps the response request ID', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response('upstream proxy detail', {
          status: 502,
          headers: { 'x-request-id': 'req.proxy-3', 'content-type': 'text/plain' },
        }),
      ),
    );

    await expect(apiRequest('/handoffs')).rejects.toMatchObject({
      status: 502,
      requestId: 'req.proxy-3',
      message: 'RelayVault could not complete that request. Try again shortly.',
    });
  });

  it('refreshes once after a 401 and retries only the safe read', async () => {
    setAccessToken('expired');
    let handoffReads = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _request?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) return jsonResponse({ accessToken: 'fresh' });
      handoffReads += 1;
      if (handoffReads === 1) return jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401);
      return jsonResponse({ handoffs: [] });
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(apiRequest('/handoffs')).resolves.toEqual({ handoffs: [] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(getAccessToken()).toBe('fresh');
    const readCalls = fetchMock.mock.calls.filter(([url]) => !String(url).endsWith('/auth/refresh'));
    expect(new Headers(readCalls[1][1]?.headers).get('authorization')).toBe('Bearer fresh');
  });

  it('does not replay a mutation after refreshing its session', async () => {
    setAccessToken('expired');
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _request?: RequestInit) => {
      if (String(input).endsWith('/auth/refresh')) return jsonResponse({ accessToken: 'fresh' });
      return jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401);
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      apiRequest('/handoffs/123/share', { method: 'POST' }),
    ).rejects.toMatchObject({ status: 401 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(getAccessToken()).toBe('fresh');
  });

  it('deduplicates simultaneous refresh requests after concurrent 401 reads', async () => {
    setAccessToken('expired');
    const readCounts = new Map<string, number>();
    let refreshCount = 0;
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        refreshCount += 1;
        await new Promise((resolve) => setTimeout(resolve, 0));
        return jsonResponse({ accessToken: 'fresh' });
      }
      const count = (readCounts.get(url) || 0) + 1;
      readCounts.set(url, count);
      return count === 1
        ? jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401)
        : jsonResponse({ ok: true });
    });
    vi.stubGlobal('fetch', fetchMock);

    const [left, right] = await Promise.all([
      apiRequest('/left'),
      apiRequest('/right'),
    ]);
    expect(left).toEqual({ ok: true });
    expect(right).toEqual({ ok: true });
    expect(refreshCount).toBe(1);
  });

  it('clears the access token when refresh fails', async () => {
    setAccessToken('expired');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401)));

    await expect(refreshAccessToken()).resolves.toBeNull();
    expect(getAccessToken()).toBeNull();
  });

  it('clears the in-memory session on logout even if the cookie is already gone', async () => {
    const refresh = jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 401);
    const logout = jsonResponse({ error: { code: 'REQUEST_FAILED' } }, 400);
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _request?: RequestInit) =>
      String(input).endsWith('/auth/refresh') ? refresh : logout,
    );
    vi.stubGlobal('fetch', fetchMock);
    const { render, screen, fireEvent } = await import('@testing-library/react');
    const { SessionProvider, useSession } = await import('../../app/providers/SessionProvider');
    const Probe = () => {
      const session = useSession();
      return (
        <div>
          <span>{session.status}</span>
          <button onClick={() => session.signIn('temporary', { id: 'u1', username: 'Mara', email: 'mara@example.test' })}>Start session</button>
          <button onClick={() => void session.signOut()}>Sign out</button>
        </div>
      );
    };
    render(<SessionProvider><Probe /></SessionProvider>);
    await screen.findByText('anonymous');
    fireEvent.click(screen.getByText('Start session'));
    expect(screen.getByText('authenticated')).toBeTruthy();
    fireEvent.click(screen.getByText('Sign out'));
    await screen.findByText('anonymous');
    expect(getAccessToken()).toBeNull();
  });
});
