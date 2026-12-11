export type EventHandler<P> = (payload: P) => void;

export type EventErrorHandler = (error: unknown, eventType: string) => void;

export interface EventBus<M extends Record<string, unknown>> {
  emit<K extends keyof M & string>(type: K, payload: M[K]): void;
  /** Subscribes a handler and returns a function that unsubscribes it. */
  on<K extends keyof M & string>(type: K, handler: EventHandler<M[K]>): () => void;
  listenerCount(type: keyof M & string): number;
}

export interface EventBusOptions {
  /** Called when a handler throws. Defaults to console.error. */
  onHandlerError?: EventErrorHandler;
}

const defaultErrorHandler: EventErrorHandler = (error, eventType) => {
  console.error(`[event-bus] handler for "${eventType}" failed`, error);
};

/**
 * Synchronous, typed publish/subscribe channel.
 *
 * A failing handler is reported and skipped so one module cannot stop events
 * from reaching the others. Handlers subscribed during an emit only receive
 * later events.
 */
export function createEventBus<M extends Record<string, unknown>>(
  options: EventBusOptions = {},
): EventBus<M> {
  const handlers = new Map<string, Set<EventHandler<never>>>();
  const onHandlerError = options.onHandlerError ?? defaultErrorHandler;

  return {
    emit(type, payload) {
      const current = handlers.get(type);
      if (!current) return;
      for (const handler of [...current] as EventHandler<typeof payload>[]) {
        try {
          handler(payload);
        } catch (error) {
          onHandlerError(error, type);
        }
      }
    },
    on(type, handler) {
      let set = handlers.get(type);
      if (!set) {
        set = new Set();
        handlers.set(type, set);
      }
      set.add(handler);
      return () => {
        set.delete(handler);
        // Only drop the set we own: a stale unsubscribe must not remove a newer one.
        if (set.size === 0 && handlers.get(type) === set) handlers.delete(type);
      };
    },
    listenerCount(type) {
      return handlers.get(type)?.size ?? 0;
    },
  };
}
