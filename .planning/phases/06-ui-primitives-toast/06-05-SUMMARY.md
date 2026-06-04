---
phase: 06-ui-primitives-toast
plan: "05"
subsystem: components
tags: [ui-primitives, server-components, cva, tokens, card, badge, alert, skeleton, kbd, empty-state, avatar, breadcrumb]
dependency_graph:
  requires: ["06-02", "06-03"]
  provides: [Card, CardHeader, CardContent, CardFooter, Badge, Alert, Skeleton, Kbd, EmptyState, Avatar, Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage]
  affects: [src/components/, Phase 06 showcase (06-08)]
tech_stack:
  added: []
  patterns:
    - "Flat compound exports (D-18): Card → Card/CardHeader/CardContent/CardFooter, Breadcrumb → 6 named exports"
    - "Server Component presentational layer (D-21): no use client in any of the 8 primitives"
    - "CVA color axis (D-09): Badge/Alert carry --ui-bg/--ui-fg/--ui-border via .color-{name} classes"
    - "D-20 prop contract: ComponentProps<native>, ref-as-prop, cn() merge, ...props spread throughout"
    - "Async Server Component for i18n: Breadcrumb uses getTranslations for aria-label"
    - "Hand-rolled Avatar: <img> + initials fallback, no Base UI dependency"
key_files:
  created:
    - src/components/card/card.tsx
    - src/components/card/index.ts
    - src/components/skeleton/skeleton.tsx
    - src/components/skeleton/index.ts
    - src/components/kbd/kbd.tsx
    - src/components/kbd/index.ts
    - src/components/badge/badge.variants.ts
    - src/components/badge/badge.tsx
    - src/components/badge/index.ts
    - src/components/alert/alert.variants.ts
    - src/components/alert/alert.tsx
    - src/components/alert/index.ts
    - src/components/empty-state/empty-state.tsx
    - src/components/empty-state/index.ts
    - src/components/avatar/avatar.tsx
    - src/components/avatar/index.ts
    - src/components/breadcrumb/breadcrumb.tsx
    - src/components/breadcrumb/index.ts
  modified: []
decisions:
  - "Alert default body: accepted as children prop (not async getTranslations in Alert itself) — callers are already Server Components with translation access; keeps Alert synchronous and composable"
  - "Breadcrumb is the single async component: needs getTranslations for aria-label=ui.breadcrumb.label — unavoidable since it owns the landmark semantics"
  - "Avatar uses <span> wrapper (not <div>) to stay inline-friendly; img inside span; initials via sr-only span for accessibility"
  - "EmptyState uses ReactNode for heading/body (not string) — allows callers to pass JSX or strings interchangeably"
metrics:
  duration: "~4 minutes"
  completed_date: "2026-06-04"
  tasks_completed: 3
  files_created: 18
---

# Phase 06 Plan 05: Presentational Server Component Primitives Summary

Eight token-driven Server Components — Card (flat compound), Badge, Alert, Skeleton, Kbd, EmptyState, Avatar (hand-rolled), Breadcrumb (flat compound + async i18n) — all following the Button mold's D-20 prop contract and consuming the --ui-* color axis from globals.scss.

## What Was Built

**Task 1 — Card + Skeleton + Kbd (commit 48b340f)**

- `Card`: flat compound with `Card/CardHeader/CardContent/CardFooter` (D-18). Token-driven: `rounded-[--radius-lg] border-[--color-border] bg-[--color-card] shadow-[--shadow-sm]`. Header/Content/Footer use `--spacing-lg` paddings.
- `Skeleton`: `animate-pulse bg-[--color-muted] motion-reduce:animate-none` (D-05). Simple div accepting D-20 contract.
- `Kbd`: `<kbd>` element, `rounded-[--radius-sm] border-[--color-border] bg-[--color-muted]`, monospace, `--text-label` (14px) `--font-weight-medium` (500).

**Task 2 — Badge + Alert with color axis (commit fc50aa5)**

- `Badge`: CVA with solid/soft/outline variants + sm/md sizes. Color axis via `--ui-bg/--ui-fg/--ui-border`. `data-color` via `.color-{name}` class. 14px/500 (control label weight, D-23 typography decision).
- `Alert`: CVA with solid/soft/outline variants. `role="alert"`, default `color="danger"` (T-06-11). Accepts `icon` (D-24 component), `title`, `children` body. Body copy is caller responsibility — no `useTranslations` client hook (D-21 preserved).

**Task 3 — EmptyState + Avatar + Breadcrumb (commit ea4994c)**

- `EmptyState`: icon/heading/body/action slots. Icon received as ReactNode component (D-24). `--spacing-2xl` vertical padding. Default copy from caller.
- `Avatar`: hand-rolled `<img>` + initials fallback (Open Q4 decision — stays Server Component). `getInitials()` derives 2-letter monogram. `sr-only` span for screen reader label (T-06-12). Four sizes via `sizeClasses` map.
- `Breadcrumb`: async Server Component for `getTranslations("ui.breadcrumb")` aria-label. Six flat exports (D-18): `Breadcrumb/BreadcrumbList/BreadcrumbItem/BreadcrumbLink/BreadcrumbSeparator/BreadcrumbPage`. `BreadcrumbPage` uses `aria-current="page"` and `--color-foreground` (not accent, per UI-SPEC).

## Deviations from Plan

None - plan executed exactly as written. The one planner-ambiguity ("Alert default body via getTranslations OR accept as props") was resolved in favor of caller-passed props to keep Alert synchronous and simpler to compose.

## Threat Surface Scan

No new network endpoints, auth paths, or trust boundaries introduced. All components are static Server Components with pure React node rendering.

All threat model mitigations confirmed:
- T-06-10: No `dangerouslySetInnerHTML` anywhere — all children are React nodes (auto-escaped)
- T-06-11: Alert default body is generic i18n copy (`ui.error.generic`) passed by caller — no raw error internals leaked
- T-06-12: Avatar requires `alt` prop (TypeScript enforced), `aria-current="page"` on BreadcrumbPage

## Known Stubs

None. All components are fully wired to design tokens and function as intended.

## Self-Check: PASSED

Files exist:
- `src/components/card/card.tsx` — FOUND
- `src/components/badge/badge.variants.ts` — FOUND
- `src/components/alert/alert.tsx` — FOUND
- `src/components/skeleton/skeleton.tsx` — FOUND
- `src/components/kbd/kbd.tsx` — FOUND
- `src/components/empty-state/empty-state.tsx` — FOUND
- `src/components/avatar/avatar.tsx` — FOUND
- `src/components/breadcrumb/breadcrumb.tsx` — FOUND

Commits exist:
- `48b340f` — feat(06-05): Card, Skeleton, Kbd as Server Components
- `fc50aa5` — feat(06-05): Badge and Alert with color axis as Server Components
- `ea4994c` — feat(06-05): EmptyState, Avatar, Breadcrumb as Server Components
