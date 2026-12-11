import type { FeatureModule } from '@procura/contracts';
import { requestsBackground } from './background.ts';

/** Eager manifest: tiny, no UI code. The screens load on first visit. */
export const requestsModule: FeatureModule = {
  id: 'requests',
  displayName: 'Requests',
  description:
    'Draft, submit and track purchase requests, and approve them if you are an approver.',
  basePath: '/requests',
  requiredPermissions: ['requests:read'],
  featureFlag: 'module.requests',
  navigation: [
    { label: 'My requests', path: '/requests', icon: 'requests', requires: ['requests:create'] },
    {
      label: 'Approvals',
      path: '/requests/approvals',
      icon: 'approvals',
      requires: ['requests:approve'],
    },
  ],
  load: () => import('./entry.tsx'),
  background: requestsBackground,
};
