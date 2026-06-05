---
phase: 06-ui-primitives-toast
verified: 2026-06-04T05:56:35Z
status: human_needed
score: 18/18 automated truths verified
overrides_applied: 0
human_verification:
  - test: "Focus-trap and keyboard behavior for Modal/Dialog/Sheet/Popover"
    expected: "Tab cycles inside the overlay (focus trapped), focus lands on the first interactive element, ESC closes the overlay, clicking the backdrop closes it, and focus returns to the trigger element on close"
    why_human: "Base UI provides this behavior but it requires a running browser with interactive navigation — not verifiable via static analysis or grep"
  - test: "useToast() throws without a mounted provider"
    expected: "Calling useToast() outside a ToastProvider renders an error boundary / throws 'useToast must be used within a ToastProvider' visible in dev tools — verifiable only with a running app by intentionally consuming useToast in a component outside the provider chain"
    why_human: "The null-check throw exists in code but the error-surface behavior requires runtime execution"
  - test: "Light/dark token coherence — all primitives recolor correctly via globals.scss tokens"
    expected: "In the /showcase route, both the data-theme=light and data-theme=dark side-by-side scoped regions show every primitive (Button, Badge, Alert, Card, Table, Toast, overlays) recolored via --ui-* and --color-* tokens with no hardcoded colors remaining"
    why_human: "Visual/perceptual coherence across oklch color roles under both themes requires human inspection — grep cannot verify contrast, harmony, or correctness of color resolution"
  - test: "Reduced-motion degrade — overlays/toasts/skeleton appear without transitions"
    expected: "With OS 'Reduce motion' enabled, all animate-spin (Spinner), animate-pulse (Skeleton), overlay enter/exit (Modal/Dialog/Sheet/Popover), and toast slide/fade transitions are suppressed (motion-reduce:* utilities fire correctly)"
    why_human: "Requires setting OS accessibility preference and observing visual behavior — cannot be verified programmatically without a running browser"
---

# Phase 06: UI Primitives + Toast Verification Report

