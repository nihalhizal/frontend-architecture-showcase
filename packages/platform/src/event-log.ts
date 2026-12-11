import type { AppEventMap, AppEventType } from '@procura/contracts';
import type { EventBus } from './event-bus.ts';
import { createStore, type Store } from './store.ts';

export type LoggedEvent = {
  [K in AppEventType]: {
    readonly id: number;
    readonly type: K;
    readonly payload: AppEventMap[K];
    /** Epoch milliseconds. */
    readonly at: number;
  };
}[AppEventType];

export interface EventLog {
  /** Newest first, at most `limit` entries. */
  readonly store: Store<readonly LoggedEvent[]>;
  clear(): void;
  /** Stops recording. */
  dispose(): void;
}

/**
 * Records every cross-module event from app start, so the admin module can
 * show how modules talk to each other without being loaded at the time.
 * Kept in memory only; payloads are synthetic demo data.
 */
export function createEventLog(
  events: EventBus<AppEventMap>,
  { limit = 100, now = Date.now }: { limit?: number; now?: () => number } = {},
): EventLog {
  const store = createStore<readonly LoggedEvent[]>([]);
  let nextId = 1;

  // A tap, not a handler: logging must not make an unhandled event look handled.
  const untap = events.tap((type, payload) => {
    const entry = { id: nextId++, type, payload, at: now() } as LoggedEvent;
    store.setState((previous) => [entry, ...previous].slice(0, limit));
  });

  return {
    store,
    clear: () => {
      store.setState([]);
    },
    dispose: untap,
  };
}
