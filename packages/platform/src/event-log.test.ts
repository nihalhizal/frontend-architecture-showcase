import type { AppEventMap } from '@procura/contracts';
import { describe, expect, it } from 'vitest';
import { createEventBus } from './event-bus.ts';
import { createEventLog } from './event-log.ts';

describe('event log', () => {
  it('records every event type, newest first, up to the limit', () => {
    const events = createEventBus<AppEventMap>();
    let clock = 1000;
    const log = createEventLog(events, { limit: 2, now: () => clock++ });

    events.emit('notifications/toast', { tone: 'info', message: 'one' });
    events.emit('session/role-changed', { previousRole: 'requester', role: 'admin' });
    events.emit('requests/submitted', {
      requestId: 'PR-1029',
      itemCount: 1,
      total: { amountMinor: 100, currency: 'USD' },
    });

    expect(log.store.getState().map(({ id, type, at }) => ({ id, type, at }))).toEqual([
      { id: 3, type: 'requests/submitted', at: 1002 },
      { id: 2, type: 'session/role-changed', at: 1001 },
    ]);
  });

  it('observes without counting as a handler', () => {
    const events = createEventBus<AppEventMap>();
    createEventLog(events);
    expect(events.listenerCount('requests/item-added')).toBe(0);
  });

  it('can be cleared and stopped', () => {
    const events = createEventBus<AppEventMap>();
    const log = createEventLog(events);
    events.emit('notifications/toast', { tone: 'info', message: 'one' });
    log.clear();
    expect(log.store.getState()).toEqual([]);

    log.dispose();
    events.emit('notifications/toast', { tone: 'info', message: 'two' });
    expect(log.store.getState()).toEqual([]);
    expect(log.store.getState()).toEqual([]);
  });
});
