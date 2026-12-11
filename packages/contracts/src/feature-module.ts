import type { ComponentType } from 'react';
import type { AppEventMap, AppEventType } from './events.ts';
import type { FeatureFlagKey } from './flags.ts';
import type { Permission } from './permissions.ts';

export const MODULE_IDS = ['catalog', 'requests', 'admin'] as const;

export type ModuleId = (typeof MODULE_IDS)[number];

/** Icon names the shell knows how to render. Modules reference icons by name only. */
export type NavIconName = 'catalog' | 'requests' | 'approvals' | 'admin' | 'flags' | 'events';

export interface NavItem {
  readonly label: string;
  /** Absolute path; must live under the owning module's basePath. */
  readonly path: `/${string}`;
  readonly icon: NavIconName;
  /** Extra permissions needed for this entry, on top of the module's own. */
  readonly requires?: readonly Permission[];
}

/** Shape of a module's lazily loaded entry chunk. */
export interface FeatureModuleEntry {
  readonly default: ComponentType;
}

/**
 * The contract every feature module fulfils.
 *
 * The manifest is small and loaded eagerly so the shell can build navigation
 * and enforce access without downloading module code. The module's UI lives
 * behind `load()`, which the shell calls only when the module is visited.
 * Inside its basePath a module owns its own routes.
 */
export interface FeatureModule {
  readonly id: ModuleId;
  readonly displayName: string;
  readonly description: string;
  readonly basePath: `/${string}`;
  /** Every permission listed here is needed to open the module at all. */
  readonly requiredPermissions: readonly Permission[];
  /** When set, the module is hidden while this flag is off. */
  readonly featureFlag?: FeatureFlagKey;
  readonly navigation: readonly NavItem[];
  readonly load: () => Promise<FeatureModuleEntry>;
  /**
   * Optional work that must happen while the module's UI is not loaded, such
   * as reacting to another module's event. The shell runs it only while the
   * module is available to the current user and calls the returned cleanup
   * when that changes. Keep it tiny and import heavy code lazily.
   */
  readonly background?: (runtime: ModuleRuntime) => () => void;
}

/** The slice of the platform a module's background work may use. */
export interface ModuleRuntime {
  readonly events: {
    emit<K extends AppEventType>(type: K, payload: AppEventMap[K]): void;
    on<K extends AppEventType>(type: K, handler: (payload: AppEventMap[K]) => void): () => void;
  };
  /** The current demo user; read it when needed, it changes with the role switcher. */
  currentUserId(): string;
}

/**
 * Router `state` a module passes when it manages focus itself for a
 * navigation, e.g. opening or closing a URL-addressable dialog. The shell
 * otherwise moves focus to the main region after every route change.
 */
export const PRESERVE_FOCUS_STATE = { procuraPreserveFocus: true } as const;

export function shouldPreserveFocus(state: unknown): boolean {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as { procuraPreserveFocus?: unknown }).procuraPreserveFocus === true
  );
}