**Phase Goal:** Button/Link/overlays/feedback/navigation primitives + sistema de toast montado en root layout.
**Verified:** 2026-06-04T05:56:35Z
**Status:** human_needed
**Re-verification:** No — initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|---------|
| 1 | 6 core deps installed at pinned versions (Plan 01) | VERIFIED | `package.json` has `@base-ui/react@1.5.0`, `class-variance-authority@0.7.1`, `clsx@2.1.1`, `tailwind-merge@3.6.0`, `lucide-react@1.17.0`, `motion@12.40.0` |
| 2 | `typedRoutes: true` enabled in next.config.ts (Plan 01) | VERIFIED | `next.config.ts` line: `typedRoutes: true,` inside `nextConfig: NextConfig` object, alongside `reactCompiler: true`, wrapped by `withNextIntl` |
| 3 | `cn()` helper exists, pure, no "use client" (Plan 01) | VERIFIED | `src/components/_lib/cn.ts` exports `function cn(...inputs: ClassValue[])` returning `twMerge(clsx(inputs))`; no "use client" directive at file start |
| 4 | Design token families exist in globals.scss (Plan 02) | VERIFIED | `--radius-md`, `--spacing-xs`, `--text-label`, `--duration-base`, `--ui-bg`/`--ui-fg`/`--ui-border`/`--ui-ring` all present; `.color-{primary,secondary,success,warning,danger,info}` blocks re-point the `--ui-*` vars; `@media (prefers-reduced-motion: reduce)` block exists; `@theme inline` directive intact |
| 5 | Both i18n catalogs carry the full `ui.*` key set (Plan 02) | VERIFIED | `en.json` and `es.json` both contain `ui.close`, `ui.dismiss`, `ui.toast.{success,error,warning,info}`, `ui.pagination.{previous,next}`, `ui.breadcrumb.label` alongside the existing `ui.button.loading` |
| 6 | AGENTS.md has UI Primitives section documenting tokens + variant system + resolved typography weight (Plan 02) | VERIFIED | Section at line 343 documents `--ui-bg/fg/border/ring`, explains why CSS vars not `compoundVariants` (D-09), formally sanctions `--font-weight-medium` (500) as the third weight for dense control labels |
| 7 | Button renders variant × color × size contract; loading layout-shift-free; ref-as-prop, no forwardRef (Plan 03) | VERIFIED | `button.tsx`: `aria-busy={loading}`, `disabled={disabled \|\| loading}`, `Spinner` in leading slot while loading, `<span>{children}</span>` always rendered (no layout shift); no `forwardRef` call |
| 8 | `buttonVariants` in `button.variants.ts` is the reference CVA mold — no "use client", no compoundVariants, color via `--ui-*` (Plan 03) | VERIFIED | File has no "use client" directive; cva defines only `variant` (solid/outline/soft/text) and `size` (sm/md/lg); base string uses `bg-[--ui-bg]`, `text-[--ui-fg]`, `border-[--ui-border]`; exports `buttonVariants`, `ButtonVariants`, `UiColor` |
| 9 | Link wraps next/link, reuses buttonVariants, does NOT redeclare href as string (Plan 03) | VERIFIED | `link.tsx` uses `React.ComponentProps<typeof NextLink>` — no explicit `href: string`; imports `buttonVariants` from `@/components/button/button.variants` |
| 10 | Spinner is a Server Component, currentColor, motion-reduce (Plan 03) | VERIFIED | No "use client" directive; `stroke="currentColor"`; `spinner.variants.ts` has `animate-spin motion-reduce:animate-none` |
| 11 | Toast module: `useToast()` returns D-13 API (success/error/warning/info/dismiss/promise), throws when no provider (Plan 04) | VERIFIED | `use-toast.ts` uses `use(ToastManagerContext)` → null-check throws `"useToast must be used within a ToastProvider"`; returns `Object.assign(toast, { success, error, warning, info, dismiss, promise })`; error default is sticky (Infinity→0); `promise` delegates to `manager.promise()` |
| 12 | Toast built on Base UI, wrapped behind `@/modules/toast` — no Zustand, consumer never imports Base UI (Plan 04) | VERIFIED | `store/toast.ts` uses `Toast.createToastManager()` from `@base-ui/react/toast`, no zustand import; barrel exports only `ToastProvider`, `useToast`, constants/types — `ToastManagerContext` and `createToastManager` not exported; no `@base-ui/react` import outside `src/components/*` and `src/modules/toast/` |
| 13 | Card/Badge/Alert/Skeleton/Kbd/EmptyState/Avatar/Breadcrumb are Server Components (no "use client" directive at file start) with color axis where applicable (Plan 05) | VERIFIED | Grep for `^"use client"` (line-start anchor) returns nothing for all 8; badge.variants.ts and alert.variants.ts use `--ui-bg`/`--ui-fg`/`--ui-border`; Alert/EmptyState/Breadcrumb have no `useTranslations` (server-side getTranslations or prop-passed copy) |
| 14 | Card and Breadcrumb use flat named exports (D-18), Avatar is hand-rolled img + initials (Plan 05) | VERIFIED | `card.tsx` exports `Card`, `CardHeader`, `CardContent`, `CardFooter` as named functions; `breadcrumb.tsx` exports `Breadcrumb`, `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbSeparator`, `BreadcrumbPage`; `avatar.tsx` uses `<img>` + initials derivation — no Base UI Avatar |
| 15 | Modal/Dialog/Sheet/Popover/Tooltip/Menu/Tabs wrap Base UI only inside their own files; all have motion-reduce degrade and CSS-first enter/exit animation (Plan 06) | VERIFIED | `@base-ui/react/dialog` imported only in `dialog.tsx`; `@base-ui/react/drawer` imported only in `sheet.tsx`; `@base-ui/react/popover`, `/tooltip`, `/menu`, `/tabs` imported only in their respective files; Modal re-uses Dialog without re-importing Base UI; all 7 files have `motion-reduce:transition-none` or `motion-reduce:animate-none`; Dialog has `data-[starting-style]`/`data-[ending-style]` animation classes |
| 16 | Pagination is hand-rolled client, no Base UI, has aria-current, useTranslations i18n labels (Plan 06) | VERIFIED | `pagination.tsx` has `"use client"`, no `@base-ui` import; has `aria-current`, `useTranslations("ui")` for prev/next labels |
| 17 | Table has flat compound exports (D-18); composes Pagination via `PaginatedTable`; static parts are Server Components (Plan 07) | VERIFIED | `table.tsx` exports `Table`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell`, `TableCell`, `TableCaption` — no "use client" at file start; `paginated-table.tsx` imports `Pagination` from `@/components/pagination`; `index.ts` exports both |
| 18 | `ToastProvider` mounted in root layout inside `<Session>`, with correct chain order; showcase route exists with sub-path imports and fires all 4 toast types + promise (Plan 08) | VERIFIED | `layout.tsx`: `NextIntlClientProvider > ThemeProvider > Session > ToastProvider > children`; `(dev)/showcase/page.tsx` imports `@/components/button`, `@/components/card`, etc. (no global barrel); `showcase-client.tsx` calls `toast.success`, `toast.error`, `toast.warning`, `toast.info`, `toast.promise` |

**Score:** 18/18 automated truths verified

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/components/_lib/cn.ts` | cn() = twMerge(clsx(inputs)) | VERIFIED | Pure function, no "use client", named export |
| `next.config.ts` | typedRoutes: true | VERIFIED | Present alongside reactCompiler: true |
| `src/components/button/button.variants.ts` | CVA mold, UiColor, no "use client" | VERIFIED | Exports buttonVariants, ButtonVariants, UiColor |
| `src/components/button/button.tsx` | ref-as-prop, aria-busy, loading Spinner | VERIFIED | "use client", no forwardRef, Spinner in leading slot |
| `src/components/link/link.tsx` | ComponentProps<typeof NextLink>, reuses buttonVariants | VERIFIED | No href redeclaration, imports button.variants |
| `src/components/spinner/spinner.tsx` | Server component, currentColor, motion-reduce | VERIFIED | No "use client", animate-spin + motion-reduce:animate-none |
| `src/modules/toast/components/toast-provider.tsx` | useState lazy-init, Base UI Toast.Provider, renders Toaster | VERIFIED | useState(()=>createToastManager()), no useRef |
| `src/modules/toast/hooks/use-toast.ts` | D-13 API, null-check throw | VERIFIED | use(ToastManagerContext), throws on null, full API |
| `src/modules/toast/components/toaster.tsx` | aria-live region, type→color axis, CSS motion | VERIFIED | Base UI Toast.Viewport, COLOR_CLASS map, CSS animation classes, motion-reduce |
| `src/modules/toast/index.ts` | barrel: ToastProvider, useToast, types — no store internals | VERIFIED | Exports ToastProvider, useToast, TOAST_TYPES, types; no ToastManagerContext |
| `src/components/card/card.tsx` | flat Card/CardHeader/CardContent/CardFooter, Server | VERIFIED | 4 named exports, no "use client" directive |
| `src/components/alert/alert.tsx` | color axis, Server, no useTranslations | VERIFIED | No "use client", no useTranslations, uses --ui-bg via alert.variants.ts |
| `src/components/avatar/avatar.tsx` | hand-rolled img + initials fallback, Server | VERIFIED | <img> with initials fallback getInitials(), no Base UI, no "use client" |
| `src/components/empty-state/empty-state.tsx` | icon+heading+body+action slots, Server | VERIFIED | 4 slots, no "use client", no useTranslations |
| `src/components/dialog/dialog.tsx` | Base UI Dialog, flat exports, confirm/cancel layout, motion | VERIFIED | @base-ui/react/dialog, flat named exports, DialogClose/DialogCloseButton, data-[starting-style] animation |
| `src/components/sheet/sheet.tsx` | edge-anchored, Base UI Drawer, motion-reduce | VERIFIED | @base-ui/react/drawer, side-anchor CSS variants, motion-reduce |
| `src/components/modal/modal.tsx` | Dialog composition without re-importing Base UI | VERIFIED | Imports @/components/dialog, no @base-ui import |
| `src/components/pagination/pagination.tsx` | client, hand-rolled, no Base UI, aria-current, i18n | VERIFIED | "use client", no @base-ui, aria-current on active page, useTranslations |
| `src/components/table/table.tsx` | flat exports, Server, token-styled | VERIFIED | 6 named exports, no "use client", --color-muted zebra, --color-border |
| `src/components/table/paginated-table.tsx` | composes Pagination, "use client" | VERIFIED | "use client", imports Pagination from @/components/pagination |
| `src/app/layout.tsx` | ToastProvider in chain inside Session | VERIFIED | Imports from @/modules/toast; chain: NextIntlClientProvider > ThemeProvider > Session > ToastProvider > children |
| `src/app/(dev)/showcase/page.tsx` | dev-only route, sub-path imports, light+dark sections | VERIFIED | Imports by sub-path, data-theme="light"/data-theme="dark" sections, no global barrel |
| `src/app/(dev)/showcase/showcase-client.tsx` | "use client", useToast all types, overlay triggers | VERIFIED | "use client", toast.success/error/warning/info/promise all present, overlay imports |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `link.tsx` | `button.variants.ts` | `import { buttonVariants, type ButtonVariants }` | WIRED | Line 5 in link.tsx; buttonVariants called in className |
| `button.tsx` | `spinner.tsx` | `import { Spinner }` | WIRED | Line 3 in button.tsx; Spinner rendered in loading slot |
| `use-toast.ts` | `store/toast.ts` | `use(ToastManagerContext)` | WIRED | Line 24 uses the context; null-check throw active |
| `toaster.tsx` | `globals.scss --ui-*` | `color-{type}` class strings | WIRED | COLOR_CLASS map applies .color-success/.color-danger etc; Toast.Root uses bg-[--ui-bg] |
| `badge.variants.ts` + `alert.variants.ts` | `globals.scss --ui-*` | `bg-[--ui-bg]`, `text-[--ui-fg]`, `border-[--ui-border]` | WIRED | Both variants files use --ui-bg/fg/border in cva definitions |
| `layout.tsx` | `src/modules/toast` | `import { ToastProvider } from "@/modules/toast"` | WIRED | Line 5; mounted at line 49 inside Session |
| `showcase-client.tsx` | `src/modules/toast` useToast + primitives | `import { useToast }` + `@/components/*` sub-paths | WIRED | Lines 6-22; all toast types called; all overlay components imported |
| `table/paginated-table.tsx` | `pagination.tsx` | `import { Pagination } from "@/components/pagination"` | WIRED | Composition confirmed in paginated-table.tsx |
| every primitive | `src/components/_lib/cn.ts` | `import { cn } from "@/components/_lib/cn"` | WIRED | 21 usages across src/components/; toaster.tsx uses .join(" ") internally (no consumer className — not a gap) |

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|-------------------|--------|
| `toaster.tsx` | `toasts` array | `Toast.useToastManager()` from Base UI | Yes — Base UI manager maintains active toast list populated by `manager.add()` calls from useToast() | FLOWING |
| `use-toast.ts` | `manager` | `use(ToastManagerContext)` → `createToastManager()` in ToastProvider | Yes — manager created once via useState lazy-init; add/close called on real manager instance | FLOWING |
| `showcase-client.tsx` | toast calls | `useToast()` → real manager | Yes — fires real toasts via the provider chain mounted in layout.tsx | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| `cn()` composes twMerge(clsx()) | static code inspection | Returns `twMerge(clsx(inputs))` | PASS |
| toast barrel does not export store internals | node -e content check | `ToastManagerContext` and `createToastManager` absent from index.ts exports | PASS |
| All 6 deps present in package.json | grep pattern | @base-ui/react@1.5.0, cva@0.7.1, clsx@2.1.1, tailwind-merge@3.6.0, lucide-react@1.17.0, motion@12.40.0 | PASS |
| Base UI isolated outside components/+toast | grep across src/ | Zero @base-ui/react imports outside src/components/ and src/modules/toast/ | PASS |
| bun run build (5 routes incl /showcase) | Orchestrator pre-ran | PASSES — confirmed by orchestrator | PASS |
| bunx eslint src | Orchestrator pre-ran | 0 problems — confirmed by orchestrator | PASS |
| bunx tsc --noEmit | Orchestrator pre-ran | Clean — confirmed by orchestrator | PASS |

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|------------|-------------|-------------|--------|---------|
| UI-01 | 01, 03, 08 | Button: solid/outline/soft/text variants, semantic colors, sm/md/lg sizes, disabled+loading | SATISFIED | `button.tsx` + `button.variants.ts` implement full matrix; loading: Spinner leading, aria-busy, no layout shift |
| UI-02 | 01, 03, 08 | Link with same Button variants, integrated with next/link | SATISFIED | `link.tsx` wraps NextLink, reuses buttonVariants, typed href via ComponentProps<typeof NextLink> |
| UI-05 | 02, 06, 08 | Modal/Dialog/Sheet/Popover with focus trap, ESC, click-outside, coherent animations | SATISFIED (automated) / NEEDS HUMAN (behavioral) | All 4 wrap Base UI (Dialog/Drawer/Popover) which provides focus-trap/ESC/click-outside; CSS-first animations with motion-reduce; behavioral verification pending Task 3 manual check |
| UI-06 | 02, 04, 08 | Toast system: src/modules/toast/ with useToast() and Toaster mounted in root layout, types success/error/warning/info | SATISFIED (automated) / NEEDS HUMAN (provider-throw) | Full module built; ToastProvider in layout; useToast() D-13 API; Toaster in provider; behavioral throw-without-provider pending |
| UI-07 | 05, 07, 08 | Card (header+content+footer) and Table (head/body/row/cell + paginable) | SATISFIED | Card flat exports verified; Table flat exports + PaginatedTable composing Pagination verified |
| UI-08 | 02, 03, 05, 08 | Spinner, Skeleton, Alert, Badge, EmptyState, Kbd | SATISFIED | All 6 exist as components with correct patterns; Spinner/Skeleton have motion-reduce; Badge/Alert have color axis |
| UI-09 | 02, 05, 06, 08 | Tabs, Breadcrumb, Pagination, Avatar, Tooltip, Menu/Dropdown | SATISFIED (automated) / NEEDS HUMAN (keyboard nav) | All 6 implemented; Tabs/Tooltip/Menu wrap Base UI; Pagination hand-rolled; Avatar hand-rolled img+initials; Breadcrumb flat exports; behavioral keyboard navigation pending |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|---------|--------|
| `src/components/skeleton/skeleton.tsx` | 3 | Comment text "placeholder" in standard component description | INFO | The word "placeholder" appears in the comment "// Skeleton: shimmer loading **placeholder**" — this is semantic description, not a code stub. The component has a real shimmer implementation. Not a blocker. |

