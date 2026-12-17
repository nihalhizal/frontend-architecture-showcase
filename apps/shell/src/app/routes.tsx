import type { ModuleRegistry } from '@procura/platform';
import type { RouteObject } from 'react-router';
import { LOGIN_PATH } from '../auth/landing.ts';
import { LoginPage } from '../auth/LoginPage.tsx';
import { RequireAuth } from '../auth/RequireAuth.tsx';
import { AppLayout } from '../layout/AppLayout.tsx';
import { ModuleGate } from '../modules/ModuleGate.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import { RootErrorPage } from '../pages/RootErrorPage.tsx';

/**
 * Route tree generated from the registry: one splat route per module, so each
 * module owns every URL under its basePath and defines its own sub-routes.
 * Everything except the sign-in page needs a signed-in user.
 */
export function createAppRoutes(registry: ModuleRegistry): RouteObject[] {
  return [
    { path: LOGIN_PATH, Component: LoginPage, ErrorBoundary: RootErrorPage },
    {
      path: '/',
      element: (
        <RequireAuth>
          <AppLayout />
        </RequireAuth>
      ),
      ErrorBoundary: RootErrorPage,
      children: [
        { index: true, Component: HomePage },
        ...registry.modules.map((module) => ({
          path: `${module.basePath.slice(1)}/*`,
          element: <ModuleGate moduleId={module.id} />,
        })),
        { path: '*', Component: NotFoundPage },
      ],
    },
  ];
}
