import { ApiErrorResponse, authApi } from '../api';
import type { IAuthUser } from '../types';

/** True when the backend could not be reached at all (network error, status 0). */
export function isUnreachable(error: unknown): boolean {
  return error instanceof ApiErrorResponse && error.error.status === 0;
}

/** True when the request failed because nobody is signed in. */
export function isUnauthenticated(error: unknown): boolean {
  return error instanceof ApiErrorResponse && error.error.status === 401;
}

/** Turns any thrown value into a message suitable for showing to the user. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiErrorResponse) return error.error.message || error.message;
  return error instanceof Error ? error.message : String(error);
}

/**
 * Fetches a CSRF token, retrying while the backend is still starting up
 * (the desktop app launches it itself, which takes a few seconds).
 */
export async function waitForBackend(options: { timeoutMs?: number; intervalMs?: number; isActive?: () => boolean } = {}): Promise<void> {
  const { timeoutMs = 0, intervalMs = 1500, isActive = () => true } = options;
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      await authApi.csrf();
      return;
    } catch (error) {
      if (!isActive() || !isUnreachable(error) || Date.now() > deadline) throw error;
      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
}

/** Returns the signed-in employee, or null if there is no session. Other errors are rethrown. */
export async function restoreSession(): Promise<IAuthUser | null> {
  try {
    return await authApi.current();
  } catch (error) {
    if (isUnauthenticated(error)) return null;
    throw error;
  }
}

/** Signs in with a fresh CSRF token. Throws ApiErrorResponse (401) on bad credentials. */
export async function signIn(email: string, password: string): Promise<IAuthUser> {
  await authApi.csrf();
  return authApi.login(email, password);
}
