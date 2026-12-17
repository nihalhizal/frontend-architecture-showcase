import { type FeatureFlagKey, type Role, ROLE_PERMISSIONS } from '@procura/contracts';
import type { ModuleRegistry } from '@procura/platform';

/** Where each role starts after signing in: the screen it uses most. */
export const ROLE_LANDING: Readonly<Record<Role, string>> = {
  requester: '/catalog',
  approver: '/requests/approvals',
  admin: '/admin',
};

export const LOGIN_PATH = '/login';

/** The sign-in URL that brings the visitor back to `location` afterwards. */
export function loginPathFor(location: { pathname: string; search: string; hash: string }) {
  const here = `${location.pathname}${location.search}${location.hash}`;
  return here === '/' ? LOGIN_PATH : `${LOGIN_PATH}?returnTo=${encodeURIComponent(here)}`;
}

/**
 * Where to go after signing in. A returnTo only counts when it is a path in
 * this app (no other origin, no protocol-relative URL) that the signed-in
 * role can open with the current flags; otherwise the role's landing page.
 */
export function destinationAfterSignIn(
  returnTo: string | null,
  role: Role,
  registry: ModuleRegistry,
  isEnabled: (flag: FeatureFlagKey) => boolean,
): string {
  const landing = ROLE_LANDING[role];
  if (!returnTo?.startsWith('/') || returnTo.startsWith('//') || returnTo.startsWith('/\\')) {
    return landing;
  }
  const pathname = returnTo.split(/[?#]/, 1)[0] ?? '/';
  if (pathname === LOGIN_PATH) return landing;
  const module = registry.findByPath(pathname);
  if (!module) return returnTo; // Overview and not-found pages are open to everyone.
  const access = {
    can: (permission: (typeof ROLE_PERMISSIONS)[Role][number]) =>
      ROLE_PERMISSIONS[role].includes(permission),
    isEnabled,
  };
  return registry.availability(module, access).status === 'available' ? returnTo : landing;
}
