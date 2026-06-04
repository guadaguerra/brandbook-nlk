---
phase: 06-ui-primitives-toast
plan: "02"
subsystem: styling-substrate
tags: [tokens, css-vars, i18n, design-system, tailwind4, scss, agents-docs]
dependency_graph:
  requires: [phase-04-theming]
  provides: [token-families-radii-spacing-typography-motion, ui-color-layer, reduced-motion-strategy, primitive-i18n-keys, ui-primitives-canonical-docs]
  affects: [all-wave-2-4-primitives, src/app/globals.scss, src/modules/intl/locales]
tech_stack:
  added: []
  patterns: [css-custom-properties-per-variant-color-layer, @theme-inline-extension, i18n-key-discipline]
key_files:
  created: []
  modified:
    - src/app/globals.scss
    - src/modules/intl/locales/en.json
    - src/modules/intl/locales/es.json
    - AGENTS.md
decisions:
  - "Dimension-4 FLAG resolved: --font-weight-medium (500) formally sanctioned as third weight for dense control labels (Button/Link/Tabs/Menu/Badge/Kbd); 400=body, 600=headings/display"
  - "Per-variant color layer uses .color-{name} CSS class selectors (not [data-color] attrs) — cleaner to compose with CVA className strings"
  - "Elevation tokens (--shadow-sm/md/lg) added per D-23 discretion for Popover/Modal/Toast lift"
metrics:
  duration: "~3 minutes"
  completed: "2026-06-04"
  tasks_completed: 3
  tasks_total: 3
  files_modified: 4
---

# Phase 6 Plan 2: Design Token Substrate + i18n Keys + UI Primitives Docs Summary

Materializó las cuatro familias de tokens no-color (radii / spacing / typography / motion), la capa de color `--ui-*` por-variante (D-09), la estrategia `prefers-reduced-motion`, las i18n keys de primitives en ambos catálogos, y la documentación canónica del sistema de tokens + variantes en AGENTS.md — sin tocar los color tokens existentes de Phase 4.

## Tasks Completed

| Task | Description | Commit |
|------|-------------|--------|
| 1 | Extend globals.scss: token families + --ui-* color layer + reduced-motion | a0ea73b |
| 2 | Add ui.* i18n keys to en.json and es.json | 204fccc |
| 3 | Document UI tokens + variant mold + typography-weight decision in AGENTS.md | 108f653 |

## What Was Built

### Task 1: globals.scss extension

Extended the existing `@theme inline` block in `src/app/globals.scss` with:

- **Radii family**: `--radius-{sm,md,lg,xl,full}` (6px / 8px / 12px / 16px / 9999px)
- **Spacing family**: `--spacing-{xs,sm,md,lg,xl,2xl,3xl}` (4px → 64px, 8-point scale)
- **Typography sizes**: `--text-{body,label,heading,display}` (16px / 14px / 20px / 28px)
- **Typography weights**: `--font-weight-{regular,medium,semibold}` (400 / 500 / 600)
- **Motion durations**: `--duration-{fast,base,slow}` (120ms / 200ms / 320ms)
- **Motion easings**: `--ease-{standard,emphasized}` (cubic-bezier values from Material Design 3 motion spec)
- **Elevation**: `--shadow-{sm,md,lg}` (oklch-based box-shadow values for component lift)
- **Per-variant color slots**: `--ui-bg`, `--ui-fg`, `--ui-border`, `--ui-ring` with primary defaults
- **Color re-pointing classes**: `.color-{primary,secondary,success,warning,danger,info}` blocks
- **Reduced-motion safety net**: `@media (prefers-reduced-motion: reduce)` that zeroes all animation/transition durations globally

Phase 4 color tokens (`--color-primary-600`, etc.) are untouched. `@theme inline` directive preserved.

### Task 2: i18n catalog extension

Added to `ui` namespace in both `en.json` and `es.json` (extending, not replacing):

