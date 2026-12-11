/**
 * Packages the shell (host) and federated remotes must share as one instance.
 * Two copies of React break hooks; two copies of a package that owns a React
 * context (platform, ui, react-query, react-router) give the remote an empty
 * context, so it would not see the session, flags, event bus or toasts.
 */
const SINGLETONS = [
  'react',
  'react-dom',
  'react-router',
  '@tanstack/react-query',
  '@procura/contracts',
  '@procura/contracts/api',
  '@procura/platform',
  '@procura/ui',
] as const;

export const federationShared = Object.fromEntries(
  SINGLETONS.map((name) => [name, { singleton: true }]),
);
