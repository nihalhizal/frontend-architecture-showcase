import { setupServer } from 'msw/node';
import { createHandlers, type MockApiOptions } from './handlers.ts';

/** Mock API for Vitest: same handlers as the browser, no latency by default. */
export function createMockServer(options: MockApiOptions = {}) {
  return setupServer(...createHandlers({ latency: 0, ...options }));
}
