export type Listener = () => void;

export type StateUpdate<S> = S | ((previous: S) => S);

/**
 * Minimal external store compatible with React's useSyncExternalStore.
 * Platform services keep their state here so React and non-React code
 * read the same source of truth.
 */
export interface Store<S> {
  // Declared as function properties: they do not use `this`, so they are safe
  // to pass around unbound (e.g. straight into useSyncExternalStore).
  readonly getState: () => S;
  readonly setState: (update: StateUpdate<S>) => void;
  readonly subscribe: (listener: Listener) => () => void;
}

export function createStore<S>(initialState: S): Store<S> {
  let state = initialState;
  const listeners = new Set<Listener>();

  return {
    getState: () => state,
    setState(update) {
      const next = typeof update === 'function' ? (update as (previous: S) => S)(state) : update;
      if (Object.is(next, state)) return;
      state = next;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
