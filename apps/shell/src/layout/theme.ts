import { createSafeStorage, getBrowserStorage, type SafeStorage } from '@procura/platform';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';

export type ThemeName = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'procura.theme.v1';

const isThemeName = (value: unknown): value is ThemeName => value === 'light' || value === 'dark';

const browserStorage = createSafeStorage(getBrowserStorage());

const DARK_QUERY = '(prefers-color-scheme: dark)';

function subscribeToSystemTheme(onChange: () => void) {
  const media = window.matchMedia?.(DARK_QUERY);
  media?.addEventListener('change', onChange);
  return () => media?.removeEventListener('change', onChange);
}

const systemPrefersDark = () => window.matchMedia?.(DARK_QUERY).matches ?? false;

/**
 * Explicit light/dark choice, persisted per browser. Until the visitor picks
 * one, the OS preference applies (tokens.css handles that without a
 * data-theme attribute). index.html applies a stored choice before first paint.
 */
export function useTheme(storage: SafeStorage = browserStorage) {
  const [choice, setChoice] = useState<ThemeName | undefined>(() =>
    storage.read(THEME_STORAGE_KEY, isThemeName),
  );
  const prefersDark = useSyncExternalStore(subscribeToSystemTheme, systemPrefersDark, () => false);
  const theme: ThemeName = choice ?? (prefersDark ? 'dark' : 'light');

  useEffect(() => {
    const root = document.documentElement;
    if (choice) root.dataset.theme = choice;
    else delete root.dataset.theme;
  }, [choice]);

  const setTheme = useCallback(
    (next: ThemeName) => {
      setChoice(next);
      storage.write(THEME_STORAGE_KEY, next);
    },
    [storage],
  );

  return { theme, setTheme };
}
