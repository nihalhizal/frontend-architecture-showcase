import {
  type AppEventMap,
  isRole,
  type Permission,
  type Role,
  ROLE_PERMISSIONS,
} from '@procura/contracts';
import type { EventBus } from './event-bus.ts';
import type { SafeStorage } from './storage.ts';
import { createStore, type Store } from './store.ts';

export interface SessionUser {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
}

/** Synthetic demo personas, one per role. No real people or accounts. */
export const DEMO_USERS: Readonly<Record<Role, SessionUser>> = {
  requester: { id: 'usr-req-01', name: 'Robin Hale', role: 'requester' },
  approver: { id: 'usr-apr-01', name: 'Sam Ortiz', role: 'approver' },
  admin: { id: 'usr-adm-01', name: 'Jordan Lee', role: 'admin' },
};

export interface SessionState {
  readonly user: SessionUser;
  readonly permissions: ReadonlySet<Permission>;
}

export interface SessionService {
  readonly store: Store<SessionState>;
  /** True when the current user holds the permission. */
  can(permission: Permission): boolean;
  switchRole(role: Role): void;
}

export const SESSION_STORAGE_KEY = 'procura.session.v1';

interface PersistedSession {
  role: Role;
}

function isPersistedSession(value: unknown): value is PersistedSession {
  return typeof value === 'object' && value !== null && isRole((value as { role?: unknown }).role);
}

function stateFor(role: Role): SessionState {
  return { user: DEMO_USERS[role], permissions: new Set(ROLE_PERMISSIONS[role]) };
}

export interface SessionServiceOptions {
  storage: SafeStorage;
  events: EventBus<AppEventMap>;
  defaultRole?: Role;
}

/**
 * Demo session: there is no real authentication, the visitor picks a role.
 * The chosen role survives reloads, and every change is announced on the
 * event bus so modules can reset role-specific UI state.
 */
export function createSessionService({
  storage,
  events,
  defaultRole = 'requester',
}: SessionServiceOptions): SessionService {
  const persisted = storage.read(SESSION_STORAGE_KEY, isPersistedSession);
  const store = createStore(stateFor(persisted?.role ?? defaultRole));

  return {
    store,
    can: (permission) => store.getState().permissions.has(permission),
    switchRole(role) {
      const previousRole = store.getState().user.role;
      if (previousRole === role) return;
      store.setState(stateFor(role));
      storage.write(SESSION_STORAGE_KEY, { role } satisfies PersistedSession);
      events.emit('session/role-changed', { previousRole, role });
    },
  };
}
