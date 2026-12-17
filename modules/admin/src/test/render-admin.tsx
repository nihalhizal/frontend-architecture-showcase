import { DEMO_USERS, type Role } from '@procura/contracts';
import { createPlatform, PlatformProvider } from '@procura/platform';
import { createMemoryStorage, signedInStorage } from '@procura/platform/testing';
import { ToastProvider } from '@procura/ui';
import { render } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import AdminModule from '../entry.tsx';
import { mockServer } from './setup.ts';

export function renderAdmin(path = '/admin', { role = 'admin' }: { role?: Role } = {}) {
  const platform = createPlatform({
    storage: createMemoryStorage(signedInStorage(mockServer.signIn(DEMO_USERS[role].id))),
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const router = createMemoryRouter(
    [
      { path: '/admin/*', element: <AdminModule /> },
      { path: '*', element: <p>Outside admin</p> },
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
  return { ...result, platform, queryClient };
}
