---
phase: 06-ui-primitives-toast
plan: "06"
subsystem: ui-overlays-navigation
tags: [base-ui, dialog, modal, sheet, drawer, popover, tooltip, menu, tabs, pagination, css-animation, reduced-motion, i18n, flat-exports]
dependency_graph:
  requires: [phase-06-plan-02, phase-06-plan-03]
  provides: [modal-dialog-sheet-popover-primitives, tooltip-menu-tabs-primitives, pagination-component]
  affects: [src/components/modal/, src/components/dialog/, src/components/sheet/, src/components/popover/, src/components/tooltip/, src/components/menu/, src/components/tabs/, src/components/pagination/]
tech_stack:
  added: []
  patterns: [base-ui-headless-wrapper, css-first-animation-data-attrs, flat-named-exports, hand-rolled-pagination, motion-reduce-degrade, ui-color-axis]
key_files:
  created:
    - src/components/dialog/dialog.tsx
    - src/components/dialog/index.ts
    - src/components/modal/modal.tsx
    - src/components/modal/index.ts
    - src/components/sheet/sheet.tsx
    - src/components/sheet/index.ts
    - src/components/popover/popover.tsx
    - src/components/popover/index.ts
    - src/components/tooltip/tooltip.tsx
    - src/components/tooltip/index.ts
    - src/components/menu/menu.tsx
    - src/components/menu/index.ts
    - src/components/tabs/tabs.tsx
    - src/components/tabs/index.ts
    - src/components/pagination/pagination.tsx
    - src/components/pagination/pagination.variants.ts
    - src/components/pagination/index.ts
  modified:
    - src/components/sheet/sheet.tsx (lint fix: SheetProps interface to type alias)
decisions:
  - "Sheet uses @base-ui/react/drawer (not Dialog+side-CSS) — Base UI v1.5 Drawer provides cleaner edge-slide behavior with purpose-built API vs reinventing with Dialog"
  - "Modal is a thin semantic preset over Dialog parts (no Base UI re-import) — Base UI imported only once in dialog.tsx (D-01); modal.tsx just composes Dialog exports"
  - "Tabs exposes TabsIndicator as a separate named export — consumer may choose to include or omit the animated active indicator"
  - "Pagination is fully hand-rolled with no Base UI (per UI-SPEC) — simple client component with buildPageRange + ellipsis logic, lucide icons, 44px touch targets"
  - "Menu highlighted state uses data-[highlighted]:bg-[--ui-bg]/10 + data-[highlighted]:text-[--ui-bg] — accent tint driven by --ui-* axis so .color-* overrides propagate"
metrics:
  duration: "~12 minutes"
  completed: "2026-06-04"
  tasks_completed: 3
  tasks_total: 3
  files_modified: 0
  files_created: 17
---

# Phase 6 Plan 6: Overlay and Navigation Primitives Summary

Eight `src/components/<name>/` folders wrapping Base UI behind thin wrappers (D-01) with CSS-first animation, reduced-motion degradation, i18n aria labels, and flat named exports. Pagination hand-rolled per UI-SPEC.

## Tasks Completed

| Task | Description | Commit |
|------|-------------|--------|
| 1 | Modal + Dialog + Sheet + Popover — Base UI Dialog/Drawer/Popover wrappers + CSS animation | 1e023de |
| 2 | Tooltip + Menu/Dropdown + Tabs — Base UI Tooltip/Menu/Tabs wrappers + accent active states | a281639 |
| 3 | Pagination hand-rolled + fix SheetProps empty interface lint error | 7873560 |

## What Was Built

### Task 1: Modal / Dialog / Sheet / Popover

