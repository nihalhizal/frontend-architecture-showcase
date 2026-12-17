import { type AppEventMap, AUTH_API, type AuthTokens, DEMO_USERS } from '@procura/contracts';
import { describe, expect, it, vi } from 'vitest';
import { AUTH_STORAGE_KEY, createAuthService } from './auth.ts';
import { createEventBus, type EventBus } from './event-bus.ts';
import { createSessionService } from './session.ts';
import { createSafeStorage } from './storage.ts';
import { createMemoryStorage } from './testing.ts';

const NOW = Date.parse('2026-12-17T09:00:00Z');

/**
 * A tiny fake server: issues numbered token pairs, accepts only the latest
 * access token and rotates refresh tokens. Latency is controlled by the test.
 */
function fakeServer() {
  let generation = 0;
  let validAccess = '';
  let validRefresh = '';
  let refreshOpen = true;
  const calls = { refresh: 0, api: 0, login: 0 };
  let releaseRefresh: (() => void) | null = null;
  let holdRefresh = false;
  let apiGate: Promise<void> | null = null;

  const issue = (): AuthTokens => {
    generation += 1;
    validAccess = `at-${String(generation)}`;
    validRefresh = `rt-${String(generation)}`;
    return {
      accessToken: validAccess,
      accessExpiresAt: NOW + 30_000,
      refreshToken: validRefresh,
      refreshExpiresAt: NOW + 180_000,
      timing: 'fast',
      user: DEMO_USERS.approver,
    };
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });

  const fetch = vi.fn(async (input: string, init?: RequestInit) => {
    if (input === AUTH_API.login) {
      calls.login += 1;
      return json(issue());
    }
    if (input === AUTH_API.logout) return json({ signedOut: true });
    if (input === AUTH_API.refresh) {
      calls.refresh += 1;
      if (holdRefresh) {
        await new Promise<void>((resolve) => {
          releaseRefresh = resolve;
        });
      }
      const { refreshToken } = JSON.parse(init?.body as string) as { refreshToken: string };
      if (!refreshOpen || refreshToken !== validRefresh) {
        return json({ error: { code: 'session_expired', message: 'Sign in again.' } }, 401);
      }
      return json(issue());
    }
    calls.api += 1;
    if (apiGate) {
      const gate = apiGate;
      apiGate = null;
      await gate;
    }
    const header = new Headers(init?.headers).get('Authorization');
    return header === `Bearer ${validAccess}`
      ? json({ ok: true, token: validAccess })
      : json({ error: { code: 'token_expired', message: 'Expired.' } }, 401);
  });

  return {
    fetch,
    calls,
    /** Makes every access token issued so far invalid, as expiry would. */
    expireAccess: () => {
      validAccess = 'none';
    },
    closeRefresh: () => {
      refreshOpen = false;
    },
    holdRefresh: () => {
      holdRefresh = true;
    },
    /** The next API call waits until the returned function is called. */
    holdNextApi: () => {
      let release = () => undefined as void;
      apiGate = new Promise<void>((resolve) => {
        release = resolve;
      });
      return release;
    },
    releaseRefresh: () => {
      holdRefresh = false;
      releaseRefresh?.();
    },
  };
}

function setup(
  initial: Record<string, string> = {},
  listen: (events: EventBus<AppEventMap>) => void = () => undefined,
) {
  const server = fakeServer();
  const backing = createMemoryStorage(initial);
  const events = createEventBus<AppEventMap>();
  listen(events);
  const session = createSessionService({ events });
  const auth = createAuthService({
    storage: createSafeStorage(backing),
    session,
    events,
    fetch: server.fetch,
    now: () => NOW,
  });
  return { server, backing, events, session, auth };
}

