import { setupWorker } from 'msw/browser';
import { createMockApi, type MockApiOptions } from './handlers.ts';

export const MOCK_DB_STORAGE_KEY = 'procura.mock-db.v1';
/** The mock server's refresh sessions (the client keeps its own tokens separately). */
export const MOCK_AUTH_STORAGE_KEY = 'procura.mock-auth.v1';

function localStoragePersistence(key: string) {
  try {
    const storage = window.localStorage;
    return {
      load: () => storage.getItem(key),
      save: (value: string) => {
        try {
          storage.setItem(key, value);
        } catch {
          // Quota or privacy mode: keep working in memory.
        }
      },
    };
  } catch {
    return undefined;
  }
}

/**
 * Starts the mock API in the browser. The demo has no backend, so this runs
 * in production builds too; the worker script is committed to the shell's
 * public folder (`npx msw init`). Request data persists in localStorage.
 */
export async function startMockApi(options: MockApiOptions = {}): Promise<void> {
  const persistence = localStoragePersistence(MOCK_DB_STORAGE_KEY);
  const authPersistence = localStoragePersistence(MOCK_AUTH_STORAGE_KEY);
  const api = createMockApi({
    ...(persistence ? { persistence } : {}),
    ...(authPersistence ? { authPersistence } : {}),
    ...options,
  });
  const worker = setupWorker(...api.handlers);
  await worker.start({
    quiet: true,
    onUnhandledFrame: 'bypass',
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}
