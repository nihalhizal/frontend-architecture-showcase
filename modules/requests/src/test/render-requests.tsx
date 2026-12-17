import { type AppEventMap, DEMO_USERS, type Role } from '@procura/contracts';
import { createPlatform, PlatformProvider } from '@procura/platform';
import { createMemoryStorage, signedInStorage } from '@procura/platform/testing';
import { ToastProvider } from '@procura/ui';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import RequestsModule from '../entry.tsx';
import { mockServer } from './setup.ts';

/** Renders the requests module as the shell mounts it, as one demo persona. */
export function renderRequests(path = '/requests', { role = 'requester' }: { role?: Role } = {}) {
  const platform = createPlatform({
    storage: createMemoryStorage(signedInStorage(mockServer.signIn(DEMO_USERS[role].id))),
  });
  const submitted: AppEventMap['requests/submitted'][] = [];
  platform.events.on('requests/submitted', (event) => submitted.push(event));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      { path: '/requests/*', element: <RequestsModule /> },
      { path: '*', element: <p>Outside requests</p> },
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
  const url = () => router.state.location.pathname + router.state.location.search;
  return { ...result, router, platform, submitted, url };
}
