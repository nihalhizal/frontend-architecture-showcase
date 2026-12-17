import { DEMO_TIMINGS } from '@procura/contracts';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { AuthState } from '../auth.ts';
import { createIdleTimer, type IdleState, type IdleTimer } from '../idle-timer.ts';
import { createStore } from '../store.ts';
import { usePlatform } from './hooks.ts';

export function useAuth(): AuthState {
  const { auth } = usePlatform();
  return useSyncExternalStore(auth.store.subscribe, auth.store.getState);
}

/** Input that counts as the visitor being present. */
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

const ACTIVE: IdleState = { phase: 'active', deadline: Number.POSITIVE_INFINITY };

export interface IdleSession {
  readonly state: IdleState;
  /** "Stay signed in": restarts the idle timer and renews the tokens. */
  readonly extend: () => Promise<void>;
  readonly signOut: () => Promise<void>;
}

/**
 * Runs the inactivity timer while someone is signed in. Timings come from the
 * demo timing chosen at sign-in. When the timer runs out the session ends
 * with reason 'idle'.
 */
export function useIdleSession(): IdleSession {
  const { auth } = usePlatform();
  const { status, timing } = useAuth();
  // One store for the component's lifetime; each signed-in period's timer feeds it.
  const [mirror] = useState(() => createStore<IdleState>(ACTIVE));
  const timer = useRef<IdleTimer | null>(null);

  useEffect(() => {
    if (status !== 'signed-in') return;
    const { idleWarningMs, idleTimeoutMs } = DEMO_TIMINGS[timing];
    const created = createIdleTimer({
      warningMs: idleWarningMs,
      timeoutMs: idleTimeoutMs,
      onTimeout: () => void auth.signOut('idle'),
    });
    timer.current = created;
    const unsubscribe = created.store.subscribe(() => {
      mirror.setState(created.store.getState());
    });
    const onActivity = () => {
      created.activity();
    };
    for (const type of ACTIVITY_EVENTS) {
      window.addEventListener(type, onActivity, { passive: true, capture: true });
    }
    return () => {
      for (const type of ACTIVITY_EVENTS) {
        window.removeEventListener(type, onActivity, { capture: true });
      }
      unsubscribe();
      created.dispose();
      timer.current = null;
      mirror.setState(ACTIVE);
    };
  }, [auth, status, timing, mirror]);

  const state = useSyncExternalStore(mirror.subscribe, mirror.getState);

  return {
    state,
    extend: async () => {
      timer.current?.extend();
      await auth.refresh();
    },
    signOut: () => auth.signOut(),
  };
}
