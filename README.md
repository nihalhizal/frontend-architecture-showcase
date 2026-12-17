# Frontend Architecture Showcase — Procura Console

A contract-driven, modular React + TypeScript frontend. **Procura** is a fictional procurement
console for the fictional company _Kestrel Supply Co._ Three feature modules (catalog, requests,
admin) are built as separate packages, composed by an application shell through typed contracts,
and never import each other. Every person, supplier and price in it is synthetic.

![Product catalog, desktop](docs/screenshots/catalog-desktop.png)

**Live demo:** https://frontend-architecture-showcase.vercel.app · **Storybook:**
https://frontend-architecture-showcase.vercel.app/storybook/

Sign-in is a mock: there are no passwords, and tokens are issued by a mock API running in your
browser. See [Limitations](#limitations).

## What it demonstrates

- **Module contracts.** Each module exports one `FeatureModule`: an eager manifest (permissions,
  feature flag, navigation) and a lazy `load()`. The shell builds navigation and checks access
  before any module code is downloaded. ([ADR 0002](docs/adr/0002-contract-driven-modules.md))
- **Cross-module events.** "Add to draft request" in the catalog becomes a line in the requests
  module through a typed event bus; the admin event log shows the traffic live.
  ([ADR 0003](docs/adr/0003-typed-event-bus.md))
- **Session handling against a mock auth API.** Short-lived access token in memory, rotating
  refresh token, one shared refresh for concurrent 401s, return to the requested page after
  signing in again, an inactivity warning with a countdown, and role-based landing pages.
  ([ADR 0006](docs/adr/0006-mock-auth-and-sessions.md))
- **Permission-aware UI.** Three demo roles (requester, approver, administrator). The UI hides or
  explains what a role cannot do, and the mock server refuses it as well.
- **Feature flags.** Modules can be switched off at runtime; navigation, routes and events follow.
- **Failure isolation.** Each module renders inside its own error boundary. The
  `demo.crash-catalog` flag crashes the catalog on purpose; the rest of the console keeps working.
- **A realistic API without a backend.** MSW in the browser, zod-validated responses, server-side
  permission checks and data that survives a reload. ([ADR 0004](docs/adr/0004-mock-api-msw-zod.md))
- **Enforced architecture.** A script fails the build on forbidden imports between layers, and
  every chunk group has a gzip budget. ([ADR 0005](docs/adr/0005-testing-and-enforcement.md))
- **Module Federation, measured.** The admin module can also be built as a runtime remote. It
  works, and it costs more than it saves at this size, so it stays opt-in.
  ([ADR 0001](docs/adr/0001-module-federation.md))
- **Own design system.** `@procura/ui`: generated tokens, light and dark themes, accessible
  components (table, dialog, toast, fields), WCAG 2.2 AA as the target, documented in
  [Storybook](https://frontend-architecture-showcase.vercel.app/storybook/) with the a11y addon.
  ([design system notes](docs/design-system.md))

## Try it

Choose **Fast** under "Demo timing" on the sign-in page to see token refresh and the inactivity
warning within a minute or two.

1. Sign in as **Robin Hale (Requester)**, open a product in the catalog, add it to the draft request, fill
   in why and when, and submit.
2. Switch to **Sam Ortiz (Approver)** with "Signed in as" in the top bar and approve or reject it
   under Approvals. Requests over $5,000 need an administrator.
3. Switch to **Jordan Lee (Administrator)**: see the permission matrix, switch modules off under
   Feature flags, watch the Event log, or reset the demo data.

| Draft request                                        | Approver decision                                          |
| ---------------------------------------------------- | ---------------------------------------------------------- |
| ![Draft request](docs/screenshots/draft-request.png) | ![Request decision](docs/screenshots/request-decision.png) |

| Event log                                    | Contained module crash                             |
| -------------------------------------------- | -------------------------------------------------- |
| ![Event log](docs/screenshots/event-log.png) | ![Module crash](docs/screenshots/module-crash.png) |

| Catalog on a phone                                      | Approvals on a phone                                        |
| ------------------------------------------------------- | ----------------------------------------------------------- |
| ![Catalog, mobile](docs/screenshots/catalog-mobile.png) | ![Approvals, mobile](docs/screenshots/approvals-mobile.png) |

More in [docs/screenshots](docs/screenshots) (sign-in, dark theme, feature flags, product dialog).

## Architecture

```mermaid
flowchart TB
  subgraph app["apps/shell"]
    shell["Shell: layout, routing, module loader,<br/>error boundaries, sign-in and session UI"]
  end
  subgraph modules["modules/* (lazy, one chunk group each)"]
    catalog["catalog"]
    requests["requests"]
    admin["admin"]
  end
  subgraph packages["packages/*"]
    contracts["contracts<br/>types, permissions, events, API schemas"]
    platform["platform<br/>event bus, session, flags, http"]
    ui["ui<br/>tokens and components"]
    mock["mock-api<br/>MSW handlers, synthetic data"]
  end

  shell --> catalog & requests & admin
  shell --> platform & ui & contracts
  catalog & requests & admin --> platform & ui & contracts
  platform --> contracts
  mock --> contracts
  shell -. "dynamic import at startup" .-> mock
  catalog -. "requests/item-added event" .-> requests
```

The allowed dependencies are defined once in
[`scripts/architecture/rules.ts`](scripts/architecture/rules.ts):

| Layer       | May import                                                      |
| ----------- | --------------------------------------------------------------- |
| `contracts` | nothing internal                                                |
| `ui`        | nothing internal                                                |
| `platform`  | `contracts`                                                     |
| `mock-api`  | `contracts`                                                     |
| modules     | `contracts`, `platform`, `ui` (`mock-api` in tests only)        |
| shell       | all of the above; `mock-api` only by dynamic import or in tests |

### Measurements

Gzip sizes of the production build from `npm run size` (17 December 2026). CI fails if a group
grows past its budget.

| Group                                    | What                                    | Gzip      | Budget |
| ---------------------------------------- | --------------------------------------- | --------- | ------ |
| `initial`                                | Shell, first load (includes sign-in)    | 133.87 kB | 140 kB |
| `module:catalog`                         | Catalog, first visit                    | 53.31 kB  | 58 kB  |
| `module:admin`                           | Admin, first visit                      | 50.45 kB  | 55 kB  |
| `module:requests`                        | Requests, first visit                   | 41.10 kB  | 45 kB  |
| `lazy:src/auth/SessionTimeoutDialog.tsx` | Inactivity dialog, loaded on first use  | 15.78 kB  | 18 kB  |
| `demo-backend`                           | Mock API and synthetic data (demo only) | 191.77 kB | 210 kB |

Module Federation comparison (first load: 156.0 kB bundled vs 265.6 kB federated) and how it was
measured: [ADR 0001](docs/adr/0001-module-federation.md).

## Tech stack

React 19, TypeScript 6, Vite 8, React Router 8, TanStack Query 5, zod 4, MSW 3, CSS Modules with
generated CSS custom properties, Vitest 5 with React Testing Library and axe, Playwright, ESLint
(type-aware), Prettier, npm workspaces, GitHub Actions.

## Getting started

Requires Node.js 22.22 or newer (the repo pins Node 24 in `.nvmrc`) and npm 10+.

```bash
nvm use
npm install
npm run dev
```

The console opens at http://localhost:5173. Data comes from the in-browser mock API; nothing
leaves the browser.

## Scripts

| Command                            | What it does                                                                   |
| ---------------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`                      | Shell dev server                                                               |
| `npm run build`                    | Production build of the shell                                                  |
| `npm run preview`                  | Serve the production build                                                     |
| `npm run check`                    | Everything CI's verify job runs: format, lint, arch, types, tests, build, size |
| `npm test`                         | Vitest across all workspaces                                                   |
| `npm run lint`                     | Type-aware ESLint, zero warnings allowed                                       |
| `npm run typecheck`                | TypeScript for every workspace                                                 |
| `npm run arch:check`               | Fail on imports that break the layer rules                                     |
| `npm run size`                     | Bundle size per chunk group against `scripts/bundle/budgets.json`              |
| `npm run e2e`                      | Playwright end-to-end tests on the production build (desktop and mobile)       |
| `npm run e2e:federation`           | Build the admin remote and federated shell, test them together                 |
| `npm run screenshots`              | Regenerate `docs/screenshots`                                                  |
| `npm run storybook -w @procura/ui` | Storybook for the design system on port 6006 (a11y addon included)             |
| `npm run build:storybook`          | Static Storybook into `apps/shell/dist/storybook`, served at `/storybook`      |

First run of the Playwright scripts: `npx playwright install chromium`.

## Testing

- **321 unit, component and integration tests** in 33 files (Vitest projects per workspace). Tests
  find elements by role and accessible name; component tests include axe checks.
- **Integration** tests run modules against the same MSW handlers the demo uses.
- **13 end-to-end tests** (Playwright, Chromium; 2 also run on a mobile viewport) cover the
  purchase flow across modules and roles, admin flags and event log, module isolation, sign-in
  with return to the requested page, a single refresh for concurrent expired requests, a refused
  refresh token, and the inactivity timeout (with Playwright's clock). The same suite passed
  against the live deployment on 17 December 2026.
- **2 federation tests** load the admin module from a separate origin and recover from an outage.

## Repository layout

```
apps/shell/          application shell
modules/catalog/     product catalog
modules/requests/    draft, my requests, approvals
modules/admin/       permissions, feature flags, event log
packages/contracts/  shared types, permissions, events, API schemas (zod)
packages/platform/   event bus, session, flags, http client, React bindings
packages/ui/         design tokens and components
packages/mock-api/   MSW handlers and synthetic data
scripts/             architecture check and bundle budgets
e2e/                 Playwright tests
docs/adr/            architecture decision records
```

## Live demo

https://frontend-architecture-showcase.vercel.app, with Storybook at
[/storybook/](https://frontend-architecture-showcase.vercel.app/storybook/).

The app is a static build (the mock API runs in the browser), so any static host works.
`vercel.json` configures Vercel: build the shell and Storybook into `apps/shell/dist`, rewrite
client-side routes to `index.html`, serve `mockServiceWorker.js` without caching, and send
`X-Frame-Options: DENY` everywhere except Storybook, whose preview is a same-origin iframe.

## Limitations

- **The authentication is a mock.** No passwords; the "server" that issues and checks tokens runs
  in the same browser, so it protects nothing. The refresh token sits in `localStorage`, which a
  real app should not do (an `httpOnly` cookie is the usual answer). It exists to exercise the
  client-side session handling. ([ADR 0006](docs/adr/0006-mock-auth-and-sessions.md))
- **No real backend.** Data lives in each visitor's `localStorage`.
- **Service workers required.** In a browser that blocks them, the console renders with API error
  states instead of data.
- **English only, one currency (USD).** No i18n.
- **Module Federation is a measured experiment**, not the default build (ADR 0001).
- **Accessibility** is checked with axe in component tests and by keyboard and screen layout
  reviews during development; it has not had an audit with assistive-technology users.
- **No automated visual regression tests.** Screenshots are regenerated and reviewed by eye.
- **End-to-end tests run in Chromium only.**

## How this was built

Built with AI-assisted development (Claude Code). I defined the scope and architecture, reviewed every change, and can walk through each design decision.

## Data and licensing

All names (Procura, Kestrel Supply Co., personas, suppliers), products and prices are invented
and generated from a seeded random source. No company code, data or branding is used.

Code: [MIT](./LICENSE). Public Sans is used under the SIL Open Font License 1.1.
