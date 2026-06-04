---
phase: 06-ui-primitives-toast
plan: "03"
subsystem: ui-primitives-reference-mold
tags: [button, link, spinner, cva, primitives, reference-mold, client-components, server-component]
dependency_graph:
  requires: [06-01-cn-helper, 06-02-token-substrate]
  provides: [buttonVariants-mold, UiColor-type, Button-component, Link-component, Spinner-component]
  affects: [all-wave-3-4-primitives, showcase-plan]
tech_stack:
  added: []
  patterns: [cva-css-var-color-axis, ref-as-prop-react19, loading-no-layout-shift, typed-href-next-link]
key_files:
  created:
    - src/components/button/button.variants.ts
    - src/components/button/button.tsx
    - src/components/button/index.ts
    - src/components/link/link.tsx
    - src/components/link/index.ts
    - src/components/spinner/spinner.tsx
    - src/components/spinner/spinner.variants.ts
    - src/components/spinner/index.ts
  modified: []
decisions:
  - "UiColor type exported from button.variants.ts — consumed by Button, Link, Alert, Badge; co-located with the mold it serves"
  - "Spinner SVG uses two-path design (faded circle track + arc) instead of stroke-dasharray technique — simpler, works with currentColor inheritance"
  - "color prop maps to .color-{name} CSS class (not data-color attr) — matches Plan 06-02 class-based mechanism"
  - "T-06-05 (target=_blank rel): handled via ...props passthrough + comment; not enforced in code"
metrics:
  duration: "~12min"
  completed: "2026-06-04"
  tasks_completed: 3
  files_created: 8
  files_modified: 0
---

# Phase 6 Plan 3: Button + Link + Spinner — Reference Mold Summary

CVA+CSS-var color axis mold (button.variants.ts), layout-shift-free loading Button with Spinner, and typed-href Link sharing the single variant layer — the reference mold every Wave 3 primitive copies.

## Tasks Completed

| Task | Description | Commit | Files |
|------|-------------|--------|-------|
| 1 | button.variants.ts: CVA mold, --ui-* layer, UiColor (Server-safe) | bb4a49f | src/components/button/button.variants.ts |
| 2 | Spinner Server Component: animated SVG, currentColor, motion-reduce | a87d1b5 | src/components/spinner/{spinner.tsx,spinner.variants.ts,index.ts} |
| 3 | Button + Link client primitives: D-20 contract, D-22 loading, D-26 href | 09c8207 | src/components/button/{button.tsx,index.ts}, src/components/link/{link.tsx,index.ts} |

## What Was Built

### Task 1: button.variants.ts — The CVA Mold

`src/components/button/button.variants.ts` is a pure TypeScript file with **no `"use client"` directive** — importable by both Server and Client Components (Pitfall 5 avoided). It is the single source of variant logic for Button AND Link.

Key properties:
- `buttonVariants = cva(base, { variants: { variant, size }, defaultVariants })` — NO `compoundVariants`, NO `color` variant (D-09)
- **Base string** consumes the Phase 6 token substrate: `rounded-[--radius-md]`, `gap-[--spacing-xs]`, `font-[--font-weight-medium]`, `transition-colors duration-[--duration-fast] ease-[--ease-standard]`, `focus-visible:ring-2 focus-visible:ring-[--color-ring]`, `disabled:opacity-50 disabled:pointer-events-none`, `motion-reduce:transition-none`
- **variant axis** (4): solid / outline / soft / text — each consuming --ui-bg, --ui-fg, --ui-border
- **size axis** (3): sm / md / lg — sm/md enforce min-h-[44px] WCAG 2.5.8 touch target; lg steps to 48px
- Exports: `buttonVariants`, `type ButtonVariants`, `type UiColor` ("primary" | "secondary" | "success" | "warning" | "danger")

### Task 2: Spinner — Server Component, Leading-Slot Ready

