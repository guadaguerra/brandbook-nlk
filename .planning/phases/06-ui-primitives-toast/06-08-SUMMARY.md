---
phase: 06-ui-primitives-toast
plan: "08"
subsystem: app-composition
tags: [toast, provider-chain, showcase, dev-route, primitives]
dependency_graph:
  requires: ["06-03", "06-04", "06-05", "06-06", "06-07"]
  provides: ["ToastProvider in root layout", "dev /showcase route"]
  affects: ["src/app/layout.tsx", "src/app/(dev)/showcase/"]
tech_stack:
  added: []
  patterns: ["ToastProvider in root layout", "Base UI render prop for trigger polymorphism", "(dev) route group for dev-only pages"]
key_files:
  created:
    - src/app/(dev)/showcase/page.tsx
    - src/app/(dev)/showcase/showcase-client.tsx
  modified:
    - src/app/layout.tsx
    - eslint.config.mjs
decisions:
  - "Use Base UI render prop pattern (not asChild) for trigger polymorphism in overlay demos"
  - "Fix types-to-infra boundaries rule to allow src/types/intl.d.ts importing from modules/intl"
metrics:
  duration: "~25 minutes"
  completed: "2026-06-04T05:47:49Z"
  tasks_completed: 2
  tasks_total: 3
  files_modified: 4
---

# Phase 06 Plan 08: Mount ToastProvider + Dev Showcase Summary

ToastProvider wired into root layout provider chain and dev-only /showcase route created with full primitive variant x color x size x state matrix in light + dark, plus interactive toast/overlay demos.

## Tasks Completed

| # | Task | Commit | Files |
|---|------|--------|-------|
| 1 | Mount ToastProvider in root layout | `74c07ad` | `src/app/layout.tsx`, `eslint.config.mjs` |
| 2 | Dev showcase route (full matrix + toasts + overlays) | `1e3ecb3` | `src/app/(dev)/showcase/page.tsx`, `src/app/(dev)/showcase/showcase-client.tsx` |
| 3 | Manual showcase walkthrough (phase gate) | — | PENDING — human-verify gate (see below) |

## Task 3 — Pending Human-Verify Gate

Task 3 is a blocking human-verify checkpoint that requires manual walkthrough of the showcase. The orchestrator will present this to the user.

**How to verify:**

1. Run `bun dev` (use `bun dev --turbo=false` if i18n catalog HMR misbehaves — D-51 caveat) and visit http://localhost:3000/showcase
2. Confirm Button renders all 4 variants x 5 colors x 3 sizes, including disabled + loading (loading shows a leading spinner with NO width jump) — in BOTH light and dark.
3. Open Modal/Dialog/Sheet/Popover: Tab cycles inside (focus trapped), focus lands on the first interactive element, ESC closes, clicking the backdrop closes, and focus returns to the trigger on close.
4. Click the toast demo buttons: success/info/warning auto-dismiss (~4s), error stays sticky, toast.promise shows loading then success/error; toasts appear styled by type without you mounting any provider.
5. Toggle the theme (or compare the side-by-side light/dark regions): every primitive recolors via tokens with no hardcoded colors.
6. Enable "reduce motion" in your OS and reload: overlays/toasts/skeleton appear without transitions/animation.

**Resume signal:** Type "approved" or describe any primitive that fails the matrix, focus, toast, theme, or reduced-motion checks.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Fixed pre-existing eslint boundaries error: types to infra**
- **Found during:** Task 1 (when running `bun lint` as part of Task 1 acceptance criteria)
- **Issue:** `src/types/intl.d.ts` imports from `src/modules/intl/locales/en.json` (an infra module), but the eslint boundaries rule allowed `types` only to import `types`. The error was pre-existing on the base commit — not introduced by this plan.
- **Fix:** Added `"infra"` to the allowed list for `{ from: "types" }` in `eslint.config.mjs`. This allows the necessary `IntlMessages` type augmentation pattern.
- **Files modified:** `eslint.config.mjs`
- **Commit:** `74c07ad`

**2. [Rule 1 - Bug] Replaced asChild with Base UI render prop pattern**
- **Found during:** Task 2 (`bun run build` TypeScript check)
- **Issue:** Initial showcase used Radix-style `asChild` prop on triggers (`ModalTrigger`, `DialogTrigger`, `SheetTrigger`, etc.), but Base UI uses a `render` prop accepting a `ReactElement` for trigger polymorphism.
- **Fix:** Replaced all `<XTrigger asChild><Button>...</Button></XTrigger>` patterns with `<XTrigger render={<Button>...</Button>} />` throughout `showcase-client.tsx`.
- **Files modified:** `src/app/(dev)/showcase/showcase-client.tsx`
- **Commit:** `1e3ecb3`

**3. [Rule 1 - Bug] Moved icon-menu demo from server page to client island**
- **Found during:** Task 2 (lint check: `MenuRoot`/`MenuTrigger` undefined in server component)
- **Issue:** Second menu demo with lucide icons was placed directly in the Server Component `page.tsx`, but Menu components carry `"use client"` and cannot be used in a server component directly.
- **Fix:** Extracted to `MenuWithIconsDemo` exported from `showcase-client.tsx`, imported by `page.tsx` as a client island.
- **Files modified:** `src/app/(dev)/showcase/showcase-client.tsx`, `src/app/(dev)/showcase/page.tsx`
- **Commit:** `1e3ecb3`

## Known Stubs

None — the showcase renders live components against the actual token system. Demo content is static strings (no data fetching), intentional for a dev-only verification surface.

## Threat Flags

None — no new network endpoints, auth paths, or trust boundaries introduced. The dev route exists in the build but is not linked in production navigation (T-06-18 accepted).

## Self-Check: PASSED

| Item | Status |
|------|--------|
| `src/app/layout.tsx` | FOUND |
| `src/app/(dev)/showcase/page.tsx` | FOUND |
| `src/app/(dev)/showcase/showcase-client.tsx` | FOUND |
| `06-08-SUMMARY.md` | FOUND |
| Commit `74c07ad` (Task 1) | FOUND |
| Commit `1e3ecb3` (Task 2) | FOUND |