No `TBD`, `FIXME`, or `XXX` markers found in any phase-modified file. No hardcoded empty returns (`return null`, `return {}`, `return []`) serving as stubs. No cross-domain module imports. No `process.env` outside `src/constants/enviroments.ts`. No `useTranslations` in Server Component files (Alert, EmptyState, Breadcrumb use `getTranslations` or prop-passed copy).

### Human Verification Required

#### 1. Focus-trap / ESC / click-outside / focus-restore on overlays

**Test:** `bun dev` → visit http://localhost:3000/showcase → open each of Modal, Dialog, Sheet, Popover:
- Tab key should cycle only within the open overlay (focus trapped)
- First focus should land on the first interactive element inside the overlay
- ESC key should close the overlay
- Clicking the backdrop should close the overlay
- After closing, focus must return to the button that triggered it

**Expected:** All 4 behaviors work correctly for all 4 overlay types
**Why human:** Base UI provides these behaviors at runtime; static analysis confirms the Base UI components are wired (Dialog, Drawer, Popover) but the actual keyboard/pointer interactions require a running browser with a human operating it

#### 2. useToast() without provider throws correctly

**Test:** Temporarily render a component that calls `useToast()` outside the `<ToastProvider>` (or verify in the React dev tools error overlay during development)

**Expected:** Throws error with message `"useToast must be used within a ToastProvider"` visible as a React error boundary message

