import {
  type AppEventMap,
  AUTH_API,
  type AuthTokens,
  DEMO_USERS,
  type DemoTimingId,
  type DemoUser,
  isDemoTimingId,
  isRole,
} from '@procura/contracts';
import type { EventBus } from './event-bus.ts';
import type { SessionService } from './session.ts';
import type { SafeStorage } from './storage.ts';
import { createStore, type Store } from './store.ts';

/*
 * Client side of the mock authentication. The access token lives in memory;
 * the refresh token is kept in localStorage so the demo survives a reload.
 * A production app would keep the refresh token in an httpOnly cookie the
 * script cannot read; see docs/adr/0006-mock-auth-and-sessions.md.
 */

export type SessionEndReason = 'expired' | 'idle' | 'signed-out';

export interface AuthState {
  readonly status: 'signed-in' | 'signed-out';
  readonly timing: DemoTimingId;
  /** Why the last session ended, shown on the sign-in page. */
  readonly endReason: SessionEndReason | null;
}

export interface AuthService {
  readonly store: Store<AuthState>;
  signIn(userId: string, timing?: DemoTimingId): Promise<DemoUser>;
  signOut(reason?: SessionEndReason): Promise<void>;
  /**
   * Gets a new token pair. Concurrent callers share one request
   * (single flight). Resolves false, and ends the session, when the server
   * refuses the refresh token.
   */
  refresh(): Promise<boolean>;
  /** fetch with the access token; on 401 it refreshes once and retries once. */
  fetch(input: string, init?: RequestInit): Promise<Response>;
}

export const AUTH_STORAGE_KEY = 'procura.auth.v1';

interface PersistedAuth {
  refreshToken: string;
  refreshExpiresAt: number;
  timing: DemoTimingId;
  userId: string;
}

function isPersistedAuth(value: unknown): value is PersistedAuth {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Partial<PersistedAuth>;
  return (
    typeof record.refreshToken === 'string' &&
    typeof record.refreshExpiresAt === 'number' &&
    typeof record.userId === 'string' &&
    isDemoTimingId(record.timing)
  );
}

/** Hand-written check, so the shell's first load does not need zod. */
function isAuthTokens(value: unknown): value is AuthTokens {
  if (typeof value !== 'object' || value === null) return false;
  const tokens = value as Partial<AuthTokens>;
  const user = tokens.user as Partial<AuthTokens['user']> | undefined;
  return (
    typeof tokens.accessToken === 'string' &&
    typeof tokens.refreshToken === 'string' &&
    typeof tokens.accessExpiresAt === 'number' &&
    typeof tokens.refreshExpiresAt === 'number' &&
    isDemoTimingId(tokens.timing) &&
    typeof user?.id === 'string' &&
    typeof user.name === 'string' &&
    isRole(user.role)
  );
}

const readTokens = async (response: Response): Promise<AuthTokens | null> => {
  const body: unknown = await response.json().catch(() => undefined);
  return response.ok && isAuthTokens(body) ? body : null;
};

const userById = (id: string) => Object.values(DEMO_USERS).find((user) => user.id === id);

export interface AuthServiceOptions {
  storage: SafeStorage;
  session: SessionService;
  events: EventBus<AppEventMap>;
  /** The network. Defaults to the global fetch, looked up at call time. */
  fetch?: (input: string, init?: RequestInit) => Promise<Response>;
  now?: () => number;
}

export function createAuthService({
  storage,
  session,
  events,
  fetch: send = (input, init) => fetch(input, init),
  now = Date.now,
}: AuthServiceOptions): AuthService {
  const persisted = storage.read(AUTH_STORAGE_KEY, isPersistedAuth);
  const restorable =
    persisted && persisted.refreshExpiresAt > now() ? userById(persisted.userId) : undefined;

  let accessToken: string | null = null;
  let refreshToken: string | null = restorable && persisted ? persisted.refreshToken : null;
  let inflight: Promise<boolean> | null = null;

  // Restoring at startup is not a change anyone needs to react to.
  if (restorable) session.switchRole(restorable.role, { announce: false });
  if (persisted && !restorable) storage.remove(AUTH_STORAGE_KEY);

  const store = createStore<AuthState>({
    status: restorable ? 'signed-in' : 'signed-out',
    timing: persisted?.timing ?? 'standard',
    endReason: null,
  });

  const apply = (tokens: AuthTokens) => {
    accessToken = tokens.accessToken;
    refreshToken = tokens.refreshToken;
    storage.write(AUTH_STORAGE_KEY, {
      refreshToken: tokens.refreshToken,
      refreshExpiresAt: tokens.refreshExpiresAt,
      timing: tokens.timing,
      userId: tokens.user.id,
    } satisfies PersistedAuth);
    session.switchRole(tokens.user.role);
    store.setState({ status: 'signed-in', timing: tokens.timing, endReason: null });
  };

  const end = (reason: SessionEndReason) => {
    const wasSignedIn = store.getState().status === 'signed-in';
    accessToken = null;
    refreshToken = null;
    storage.remove(AUTH_STORAGE_KEY);
    store.setState((state) => ({ ...state, status: 'signed-out', endReason: reason }));
    if (wasSignedIn && reason !== 'signed-out') events.emit('session/expired', { reason });
  };

  const postJson = (url: string, body: unknown) =>
    send(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

  const doRefresh = async (): Promise<boolean> => {
    const token = refreshToken;
    if (!token) {
      end('expired');
      return false;
    }
    let response: Response;
    try {
      response = await postJson(AUTH_API.refresh, { refreshToken: token });
    } catch {
      // Network failure: keep the session, the caller sees the original error.
      return false;
    }
    const tokens = await readTokens(response);
    if (tokens) {
      apply(tokens);
      return true;
    }
    // A refresh token that was rotated while this request was in flight is not an expiry.
    if (refreshToken !== token) return accessToken !== null;
    end('expired');
    return false;
  };

  const refresh = () => {
    inflight ??= doRefresh().finally(() => {
      inflight = null;
    });
    return inflight;
  };

  const withToken = (init: RequestInit | undefined, token: string): RequestInit => {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${token}`);
    return { ...init, headers };
  };

  return {
    store,
    refresh,
    async signIn(userId, timing = store.getState().timing) {
      const tokens = await readTokens(await postJson(AUTH_API.login, { userId, timing }));
      if (!tokens) throw new Error('Signing in failed. Try again.');
      apply(tokens);
      return tokens.user;
    },
    async signOut(reason = 'signed-out') {
      const token = refreshToken;
      end(reason);
      if (token) await postJson(AUTH_API.logout, { refreshToken: token }).catch(() => undefined);
    },
    async fetch(input, init) {
      if (!accessToken && !(await refresh())) {
        return new Response(
          JSON.stringify({ error: { code: 'session_expired', message: 'Sign in to continue.' } }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
      }
      const used = accessToken!;
      const response = await send(input, withToken(init, used));
      if (response.status !== 401) return response;
      // Another request may already have refreshed while this one was in flight.
      const renewed = accessToken !== null && accessToken !== used;
      if (!renewed && !(await refresh())) return response;
      return send(input, withToken(init, accessToken!));
    },
  };
}
