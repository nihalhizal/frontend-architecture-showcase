import { setupWorker } from 'msw/browser';
import { createMockApi, type MockApiOptions } from './handlers.ts';

export const MOCK_DB_STORAGE_KEY = 'procura.mock-db.v1';

function localStoragePersistence() {
  try {
    const storage = window.localStorage;
    return {
      load: () => storage.getItem(MOCK_DB_STORAGE_KEY),
      save: (value: string) => {
        try {
          storage.setItem(MOCK_DB_STORAGE_KEY, value);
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
  const persistence = localStoragePersistence();
  const api = createMockApi({ ...(persistence ? { persistence } : {}), ...options });
  const worker = setupWorker(...api.handlers);
  await worker.start({
    quiet: true,
    onUnhandledFrame: 'bypass',
    serviceWorker: { url: `${import.meta.env.BASE_URL}mockServiceWorker.js` },
  });
}
