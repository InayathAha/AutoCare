import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiErrorResponse, buildQuery, configureApi, request } from './client';

afterEach(() => {
  vi.unstubAllGlobals();
  configureApi({ baseUrl: 'http://localhost:8080/api/v1' });
});

describe('request timeout', () => {
  it('reports a server that never answers as a network error (status 0)', async () => {
    // A fetch that only finishes when aborted, like an unreachable host on the Wi-Fi.
    vi.stubGlobal('fetch', (_url: string, init: RequestInit) =>
      new Promise((_resolve, reject) => {
        init.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      }),
    );
    configureApi({ baseUrl: 'http://backend.test/api/v1', timeoutMs: 20 });

    const error = await request('/tasks').catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiErrorResponse);
    expect((error as ApiErrorResponse).error.status).toBe(0);
    expect((error as ApiErrorResponse).error.message).toContain('no response within 20 ms');
  });
});

describe('buildQuery', () => {
  it('skips empty values and encodes the rest', () => {
    expect(buildQuery({ status: 'PENDING', mechanicId: undefined, q: 'a b&c' })).toBe('?status=PENDING&q=a%20b%26c');
    expect(buildQuery({ status: undefined })).toBe('');
  });
});
