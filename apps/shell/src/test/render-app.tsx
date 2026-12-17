import {
  DEMO_USERS,
  type DemoTimingId,
  type FeatureModule,
  type FeatureFlagKey,
  type Role,
} from '@procura/contracts';
import { createModuleRegistry, createPlatform, FLAGS_STORAGE_KEY } from '@procura/platform';
import { createMemoryStorage, signedInStorage } from '@procura/platform/testing';
import { act, render, type RenderResult } from '@testing-library/react';
import { QueryClient } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { AppProviders } from '../app/AppProviders.tsx';
import { appRegistry } from '../app/modules.ts';
import { createAppRoutes } from '../app/routes.tsx';
import { createModuleLoader } from '../modules/module-loader.ts';
import { mockServer } from './setup.ts';

export interface RenderAppOptions {
  path?: string;
  /** The demo user who is signed in at the start; null starts signed out. Default: requester. */
  role?: Role | null;
  timing?: DemoTimingId;
  /** Extra localStorage entries at startup, e.g. a session prepared by the test. */
  storage?: Record<string, string>;
  flags?: Partial<Record<FeatureFlagKey, boolean>>;
  /** Replace the real modules, e.g. with fixtures that fail to load. */
  modules?: readonly FeatureModule[];
}

/**
 * Renders the real shell (routes, providers, layout) in memory at a given URL.
 * Async because modules suspend while loading: React only replays suspended
 * renders queued inside an awaited `act`.
 */
export async function renderApp({
  path = '/',
  role = 'requester',
  timing = 'standard',
  storage: initialStorage = {},
  flags,
  modules,
}: RenderAppOptions = {}) {
  const storage = createMemoryStorage({
    ...initialStorage,
    ...(role ? signedInStorage(mockServer.signIn(DEMO_USERS[role].id, timing)) : {}),
    ...(flags ? { [FLAGS_STORAGE_KEY]: JSON.stringify(flags) } : {}),
  });
  const platform = createPlatform({ storage });
  const registry = modules ? createModuleRegistry(modules) : appRegistry;
  const router = createMemoryRouter(createAppRoutes(registry), { initialEntries: [path] });

  let view!: RenderResult;
  await act(async () => {
    view = render(
      <AppProviders
        platform={platform}
        shell={{ registry, loader: createModuleLoader() }}
        queryClient={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <RouterProvider router={router} />
      </AppProviders>,
    );
    await Promise.resolve();
  });
  return { ...view, platform, router };
}

/**
 * Runs a user interaction inside an awaited `act`. Needed when the
 * interaction starts loading a module: user-event wraps events in a
 * synchronous act, where React never replays the suspended render.
 */
export async function interact(action: () => Promise<unknown>): Promise<void> {
  await act(async () => {
    await action();
  });
}
