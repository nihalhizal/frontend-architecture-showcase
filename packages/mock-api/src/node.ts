import { setupServer } from 'msw/node';
import { createMockApi, type MockApiOptions } from './handlers.ts';

/** Mock API for Vitest: same handlers as the browser, no latency by default. */
export function createMockServer(options: MockApiOptions = {}) {
  const api = createMockApi({ latency: 0, ...options });
  return Object.assign(setupServer(...api.handlers), {
    /** Restores the seeded request data; call between tests that mutate it. */
    resetData: api.resetData,
  });
}
