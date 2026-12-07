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
  responseType?: 'json' | 'blob';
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

const fetchResponse = async <T>(
  path: string,
  options: RequestOptions,
  token: string | null,
): Promise<ParsedResponse<T>> => {
  const method = (options.method || 'GET').toUpperCase();
  const headers = new Headers(options.headers);
  headers.set('Accept', options.responseType === 'blob' ? 'image/webp' : 'application/json');
  const isBinaryBody = options.body instanceof Blob || options.body instanceof ArrayBuffer;
  if (options.body !== undefined && !isBinaryBody) headers.set('Content-Type', 'application/json');
  if (options.auth === true && token) headers.set('Authorization', 'Bearer ' + token);
  else headers.delete('Authorization');

  let response: Response;
  try {
    response = await fetch(apiBaseUrl + path, {
      method,
      credentials: 'include',
      cache: options.noStore === false ? 'default' : 'no-store',
      headers,
      body: options.body === undefined
        ? undefined
        : isBinaryBody
          ? options.body as BodyInit
          : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'RelayVault could not reach the service. Check your connection and try again.',
    );
  }
  const requestId = response.headers.get('x-request-id');
  const payload = response.ok && options.responseType === 'blob'
    ? await response.blob()
    : await parseJson(response);
  if (!response.ok) throw normalizeApiError(response.status, payload, requestId);
  return { data: payload as T, requestId };
};

const rawRefresh = async (): Promise<string | null> => {
  try {
    const { data } = await fetchResponse<{ accessToken?: string }>(
      '/auth/refresh',
      { method: 'POST', auth: false, noStore: true },
      null,
    );
    if (!data || typeof data.accessToken !== 'string') {
      setAccessToken(null);
      return null;
    }
    setAccessToken(data.accessToken);
    return data.accessToken;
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

export const apiRequest = async <T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> => {
  const method = (options.method || 'GET').toUpperCase();
  const firstToken = options.auth === true ? getAccessToken() : null;
  try {
    const result = await fetchResponse<T>(path, options, firstToken);
    return result.data;
  } catch (error) {
    const isUnauthorized = error instanceof Error && 'status' in error && (error as { status: number }).status === 401;
    if (!isUnauthorized || options.auth !== true || options.refreshOnUnauthorized === false) throw error;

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
