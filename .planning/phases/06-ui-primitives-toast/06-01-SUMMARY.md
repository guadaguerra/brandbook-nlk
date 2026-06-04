---
phase: 06-ui-primitives-toast
plan: "01"
subsystem: ui-foundation
tags: [dependencies, tooling, cn-helper, typed-routes]
dependency_graph:
  requires: []
  provides: [cn-helper, typed-routes, base-ui-react, cva, clsx, tailwind-merge, lucide-react, motion]
  affects: [all-phase-06-plans]
tech_stack:
  added: ["@base-ui/react@1.5.0", "class-variance-authority@0.7.1", "clsx@2.1.1", "tailwind-merge@3.6.0", "lucide-react@1.17.0", "motion@12.40.0"]
  patterns: [cn-merge, typed-routes]
key_files:
  created: ["src/components/_lib/cn.ts"]
  modified: ["package.json", "bun.lock", "next.config.ts"]
decisions:
  - "cn placed at src/components/_lib/cn.ts (not src/services/) — scoped to UI layer, services are transversal server-side primitives"
  - "All 6 packages installed at exact pins — latest npm versions matched pins, zero drift noted"
  - "typedRoutes uses stable flag (not experimental) per Next 16 docs"
metrics:
  duration: "~8min"
  completed: "2026-06-04"
  tasks_completed: 3
  files_created: 1
  files_modified: 3
---

# Phase 6 Plan 1: UI Foundation - Dependencies, typedRoutes, cn helper

Pinned UI stack installed at exact versions + typedRoutes enabled + single pure `cn` helper created — every downstream primitive plan can now import `cn`, CVA, Base UI, and lucide.

## Tasks Completed

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | Install locked UI dependency stack at pinned versions | 6c73040 | package.json, bun.lock |
| 2 | Enable typedRoutes in next.config.ts (D-26) | 995c11f | next.config.ts |
| 3 | Create shared cn helper (D-08) | 4e04fce | src/components/_lib/cn.ts |

## What Was Built

### Dependency Install (Task 1)

Six packages installed at exact pinned versions via `bun add`:

| Package | Pinned Version | Purpose |
|---------|---------------|---------|
| `@base-ui/react` | 1.5.0 | Headless UI engine for all complex primitives |
| `class-variance-authority` | 0.7.1 | CVA variant system for all primitives |
| `clsx` | 2.1.1 | Class merging utility (used by cn) |
| `tailwind-merge` | 3.6.0 | Tailwind v3-aware class deduplication (v3 required for Tailwind 4) |
| `lucide-react` | 1.17.0 | Tree-shakeable icons via named imports |
| `motion` | 12.40.0 | Sanctioned for rich interactions (not baseline CSS) |

The installed `@base-ui/react` is `1.5.0` — stable, not the frozen RC (`1.0.0-rc.0`), and the correct package name (not the legacy `@base-ui-components/react`). tailwind-merge resolves at `3.x` as required for Tailwind 4 compatibility.

### typedRoutes (Task 2)

Added `typedRoutes: true` to `next.config.ts` alongside `reactCompiler: true`. The `withNextIntl(nextConfig)` default export is unchanged. Using the stable flag as confirmed by `node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/typedRoutes.md` — no longer experimental in Next 16.

### cn helper (Task 3)

`src/components/_lib/cn.ts` — single pure function `cn(...inputs: ClassValue[]): string` that composes `twMerge(clsx(inputs))`. No `"use client"` directive — safe for Server Components. Named export only. This is the single shared merge helper for the entire `src/components/*` tree; no duplicate in `src/services/`.

## Deviations from Plan

### Pre-existing TypeScript error (out of scope, not introduced)

**Found during:** Task 2 and 3 verification of `bunx tsc --noEmit`

**Issue:** `src/app/layout.tsx(30,56): error TS2304: Cannot find name 'LayoutProps'.` — this error exists on the base commit before any changes in this plan (verified via `git stash` + `tsc` check).

**Impact on this plan:** The acceptance criterion `bunx tsc --noEmit exits 0` cannot be fully satisfied. All files created/modified in this plan (`cn.ts`, `next.config.ts`) are type-error-free — the sole error is pre-existing in `layout.tsx`.

**Action taken:** Documented as out-of-scope pre-existing issue. Added to deferred items.

**Files modified:** none — not fixed in this plan (outside scope).

## Version Drift Check

At install time, `npm view` confirmed:
- `@base-ui/react` latest = `1.5.0` (matches pin exactly — zero drift)
- `class-variance-authority` latest = `0.7.1` (matches pin exactly)
- `tailwind-merge` latest = `3.6.0` (matches pin exactly)

No drift from pins across all three checked packages.

## Decisions Made

1. **cn location:** `src/components/_lib/cn.ts` (not `src/services/`). `src/services/` is for server-side transversal primitives (`exception`, `logger`, `safe`, `serialize`, `validate`). `cn` is purely a UI utility — placing it under `src/components/_lib/` keeps the UI layer self-contained and aligns with the eslint-plugin-boundaries rules (services must not import from modules; cn is not a service).

2. **No `extendTailwindMerge`:** tailwind-merge v3 recognizes arbitrary-value utilities (`bg-[--ui-bg]`) natively — no custom config needed (RESEARCH A3 confirmed).

3. **Stable `typedRoutes`:** Used the top-level `typedRoutes: true` key, not `experimental.typedRoutes` — confirmed stable in Next 16 per official docs.

## Known Stubs

None — this plan only installs dependencies and creates a pure utility. No rendering logic, no placeholder data.

## Threat Flags

No new threat surface introduced. This plan only:
- Adds third-party packages (pinned, name-verified per T-06-01/T-06-02)
- Adds a config flag (`typedRoutes`)
- Creates a pure utility function

## Self-Check: PASSED

- `src/components/_lib/cn.ts` — FOUND
- `next.config.ts` contains `typedRoutes: true` — FOUND
- `package.json` contains `@base-ui/react` — FOUND
- Commits 6c73040, 995c11f, 4e04fce — present in git log
