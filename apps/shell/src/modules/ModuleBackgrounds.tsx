import type { ModuleRuntime } from '@procura/contracts';
import { usePlatform } from '@procura/platform';
import { useEffect } from 'react';
import { useShell } from '../app/shell-context.ts';
import { useAccess } from '../app/use-access.ts';

/**
 * Runs each available module's `background` hook, so a module can react to
 * events (for example the catalog's "add to request") before its UI has
 * ever been loaded. Hooks restart when the role or flags change which
 * modules are available, and a failing hook never takes down the others.
 */
export function ModuleBackgrounds() {
  const { registry } = useShell();
  const platform = usePlatform();
  const access = useAccess();

  const activeKey = registry.modules
    .filter(
      (module) => module.background && registry.availability(module, access).status === 'available',
    )
    .map((module) => module.id)
    .join(',');

  useEffect(() => {
    const active = new Set(activeKey.split(',').filter(Boolean));
    const runtime: ModuleRuntime = {
      events: platform.events,
      currentUserId: () => platform.session.store.getState().user.id,
    };
    const cleanups = registry.modules.flatMap((module) => {
      if (!module.background || !active.has(module.id)) return [];
      try {
        return [module.background(runtime)];
      } catch (error) {
        console.error(`[procura] background work of module "${module.id}" failed to start`, error);
        return [];
      }
    });
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [activeKey, registry, platform]);

  return null;
}
