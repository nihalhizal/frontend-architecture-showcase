import type { AppEventMap } from '@procura/contracts';
import { describe, expect, it, vi } from 'vitest';
import { createEventBus } from './event-bus.ts';
import { createFlagService, FLAGS_STORAGE_KEY } from './flags.ts';
import { createSessionService, SESSION_STORAGE_KEY } from './session.ts';
import { createSafeStorage } from './storage.ts';
import { createMemoryStorage } from './testing.ts';

function setupSession(initial: Record<string, string> = {}) {
  const backing = createMemoryStorage(initial);
  const events = createEventBus<AppEventMap>();
  const session = createSessionService({ storage: createSafeStorage(backing), events });
  return { backing, events, session };
}

describe('session service', () => {
  it('starts as the requester persona by default', () => {
    const { session } = setupSession();
    const { user } = session.store.getState();

    expect(user.role).toBe('requester');
    expect(session.can('requests:create')).toBe(true);
    expect(session.can('requests:approve')).toBe(false);
  });

  it('restores a persisted role and ignores invalid persisted data', () => {
    expect(
      setupSession({ [SESSION_STORAGE_KEY]: '{"role":"approver"}' }).session.store.getState().user
        .role,
    ).toBe('approver');
    expect(
      setupSession({ [SESSION_STORAGE_KEY]: '{"role":"superuser"}' }).session.store.getState().user
        .role,
    ).toBe('requester');
  });

  it('switches role, persists it and announces the change', () => {
    const { backing, events, session } = setupSession();
    const onRoleChanged = vi.fn();
    events.on('session/role-changed', onRoleChanged);

    session.switchRole('admin');

    expect(session.store.getState().user.name).toBe('Jordan Lee');
    expect(session.can('flags:manage')).toBe(true);
    expect(JSON.parse(backing.snapshot()[SESSION_STORAGE_KEY] ?? '')).toEqual({ role: 'admin' });
    expect(onRoleChanged).toHaveBeenCalledExactlyOnceWith({
      previousRole: 'requester',
      role: 'admin',
    });
  });

  it('does nothing when switching to the current role', () => {
    const { events, session } = setupSession();
    const onRoleChanged = vi.fn();
    events.on('session/role-changed', onRoleChanged);

    session.switchRole('requester');

    expect(onRoleChanged).not.toHaveBeenCalled();
  });
});

describe('flag service', () => {
  it('uses contract defaults when nothing is persisted', () => {
    const flags = createFlagService({ storage: createSafeStorage(createMemoryStorage()) });
    expect(flags.isEnabled('module.catalog')).toBe(true);
    expect(flags.isEnabled('demo.crash-catalog')).toBe(false);
  });

  it('merges valid persisted overrides and drops unknown or non-boolean entries', () => {
    const flags = createFlagService({
      storage: createSafeStorage(
        createMemoryStorage({
          [FLAGS_STORAGE_KEY]: JSON.stringify({
            'module.admin': false,
            'module.ghost': true,
            'module.catalog': 'nope',
          }),
        }),
      ),
    });

    expect(flags.isEnabled('module.admin')).toBe(false);
    expect(flags.isEnabled('module.catalog')).toBe(true);
    expect(Object.keys(flags.store.getState())).not.toContain('module.ghost');
  });

  it('persists only the difference from defaults and clears storage on reset', () => {
    const backing = createMemoryStorage();
    const flags = createFlagService({ storage: createSafeStorage(backing) });

    flags.setFlag('demo.crash-catalog', true);
    expect(JSON.parse(backing.snapshot()[FLAGS_STORAGE_KEY] ?? '')).toEqual({
      'demo.crash-catalog': true,
    });

    flags.reset();
    expect(flags.isEnabled('demo.crash-catalog')).toBe(false);
    expect(backing.snapshot()[FLAGS_STORAGE_KEY]).toBeUndefined();
  });

  it('notifies subscribers only on real changes', () => {
    const flags = createFlagService({ storage: createSafeStorage(createMemoryStorage()) });
    const listener = vi.fn();
    flags.store.subscribe(listener);

    flags.setFlag('module.catalog', true);
    expect(listener).not.toHaveBeenCalled();

    flags.setFlag('module.catalog', false);
    expect(listener).toHaveBeenCalledOnce();
  });
});
