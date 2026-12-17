# ADR 0003: Modules communicate through a typed in-memory event bus

- Status: accepted
- Date: 2026-12-11
- Context: phase 4 (requests module), extended in phase 6 (event log)

## Context

Adding an item in the catalog must add a line to the draft request, which
the requests module owns. The catalog cannot import the requests module
(ADR 0002), and the draft must update even when the requests screens have
never been opened.

Options considered:

1. Shared global store (Redux-style) that both modules write to. Couples
   both modules to one state shape and makes ownership unclear.
2. Each module calls the other's API. Couples them at runtime and needs a
   service registry.
3. **A typed event bus.** The sender describes what happened; the owner
   decides what to do.

## Decision

`packages/contracts/src/events.ts` defines `AppEventMap`, one entry per
event type with its payload type (`requests/item-added`,
`requests/submitted`, `session/role-changed`, `notifications/toast`, and
`session/expired` since ADR 0006). The
platform's `createEventBus` is typed by that map, so an unknown event type
or a wrong payload is a compile error.

- The requests module subscribes from its manifest's `background` hook, so
  it handles `requests/item-added` while its UI is not loaded.
- `listenerCount` tells a sender whether anyone handles an event. Before
  emitting `requests/item-added`, the catalog checks it and, when the
  requests module is switched off, warns that the item was not added
  instead of dropping it silently.
- `tap()` lets the admin event log observe every event without counting as a
  handler.
- A handler that throws is reported and does not stop other handlers.

## Consequences

- The contract is the event list. Adding an event type means a reviewed
  change to `contracts`, and `APP_EVENT_TYPES` has a compile-time check
  that it lists every type.
- Events are fire-and-forget and in memory. There is no persistence or
  replay; durable state lives in the mock API.
- The admin event log shows the real traffic between modules, which makes
  the architecture visible in the running app.
