import { loadRemote, registerRemotes } from '@module-federation/runtime';
import type { FeatureModuleEntry } from '@procura/contracts';
import { isFeatureModuleEntry, type RemoteSource } from './remote-module.ts';

/** Remotes whose last load failed: re-registered with force so "Try again" refetches. */
const failed = new Set<string>();
const registered = new Set<string>();

/**
 * Loads a module entry from a Module Federation remote. Only bundled in the
 * `federated` build mode (see app/modules.ts). A failure rejects like a
 * failed chunk import, so the module error boundary handles it the same way.
 */
export async function loadFederatedEntry(source: RemoteSource): Promise<FeatureModuleEntry> {
  if (!registered.has(source.name) || failed.has(source.name)) {
    registerRemotes([{ name: source.name, entry: source.url, type: 'module' }], {
      force: failed.has(source.name),
    });
    registered.add(source.name);
  }

  const id = `${source.name}/${source.expose.replace(/^\.\//, '')}`;
  try {
    const loaded = await loadRemote<unknown>(id);
    if (!isFeatureModuleEntry(loaded)) {
      throw new Error(`Remote "${id}" did not provide a module entry (a default component).`);
    }
    failed.delete(source.name);
    return loaded;
  } catch (error) {
    failed.add(source.name);
    throw error;
  }
}
