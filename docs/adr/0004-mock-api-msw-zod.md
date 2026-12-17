# ADR 0004: The demo backend is an in-browser mock API, validated with zod

- Status: accepted
- Date: 2026-12-11
- Context: phase 3

## Context

The project must run as a static live demo with no server, real account or
secret, yet behave like an app that talks to an API: latency, errors,
validation, authorization and data that survives a reload.

## Decision

- `packages/mock-api` implements the HTTP API with MSW handlers: catalog
  (604 synthetic items from a seeded generator), purchase requests,
  approvals and a demo reset.
- It runs in the browser through a service worker, also in production
  builds. The shell imports it dynamically before the first render, so MSW
  and the synthetic data stay out of the initial bundle (measured as the
  separate `demo-backend` budget group).
- The server side enforces permissions for the caller (first identified by
  a demo persona header, since ADR 0006 by a bearer token), so the UI
  hiding an action is not the only guard. Submitted requests persist in
  `localStorage`.
- Every response is parsed with a zod schema from `packages/contracts/api`
  before the UI sees it (`requestJson` in `packages/platform/src/http.ts`).
  A response that does not match is an error, not silently wrong data.
- Tests use the same handlers through `msw/node`, so unit, integration and
  end-to-end tests exercise one API implementation.

## Consequences

- The whole app deploys as static files. Swapping in a real backend means
  serving the same endpoints; modules do not change.
- Data is per browser. Two visitors never see each other's requests.
- A browser that blocks service workers gets the console with API error
  states rather than data; the app does not crash.
- All data is synthetic. No real company, person or price is used.
