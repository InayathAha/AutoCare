import type { IApiError } from '../types';

/**
 * Platform-neutral HTTP client shared by the desktop (Tauri/web) and mobile (Expo) apps.
 * It has no Vite, DOM or React Native imports. Each app tells it where the backend
 * lives by calling {@link configureApi} once at startup.
 */
let rawBaseUrl = 'http://localhost:8080/api/v1';
let csrfToken = '';
let timeoutMs = 0;

export interface ApiConfig {
  /** Full base URL including `/api/v1`, or a relative path such as `/api/v1` on the web. */
  baseUrl: string;
  /**
   * Give up on a request that gets no response within this many milliseconds and report it
   * as a network error (status 0). 0 = no limit. The mobile app uses this so an unreachable
   * server is detected quickly and the app switches to offline mode.
   */
  timeoutMs?: number;
}

export function configureApi(config: ApiConfig): void {
  rawBaseUrl = config.baseUrl.replace(/\/+$/, '');
  timeoutMs = config.timeoutMs ?? 0;
}

export function getApiBaseUrl(): string {
  return rawBaseUrl;
}

export function setCsrfToken(token: string): void {
  csrfToken = token;
}

/**
 * Builds `?a=1&b=2` from the defined, non-empty values. Used instead of
 * URLSearchParams.set(), which React Native's built-in polyfill may not implement.
 */
export function buildQuery(params: Record<string, string | undefined | null>): string {
  const parts = Object.entries(params)
    .filter(([, value]) => value != null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(value as string)}`);
  return parts.length ? `?${parts.join('&')}` : '';
}

export function joinUrl(base: string, endpoint: string): string {
  const cleanBase = base.replace(/\/+$/, '');
  const cleanEndpoint = endpoint.replace(/^\/+/, '');
  return `${cleanBase}/${cleanEndpoint}`;
}

export class ApiErrorResponse extends Error {
  error: IApiError;

  constructor(error: IApiError) {
    super(error.message || 'API request failed');
    this.name = 'ApiErrorResponse';
    this.error = error;
  }
}

export async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = joinUrl(rawBaseUrl, endpoint);

  const headers = new Headers(options.headers || {});
  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && csrfToken) {
    headers.set('X-XSRF-TOKEN', csrfToken);
  }
  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  const controller = timeoutMs > 0 && !options.signal ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    response = await fetch(url, {
      ...options,
      credentials: 'include',
      headers,
      signal: controller?.signal ?? options.signal,
    });
  } catch (err: unknown) {
    const errorMsg = controller?.signal.aborted
      ? `no response within ${timeoutMs} ms`
      : err instanceof Error ? err.message : String(err);
    const apiError: IApiError = {
      timestamp: new Date().toISOString(),
      status: 0,
      error: 'Network Error',
      code: 'INTERNAL_ERROR',
      message: `Failed to connect to ${url}: ${errorMsg}`,
      path: endpoint,
    };
    throw new ApiErrorResponse(apiError);
  } finally {
    if (timer) clearTimeout(timer);
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');

  if (!response.ok) {
    let apiError: IApiError;
    if (isJson) {
      try {
        apiError = (await response.json()) as IApiError;
      } catch {
        apiError = {
          timestamp: new Date().toISOString(),
          status: response.status,
          error: response.statusText || 'Error',
          code: 'INTERNAL_ERROR',
          message: `HTTP error ${response.status} from ${url} (failed to parse JSON)`,
          path: endpoint,
        };
      }
    } else {
      apiError = {
        timestamp: new Date().toISOString(),
        status: response.status,
        error: response.statusText || 'HTTP Error',
        code: response.status === 404 ? 'NOT_FOUND' : 'INTERNAL_ERROR',
        message: `HTTP error ${response.status} from ${url} (non-JSON response)`,
        path: endpoint,
      };
    }
    throw new ApiErrorResponse(apiError);
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return {} as T;
  }

  if (contentType.includes('text/plain')) {
    const text = await response.text();
    return text as unknown as T;
  }

  if (!isJson) {
    const apiError: IApiError = {
      timestamp: new Date().toISOString(),
      status: response.status,
      error: 'Invalid Content-Type',
      code: 'INTERNAL_ERROR',
      message: `HTTP error ${response.status} from ${url} (expected JSON, received '${contentType || 'unknown'}')`,
      path: endpoint,
    };
    throw new ApiErrorResponse(apiError);
  }

  try {
    return (await response.json()) as T;
  } catch {
    const apiError: IApiError = {
      timestamp: new Date().toISOString(),
      status: response.status,
      error: 'JSON Parse Error',
      code: 'INTERNAL_ERROR',
      message: `HTTP error ${response.status} from ${url} (malformed JSON response)`,
      path: endpoint,
    };
    throw new ApiErrorResponse(apiError);
  }
}
