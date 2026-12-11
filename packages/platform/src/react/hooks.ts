import type { LoggedEvent } from '../event-log.ts';
import type {
  AppEventMap,
  AppEventType,
  FeatureFlagKey,
  FeatureFlagState,
  Permission,
} from '@procura/contracts';
import { use, useEffect, useEffectEvent, useSyncExternalStore } from 'react';
import type { Platform } from '../platform.ts';
import type { SessionState } from '../session.ts';
import { PlatformContext } from './context.ts';

export function usePlatform(): Platform {
  const platform = use(PlatformContext);
  if (!platform) {
    throw new Error('usePlatform must be used inside <PlatformProvider>.');
  }
  return platform;
}

export function useSession(): SessionState {
  const { session } = usePlatform();
  return useSyncExternalStore(session.store.subscribe, session.store.getState);
}

export function usePermission(permission: Permission): boolean {
  return useSession().permissions.has(permission);
}

export function useFlags(): FeatureFlagState {
  const { flags } = usePlatform();
  return useSyncExternalStore(flags.store.subscribe, flags.store.getState);
}

export function useFlag(key: FeatureFlagKey): boolean {
  return useFlags()[key];
}

/**
 * Subscribes to a platform event for the lifetime of the component.
 * The handler always sees the latest props and state without resubscribing.
 */
export function useEvent<K extends AppEventType>(
  type: K,
  handler: (payload: AppEventMap[K]) => void,
): void {
  const { events } = usePlatform();
  const onEvent = useEffectEvent(handler);

  useEffect(() => events.on(type, (payload) => onEvent(payload)), [events, type]);
}

/** Recent cross-module events, newest first; re-renders as events arrive. */
export function useEventLog(): readonly LoggedEvent[] {
  const { eventLog } = usePlatform();
  return useSyncExternalStore(eventLog.store.subscribe, eventLog.store.getState);
}
