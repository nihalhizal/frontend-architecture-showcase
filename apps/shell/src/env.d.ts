interface ImportMetaEnv {
  /**
   * URL of the admin module's remoteEntry.js. Set only in the `federated`
   * build mode; without it every module is bundled into the shell.
   */
  readonly VITE_REMOTE_ADMIN_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
