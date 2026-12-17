import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createIdleTimer } from './idle-timer.ts';

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse('2026-12-17T09:00:00Z') });
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = () => {
  const onTimeout = vi.fn();
  const timer = createIdleTimer({ warningMs: 60_000, timeoutMs: 90_000, onTimeout });
  return { timer, onTimeout, start: Date.now() };
};

describe('idle timer', () => {
  it('warns after the warning period and times out after the timeout', () => {
    const { timer, onTimeout, start } = setup();
    vi.advanceTimersByTime(59_999);
    expect(timer.store.getState().phase).toBe('active');

    vi.advanceTimersByTime(1);
    expect(timer.store.getState()).toEqual({ phase: 'warning', deadline: start + 90_000 });

    vi.advanceTimersByTime(30_000);
    expect(timer.store.getState().phase).toBe('timed-out');
    expect(onTimeout).toHaveBeenCalledOnce();
  });

  it('postpones the warning while the visitor is active', () => {
    const { timer, onTimeout } = setup();
    vi.advanceTimersByTime(50_000);
    timer.activity();
    vi.advanceTimersByTime(50_000);
    expect(timer.store.getState().phase).toBe('active');
    vi.advanceTimersByTime(10_000);
    expect(timer.store.getState().phase).toBe('warning');
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('ignores ordinary activity once the warning is open; only extend restarts it', () => {
    const { timer, onTimeout } = setup();
    vi.advanceTimersByTime(60_000);
    timer.activity();
    expect(timer.store.getState().phase).toBe('warning');

    timer.extend();
    expect(timer.store.getState()).toEqual({ phase: 'active', deadline: Date.now() + 90_000 });
    vi.advanceTimersByTime(89_000);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('stops after dispose', () => {
    const { timer, onTimeout } = setup();
    timer.dispose();
    vi.advanceTimersByTime(200_000);
    expect(onTimeout).not.toHaveBeenCalled();
  });

  it('rejects a warning that would come after the timeout', () => {
    expect(() =>
      createIdleTimer({ warningMs: 10, timeoutMs: 10, onTimeout: () => undefined }),
    ).toThrow();
  });
});
