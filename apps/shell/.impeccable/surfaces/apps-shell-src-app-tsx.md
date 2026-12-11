---
version: 1
slug: "apps-shell-src-app-tsx"
primary_target: "apps/shell/src/App.tsx"
related_targets: ["packages/ui"]
---

# Procura console — surface brief

Scope: the whole console (shell + catalog, requests, admin modules) and its `@procura/ui` design system. Mode: Operate. Build path: code-led.

Audience and job: Kestrel Supply Co. staff (requester, approver, admin) finding items, building and approving purchase requests. Desktop first, fully usable on tablet and phone.

## Direction contract

THESIS: The console reads like a well-thumbed industrial supply price book: dense, sectioned, numbered, fast to scan. It refuses the white-card SaaS dashboard with a blue accent.

OWN-WORLD: Warm catalog stock ground, near-black ink, a committed catalog-green shell bar; each module owns an index-tab colour (catalog green, requests ochre, admin slate). One workhorse grotesque (Public Sans) with tabular figures; square corners; flat colour; hairline rules inside tables, heavy section rules above them.

STORY: The user always knows which section of the book they are in, scans rows of SKUs and prices, adds lines to a request, and sees state as plain labelled marks.

FIRST VIEWPORT: Green top bar (brand, search, module links, role switcher). Active module link drops an index tab in its colour onto the page. Section header with its number, then filters, then a grouped table with tinted section bands. Primary action per row at the right edge.

FORM: Supply Price Book, my top-ranked grounded candidate (1 of 7), chosen as IMPECCABLE'S PICK; seed:f0f3b904cffe2674. Signature move: thumb-index tabs and numbered section bands.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Finish review (phase 9, inline pass)

disposition: fix → fixes applied. Floor: the active side-nav link carried a 4px coloured side stripe; it is now a true index tab (page ground, covers the rail rule). Untouched required fields showed red; invalid styling now waits for `:user-invalid`. Mobile tables scrolled sideways and hid price and stock; `DataTable` now stacks rows under a 36rem container.

Recorded adaptations of FIRST VIEWPORT, with their evidence:
- Module links live in a side rail, not the top bar: navigation is contributed by each module's manifest and grows per role; a rail holds grouped, permission-filtered links where a bar cannot (product truth: PRODUCT.md, permission-aware navigation).
- Search lives in the catalog page, not the shell bar: search is catalog-owned, and a shell-level search would need a cross-module contract that does not exist (architecture: modules never import each other).
- Section headers carry no number: the craft floor refuses section numbers that carry no information; section bands carry a category code (ELE, SAF) instead.
- No per-row "add" button: quantity and pack size are chosen before adding, so the row's item link opens the product dialog where the action lives.

DESIGN.md and `.impeccable/design.json` written from the shipped tokens.