| Key | en value | es value |
|-----|----------|----------|
| `ui.close` | "Close" | "Cerrar" |
| `ui.dismiss` | "Dismiss" | "Descartar" |
| `ui.loading` | "Loading…" | "Cargando…" |
| `ui.empty.title` | "Nothing here yet" | "Nada por aquí todavía" |
| `ui.empty.body` | "There's nothing to show right now…" | "No hay nada que mostrar por ahora…" |
| `ui.error.generic` | "Something went wrong. Please try again." | "Algo salió mal. Inténtalo de nuevo." |
| `ui.toast.success` | "Success" | "Éxito" |
| `ui.toast.error` | "Error" | "Error" |
| `ui.toast.warning` | "Warning" | "Advertencia" |
| `ui.toast.info` | "Info" | "Información" |
| `ui.pagination.previous` | "Previous page" | "Página anterior" |
| `ui.pagination.next` | "Next page" | "Página siguiente" |
| `ui.breadcrumb.label` | "breadcrumb" | "breadcrumb" |

`ui.button.loading` preserved. `src/types/intl.d.ts` not manually edited (augments from en.json automatically).

### Task 3: AGENTS.md documentation

Added "UI Primitives" subsection after the Theming subsection documenting:

1. Four token families + elevation with semantic intent and placeholder-style note
2. Typography-weight decision (Dimension-4 FLAG explicitly resolved): 500 sanctioned as third weight for control labels; rationale for rejecting the 2-weight collapse recorded
3. `--ui-bg/fg/border/ring` CSS-var layer and why `compoundVariants` was rejected (D-09 — linear scaling)
4. D-20 common prop contract: `ComponentProps` extension, `ref`-as-prop (React 19), `...props` spread, `cn()` class merge
5. D-21 RSC/client split
6. D-24 lucide named-import rule (no dynamic registry)
7. Folder-per-primitive structure, flat compound exports, sub-path imports
8. Toast as 5th infra module built on Base UI, mirror of theme/session/intl

## Decisions Made

- **Font weight 500 sanctioned**: Using 400 for body, 600 for structural headings/display, and 500 reserved for dense control labels (Button/Link/Tabs/Menu item, Badge, Kbd). Collapsing to 2 weights was rejected because the 400→600 jump at 12-14px is too stark for short control labels and conflicts with the "modern and polished" design intent.
- **Color variant selectors use classes (`.color-primary`)**: Chosen over `[data-color="primary"]` attributes because class-based composition integrates more cleanly with CVA className strings (the primitives already compose classes, not data attributes).
- **Elevation tokens included**: Added `--shadow-sm/md/lg` per D-23 discretion. Popover/Menu/Modal/Toast all need visual lift; defining the tokens now avoids each plan inventing its own shadow values.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — this plan adds only static tokens, catalog keys, and documentation. No data-flow or runtime behavior.

## Threat Flags

None. All changes are build-time CSS custom properties, static JSON catalog keys, and markdown documentation. No runtime data flow, user input, or trust boundaries touched. T-06-03 (i18n catalog disclosure) is mitigated: only generic UI copy added, no secrets/PII/internal codes.

## Self-Check: PASSED

Files modified:
- FOUND: src/app/globals.scss (contains --radius-md, --ui-bg, @theme inline, prefers-reduced-motion)
- FOUND: src/modules/intl/locales/en.json (contains "close", "toast")
- FOUND: src/modules/intl/locales/es.json (contains "close", "toast")
- FOUND: AGENTS.md (contains --ui-bg, font-weight-medium, compoundVariants)

Commits exist:
- a0ea73b: feat(06-02): extend globals.scss with token families + --ui-* color layer + reduced-motion
- 204fccc: feat(06-02): add ui.* primitive i18n keys to en.json and es.json
- 108f653: docs(06-02): add UI Primitives subsection to AGENTS.md

Build: green (bun run build compiled successfully with no Sass/Tailwind errors)
TypeScript: green (bunx tsc --noEmit passed)
