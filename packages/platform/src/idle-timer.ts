import { createStore, type Store } from './store.ts';

export interface IdleState {
  /** 'warning' while the visitor is asked whether to stay signed in. */
  readonly phase: 'active' | 'warning' | 'timed-out';
  /** Epoch ms when the visitor is signed out unless they act. */
  readonly deadline: number;
}

export interface IdleTimer {
  readonly store: Store<IdleState>;
  /** Activity (input, navigation). Ignored while the warning is open, so a stray mouse move cannot dismiss it. */
  activity(): void;
  /** Explicit "stay signed in": restarts the timer, also from the warning. */
  extend(): void;
  dispose(): void;
}

export interface IdleTimerOptions {
  warningMs: number;
  timeoutMs: number;
  onTimeout: () => void;
  now?: () => number;
  setTimeout?: (callback: () => void, ms: number) => unknown;
  clearTimeout?: (handle: unknown) => void;
}

/**
 * Inactivity timer behind the session timeout dialog. Framework-agnostic: the
 * React hook feeds it activity, the UI renders its state.
 */
export function createIdleTimer({
  warningMs,
  timeoutMs,
  onTimeout,
  now = Date.now,
  setTimeout: schedule = (callback, ms) => globalThis.setTimeout(callback, ms),
  clearTimeout: cancel = (handle) => {
    globalThis.clearTimeout(handle as ReturnType<typeof globalThis.setTimeout>);
  },
}: IdleTimerOptions): IdleTimer {
  if (warningMs >= timeoutMs) throw new Error('The idle warning must come before the timeout.');

  let lastActivity = now();
  let handle: unknown = null;
  let disposed = false;
  const store = createStore<IdleState>({ phase: 'active', deadline: lastActivity + timeoutMs });

  const arm = (ms: number) => {
    if (handle !== null) cancel(handle);
    handle = schedule(tick, Math.max(0, ms));
  };

  // One timer, re-armed for the next boundary; activity only moves lastActivity.
  function tick() {
    handle = null;
    if (disposed) return;
    const idleFor = now() - lastActivity;
    const deadline = lastActivity + timeoutMs;
    if (idleFor >= timeoutMs) {
      store.setState({ phase: 'timed-out', deadline });
      disposed = true;
      onTimeout();
    } else if (idleFor >= warningMs) {
      store.setState({ phase: 'warning', deadline });
      arm(timeoutMs - idleFor);
    } else {
      store.setState((state) =>
        state.phase === 'active' && state.deadline === deadline
          ? state
          : { phase: 'active', deadline },
      );
      arm(warningMs - idleFor);
    }
  }

  const restart = () => {
    if (disposed) return;
    lastActivity = now();
    store.setState({ phase: 'active', deadline: lastActivity + timeoutMs });
    arm(warningMs);
  };

  arm(warningMs);

  return {
    store,
    activity() {
      if (disposed || store.getState().phase !== 'active') return;
      // Cheap: no store update or re-arm; tick() reads lastActivity when it fires.
      lastActivity = now();
    },
    extend: restart,
    dispose() {
      disposed = true;
      if (handle !== null) cancel(handle);
      handle = null;
    },
  };
}
