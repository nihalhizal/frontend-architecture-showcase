# ADR 0001: Module Federation stays an opt-in build, not the default

- Status: accepted
- Date: 2026-12-11
- Context: phase 8, a timeboxed experiment

## Context

Procura composes its feature modules at build time. Each module publishes
an eager manifest (id, permissions, navigation, feature flag) and a lazy
`load()`; the shell bundles all of them. The question for this phase: does
the same contract also allow a module to be built and deployed on its own,
and what would that cost?

## What was built

- `modules/admin/vite.remote.config.ts` builds the admin screens as a Module
  Federation remote (`@module-federation/vite` 1.26, Vite 8) exposing
  `./entry`.
- `npm run build:federated -w @procura/shell` builds the shell as a host.
  `VITE_REMOTE_ADMIN_URL` points at the remote's `remoteEntry.js`.
- The admin **manifest stays in the shell bundle**; only `load()` is swapped
  (`apps/shell/src/modules/remote-module.ts`). Permission and flag checks run
  before any remote code is fetched and never depend on another origin.
- React, React DOM, React Router, TanStack Query, `@procura/contracts`,
  `@procura/platform` and `@procura/ui` are shared as singletons
  (`federation.shared.ts`). The packages that own React contexts must be
  single instances, or the remote would see an empty session, flag store,
  event bus and toast region.
- The default build is unchanged: the federation code is behind a constant
  condition and is not in its output (checked by `npm run size`, whose
  numbers did not move).

## Evidence

`npm run e2e:federation` (Playwright, both builds served on separate
origins) shows:

- the admin screens are fetched from the remote origin;
- a flag switched inside the remote updates the shell's navigation at once,
  its toast appears in the shell's toast region, and the remote's event log
  shows a role change made in the shell: one platform instance;
- no React, router or query client files are fetched from the remote;
- with the network down the admin module shows the shell's module error
  page, the catalog keeps working, and "Try again" loads the remote once the
  network is back.

Sizes, measured in Chromium against the production builds: every JS and CSS
file the page requested, gzip level 9 from the files on disk, three runs each
with identical results. The demo's mock API chunk is excluded from both;
the shared schema chunk it pulls in is counted in both.

|                    |  Bundled (default) |                               Federated |
| ------------------ | -----------------: | --------------------------------------: |
| First load         | 156.0 kB, 12 files |                      265.6 kB, 31 files |
| Admin, first visit |  +23.2 kB, 7 files | +43.2 kB, 12 files (11 from the remote) |

Where the difference comes from:

- A shared package is emitted whole, because a remote may use any export:
  React Router alone is a 68.9 kB chunk in the host, React DOM 65.2 kB.
  Bundled, the shell tree-shakes them into a single 73.3 kB entry.
- The federation runtime ships twice: about 20 kB in the host and 20 kB in
  the remote, plus a 7.6 kB `remoteEntry.js`.

## Decision

Keep build-time composition as the default and the deployed demo. Keep the
federated build as an opt-in path, tested in CI, that proves the module
contract supports independent deployment without changing any module code.

Federation would pay off when a module is owned by a team that must release
on its own schedule. That is an organisational reason; this project has one
team and one release, so it would pay 70% more first-load JavaScript for
nothing.

## Consequences and limits

- Shared singletons put a compatibility contract on `@procura/contracts`,
  `@procura/platform` and `@procura/ui`: a remote built against an
  incompatible version would get the host's copy anyway. Breaking changes to
  those packages need a coordinated release. Nothing enforces this yet
  beyond semver ranges and the e2e test.
- The remote is a second origin: production would need CORS for its assets
  and a Content-Security-Policy `script-src` that allows it.
- Tests: `page.route()` cannot block the remote, because the mock API's
  service worker fetches on the page's behalf; the outage test uses offline
  mode instead.
- Vite 8 allows one `vite preview` per project at a time, so the default
  and federated e2e suites run one after the other.
- Only the admin module is federated; catalog and requests would follow the
  same pattern.