**Why human:** The null-check and throw exist in source (`use-toast.ts` line 25) but the error boundary rendering requires a running app

#### 3. Light/dark token coherence across all primitives

**Test:** Visit http://localhost:3000/showcase — each section renders side-by-side in `data-theme="light"` and `data-theme="dark"`. Inspect Button (all 4 variants × 5 colors), Card, Badge, Alert (color variants), Table, Toast (fire one of each type), overlays

**Expected:** All primitives recolor correctly via CSS custom properties — no hardcoded hex/rgb colors visible, oklch token values resolve coherently in both modes, contrast is legible

**Why human:** Perceptual color coherence, visual contrast, and correctness of oklch token resolution under both themes require human visual inspection

#### 4. Reduced-motion degrade

**Test:** Enable "Reduce motion" in OS accessibility settings → `bun dev` → visit /showcase

**Expected:** Spinner stops spinning (no `animate-spin`), Skeleton shimmer stops (no `animate-pulse`), overlay enter/exit transitions are instant (no slide/fade), toast entry/exit transitions are instant — all `motion-reduce:*` utilities fire correctly

**Why human:** Requires setting OS accessibility preference and observing the absence of animation, which cannot be tested programmatically without a headless browser with accessibility emulation

---

### Gaps Summary

No automated gaps found. All 18 must-have truths are verified in the actual codebase. The 4 human verification items above represent the Task 3 `checkpoint:human-verify` BLOCKING gate from Plan 06-08. These behavioral checks require a running dev server and human interaction and cannot be verified programmatically.

The orchestrator message noted the build passes (5 routes including /showcase), eslint is clean (0 problems), and tsc is clean — confirming the automated gate from Plan 06-08 Task 2 is complete.

**Action required:** A developer must run `bun dev` (use `bun dev --turbo=false` if i18n HMR misbehaves per D-51) and perform the 4 manual checks above. Once all pass, the phase gate is cleared.

---

_Verified: 2026-06-04T05:56:35Z_
_Verifier: Claude (gsd-verifier)_
