import { setupWorker } from 'msw/browser';
import { createHandlers, type MockApiOptions } from './handlers.ts';

/**
 * Starts the mock API in the browser. The demo has no backend, so this runs
 * in production builds too; the worker script is committed to the shell's
 * public folder (`npx msw init`).
 */
export async function startMockApi(options?: MockApiOptions): Promise<void> {
  const worker = setupWorker(...createHandlers(options));
  await worker.start({
    quiet: true,
    onUnhandledFrame: 'bypass',
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}
