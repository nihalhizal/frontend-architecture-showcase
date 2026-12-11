---
name: Procura
description: A procurement console that reads like a well-thumbed industrial supply price book.
colors:
  ground: '#F7F5EF'
  surface: '#FFFFFF'
  surface-sunken: '#F0EDE4'
  band: '#E7E2D3'
  ink: '#14171A'
  ink-muted: '#4A5257'
  rule: '#D6D1C2'
  rule-strong: '#14171A'
  border-control: '#767C80'
  shell: '#1F5C46'
  on-shell: '#F7F5EF'
  accent: '#1F5C46'
  tab-catalog: '#1F5C46'
  tab-requests: '#C9A227'
  tab-admin: '#4F5D67'
  success: '#28603A'
  success-bg: '#E2EEDF'
  warning: '#6E5200'
  warning-bg: '#F6EBC2'
  danger: '#9A3412'
  danger-bg: '#F7E3DA'
  info: '#2B5675'
  info-bg: '#E0EAF1'
  ground-dark: '#121513'
  surface-dark: '#1A1E1B'
  ink-dark: '#ECE9E0'
  shell-dark: '#163F31'
  accent-dark: '#6DBA94'
typography:
  page-title:
    fontFamily: 'Public Sans Variable, Public Sans, system-ui, sans-serif'
    fontSize: '1.75rem'
    fontWeight: 800
    lineHeight: 1.2
  section-title:
    fontFamily: 'Public Sans Variable, Public Sans, system-ui, sans-serif'
    fontSize: '1rem'
    fontWeight: 650
    lineHeight: 1.35
  body:
    fontFamily: 'Public Sans Variable, Public Sans, system-ui, sans-serif'
    fontSize: '0.875rem'
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: 'Public Sans Variable, Public Sans, system-ui, sans-serif'
    fontSize: '0.75rem'
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: '0.06em'
  code:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    fontSize: '0.75rem'
    fontWeight: 400
    lineHeight: 1.35
rounded:
  none: '0'
  sm: '2px'
spacing:
  '1': '4px'
  '2': '8px'
  '3': '12px'
  '4': '16px'
  '6': '24px'
  '8': '32px'
  '12': '48px'
components:
  button-primary:
    backgroundColor: '{colors.accent}'
    textColor: '{colors.surface}'
    rounded: '{rounded.none}'
    padding: '0 16px'
    height: '40px'
  button-secondary:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    padding: '0 16px'
    height: '40px'
  button-danger:
    backgroundColor: '{colors.danger}'
    textColor: '{colors.surface}'
    rounded: '{rounded.none}'
    padding: '0 16px'
    height: '40px'
  input:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.none}'
    height: '40px'
  section-band:
    backgroundColor: '{colors.band}'
    textColor: '{colors.ink}'
  shell-bar:
    backgroundColor: '{colors.shell}'
    textColor: '{colors.on-shell}'
    height: '56px'
---

# Design System: Procura

## Overview

**Creative North Star: "The Supply Price Book"**

Procura is a working console for buying operating supplies, and it is drawn from the printed catalogs that trade buyers have always used: warm catalog stock, dense numbered rows, section bands, thumb-index tabs and plain labelled marks. It is an Operate surface: the visitor is there to finish a task, so brand lives in precise details (rules, bands, tab colours, tabular figures), never in decoration.

The system refuses the white-card SaaS dashboard with a blue accent. There are no gradients, no rounded cards with soft shadows, no hero metrics. Hierarchy comes from rules of different weight, from type weight and from the module's tab colour.

All of it lives in `packages/ui`: tokens are generated from `packages/ui/src/tokens/{palette,scales}.ts` into `tokens.css` (with a contrast test), and every module consumes them through CSS custom properties.

**Key Characteristics:**

- Warm paper ground, near-black ink, one committed green shell bar.
- Each module owns an index-tab colour: catalog green, requests ochre, admin slate.
- One grotesque (Public Sans) with tabular figures for every number.
- Square corners; hairline rules inside tables, heavy rules above them.
- Light and dark themes with the same structure.

## Colors

Flat colour only. Every pairing is contrast-checked in `tokens.test.ts` against WCAG 2.2 AA.

### Primary

