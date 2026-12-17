import type { Role } from './permissions.ts';

/** Money is always carried in minor units (cents) to avoid floating point drift. */
export interface Money {
  readonly amountMinor: number;
  readonly currency: 'USD';
}

export type ToastTone = 'info' | 'success' | 'warning' | 'danger';

/**
 * Every cross-module message, keyed by event type.
 *
 * Modules never import each other. When one module needs to tell another
 * something, it emits an event declared here, so the dependency is visible,
 * reviewed and type-checked in one place.
 */
// A type alias (not an interface) keeps this assignable to Record<string, unknown>.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type AppEventMap = {
  /** Catalog → Requests: add a product line to the current draft request. */
  'requests/item-added': {
    readonly productId: string;
    readonly sku: string;
    readonly name: string;
    readonly unitPrice: Money;
    readonly quantity: number;
  };
  /** Requests → anyone: a draft request was submitted for approval. */
  'requests/submitted': {
    readonly requestId: string;
    readonly itemCount: number;
    readonly total: Money;
  };
  /** Platform → anyone: the active demo role changed. */
  'session/role-changed': {
    readonly previousRole: Role;
    readonly role: Role;
  };
  /** Platform → anyone: the signed-in session ended without the visitor signing out. */
  'session/expired': {
    readonly reason: 'expired' | 'idle';
  };
  /** Any module → shell: show a transient notification. */
  'notifications/toast': {
    readonly tone: ToastTone;
    readonly message: string;
  };
};

export type AppEventType = keyof AppEventMap;

/** Every event type at runtime, e.g. for an event log. The check below keeps it complete. */
export const APP_EVENT_TYPES = [
  'requests/item-added',
  'requests/submitted',
  'session/role-changed',
  'session/expired',
  'notifications/toast',
] as const satisfies readonly AppEventType[];

type MissingEventTypes = Exclude<AppEventType, (typeof APP_EVENT_TYPES)[number]>;
// Fails to compile when an event is added to AppEventMap but not listed above.
const eventTypesAreComplete: [MissingEventTypes] extends [never] ? true : MissingEventTypes = true;
void eventTypesAreComplete;
