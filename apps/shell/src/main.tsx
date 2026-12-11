import '@procura/ui/styles.css';
import { createPlatform } from '@procura/platform';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from './app/AppProviders.tsx';
import { appRegistry } from './app/modules.ts';
import { createAppRoutes } from './app/routes.tsx';
import { createModuleLoader } from './modules/module-loader.ts';

const container = document.getElementById('root');
if (!container) {
  throw new Error('Root element #root was not found in index.html');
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
    <AppProviders platform={platform} shell={shell}>
      <RouterProvider router={router} />
    </AppProviders>
  </StrictMode>,
);
