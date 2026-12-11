# ADR 0002: Feature modules are contracts, composed at build time

- Status: accepted
- Date: 2026-12-11
- Context: phase 1 (decided), phase 7 (enforced)

## Context

Procura has three feature areas (catalog, requests, admin) that a real
organization would give to different teams. Each team needs to change its
area without touching the others, while the console still needs one
navigation, one access model and one place to handle failures.

## Decision

Each feature module is a workspace package that exports one
`FeatureModule` object (`packages/contracts/src/feature-module.ts`):

- an **eager manifest**: id, display name, base path, required permissions,
  optional feature flag and navigation entries;
- a **lazy `load()`** that returns the module's UI, fetched only when the
  module is visited;
- optional **`background`** work, such as reacting to another module's event
  while the module's UI is not loaded.

The shell reads the manifests to build navigation, check permissions and
flags, and mount each module under its base path inside its own error
boundary. Inside its base path a module owns its routes.

Modules depend on `contracts`, `platform` and `ui` only. They never import
each other; they talk through typed events (ADR 0003) or links.

The shell bundles all modules at build time. Runtime composition was tried
in ADR 0001 and stays opt-in.

## Consequences

- Navigation, access and flag checks run before any module code is
  downloaded. A hidden or forbidden module costs nothing.
- A crash inside a module is contained by its boundary; the rest of the
  console keeps working (demonstrated by the `demo.crash-catalog` flag).
- Each module is its own lazy chunk with its own size budget.
- The boundary is enforced, not just documented: `npm run arch:check` fails
  on a forbidden import (including relative paths across workspaces and
  dynamic `import()`), and ESLint flags the common cases in the editor.
- Adding a module means adding one package and one line in
  `apps/shell/src/app/modules.ts`. A shared change to a contract touches
  every consumer, which is intended: contracts are the only shared surface.
