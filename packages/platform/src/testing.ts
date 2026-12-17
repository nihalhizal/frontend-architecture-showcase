import type { AuthTokens } from '@procura/contracts';
import { AUTH_STORAGE_KEY } from './auth.ts';
import type { KeyValueStorage } from './storage.ts';

/** In-memory KeyValueStorage for tests and non-browser environments. */
export function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & {
  snapshot(): Record<string, string>;
} {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
    snapshot: () => Object.fromEntries(data),
  };
}

/**
 * Storage entries for a signed-in session, from tokens a (mock) server issued.
 * Pass them to createMemoryStorage so a test platform starts signed in; its
 * first request exchanges the refresh token for an access token.
 */
export function signedInStorage(tokens: AuthTokens): Record<string, string> {
  return {
    [AUTH_STORAGE_KEY]: JSON.stringify({
      refreshToken: tokens.refreshToken,
      refreshExpiresAt: tokens.refreshExpiresAt,
      timing: tokens.timing,
      userId: tokens.user.id,
    }),
  };
}
