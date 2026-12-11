import { federation } from '@module-federation/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { federationShared } from '../../federation.shared.ts';
import { adminRemote } from './src/remote.ts';

/**
 * Builds the admin screens as a Module Federation remote, deployable on its
 * own. The manifest (permissions, navigation, flag) stays in the shell's
 * bundle; only `load()` is served from here. See docs/adr/0001-module-federation.md.
 *
 *   npm run build:remote -w @procura/module-admin
 */
export default defineConfig({
  base: './',
  plugins: [
    react(),
    federation({
      name: adminRemote.name,
      filename: 'remoteEntry.js',
      exposes: { [adminRemote.expose]: './src/entry.tsx' },
      shared: federationShared,
      // Types come from the workspace packages; generating them is slow and unused.
      dts: false,
    }),
  ],
  build: {
    outDir: 'dist-remote',
    target: 'esnext',
    // No HTML page: the plugin adds remoteEntry.js as the only entry.
    rolldownOptions: { input: {} },
  },
  preview: { port: 4174, strictPort: true },
});
