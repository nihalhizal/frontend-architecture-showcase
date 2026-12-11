import type { FeatureModule, FeatureModuleEntry, ModuleId } from '@procura/contracts';

/**
 * Caches each module's entry import so revisiting a module never re-suspends.
 * A failed import is kept until `evict`, which the error boundary's
 * "Try again" calls, so the next attempt downloads the chunk again.
 */
export function createModuleLoader() {
  const cache = new Map<ModuleId, Promise<FeatureModuleEntry>>();

  return {
    load(module: FeatureModule): Promise<FeatureModuleEntry> {
      let entry = cache.get(module.id);
      if (!entry) {
        entry = module.load();
        cache.set(module.id, entry);
      }
      return entry;
    },
    evict(id: ModuleId): void {
      cache.delete(id);
    },
  };
}

export type ModuleLoader = ReturnType<typeof createModuleLoader>;