describe('auth service', () => {
  it('signs in, sets the acting user and keeps only the refresh token in storage', async () => {
    const { auth, session, backing } = setup();
    await auth.signIn(DEMO_USERS.approver.id, 'fast');

    expect(auth.store.getState()).toEqual({ status: 'signed-in', timing: 'fast', endReason: null });
    expect(session.store.getState().user).toEqual(DEMO_USERS.approver);
    const stored = JSON.parse(backing.snapshot()[AUTH_STORAGE_KEY] ?? '{}') as object;
    expect(stored).toMatchObject({ refreshToken: 'rt-1', userId: DEMO_USERS.approver.id });
    expect(JSON.stringify(stored)).not.toContain('at-1');
  });

  it('sends the access token with each request', async () => {
    const { auth, server } = setup();
    await auth.signIn(DEMO_USERS.approver.id);
    const response = await auth.fetch('/api/thing');
    expect(await response.json()).toEqual({ ok: true, token: 'at-1' });
    expect(server.calls.refresh).toBe(0);
  });

  it('answers concurrent 401s with a single refresh, then retries each request once', async () => {
    const { auth, server } = setup();
    await auth.signIn(DEMO_USERS.approver.id);
    server.expireAccess();
    server.holdRefresh();

    const pending = Promise.all([auth.fetch('/api/a'), auth.fetch('/api/b'), auth.fetch('/api/c')]);
    await vi.waitFor(() => {
      expect(server.calls.refresh).toBe(1);
    });
    server.releaseRefresh();
    const responses = await pending;

    expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
    expect(server.calls.refresh).toBe(1);
    // 3 rejected attempts + 3 retries with the new token.
    expect(server.calls.api).toBe(6);
  });

  it('does not refresh again for a 401 that arrives after another refresh', async () => {
    const { auth, server } = setup();
    await auth.signIn(DEMO_USERS.approver.id);
    server.expireAccess();

    // B is sent with the old token but its 401 only arrives after A has refreshed.
    const releaseB = server.holdNextApi();
    const b = auth.fetch('/api/b');
    const a = await auth.fetch('/api/a');
    expect(a.status).toBe(200);
    expect(server.calls.refresh).toBe(1);

    releaseB();
    expect((await b).status).toBe(200);
    expect(server.calls.refresh).toBe(1);
  });

  it('ends the session and announces it when the refresh token is refused', async () => {
    const { auth, server, events, backing } = setup();
    const onExpired = vi.fn();
    events.on('session/expired', onExpired);
    await auth.signIn(DEMO_USERS.approver.id);
    server.expireAccess();
    server.closeRefresh();

    const [first, second] = await Promise.all([auth.fetch('/api/a'), auth.fetch('/api/b')]);

    expect([first.status, second.status]).toEqual([401, 401]);
    expect(server.calls.refresh).toBe(1);
    expect(auth.store.getState()).toMatchObject({ status: 'signed-out', endReason: 'expired' });
    expect(onExpired).toHaveBeenCalledExactlyOnceWith({ reason: 'expired' });
    expect(backing.snapshot()[AUTH_STORAGE_KEY]).toBeUndefined();
  });

  it('restores a stored session after a reload and fetches an access token on first use', async () => {
    const { auth: before, backing } = setup();
    await before.signIn(DEMO_USERS.approver.id);
    const onRoleChanged = vi.fn();
    const { auth, session, server } = setup(backing.snapshot(), (events) =>
      events.on('session/role-changed', onRoleChanged),
    );

    expect(auth.store.getState().status).toBe('signed-in');
    expect(session.store.getState().user.role).toBe('approver');
    expect(onRoleChanged).not.toHaveBeenCalled();
    // The new fake server never issued rt-1, so restoring hits a refused refresh.
    const response = await auth.fetch('/api/a');
    expect(response.status).toBe(401);
    expect(server.calls.refresh).toBe(1);
    expect(auth.store.getState().endReason).toBe('expired');
  });

  it('ignores a stored session whose refresh token has expired', () => {
    const stale = JSON.stringify({
      refreshToken: 'rt-9',
      refreshExpiresAt: NOW - 1,
      timing: 'fast',
      userId: DEMO_USERS.admin.id,
    });
    const { auth, backing } = setup({ [AUTH_STORAGE_KEY]: stale });
    expect(auth.store.getState().status).toBe('signed-out');
    expect(backing.snapshot()[AUTH_STORAGE_KEY]).toBeUndefined();
  });

  it('signs out without announcing an expiry', async () => {
    const { auth, events } = setup();
    const onExpired = vi.fn();
    events.on('session/expired', onExpired);
    await auth.signIn(DEMO_USERS.approver.id);
    await auth.signOut();
    expect(auth.store.getState()).toMatchObject({ status: 'signed-out', endReason: 'signed-out' });
    expect(onExpired).not.toHaveBeenCalled();
  });
});
