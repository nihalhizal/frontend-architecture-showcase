# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: the staff of a fictional mid-size distributor, **Kestrel Supply Co.**, who use **Procura** daily to buy operating supplies.

- **Requester**: browses the supplier catalog, builds a draft purchase request and submits it.
- **Approver**: reviews submitted requests and approves or rejects them.
- **Administrator**: manages role permissions and feature flags for the console.

Secondary: hiring teams and tech leads evaluating the project as a portfolio piece. They read the architecture story in the README and the ADRs; in the app, the Console overview page explains what each module is and why it is available, and the side rail labels all data as synthetic; the main UI is designed for the fictional daily user, not for them.

## Product Purpose

Procura is a procurement console split into independently owned feature modules (catalog, requests, admin) composed by an application shell through typed contracts. As a product, it lets a requester go from finding an item to a submitted request quickly and safely. As a portfolio piece, it demonstrates contract-driven frontend architecture: module boundaries, cross-module events, permission-aware navigation, feature flags and per-module failure isolation.

Success: the core flows (catalog → request → approval, role switching, admin flags) work end to end on a live demo, and the architecture claims are verifiable in code, tests and measurements.

## Positioning

Most micro-frontend demos are "hello world" remotes. Procura is a realistic product where the module boundary is a contract, not a bundler setting: the same `FeatureModule` manifest is composed at build time today and can be composed at runtime without changes to the modules.

## Operating Context

- Used on desktop during office work; must remain fully usable on tablets and phones.
- Dense, repeated tasks: scanning product lists, comparing prices, editing quantities, reviewing requests.
- Roles are switched from within the demo (no real authentication).

## Capabilities and Constraints

- Stack: React 19, TypeScript, Vite, npm workspaces, React Router, TanStack Query, MSW (in-browser mock API), Zod; own `ui` design-system package (CSS Modules + CSS custom properties).
- Light and dark themes.
- UI language: English.
- No real backend, no real authentication, no i18n, no payments.
- Money is handled in minor units, single currency (USD).

## Brand Commitments

- Product name "Procura" and company name "Kestrel Supply Co." are fictional and original.
- No real company names, logos, people or customer data. All personas and data are synthetic.

## Evidence on Hand

- None beyond the code itself. Do not fabricate customers, testimonials, usage numbers or performance figures; performance claims must come from measurements committed with the repo.

## Product Principles

1. Task first: every screen serves a requester, approver or admin completing real work.
2. Permissions, not roles, decide what is shown; denied actions explain why instead of vanishing silently where that helps the user.
3. Failure is contained and explained: loading, empty and error states are designed, and a broken module never takes the console down.
4. Honest demo: synthetic data is labelled as such; nothing pretends to be a real company.

## Accessibility & Inclusion

Target: WCAG 2.2 AA. Full keyboard operation, visible focus, sufficient contrast in both themes, minimum target sizes, reduced-motion support, and automated axe checks in tests.
