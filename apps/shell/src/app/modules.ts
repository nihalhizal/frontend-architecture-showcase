import { adminModule } from '@procura/module-admin';
import { catalogModule } from '@procura/module-catalog';
import { requestsModule } from '@procura/module-requests';
import { createModuleRegistry } from '@procura/platform';

/**
 * The only place the shell learns which modules exist. Each import is a small
 * manifest; module screens stay in their own lazily loaded chunks.
 */
export const appRegistry = createModuleRegistry([catalogModule, requestsModule, adminModule]);
