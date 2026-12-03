import { getAccessToken, setAccessToken } from '../session/store';
import { ApiError, normalizeApiError } from '../errors/api-error';

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '');
let refreshInFlight: Promise<string | null> | null = null;

export const getApiBaseUrl = () => apiBaseUrl;

type RequestOptions = {
  method?: string;
  body?: unknown;
  headers?: HeadersInit;
  auth?: boolean;
  noStore?: boolean;
  refreshOnUnauthorized?: boolean;
};

type ParsedResponse<T> = {
  data: T;
  requestId: string | null;
};

const parseJson = async (response: Response): Promise<unknown> => {
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('json')) return null;
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const rawRefresh = async (): Promise<string | null> => {
  try {
    const response = await fetch(apiBaseUrl + '/auth/refresh', {
      method: 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });
    const payload = (await parseJson(response)) as { accessToken?: string } | null;
    if (!response.ok || !payload || typeof payload.accessToken !== 'string') {
      setAccessToken(null);
      return null;
    }
    setAccessToken(payload.accessToken);
    return payload.accessToken;
  } catch {
    setAccessToken(null);
    return null;
  }
};

export const refreshAccessToken = async () => {
  if (!refreshInFlight) {
    refreshInFlight = rawRefresh().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
};

const fetchResponse = async <T>(
  path: string,
  options: RequestOptions,
  token: string | null,
): Promise<ParsedResponse<T>> => {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.auth !== false && token) headers.set('Authorization', 'Bearer ' + token);

  let response: Response;
  try {
    response = await fetch(apiBaseUrl + path, {
      method,
      credentials: 'include',
      cache: options.noStore === false ? 'default' : 'no-store',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'RelayVault could not reach the service. Check your connection and try again.',
    );
  }
  const requestId = response.headers.get('x-request-id');
  const payload = await parseJson(response);
  if (!response.ok) throw normalizeApiError(response.status, payload, requestId);
  return { data: payload as T, requestId };
};

export const apiRequest = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> => {
  const method = (options.method || 'GET').toUpperCase();
  const firstToken = options.auth === false ? null : getAccessToken();
  try {
    const result = await fetchResponse<T>(path, options, firstToken);
    return result.data;
  } catch (error) {
    const isUnauthorized = error instanceof Error && 'status' in error && (error as { status: number }).status === 401;
    if (!isUnauthorized || options.auth === false || options.refreshOnUnauthorized === false) throw error;

    const refreshedToken = await refreshAccessToken();
    if (!refreshedToken) {
      setAccessToken(null);
      throw error;
    }

    // Only reads are replayed. Mutations keep the refreshed session for a manual retry.
    if (method === 'GET' || method === 'HEAD') {
      try {
        return (await fetchResponse<T>(path, options, refreshedToken)).data;
      } catch (retryError) {
        if (retryError instanceof ApiError && retryError.status === 401) {
          setAccessToken(null);
        }
        throw retryError;
      }
    }
    throw error;
  }
};
