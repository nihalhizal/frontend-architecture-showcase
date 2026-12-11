import type { FeatureModule } from '@procura/contracts';

/** Eager manifest: tiny, no UI code. The screens load on first visit. */
export const catalogModule: FeatureModule = {
  id: 'catalog',
  displayName: 'Catalog',
  description: 'Browse supplier items, prices and stock, and add them to a draft request.',
  basePath: '/catalog',
  requiredPermissions: ['catalog:read'],
  featureFlag: 'module.catalog',
  navigation: [{ label: 'Product catalog', path: '/catalog', icon: 'catalog' }],
  load: () => import('./entry.tsx'),
};
