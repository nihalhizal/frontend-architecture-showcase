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
  /** Any module → shell: show a transient notification. */
  'notifications/toast': {
    readonly tone: ToastTone;
    readonly message: string;
  };
};

export type AppEventType = keyof AppEventMap;
