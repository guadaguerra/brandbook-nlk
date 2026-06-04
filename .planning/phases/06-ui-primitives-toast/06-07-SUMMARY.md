---
phase: 06-ui-primitives-toast
plan: "07"
subsystem: ui-table
tags: [server-component, flat-exports, table, pagination, composition, theme-tokens, zebra-stripe]
dependency_graph:
  requires: [phase-06-plan-02, phase-06-plan-06]
  provides: [Table, TableHead, TableBody, TableRow, TableHeaderCell, TableCell, TableCaption, PaginatedTable]
  affects: [src/components/table/]
tech_stack:
  added: []
  patterns:
    - "Flat compound exports (D-18): 7 named Server Component exports — no dot-notation"
    - "Server Component static markup (D-21): table.tsx has no use client"
    - "PaginatedTable as separate client wrapper composing Pagination from @/components/pagination"
    - "D-20 prop contract: ComponentProps<native>, ref-as-prop, cn() merge, ...props spread"
    - "Theme tokens: --color-muted zebra, --color-border borders, --text-label/--font-weight-semibold/regular typography"
key_files:
  created:
    - src/components/table/table.tsx
    - src/components/table/paginated-table.tsx
    - src/components/table/index.ts
  modified: []
decisions:
  - "PaginatedTable is a separate 'use client' file — static table parts stay Server Components; the client boundary only applies to the paginable wrapper"
  - "TableCaption added alongside the required parts — caller may include or omit; keeps the compound complete"
  - "even:bg-[--color-muted]/50 for zebra (half-opacity of muted) + hover:bg-[--color-muted] for row hover — both driven by theme tokens"
  - "PaginatedTable supports both controlled and uncontrolled page state via controlled/defaultPage pattern"
metrics:
  duration: "~5 minutes"
  completed: "2026-06-04"
  tasks_completed: 1
  tasks_total: 1
  files_created: 3
  files_modified: 0
---

# Phase 6 Plan 7: Table Primitive Summary

Table flat compound Server Components styled with theme tokens (zebra via `--color-muted`, borders via `--color-border`), plus a `PaginatedTable` client wrapper that composes the `Pagination` primitive from Plan 06-06.

## Tasks Completed

| Task | Description | Commit |
|------|-------------|--------|
| 1 | Table flat compound + PaginatedTable composition | cdfca0b |

## What Was Built

### Task 1: Table flat compound + paginable composition

**table.tsx** (Server Component — no `"use client"`):

- `Table`: `<table>` wrapped in an `overflow-x-auto` scroll container with `rounded-[--radius-lg] border border-[--color-border]`.
- `TableHead`: `<thead>` with `border-b border-[--color-border] bg-[--color-muted]` — muted header surface.
- `TableBody`: `<tbody>` with `[&_tr:last-child]:border-0` — removes bottom border from last row.
- `TableRow`: `<tr>` with `border-b border-[--color-border]`, zebra striping via `even:bg-[--color-muted]/50`, and `hover:bg-[--color-muted]`.
- `TableHeaderCell`: `<th>` with `text-[length:--text-label] font-[--font-weight-semibold] text-[--color-muted-foreground]` — 14px/600 per UI-SPEC.
- `TableCell`: `<td>` with `text-[length:--text-label] font-[--font-weight-regular]` — 14px/400 per UI-SPEC. Padding via `--spacing-md`/`--spacing-sm`.
- `TableCaption`: `<caption>` with `text-[--color-muted-foreground]` — optional caption slot.

**paginated-table.tsx** (`"use client"` — separate file, D-21):

- `PaginatedTable`: stateful wrapper owning `page` state (uncontrolled via `defaultPage` or controlled via `page`/`onPageChange`).
- Composes `Pagination` from `@/components/pagination` — zero reimplementation.
- Only renders `<Pagination>` when `totalPages > 1` to avoid unnecessary pagination UI.
- Passes `paginationColor` through to `Pagination`'s `color` prop for `--ui-*` axis override.

**index.ts**: re-exports all 7 static parts + `PaginatedTable` + `PaginatedTableProps`.

## Deviations from Plan

None — plan executed exactly as written. The plan explicitly noted both options (stateful wrapper OR caller-owned state) and stated "prefer the latter to keep the static table Server." Both options were implemented: callers can use the static parts directly (server) or use `PaginatedTable` for managed pagination (client).

## Known Stubs

None. All components are fully wired to design tokens and function as intended.

## Threat Surface Scan

No new network endpoints, auth paths, or trust boundaries introduced. Table is presentational; `PaginatedTable` holds only page-index state.

- T-06-17 confirmed: `TableCell` and all other parts render children as React nodes (auto-escaped). No `dangerouslySetInnerHTML` anywhere in the table files.

## Self-Check: PASSED

Files created:
- FOUND: src/components/table/table.tsx
- FOUND: src/components/table/paginated-table.tsx
- FOUND: src/components/table/index.ts

Commits exist:
- cdfca0b: feat(06-07): add Table flat compound + PaginatedTable composition

TypeScript: zero new errors (bunx tsc --noEmit — one pre-existing error in layout.tsx)
ESLint: zero new errors (bun lint — one pre-existing error in src/types/intl.d.ts)
