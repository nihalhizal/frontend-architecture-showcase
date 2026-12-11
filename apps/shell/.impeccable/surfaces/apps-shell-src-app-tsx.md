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
