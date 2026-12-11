import {
  DEFAULT_FLAG_STATE,
  type FeatureFlagKey,
  type FeatureFlagState,
  isFeatureFlagKey,
} from '@procura/contracts';
import type { SafeStorage } from './storage.ts';
import { createStore, type Store } from './store.ts';

export interface FlagService {
  readonly store: Store<FeatureFlagState>;
  isEnabled(key: FeatureFlagKey): boolean;
  setFlag(key: FeatureFlagKey, enabled: boolean): void;
  /** Drops every override and returns to the contract defaults. */
  reset(): void;
}

export const FLAGS_STORAGE_KEY = 'procura.flags.v1';

type FlagOverrides = Partial<Record<FeatureFlagKey, boolean>>;

function isOverrideRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Keeps only known flags with boolean values, so stale or tampered data is ignored. */
function sanitizeOverrides(raw: Record<string, unknown> | undefined): FlagOverrides {
  const overrides: FlagOverrides = {};
  if (!raw) return overrides;
  for (const [key, value] of Object.entries(raw)) {
    if (isFeatureFlagKey(key) && typeof value === 'boolean') overrides[key] = value;
  }
  return overrides;
}

function diffFromDefaults(state: FeatureFlagState): FlagOverrides {
  const overrides: FlagOverrides = {};
  for (const key of Object.keys(state) as FeatureFlagKey[]) {
    if (state[key] !== DEFAULT_FLAG_STATE[key]) overrides[key] = state[key];
  }
  return overrides;
}

/**
 * Feature flags resolved from contract defaults plus locally persisted
 * overrides. Only overrides are stored, so flags added later still pick up
 * their declared default for returning visitors.
 */
export function createFlagService({ storage }: { storage: SafeStorage }): FlagService {
  const overrides = sanitizeOverrides(storage.read(FLAGS_STORAGE_KEY, isOverrideRecord));
  const store = createStore<FeatureFlagState>({ ...DEFAULT_FLAG_STATE, ...overrides });

  const persist = () => {
    const diff = diffFromDefaults(store.getState());
    if (Object.keys(diff).length === 0) storage.remove(FLAGS_STORAGE_KEY);
    else storage.write(FLAGS_STORAGE_KEY, diff);
  };

  return {
    store,
    isEnabled: (key) => store.getState()[key],
    setFlag(key, enabled) {
      if (store.getState()[key] === enabled) return;
      store.setState((previous) => ({ ...previous, [key]: enabled }));
      persist();
    },
    reset() {
      store.setState(DEFAULT_FLAG_STATE);
      persist();
    },
  };
}
