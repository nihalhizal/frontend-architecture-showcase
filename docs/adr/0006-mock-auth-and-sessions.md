# ADR 0006: Mock authentication with real session handling in the client

- Status: accepted
- Date: 2026-12-17
- Context: after phase 9; replaces the "Viewing as" role picker

## Context

Until now the visitor picked a role from a select in the header and the
mock API trusted a demo user header. That showed role-based access but none
of the session work an enterprise frontend does: attaching tokens, renewing
them when they expire, coping with several requests failing at once,
sending the visitor to sign in and back, and signing out after inactivity.

The demo has no backend and must stay one (ADR 0004). Anything security
related therefore has to be simulated, and must not be presented as more
than that.

Options considered:

1. **Keep the role picker.** Simple, but shows nothing about session
   handling.
2. **A real identity provider** (OAuth/OIDC with a hosted tenant). Real
   security, but it needs accounts, secrets and a backend, and visitors
   would have to sign up to look at a portfolio piece.
3. **Mock tokens issued by the mock API**, with the client written as it
   would be against a real API. Chosen.

## Decision

**The mock API** (`packages/mock-api/src/auth.ts`) issues opaque random
tokens, not JWTs, so nothing in the client decodes or trusts token
contents.

- `POST /api/auth/login` takes a demo user id and a demo timing and returns
  a short-lived access token and a refresh token.
- Every other route checks `Authorization: Bearer …` first (401
  `token_expired`), then the role's permission (403).
- `POST /api/auth/refresh` rotates: the old refresh token is deleted
  whether or not it is still valid, so each one works once. An unknown,
  reused or expired one gets 401 `session_expired`.
- Lifetimes are short and adjustable for the demo: "standard" (access
  5 min, refresh 30 min, idle sign-out 15 min) and "fast" (30 s, 3 min,
  90 s), defined in `packages/contracts/src/auth.ts`.

**The platform** (`packages/platform/src/auth.ts`) owns the client side, so
modules never see a token:

- The access token is kept in memory only. The refresh token, user id and
  timing are kept in localStorage so a reload restores the session.
- `requestJson` sends through the auth service's `fetch`, which adds the
  bearer token. On a 401 it refreshes and retries the request once.
- **Single flight:** concurrent refreshes share one promise. When three
  requests fail together, one refresh request is made and all three retry
  with the new token. A 401 that arrives after another request has already
  renewed the token retries without refreshing again.
- When the refresh is refused, the session ends: tokens are dropped and
  `session/expired` is emitted on the event bus (ADR 0003).
- `createIdleTimer` is framework-agnostic: one timer re-armed at each
  boundary (active, warning, timed out). Ordinary input is ignored once the
  warning is showing; only "Stay signed in" restarts it.

**The shell** renders the parts that need UI:

- `/login` lists the three fictional users and the timing choice.
- `RequireAuth` guards every other route and sends signed-out visitors to
  `/login?returnTo=…`. After an expiry or an idle sign-out the page says
  why.
- After signing in, the visitor goes to `returnTo` only when it is a path
  in this app that the role can open with the current feature flags
  (checked against the module manifests). Otherwise they go to the role's
  landing page: requester `/catalog`, approver `/requests/approvals`,
  admin `/admin`. Other origins and protocol-relative URLs are never
  followed.
- The timeout warning is an `alertdialog` with focus on "Stay signed in".
  The countdown is visible every second but read out only at 60, 30 and
  10 seconds.

## What this is not

This is **not** a security boundary, and the README says so.

- The "server" runs in the visitor's own browser. Anyone can read its code
  and its storage, and can call the handlers with any token they like.
- There are no passwords, and anyone can sign in as any demo user.
- The refresh token sits in localStorage, which any script on the page can
  read. A production app would keep it in an `httpOnly`, `Secure`,
  `SameSite` cookie set by the server, so page scripts never see it, and
  would protect it against CSRF. The client code would barely change:
  `refresh()` would post without a body, and the server would read the
  cookie.
- Real deployments would also need server-side session revocation, rate
  limits and audit logging, none of which a mock can show.

## Consequences

- Session handling is tested the way it behaves: unit tests for the single
  flight and the refused refresh with a fake server, shell integration
  tests for redirects and the timeout dialog, and Playwright tests where
  `page.clock` moves both the client timers and the mock API's token clock.
  This works because MSW handlers run on the page's main thread.
- Modules lost the `userId` argument on API calls: the token says who is
  calling. Query keys still include the user id so caches never mix users.
- The header's persona select now signs in as another demo user with new
  tokens. The overview still lists what each role can open.
- When a session ends, the query cache is cleared, so nothing fetched for
  one user is shown to the next. Switching user from the header relies on
  the per-user query keys instead.
