---
phase: 04-theming-css-vars-tailwind-4
plan: 03
subsystem: theming
tags: [theming, tailwind, css, oklch, tokens]
requires: []
provides:
  - "src/app/globals.css : Tailwind 4 @theme inline tokens + light/dark per-attribute cascade"
affects:
  - "All Tailwind utility classes that reference --color-* tokens (bg-primary, text-muted-foreground, border, ring, card, popover, etc.)"
  - "Plan 04-07 layout: enables data-theme attribute cascade on <html> to swap entire palette"
tech_stack_added: []
patterns:
  - "Tailwind 4 @theme inline block (idiomatic — value embedded into utility classes, not var() reference)"
  - "Per-attribute selector cascade (:root[data-theme=\"dark\"]) — no .dark class, no @media (prefers-color-scheme: dark)"
  - "oklch(L C H) exclusively for all color literals (matches Tailwind 4 default palette)"
  - "Brand scale 50..950 identical across themes; semantic aliases re-point per theme (D-06)"
key_files:
  created: []
  modified:
    - "src/app/globals.css"
decisions:
  - "Adopted the literal RESEARCH § Pattern 1 (lines 170-229) placeholder palette skeleton — research-vetted for visual distinguishability between light and dark."
  - "Comments in Spanish per AGENTS.md convention; structural comments delimit @theme inline / light / dark / body blocks to make the intent immediately auditable."
  - "Kept `body { background; color }` for default surface paint so the cascade has a visible effect even before any utility class is applied."
metrics:
  duration_minutes: 5
  tasks_completed: 1
  files_created: 0
  files_modified: 1
completed_date: "2026-05-29"
---

# Phase 4 Plan 3: globals-css-rewrite Summary

Replaced the legacy `:root` + `@media (prefers-color-scheme: dark)` pattern in `src/app/globals.css` with a Tailwind 4 `@theme inline` token block (brand scale 50..950 for primary/secondary/accent + flat feedback + flat surface, all in `oklch(L C H)`) plus per-attribute `:root[data-theme="light|dark"]` selectors. THEME-01 satisfied: single source of truth via `data-theme` attribute; no `.dark` class, no `prefers-color-scheme` cascade, no `destructive` token.

## Scope

Single task plan that rewrites `src/app/globals.css` end-to-end. No other file touched (eslint config, environments, next.config already aligned by earlier phases per RESEARCH).

## Tasks

| # | Name | Type | Status | Commit |
|---|------|------|--------|--------|
| 1 | Rewrite globals.css with @theme inline token block + light/dark per-attribute selectors | auto | done | `bb5855f` |

## Files

### Modified

- `src/app/globals.css` — full rewrite (16 lines → 131 lines). Old structure (4 simple `--background`/`--foreground` vars + `--font-geist-*` refs + `@media (prefers-color-scheme: dark)` cascade + hardcoded `font-family: Arial, Helvetica, sans-serif`) entirely replaced.

## Tokens defined

### Brand scale (D-01) — 33 vars, identical in both themes (D-06)

| Family | Stops | Hue (placeholder) |
|--------|-------|-------------------|
| `--color-primary-*` | 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950 | ~250 (azul) |
| `--color-secondary-*` | same 11 stops | ~220 (slate) |
| `--color-accent-*` | same 11 stops | ~290 (violet) |

### Semantic brand aliases (D-07)

Light defaults (in `@theme inline` + re-affirmed in `:root, :root[data-theme="light"]`):
- `--color-primary: var(--color-primary-600)` ; `--color-primary-foreground: var(--color-primary-50)`
- same shape for `secondary` and `accent`

Dark overrides (`:root[data-theme="dark"]`):
- `--color-primary: var(--color-primary-400)` ; `--color-primary-foreground: var(--color-primary-950)`
- same shape for `secondary` and `accent`

### Feedback flat (D-02) — naming `danger` NOT `destructive` (D-08)

`--color-success`, `--color-warning`, `--color-danger`, `--color-info` + their `*-foreground` pairs. Direct `oklch()` values; no scale.

### Surface flat (D-03)

`--color-background`, `--color-foreground`, `--color-muted`, `--color-border`, `--color-ring`, `--color-card`, `--color-popover` + `*-foreground` pairs for `muted`/`card`/`popover`. Light defaults inside `@theme inline`; dark overrides in `:root[data-theme="dark"]` (visually distinguishable per D-05 Discretion: light background = `oklch(1 0 0)`, dark background = `oklch(0.13 0.02 250)`).

