/** The subset of the Web Storage API the platform relies on. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * JSON persistence that never throws.
 *
 * Browser storage can be missing (private mode, sandboxed iframes), full, or
 * hold data written by an older version of the app. All of those cases fall
 * back to defaults instead of breaking the console.
 */
export interface SafeStorage {
  read<T>(key: string, validate: (value: unknown) => value is T): T | undefined;
  write(key: string, value: unknown): void;
  remove(key: string): void;
}

export function createSafeStorage(backing: KeyValueStorage | undefined): SafeStorage {
  return {
    read(key, validate) {
      if (!backing) return undefined;
      try {
        const raw = backing.getItem(key);
        if (raw === null) return undefined;
        const parsed: unknown = JSON.parse(raw);
        return validate(parsed) ? parsed : undefined;
      } catch {
        return undefined;
      }
    },
    write(key, value) {
      if (!backing) return;
      try {
        backing.setItem(key, JSON.stringify(value));
      } catch {
        // Quota exceeded or storage disabled: keep working in memory only.
      }
    },
    remove(key) {
      if (!backing) return;
      try {
        backing.removeItem(key);
      } catch {
        // Ignore: nothing to clean up if storage is unavailable.
      }
    },
  };
}

/** Returns localStorage when it is usable, otherwise undefined. */
export function getBrowserStorage(): KeyValueStorage | undefined {
  try {
    if (typeof window === 'undefined') return undefined;
    return window.localStorage;
  } catch {
    // Accessing localStorage throws when storage is blocked by the browser.
    return undefined;
  }
}