- **Dialog** (`src/components/dialog/dialog.tsx`): Wraps `@base-ui/react/dialog`. Flat exports: `DialogRoot`, `DialogTrigger`, `DialogPortal`, `DialogBackdrop`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`, `DialogCloseButton`. `DialogContent` includes `Dialog.Portal` + `DialogBackdrop` + centered `Dialog.Popup`. CSS animation enter/exit off `data-[starting-style]`/`data-[ending-style]` with `motion-reduce:transition-none` + `motion-reduce:data-[starting-style]:scale-100`. `DialogCloseButton` uses `ui.close` i18n key. Base UI imported only here (D-01, T-06-15).

- **Modal** (`src/components/modal/modal.tsx`): Semantic preset composing Dialog exports — `Modal`/`ModalTrigger`/`ModalContent`/`ModalTitle`/`ModalDescription`/`ModalClose`. `ModalContent` includes `DialogCloseButton` automatically. No Base UI import (D-01 respected).

- **Sheet** (`src/components/sheet/sheet.tsx`): Wraps `@base-ui/react/drawer`. `SheetContent` accepts a `side` prop (`left`/`right`/`top`/`bottom`) that applies the correct translate class. Edge-slide animation via `transition-transform` + per-side `data-[starting-style]:translate-{x,y}-*`. Flat exports with `SheetCloseButton`.

- **Popover** (`src/components/popover/popover.tsx`): Wraps `@base-ui/react/popover`. `PopoverContent` wraps `Popover.Portal` + `Popover.Positioner` + `Popover.Popup`. Click-outside + ESC handled by Base UI. CSS scale+opacity animation + `motion-reduce` degrade. `PopoverClose` uses `ui.close` key with X icon default.

### Task 2: Tooltip / Menu / Tabs

- **Tooltip** (`src/components/tooltip/tooltip.tsx`): Wraps `@base-ui/react/tooltip`. Exports `TooltipProvider` (delay group), `TooltipRoot`, `TooltipTrigger`, `TooltipContent`. `TooltipContent` wraps `Tooltip.Portal` + `Tooltip.Positioner` + `Tooltip.Popup`. CSS opacity+scale animation + `motion-reduce` degrade.

- **Menu** (`src/components/menu/menu.tsx`): Wraps `@base-ui/react/menu`. Exports `MenuRoot`, `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuSeparator`, `MenuGroup`, `MenuGroupLabel`. Arrow-key nav/focus-trap/typeahead from Base UI. Highlighted item uses `data-[highlighted]:bg-[--ui-bg]/10 data-[highlighted]:text-[--ui-bg]` — accent tint via `--ui-*` axis.

- **Tabs** (`src/components/tabs/tabs.tsx`): Wraps `@base-ui/react/tabs`. Exports `TabsRoot`, `TabsList`, `TabsTrigger`, `TabsIndicator`, `TabsPanel`. Active trigger uses `data-[selected]:text-[--color-primary]`. `TabsIndicator` positioned with `absolute bottom-0 h-0.5 bg-[--color-primary]` + `transition-[left,width]` + `motion-reduce:transition-none`. Roving focus from Base UI.

### Task 3: Pagination

- **pagination.variants.ts**: `paginationItemVariants` CVA with `active`/`ghost`/`outline` variants using `--ui-*` axis. `active` = `bg-[--ui-bg] text-[--ui-fg]`; `ghost` = hover muted; `outline` = bordered for prev/next.

- **pagination.tsx**: Hand-rolled client component (no Base UI per UI-SPEC). `buildPageRange()` produces page numbers + `"..."` ellipsis. Current page has `aria-current="page"` + `active` variant (accent via `--ui-bg`). Prev/Next use `ChevronLeft`/`ChevronRight` lucide named imports (D-24) with `ui.pagination.previous`/`ui.pagination.next` aria labels via `useTranslations("ui")`. All items enforce `min-h-[44px] min-w-[44px]` touch target (WCAG 2.5.8).

## Decisions Made

- **Sheet uses Drawer not Dialog**: Base UI v1.5 ships a dedicated `@base-ui/react/drawer` primitive. Chosen over Dialog+side-CSS because Drawer is purpose-built for edge behavior (swipe-ready when `motion` is added later).
- **Tooltip surface**: Used inverse colors (`bg-[--color-foreground] text-[--color-background]`) for canonical dark-on-light (light mode) tooltip appearance.
- **Menu highlighted tint**: `bg-[--ui-bg]/10` — 10% opacity of the primary color, coherent when `.color-*` overrides the `--ui-bg` axis.
- **TabsIndicator as separate export**: Caller decides whether to include it; allows tabs without a sliding indicator.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Empty interface SheetProps causes lint error**
- **Found during:** Task 3 (bun lint run)
- **Issue:** `export interface SheetProps extends React.ComponentProps<typeof Drawer.Root> {}` triggered `@typescript-eslint/no-empty-object-type` because an empty interface extending another is equivalent to a type alias.
- **Fix:** Changed to `export type SheetProps = React.ComponentProps<typeof Drawer.Root>`.
- **Files modified:** `src/components/sheet/sheet.tsx`
- **Commit:** 7873560

## Known Stubs

None. All eight primitives wrap Base UI (real behavior engine) or are fully hand-rolled with real logic.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: focus-integrity | src/components/dialog/dialog.tsx | T-06-13: Base UI Dialog.Backdrop + modal=true provides focus-trap + inert background. Backdrop always rendered inside DialogContent. |
| threat_flag: output-encoding | src/components/dialog/dialog.tsx | T-06-14: All content rendered as React children (auto-escaped). No dangerouslySetInnerHTML in any wrapper. |
| threat_flag: vendor-lockout | src/components/*/  | T-06-15: @base-ui/react/* imported only inside respective src/components/<name>/<name>.tsx files. Consumers import from @/components/* wrappers exclusively. |
| threat_flag: a11y-icon-controls | src/components/dialog/dialog.tsx, sheet/sheet.tsx, popover/popover.tsx, pagination/pagination.tsx | T-06-16: All icon-only controls include aria-label via useTranslations("ui"): ui.close for close buttons; ui.pagination.previous/next for pagination controls. |

## Self-Check: PASSED

Files created:
- FOUND: src/components/dialog/dialog.tsx
- FOUND: src/components/dialog/index.ts
- FOUND: src/components/modal/modal.tsx
- FOUND: src/components/modal/index.ts
- FOUND: src/components/sheet/sheet.tsx
- FOUND: src/components/sheet/index.ts
- FOUND: src/components/popover/popover.tsx
- FOUND: src/components/popover/index.ts
- FOUND: src/components/tooltip/tooltip.tsx
- FOUND: src/components/tooltip/index.ts
- FOUND: src/components/menu/menu.tsx
- FOUND: src/components/menu/index.ts
- FOUND: src/components/tabs/tabs.tsx
- FOUND: src/components/tabs/index.ts
- FOUND: src/components/pagination/pagination.tsx
- FOUND: src/components/pagination/pagination.variants.ts
- FOUND: src/components/pagination/index.ts

Commits exist:
- 1e023de: feat(06-06): add Modal/Dialog/Sheet/Popover with Base UI + CSS animation
- a281639: feat(06-06): add Tooltip/Menu/Tabs wrapping Base UI with flat exports + accent states
- 7873560: feat(06-06): add Pagination (hand-rolled) + fix SheetProps empty interface

TypeScript: zero new errors (bunx tsc --noEmit — one pre-existing error in layout.tsx)
ESLint: zero new errors (bun lint — one pre-existing error in src/types/intl.d.ts)