- **Catalog Green** (`#1F5C46`, dark `#6DBA94`): the shell bar, primary buttons, the catalog module's tab.

### Secondary

- **Ochre** (`#C9A227`): the requests module's tab and its section rule. Never text on light ground; text on ochre is ink.
- **Slate** (`#4F5D67`): the admin module's tab and section rule.

### Neutral

- **Catalog Stock** (`#F7F5EF`): the page ground. Surfaces (`#FFFFFF`) sit on it for tables and panels; the sunken tone (`#F0EDE4`) is the side rail; the band tone (`#E7E2D3`) is table section bands.
- **Ink** (`#14171A`), muted ink (`#4A5257`) for secondary text, rule (`#D6D1C2`) for hairlines.

Status pairs (success, warning, danger, info) each have a tinted background and a dark foreground, used only for status marks and messages.

### Named Rules

**The Tab Colour Rule.** A module's colour appears only where it identifies that module: the side-nav group square, the rule under the module's page header, and request id marks. It is never used for generic emphasis.

## Typography

**Body Font:** Public Sans Variable (self-hosted via `@fontsource-variable/public-sans`), system sans fallback. Code: platform monospace, used only for real identifiers (flag keys, event types, JSON).

**Character:** a sober public-sector grotesque; numbers always tabular so prices and quantities line up.

### Hierarchy

- **Page title** (800, 1.75rem, 1.2): one per page.
- **Section title** (650, 1rem): panels, dialogs, "Your decision".
- **Body** (400, 0.875rem, 1.5): table cells, form text, descriptions.
- **Label** (650, 0.75rem, uppercase, tracked): table column headers, side-nav group names and stacked-row labels on narrow screens. Labels name data; they never sit above a heading as an eyebrow.

## Layout

A 56px shell bar, a 15rem side rail and the page. Spacing comes from a 4px scale (`--space-*`). Below 56rem the rail becomes a menu panel behind a button.

Tables are the main layout. `DataTable` uses a container query: below 36rem of its own width, each row stacks into a labelled block, with the row header (or a `stackedTitle` column) as the title. Sortable headers become a sort bar. Table roles are set explicitly, so stacking does not change the semantics.

## Elevation & Depth

Flat. Depth is told by rules and tone, not shadows: heavy rule above a table, hairlines between rows, the band tone for sections, the sunken tone for the rail. The only shadow is `--shadow-overlay` on dialogs and toasts, which really do float above the page.

## Shapes

Square corners everywhere (`--radius-none`); `--radius-sm` (2px) only on small code marks. Controls are 40px tall (`--control-md`); compact controls are 32px.

## Components

### Buttons

Square, 40px, semibold. Primary is green, secondary is surface with a control border, danger is rust, and ghost has no fill. An icon leads the label where it helps recognition (Approve, Reject, Try again).

### Status marks (Badge)

A rectangle with a tinted background, a 1px border in the foreground tone and a short label ("In stock · 120", "Pending approval"). Never colour alone: the word carries the state.

### Inputs / Fields

Square, 40px, with a control border that turns ink on focus plus a visible focus ring. The invalid state (danger border plus inset ring) appears only after interaction (`:user-invalid`) or when the field is marked `aria-invalid` after a submit.

### Navigation

A green shell bar holds the brand, role switcher and theme toggle. The side rail groups links under module names, each with its tab-colour square. **Signature:** the active link is a thumb-index tab: it takes the page ground and covers the rail's edge rule, so it opens into the page it names.

### Section band (DataTable)

Grouped tables open each group with a band-tone row: an ink code chip ("ELE"), the group name and a count. This is the price book's section divider.

## Do's and Don'ts

### Do:

- **Do** use tabular figures and right-align every number column.
- **Do** separate sections with rules of different weight, not with cards or shadows.
- **Do** give every status a word, not only a colour.
- **Do** keep the module's tab colour to identity marks.

### Don't:

- **Don't** use gradients, glass, soft rounded cards or a blue SaaS accent.
- **Don't** put an eyebrow or kicker label above a heading.
- **Don't** mark active or selected items with a thick coloured side stripe; use the index-tab treatment.
- **Don't** use monospace for anything but identifiers, code and JSON.
- **Don't** show red on a field the user has not touched yet.
