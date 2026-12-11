import { federation } from '@module-federation/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { federationShared } from '../../federation.shared.ts';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    // `vite build --mode federated`: become a Module Federation host so
    // remotes reuse this build's React, router, query client, platform and ui.
    ...(mode === 'federated'
      ? [federation({ name: 'procura_shell', remotes: {}, shared: federationShared, dts: false })]
      : []),
  ],
  build: {
    sourcemap: true,
    // Read by scripts/bundle/budget.ts to attribute chunks to the shell and to each module.
    manifest: true,
    target: mode === 'federated' ? 'esnext' : undefined,
  },
}));
