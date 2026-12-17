import type { DemoTimingId } from '@procura/contracts';
import { setupServer } from 'msw/node';
import { createMockApi, type MockApiOptions } from './handlers.ts';

/** Mock API for Vitest: same handlers as the browser, no latency by default. */
export function createMockServer(options: MockApiOptions = {}) {
  const api = createMockApi({ latency: 0, ...options });
  return Object.assign(setupServer(...api.handlers), {
    /** Restores the seeded request data; call between tests that mutate it. */
    resetData: api.resetData,
    /** The mock token service, e.g. to sign in test users or count refresh calls. */
    auth: api.auth,
    /** Signs a demo user in on the server side, e.g. to start a test already signed in. */
    signIn(userId: string, timing: DemoTimingId = 'standard') {
      const tokens = api.auth.login(userId, timing);
      if (!tokens) throw new Error(`Unknown demo user "${userId}".`);
      return tokens;
    },
    /** An Authorization header for a demo user, for tests that call the API directly. */
    authHeaders(userId: string): Record<string, string> {
      const tokens = api.auth.login(userId, 'standard');
      if (!tokens) throw new Error(`Unknown demo user "${userId}".`);
      return { Authorization: `Bearer ${tokens.accessToken}` };
    },
  });
}
