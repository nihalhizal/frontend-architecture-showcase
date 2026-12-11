import type { FeatureModule } from '@procura/contracts';

/** Eager manifest: tiny, no UI code. The screens load on first visit. */
export const adminModule: FeatureModule = {
  id: 'admin',
  displayName: 'Administration',
  description:
    'Review what each role can do, switch feature flags, watch cross-module events and reset the demo.',
  basePath: '/admin',
  requiredPermissions: ['admin:access'],
  featureFlag: 'module.admin',
  navigation: [
    { label: 'Roles & permissions', path: '/admin', icon: 'admin' },
    { label: 'Feature flags', path: '/admin/flags', icon: 'flags', requires: ['flags:manage'] },
    { label: 'Event log', path: '/admin/events', icon: 'events' },
  ],
  load: () => import('./entry.tsx'),
};