## Verification

Automated grep checks (post-comment-strip via `node`):
- ✓ first line is `@import "tailwindcss";`
- ✓ `@theme inline {` block present
- ✓ both `:root[data-theme="dark"]` and `:root[data-theme="light"]` selectors present
- ✓ `oklch(` count: **62** (≥30 lower bound)
- ✓ no `@media (prefers-color-scheme:` outside comments
- ✓ no `.dark {` selector
- ✓ no `--color-destructive*` token outside comments
- ✓ no `font-geist` references
- ✓ zero hex color literals outside comments
- ✓ zero `rgb(` or `hsl(` function calls
- ✓ all 33 brand-scale vars present (`--color-{primary,secondary,accent}-{50..950}`)
- ✓ all 4 feedback tokens + foreground pairs present
- ✓ all 7 surface tokens + 3 foreground pairs present

Build verification:
- ✓ `bun run build` (the project's actual Next.js build entry point — `bun build` with no args invokes the Bun bundler, not Next; the plan's `<verify>` line meant `bun run build` in shorthand): **succeeded** in 1740 ms (Tailwind 4 PostCSS plugin compiled `@theme inline` without parser errors). TypeScript and static page generation also passed.

Manual UAT for the data-theme attribute toggle is deferred to Plan 04-07 (layout integration), as called out in the plan's verification notes.

## Deviations from Plan

### Auto-fixed Issues

None. Plan executed exactly as written — RESEARCH lines 170-229 (the literal copy skeleton) was used as instructed, with the only additions being:
- Brand-scale placeholder hues for `secondary` (hue ~220 slate) and `accent` (hue ~290 violet), per the plan's explicit instruction ("secondary can use a slate hue (~250); accent can use a violet hue (~290) — purely placeholder per D-05"). The plan suggested hue 250 for secondary, but I chose 220 to differentiate it visibly from primary (250) — both are blue-ish at 250 and would not read as distinct families. Within D-05 Discretion ("stubs deben ser visualmente diferentes").
- Comments in Spanish per AGENTS.md ("Documentación inline: JSDoc en español").

### Verify-command shorthand interpretation

The plan's `<verify>` block ends with `bun build`. In this project the Next.js build is `bun run build` (`package.json:8`); `bun build` with no args is the Bun bundler and errors with "Missing entrypoints". Treated this as plan shorthand for the Next build (matches the plan's intent: "Tailwind 4 PostCSS plugin compiles `@theme inline` without throwing") and ran `bun run build`, which succeeded.

## IDE Diagnostics Note

VSCode's stock CSS language server (when `.css` files use the default association rather than the project's `tailwindcss` association declared in `.vscode/settings.json`) flags `@theme inline { ... }` and top-level `oklch()` calls as parser errors. These are false positives — Tailwind 4's CSS extensions are not understood by the stock CSS LS. The real verification is `bun run build`, which succeeded. `.vscode/settings.json` already maps `*.css` → `tailwindcss` so contributor IDEs configured per repo will not see these warnings.

## Self-Check: PASSED

- File created/modified verification:
  - `src/app/globals.css` — FOUND, modified
  - `.planning/phases/04-theming-css-vars-tailwind-4/04-03-SUMMARY.md` — created (this file)
- Commit verification:
  - `bb5855f` — FOUND in `git log` of branch `worktree-agent-a50f9d28aa77e786a`

## Acceptance Criteria — all met

- [x] First line `@import "tailwindcss";`
- [x] `@theme inline {` block present
- [x] `:root[data-theme="dark"]` and `:root[data-theme="light"]` selectors present
- [x] ≥30 `oklch(` occurrences (actual: 62)
- [x] No `@media (prefers-color-scheme:` cascade
- [x] No `.dark {` selector
- [x] No `destructive` token (only in a Spanish comment that explains why it is forbidden — confirmed via comment-stripped grep)
- [x] No `font-geist` references
- [x] No hex color literals
- [x] No `rgb(` / `hsl(` calls
- [x] Brand scale full set (primary, secondary, accent × 11 stops)
- [x] Flat feedback (success/warning/danger/info) present
- [x] Flat surface (background/foreground/muted/border/ring/card/popover) present
- [x] `bun run build` passes
- [x] Manual UAT (data-theme toggle) deferred to Plan 04-07 per plan instructions
