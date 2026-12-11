import '@procura/ui/styles.css';
import { createPlatform } from '@procura/platform';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './app/AppProviders.tsx';
import { appRegistry } from './app/modules.ts';
import { createQueryClient } from './app/query-client.ts';
import { createAppRoutes } from './app/routes.tsx';
import { createModuleLoader } from './modules/module-loader.ts';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root was not found in index.html');
}

// The demo has no backend: the mock API must be intercepting before the first request.
// If service workers are unavailable the console still renders and shows API errors.
// Loaded as its own chunk so MSW and the synthetic data stay out of the shell bundle.
try {
  const { startMockApi } = await import('@procura/mock-api/browser');
  await startMockApi();
} catch (error) {
  console.error('[procura] mock API could not start; data requests will fail', error);
}

const platform = createPlatform({
  onEventHandlerError: (error, type) => {
    console.error(`[procura] handler for "${type}" failed`, error);
  },
});
const shell = { registry: appRegistry, loader: createModuleLoader() };
const router = createBrowserRouter(createAppRoutes(appRegistry));

createRoot(container).render(
  <StrictMode>
    <AppProviders platform={platform} shell={shell} queryClient={createQueryClient()}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
