# ADR 0005: Testing and enforcement strategy

- Status: accepted
- Date: 2026-12-11
- Context: phases 0–8

## Context

An architecture showcase is only credible if its claims are checked by
machines on every change: module isolation, accessibility, flows across
modules and bundle cost.

## Decision

Layered checks, cheapest first, all run in CI (`.github/workflows/ci.yml`):

| Layer              | Tool                                        | What it proves                                                             |
| ------------------ | ------------------------------------------- | -------------------------------------------------------------------------- |
| Format, lint       | Prettier, typed ESLint                      | Consistent code; boundary imports flagged in the editor                    |
| Architecture       | `npm run arch:check`                        | No forbidden import between layers or workspaces                           |
| Types              | `tsc` per workspace (`npm run typecheck`)   | Contracts hold across packages                                             |
| Unit and component | Vitest projects, React Testing Library, axe | Behaviour per package; no axe violations in tested states                  |
| Integration        | Vitest with MSW (`msw/node`)                | Modules against the real mock API                                          |
| Bundle             | `npm run size`                              | Each chunk group stays inside its gzip budget                              |
| End to end         | Playwright (Chromium)                       | Flows across modules and roles on the production build, desktop and mobile |
| Federation         | `npm run e2e:federation`                    | The opt-in remote build still loads and recovers from an outage            |

Rules:

- Tests query by role and accessible name, the way a user or assistive
  technology finds things.
- A module is tested through its public entry with a test platform
  (`@procura/platform/testing`), not through its internals.
- End-to-end tests drive the UI (sign-in page, user switcher, navigation
  menu on small screens) instead of seeding state, except where the test is about state.
- Budgets fail on growth and on stale entries, so the numbers in the README
  stay true.

## Consequences

- `npm run check` reproduces CI's verify job locally.
- Typed ESLint is memory-heavy; the lint script raises Node's heap to 4 GB.
- Screenshot capture (`npm run screenshots`) is a separate Playwright
  config, not a test suite, so README images never gate a merge.
- Visual regressions are not tested automatically; screenshots are reviewed
  by eye when they are regenerated.
