import type { ModuleRegistry } from '@procura/platform';
import type { RouteObject } from 'react-router';
import { AppLayout } from '../layout/AppLayout.tsx';
import { ModuleGate } from '../modules/ModuleGate.tsx';
import { HomePage } from '../pages/HomePage.tsx';
import { NotFoundPage } from '../pages/NotFoundPage.tsx';
import { RootErrorPage } from '../pages/RootErrorPage.tsx';

/**
 * Route tree generated from the registry: one splat route per module, so each
 * module owns every URL under its basePath and defines its own sub-routes.
 */
export function createAppRoutes(registry: ModuleRegistry): RouteObject[] {
  return [
    {
      path: '/',
      Component: AppLayout,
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
