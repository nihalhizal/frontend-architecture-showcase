import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from './event-bus.ts';

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
type TestEvents = {
  ping: { count: number };
  other: { label: string };
};

describe('createEventBus', () => {
  it('delivers typed payloads to subscribers of that event only', () => {
    const bus = createEventBus<TestEvents>();
    const onPing = vi.fn();
    const onOther = vi.fn();
    bus.on('ping', onPing);
    bus.on('other', onOther);

    bus.emit('ping', { count: 1 });

    expect(onPing).toHaveBeenCalledExactlyOnceWith({ count: 1 });
    expect(onOther).not.toHaveBeenCalled();
  });

  it('stops delivering after unsubscribe and cleans up listener counts', () => {
    const bus = createEventBus<TestEvents>();
    const handler = vi.fn();
    const off = bus.on('ping', handler);
    expect(bus.listenerCount('ping')).toBe(1);

    off();
    bus.emit('ping', { count: 2 });

    expect(handler).not.toHaveBeenCalled();
    expect(bus.listenerCount('ping')).toBe(0);
  });

  it('keeps later subscribers when a stale unsubscribe is called again', () => {
    const bus = createEventBus<TestEvents>();
    const offFirst = bus.on('ping', vi.fn());
    offFirst();
    const second = vi.fn();
    bus.on('ping', second);

    offFirst();
    bus.emit('ping', { count: 1 });

    expect(second).toHaveBeenCalledOnce();
    expect(bus.listenerCount('ping')).toBe(1);
  });

  it('isolates a failing handler so other handlers still run', () => {
    const onHandlerError = vi.fn();
    const bus = createEventBus<TestEvents>({ onHandlerError });
    const failure = new Error('boom');
    const healthy = vi.fn();
    bus.on('ping', () => {
      throw failure;
    });
    bus.on('ping', healthy);

    expect(() => bus.emit('ping', { count: 3 })).not.toThrow();
    expect(healthy).toHaveBeenCalledOnce();
    expect(onHandlerError).toHaveBeenCalledExactlyOnceWith(failure, 'ping');
  });

  it('does not call handlers that subscribe during an emit until the next emit', () => {
    const bus = createEventBus<TestEvents>();
    const late = vi.fn();
    bus.on('ping', () => {
      bus.on('ping', late);
    });

    bus.emit('ping', { count: 1 });
    expect(late).not.toHaveBeenCalled();

    bus.emit('ping', { count: 2 });
    expect(late).toHaveBeenCalledWith({ count: 2 });
  });

  it('ignores emits with no subscribers', () => {
    const bus = createEventBus<TestEvents>();
    expect(() => bus.emit('other', { label: 'nobody listens' })).not.toThrow();
  });

  it('lets taps observe every event without counting as handlers', () => {
    const bus = createEventBus<TestEvents>();
    const seen: string[] = [];
    const untap = bus.tap((type) => seen.push(type));
    expect(bus.listenerCount('ping')).toBe(0);

    bus.emit('ping', { count: 1 });
    untap();
    bus.emit('ping', { count: 2 });
    expect(seen).toEqual(['ping']);
  });
});
