import type { ModuleId } from '@procura/contracts';
import type { ModuleTone } from '@procura/ui';

/** Each module keeps one index-tab colour everywhere it appears. */
export const MODULE_TONE: Readonly<Record<ModuleId, ModuleTone>> = {
  catalog: 'catalog',
  requests: 'requests',
  admin: 'admin',
};
