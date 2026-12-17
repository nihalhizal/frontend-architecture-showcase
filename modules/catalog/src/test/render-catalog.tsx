import { DEMO_USERS, type FeatureFlagKey } from '@procura/contracts';
import { createPlatform, FLAGS_STORAGE_KEY, PlatformProvider } from '@procura/platform';
import { createMemoryStorage, signedInStorage } from '@procura/platform/testing';
import { ToastProvider } from '@procura/ui';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import CatalogModule from '../entry.tsx';
import { mockServer } from './setup.ts';

/** Renders the catalog the way the shell mounts it: under /catalog/* with real providers. */
export function renderCatalog(
  path = '/catalog',
  { flags = {} }: { flags?: Partial<Record<FeatureFlagKey, boolean>> } = {},
) {
  const platform = createPlatform({
    storage: createMemoryStorage({
      ...signedInStorage(mockServer.signIn(DEMO_USERS.requester.id)),
      [FLAGS_STORAGE_KEY]: JSON.stringify(flags),
    }),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      { path: '/catalog/*', element: <CatalogModule /> },
      { path: '*', element: <p>Outside the catalog</p> },
    ],
    { initialEntries: [path] },
  );
  const result = render(
    <PlatformProvider platform={platform}>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </QueryClientProvider>
    </PlatformProvider>,
  );
  return { ...result, router };
}

export const currentUrl = (router: { state: { location: { pathname: string; search: string } } }) =>
  router.state.location.pathname + router.state.location.search;
