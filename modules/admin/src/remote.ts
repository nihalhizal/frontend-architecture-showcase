/**
 * How this module is published as a Module Federation remote. The shell
 * reads it to load `load()` from the remote; vite.remote.config.ts reads it
 * to build one. Plain data, so importing it costs the shell nothing.
 */
export const adminRemote = {
  name: 'procura_admin',
  expose: './entry',
} as const;
