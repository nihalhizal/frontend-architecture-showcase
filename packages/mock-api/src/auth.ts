import { DEMO_USERS, type DemoUser, type Permission, ROLE_PERMISSIONS } from '@procura/contracts';
import {
  AUTH_API,
  AUTH_ERROR_CODES,
  type ApiError,
  DEMO_TIMINGS,
  type DemoTimingId,
  DemoTimingIdSchema,
  LoginBodySchema,
  RefreshBodySchema,
  type TokenResponse,
} from '@procura/contracts/api';
import { http, HttpResponse } from 'msw/http';
import type { Persistence } from './requests-db.ts';

/*
 * Mock token service. Tokens are random opaque strings kept in maps; this is
 * a stand-in for a server so the client's token handling can be exercised,
 * not an authentication mechanism.
 */

interface RefreshSession {
  readonly userId: string;
  readonly timing: DemoTimingId;
  readonly expiresAt: number;
}

interface AccessGrant {
  readonly userId: string;
  readonly expiresAt: number;
}

export type Caller = DemoUser & { can: (permission: Permission) => boolean };

export type Authentication =
  { ok: true; caller: Caller } | { ok: false; status: 401; code: string; message: string };

export interface AuthStore {
  login(userId: string, timing: DemoTimingId): TokenResponse | null;
  /** Rotates the refresh token; null when it is unknown, used or expired. */
  refresh(refreshToken: string): TokenResponse | null;
  logout(refreshToken: string): void;
  authenticate(request: Request): Authentication;
  /** Counts refresh calls, so tests can prove concurrent 401s share one refresh. */
  readonly stats: { refreshCalls: number };
}

const usersById = new Map(Object.values(DEMO_USERS).map((user) => [user.id, user]));

function newToken(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`;
}

function isSessionRecord(value: unknown): value is [string, RefreshSession] {
  if (!Array.isArray(value) || value.length !== 2 || typeof value[0] !== 'string') return false;
  const session = value[1] as Partial<RefreshSession> | null;
  return (
    typeof session === 'object' &&
    session !== null &&
    typeof session.userId === 'string' &&
    typeof session.expiresAt === 'number' &&
    DemoTimingIdSchema.safeParse(session.timing).success
  );
}

export interface AuthStoreOptions {
  now?: () => number;
  /** Keeps refresh sessions across reloads (the access tokens live in memory only). */
  persistence?: Persistence;
}

export function createAuthStore({ now = Date.now, persistence }: AuthStoreOptions = {}): AuthStore {
  const sessions = new Map<string, RefreshSession>();
  const grants = new Map<string, AccessGrant>();
  const stats = { refreshCalls: 0 };

  try {
    const raw = persistence?.load();
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      for (const record of parsed) if (isSessionRecord(record)) sessions.set(...record);
    }
  } catch {
    // Unreadable state: start without sessions.
  }

  const save = () => {
    const time = now();
    for (const [token, session] of sessions) if (session.expiresAt <= time) sessions.delete(token);
    persistence?.save(JSON.stringify([...sessions]));
  };

  const issue = (user: DemoUser, timing: DemoTimingId): TokenResponse => {
    const { accessTtlMs, refreshTtlMs } = DEMO_TIMINGS[timing];
    const time = now();
    const accessToken = newToken('at');
    const refreshToken = newToken('rt');
    const response: TokenResponse = {
      accessToken,
      accessExpiresAt: time + accessTtlMs,
      refreshToken,
      refreshExpiresAt: time + refreshTtlMs,
      timing,
      user: { id: user.id, name: user.name, role: user.role },
    };
    grants.set(accessToken, { userId: user.id, expiresAt: response.accessExpiresAt });
    sessions.set(refreshToken, {
      userId: user.id,
      timing,
      expiresAt: response.refreshExpiresAt,
    });
    save();
    return response;
  };

  return {
    stats,
    login(userId, timing) {
      const user = usersById.get(userId);
      return user ? issue(user, timing) : null;
    },
    refresh(refreshToken) {
      stats.refreshCalls += 1;
      const session = sessions.get(refreshToken);
      // Rotation: a refresh token works once, whether or not it has expired.
      sessions.delete(refreshToken);
      const user = session && usersById.get(session.userId);
      if (!session || !user || session.expiresAt <= now()) {
        save();
        return null;
      }
      return issue(user, session.timing);
    },
    logout(refreshToken) {
      sessions.delete(refreshToken);
      save();
    },
    authenticate(request) {
      const header = request.headers.get('Authorization') ?? '';
      const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : '';
      const grant = token ? grants.get(token) : undefined;
      const user = grant && usersById.get(grant.userId);
      if (!grant || !user || grant.expiresAt <= now()) {
        if (grant) grants.delete(token);
        return {
          ok: false,
          status: 401,
          code: AUTH_ERROR_CODES.tokenExpired,
          message: token ? 'Your session token has expired.' : 'Sign in to continue.',
        };
      }
      const permissions = new Set(ROLE_PERMISSIONS[user.role]);
      return { ok: true, caller: { ...user, can: (permission) => permissions.has(permission) } };
    },
  };
}

const anyOrigin = (path: string) => `*${path}`;

function authError(status: number, code: string, message: string) {
  return HttpResponse.json<ApiError>({ error: { code, message } }, { status });
}

export function createAuthHandlers(store: AuthStore, wait: () => Promise<void>) {
  return [
    http.post(anyOrigin(AUTH_API.login), async ({ request }) => {
      await wait();
      const body = LoginBodySchema.safeParse(await request.json().catch(() => undefined));
      if (!body.success) return authError(422, 'validation_failed', 'Choose a demo user.');
      const tokens = store.login(body.data.userId, body.data.timing);
      return tokens
        ? HttpResponse.json(tokens)
        : authError(401, 'unknown_user', 'There is no demo user with that id.');
    }),
    http.post(anyOrigin(AUTH_API.refresh), async ({ request }) => {
      await wait();
      const body = RefreshBodySchema.safeParse(await request.json().catch(() => undefined));
      const tokens = body.success ? store.refresh(body.data.refreshToken) : null;
      return tokens
        ? HttpResponse.json(tokens)
        : authError(401, AUTH_ERROR_CODES.sessionExpired, 'Your session has ended. Sign in again.');
    }),
    http.post(anyOrigin(AUTH_API.logout), async ({ request }) => {
      await wait();
      const body = RefreshBodySchema.safeParse(await request.json().catch(() => undefined));
      if (body.success) store.logout(body.data.refreshToken);
      return HttpResponse.json({ signedOut: true as const });
    }),
  ];
}
