import { DEMO_USERS } from '@procura/contracts';
import {
  AUTH_API,
  AUTH_ERROR_CODES,
  CATALOG_API,
  DEMO_TIMINGS,
  TokenResponseSchema,
} from '@procura/contracts/api';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAuthStore } from './auth.ts';
import { createMockServer } from './node.ts';

let now = Date.parse('2026-12-17T09:00:00Z');
const server = createMockServer({ now: () => now });
const base = 'http://procura.test';

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' });
});
afterAll(() => {
  server.close();
});

const post = (path: string, body: unknown) =>
  fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

const login = async (timing: 'standard' | 'fast' = 'fast') =>
  TokenResponseSchema.parse(
    await (await post(AUTH_API.login, { userId: DEMO_USERS.approver.id, timing })).json(),
  );

const overview = (accessToken: string) =>
  fetch(`${base}${CATALOG_API.overview}`, { headers: { Authorization: `Bearer ${accessToken}` } });

describe('mock auth API', () => {
  it('signs in a demo user with lifetimes from the chosen timing', async () => {
    const tokens = await login('fast');
    expect(tokens.user).toEqual(DEMO_USERS.approver);
    expect(tokens.accessExpiresAt - now).toBe(DEMO_TIMINGS.fast.accessTtlMs);
    expect(tokens.refreshExpiresAt - now).toBe(DEMO_TIMINGS.fast.refreshTtlMs);
    expect(tokens.accessToken).not.toBe(tokens.refreshToken);
  });

  it('rejects unknown users', async () => {
    expect((await post(AUTH_API.login, { userId: 'usr-nobody' })).status).toBe(401);
  });

  it('rejects an access token once it has expired', async () => {
    const tokens = await login();
    expect((await overview(tokens.accessToken)).status).toBe(200);
    now += DEMO_TIMINGS.fast.accessTtlMs;
    const expired = await overview(tokens.accessToken);
    expect(expired.status).toBe(401);
    expect(await expired.json()).toMatchObject({ error: { code: AUTH_ERROR_CODES.tokenExpired } });
  });

  it('rotates refresh tokens: each works exactly once', async () => {
    const first = await login();
    const second = TokenResponseSchema.parse(
      await (await post(AUTH_API.refresh, { refreshToken: first.refreshToken })).json(),
    );
    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect((await overview(second.accessToken)).status).toBe(200);

    const reused = await post(AUTH_API.refresh, { refreshToken: first.refreshToken });
    expect(reused.status).toBe(401);
    expect(await reused.json()).toMatchObject({
      error: { code: AUTH_ERROR_CODES.sessionExpired },
    });
  });

  it('ends the session when the refresh token expires', async () => {
    const tokens = await login();
    now += DEMO_TIMINGS.fast.refreshTtlMs;
    expect((await post(AUTH_API.refresh, { refreshToken: tokens.refreshToken })).status).toBe(401);
  });

  it('forgets the refresh token on sign out', async () => {
    const tokens = await login();
    expect((await post(AUTH_API.logout, { refreshToken: tokens.refreshToken })).status).toBe(200);
    expect((await post(AUTH_API.refresh, { refreshToken: tokens.refreshToken })).status).toBe(401);
  });
});

describe('auth store persistence', () => {
  it('keeps refresh sessions across a restart, but not access tokens', () => {
    let saved: string | null = null;
    const persistence = { load: () => saved, save: (value: string) => void (saved = value) };
    const first = createAuthStore({ now: () => now, persistence });
    const tokens = first.login(DEMO_USERS.admin.id, 'standard');
    if (!tokens) throw new Error('login failed');

    const restarted = createAuthStore({ now: () => now, persistence });
    const request = new Request('http://x', {
      headers: { Authorization: `Bearer ${tokens.accessToken}` },
    });
    expect(restarted.authenticate(request).ok).toBe(false);
    expect(restarted.refresh(tokens.refreshToken)?.user).toEqual(DEMO_USERS.admin);
  });
});
