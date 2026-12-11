import type { FeatureModule } from '@procura/contracts';

/** Eager manifest: tiny, no UI code. The screens load on first visit. */
export const adminModule: FeatureModule = {
  id: 'admin',
  displayName: 'Administration',
  description: 'Review what each role can do and switch feature flags for this browser.',
  basePath: '/admin',
  requiredPermissions: ['admin:access'],
  featureFlag: 'module.admin',
  navigation: [
    { label: 'Roles & permissions', path: '/admin', icon: 'admin' },
    { label: 'Feature flags', path: '/admin/flags', icon: 'flags', requires: ['flags:manage'] },
  ],
  load: () => import('./entry.tsx'),
};
