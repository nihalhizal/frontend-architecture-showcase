/**
 * Authorization vocabulary shared by every part of the app.
 *
 * Permissions are the unit of access control; roles are only named bundles of
 * permissions. UI code must check permissions, never role names, so that the
 * role model can change without touching feature modules.
 */
export const PERMISSIONS = [
  'catalog:read',
  'requests:read',
  'requests:create',
  'requests:approve',
  'admin:access',
  'flags:manage',
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLES = ['requester', 'approver', 'admin'] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Readonly<Record<Role, string>> = {
  requester: 'Requester',
  approver: 'Approver',
  admin: 'Administrator',
};

export const ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  requester: ['catalog:read', 'requests:read', 'requests:create'],
  approver: ['catalog:read', 'requests:read', 'requests:approve'],
  admin: PERMISSIONS,
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function isPermission(value: unknown): value is Permission {
  return typeof value === 'string' && (PERMISSIONS as readonly string[]).includes(value);
}