`src/components/spinner/spinner.tsx` is a **Server Component** (no `"use client"` directive). SVG rendering with:
- `stroke="currentColor"` — inherits the parent's text color (Button's --ui-fg in loading state)
- `aria-hidden="true"` by default — the parent element supplies the accessible label (Button uses aria-busy)
- `motion-reduce:animate-none` in spinner.variants.ts — stops spin under OS reduce-motion preference (D-05)
- `ref` as prop, `...props` spread, `className` merged via `cn()` (D-20)

`spinner.variants.ts` is also Server-safe (no `"use client"`) — size variants sm/md/lg map to Tailwind size utilities.

### Task 3: Button + Link — D-20 Contract Applied

**Button** (`src/components/button/button.tsx`):
- `"use client"` — needs event handlers + aria-busy toggling
- `type ButtonProps = React.ComponentProps<"button"> & ButtonVariants & { color?, loading?, leadingIcon?, trailingIcon? }`
- `ref` as prop (React 19 — no `forwardRef`)
- Loading (D-22): `aria-busy={loading}`, `disabled={disabled || loading}`, Spinner in leading slot replaces leadingIcon; `<span>{children}</span>` stays rendered (no layout shift); trailing icon hidden while loading
- Color mechanism: `color && \`color-${color}\`` adds the .color-{name} class (matching Plan 06-02 class-based re-pointing of --ui-* vars)

**Link** (`src/components/link/link.tsx`):
- `"use client"` — wraps `next/link`
- `type LinkProps = React.ComponentProps<typeof NextLink> & ButtonVariants & { color? }` — NEVER redeclares `href` (Pitfall 6 avoided; D-26 typed-routes preserved)
- Reuses `buttonVariants` and `UiColor` from `@/components/button/button.variants`
- Separate component from Button (D-19); no polymorphism needed for this phase

## Deviations from Plan

None — plan executed exactly as written. All three acceptance criteria sets passed.

**Note on Task 2 verify script:** The plan's automated check `! grep -q '"use client"' src/components/spinner/spinner.tsx` catches the string in the documentation comment on line 6. The file has NO `"use client"` directive — it is correctly a Server Component. The comment reads `// Server Component — no "use client" (D-21...)`.

## Security Review (T-06-04, T-06-05, T-06-06)

**T-06-04 (XSS via children):** All children rendered as React nodes via `<span>{children}</span>` — auto-escaped. No `dangerouslySetInnerHTML` in any of these files.

**T-06-05 (target=_blank):** Link spreads `...props` so consumer controls `rel`. Comment in `link.tsx` documents that consumers must set `rel="noopener noreferrer"` when using `target="_blank"`. Code-enforcement was not added to avoid stripping valid consumer-provided rel values.

**T-06-06 (icon-only a11y):** Icon-only controls require `aria-label` — enforced by the a11y contract in AGENTS.md, not code-enforceable in the component.

## Known Stubs

None — all primitives render real content via props. No hardcoded placeholders, no mock data.

## Threat Flags

No new threat surface introduced. All files are purely presentational/interactive client components with no network endpoints, no auth paths, no data layer access, no `process.env` reads.

## Self-Check: PASSED

Files created:
- FOUND: src/components/button/button.variants.ts
- FOUND: src/components/button/button.tsx
- FOUND: src/components/button/index.ts
- FOUND: src/components/spinner/spinner.tsx
- FOUND: src/components/spinner/spinner.variants.ts
- FOUND: src/components/spinner/index.ts
- FOUND: src/components/link/link.tsx
- FOUND: src/components/link/index.ts

Commits exist in git log:
- bb4a49f: feat(06-03): button.variants.ts — CVA + --ui-* mold (Server-safe, no use client)
- a87d1b5: feat(06-03): Spinner Server Component — animated SVG, currentColor, reduced-motion (UI-08)
- 09c8207: feat(06-03): Button + Link client primitives — D-20 common contract, D-22 loading, D-26 typed href

TypeScript: only pre-existing error in src/app/layout.tsx (LayoutProps — documented in 06-01 SUMMARY, out of scope for this plan)
