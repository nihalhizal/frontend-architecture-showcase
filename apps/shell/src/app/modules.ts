import { adminModule, adminRemote } from '@procura/module-admin';
import { catalogModule } from '@procura/module-catalog';
import { requestsModule } from '@procura/module-requests';
import { createModuleRegistry } from '@procura/platform';
import { fromRemote } from '../modules/remote-module.ts';

const adminRemoteUrl = import.meta.env.VITE_REMOTE_ADMIN_URL;

/**
 * In the `federated` build mode the admin screens come from a separately
 * built and deployed remote. Otherwise they are a lazy chunk of this build.
 * The constant condition lets the default build drop the federation runtime.
 */
const admin = adminRemoteUrl
  ? fromRemote(adminModule, { ...adminRemote, url: adminRemoteUrl }, (source) =>
      import('../modules/federated-loader.ts').then((loader) => loader.loadFederatedEntry(source)),
    )
  : adminModule;

/**
 * The only place the shell learns which modules exist. Each import is a small
 * manifest; module screens stay in their own lazily loaded chunks.
 */
export const appRegistry = createModuleRegistry([catalogModule, requestsModule, admin]);
