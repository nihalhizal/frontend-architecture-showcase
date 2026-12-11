import type { Role } from './permissions.ts';

export interface DemoUser {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
}

/**
 * Synthetic demo personas, one per role. No real people or accounts.
 * Shared by the client session and the mock API, which plays the server.
 */
export const DEMO_USERS: Readonly<Record<Role, DemoUser>> = {
  requester: { id: 'usr-req-01', name: 'Robin Hale', role: 'requester' },
  approver: { id: 'usr-apr-01', name: 'Sam Ortiz', role: 'approver' },
  admin: { id: 'usr-adm-01', name: 'Jordan Lee', role: 'admin' },
};

/** Header that identifies the demo user to the mock API (there is no real auth). */
export const DEMO_USER_HEADER = 'X-Procura-User';
