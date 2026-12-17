import {
  type AppEventMap,
  DEMO_USERS,
  type DemoUser,
  isRole,
  type Permission,
  type Role,
  ROLE_PERMISSIONS,
} from '@procura/contracts';
import type { EventBus } from './event-bus.ts';
import { createStore, type Store } from './store.ts';

export type SessionUser = DemoUser;

/** Re-exported for existing imports; the personas live in contracts so the mock API can share them. */
export { DEMO_USERS };

export interface SessionState {
  readonly user: SessionUser;
  readonly permissions: ReadonlySet<Permission>;
}

export interface SessionService {
  readonly store: Store<SessionState>;
  /** True when the current user holds the permission. */
  can(permission: Permission): boolean;
  /**
   * Sets the acting user. The auth service calls it after signing in, and
   * silently (announce: false) when it restores a session at startup.
   */
  switchRole(role: Role, options?: { announce?: boolean }): void;
}

function stateFor(role: Role): SessionState {
  return { user: DEMO_USERS[role], permissions: new Set(ROLE_PERMISSIONS[role]) };
}

export interface SessionServiceOptions {
  events: EventBus<AppEventMap>;
  defaultRole?: Role;
}

/**
 * The acting demo user and their permissions. Who that is comes from the
 * auth service (sign-in, token restore); every change is announced on the
 * event bus so modules can reset role-specific UI state.
 */
export function createSessionService({
  events,
  defaultRole = 'requester',
}: SessionServiceOptions): SessionService {
  const store = createStore(stateFor(isRole(defaultRole) ? defaultRole : 'requester'));

  return {
    store,
    can: (permission) => store.getState().permissions.has(permission),
    switchRole(role, { announce = true } = {}) {
      const previousRole = store.getState().user.role;
      if (previousRole === role) return;
      store.setState(stateFor(role));
      if (announce) events.emit('session/role-changed', { previousRole, role });
    },
  };
}
