import { describe, expect, it, vi } from 'vitest';
import { createSafeStorage, type KeyValueStorage } from './storage.ts';
import { createStore } from './store.ts';
import { createMemoryStorage } from './testing.ts';

describe('createStore', () => {
  it('notifies subscribers when state changes and supports updater functions', () => {
    const store = createStore({ count: 0 });
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState((previous) => ({ count: previous.count + 1 }));

    expect(store.getState()).toEqual({ count: 1 });
    expect(listener).toHaveBeenCalledOnce();
  });

  it('skips notification when the state reference does not change', () => {
    const initial = { count: 0 };
    const store = createStore(initial);
    const listener = vi.fn();
    store.subscribe(listener);

    store.setState(initial);

    expect(listener).not.toHaveBeenCalled();
  });

  it('stops notifying after unsubscribe', () => {
    const store = createStore(0);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    unsubscribe();

    store.setState(1);

    expect(listener).not.toHaveBeenCalled();
  });
});

const isNumberArray = (value: unknown): value is number[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'number');

describe('createSafeStorage', () => {
  it('round-trips JSON values that pass validation', () => {
    const storage = createSafeStorage(createMemoryStorage());
    storage.write('numbers', [1, 2, 3]);
    expect(storage.read('numbers', isNumberArray)).toEqual([1, 2, 3]);
  });

  it('returns undefined for missing keys, malformed JSON and invalid shapes', () => {
    const storage = createSafeStorage(
      createMemoryStorage({ broken: '{not json', wrongShape: '["a"]' }),
    );
    expect(storage.read('missing', isNumberArray)).toBeUndefined();
    expect(storage.read('broken', isNumberArray)).toBeUndefined();
    expect(storage.read('wrongShape', isNumberArray)).toBeUndefined();
  });

  it('never throws when the backing storage fails', () => {
    const failing: KeyValueStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    const storage = createSafeStorage(failing);

    expect(storage.read('key', isNumberArray)).toBeUndefined();
    expect(() => storage.write('key', [1])).not.toThrow();
    expect(() => storage.remove('key')).not.toThrow();
  });

  it('works as a no-op without any backing storage', () => {
    const storage = createSafeStorage(undefined);
    storage.write('key', [1]);
    expect(storage.read('key', isNumberArray)).toBeUndefined();
  });
});
