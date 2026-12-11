import type { FeatureModule, FeatureModuleEntry } from '@procura/contracts';

export interface RemoteSource {
  /** Federation name of the remote, e.g. procura_admin. */
  readonly name: string;
  /** Exposed path, e.g. ./entry. */
  readonly expose: string;
  /** URL of its remoteEntry.js. */
  readonly url: string;
}

export type RemoteEntryLoader = (source: RemoteSource) => Promise<FeatureModuleEntry>;

/**
 * Keeps the module's manifest (id, permissions, navigation, flag) from the
 * shell's own bundle and swaps only where its screens come from. Access
 * checks therefore never depend on code fetched from another origin.
 */
export function fromRemote(
  module: FeatureModule,
  source: RemoteSource,
  loadEntry: RemoteEntryLoader,
): FeatureModule {
  return { ...module, load: () => loadEntry(source) };
}

export function isFeatureModuleEntry(value: unknown): value is FeatureModuleEntry {
  return (
    typeof value === 'object' &&
    value !== null &&
    'default' in value &&
    typeof value.default === 'function'
  );
}
