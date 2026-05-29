---
phase: 04-theming-css-vars-tailwind-4
plan: 05
subsystem: theme/client
tags: [theming, client, react, ssr, matchmedia]
requires:
  - "@/constants:THEME_STORAGE"
  - "src/modules/theme/server/actions.ts:setTheme"
  - "src/modules/theme/constants/themes.ts:THEME_MODES,DEFAULT_THEME,ThemeMode"
  - "next-intl:useTranslations"
provides:
  - "src/modules/theme/client/provider.tsx:ThemeProvider,ThemeContext"
  - "src/modules/theme/client/theme-script.tsx:ThemeScript"
  - "src/modules/theme/hooks/use-theme.ts:useTheme"
  - "src/modules/theme/components/theme-toggle.tsx:ThemeToggle"
  - "src/modules/theme/index.ts:barrel(10 symbols)"
affects:
  - "Plan 04-07: root layout will mount ThemeScript (in <head>) + ThemeProvider (around Session)"
  - "Phase 9: future dashboard topbar will consume ThemeToggle"
tech_stack:
  added: []
  patterns:
    - "Server-rendered theme bridged into client React context via `theme` prop on provider"
    - "Always-mounted matchMedia listener (independent of theme state) for accurate systemTheme reporting"
    - "Optimistic UI update with rollback on server-action error"
    - "Inline `<script dangerouslySetInnerHTML>` for pre-paint theme resolution (SSR no-flicker)"
    - "Client `<select>` consumes hook (which wraps action) — never imports server action directly"
key_files:
  created:
    - src/modules/theme/client/provider.tsx
    - src/modules/theme/client/theme-script.tsx
    - src/modules/theme/hooks/use-theme.ts
    - src/modules/theme/components/theme-toggle.tsx
    - src/modules/theme/index.ts
  modified: []
decisions:
  - "ThemeContext is NOT re-exported from the barrel — useTheme is the entry point and ThemeContext is implementation detail of provider.tsx"
  - "ThemeScript JSDoc spells out why it lives in client/ despite being a server component (groups all client-runtime surface for the reader) and why inline <script> instead of next/script beforeInteractive (HTML-parser-synchronous execution is what avoids FOUC; beforeInteractive does not block hydration)"
  - "Type alias `ResolvedTheme` is private to provider.tsx — barrel exposes only ThemeMode (light|dark|system); consumers derive resolvedTheme via useTheme().resolvedTheme without needing the type name"
metrics:
  tasks_completed: 3
  duration_minutes: 12
  files_created: 5
  files_modified: 0
  completed_at: "2026-05-29"
---

# Phase 04 Plan 05: Client Provider + Hook + Script + Toggle Summary

Ship the theme module's client surface — ThemeProvider, ThemeScript, useTheme, ThemeToggle, and the public barrel — so Plan 07 can mount the SSR no-flicker chain in the root layout and Phase 9 can drop the toggle into the dashboard topbar.

## What Was Built

### Task 1 — `client/provider.tsx` + `hooks/use-theme.ts` (commit `5fc219d`)

- **`ThemeProvider`** is a `"use client"` component accepting `{ theme: ThemeMode; children: ReactNode }`. It exposes `{ theme, resolvedTheme, systemTheme, setTheme }` via `ThemeContext`.
  - State: `theme` (useState, seeded from prop), `systemTheme` (useState with lazy SSR-safe initializer reading `matchMedia` only when `window` is defined). `resolvedTheme` is derived (`theme === "system" ? systemTheme : theme`) — never persisted.
  - Effect 1 (`[]` deps, D-38): `matchMedia('(prefers-color-scheme: dark)')` listener always mounted across the provider lifetime; cleanup uses `removeEventListener("change", handler)`. The listener never depends on theme state.
  - Effect 2 (`[resolvedTheme]` deps, D-39): syncs `<html data-theme={resolvedTheme}>` AND `html.style.colorScheme = resolvedTheme`. Covers both explicit user toggle and OS swap when preference is `"system"`.
  - `setTheme` callback (D-40): validates against `THEME_MODES.includes(next)`; on valid input performs optimistic local state update, awaits `setThemeAction({ theme: next })`, rolls back local state AND re-throws the error on failure so UI captures it.
- **`useTheme`** is a `"use client"` hook using React 19's `use(ThemeContext)`. Null guard throws `new Error("useTheme must be used within a ThemeProvider")` (D-41) and returns the full context value (no zustand selectors — context is a plain object).

### Task 2 — `client/theme-script.tsx` + `components/theme-toggle.tsx` (commit `c632f95`)

- **`ThemeScript`** is a SERVER component (no `"use client"` directive — D-14) that renders `<script dangerouslySetInnerHTML={{ __html: script }} />`. The script is a minified IIFE wrapped in `try { ... } catch (_) { /* fail silent */ }` (D-18) that:
  - Interpolates the cookie name from `THEME_STORAGE` (`@/constants`, never `process.env` — T-04-02 mitigation).
  - Reads `document.cookie` via regex match, `decodeURIComponent`s the captured group.
  - Strict enum check `(p === "light" || p === "dark")` before any DOM write (T-04-04 mitigation); falls through to `matchMedia` resolution when the cookie value is missing, `"system"`, or tampered.
  - Calls `document.documentElement.setAttribute("data-theme", r)` AND `style.colorScheme = r` (D-16) so native scrollbars and form controls match the theme. Pure DOM API — no `innerHTML`, no `eval`, no `new Function`.
  - JSDoc explains why the file lives in `client/` (groups all client-runtime surface for readers) and why inline `<script dangerouslySetInnerHTML>` is preferred over `next/script` `strategy="beforeInteractive"` (the latter does not block hydration; only the HTML-parser-synchronous inline script truly prevents FOUC).
- **`ThemeToggle`** is a `"use client"` `<select>` mirroring `LocaleSwitcher`'s shape with one key difference: it consumes `useTheme().setTheme` (which already wraps the server action with optimistic update + rollback) instead of importing the raw action. `useTranslations("settings.theme")` supplies the `t("title")` aria-label and the `t(mode)` option text per D-44. `useTransition` disables the select while the mutation is in flight. NOT mounted anywhere in Phase 4 (D-45/D-46 — Phase 9 will mount it in the dashboard topbar).

### Task 3 — `index.ts` barrel (commit `a409f6b`)

- Re-exports in this exact order: `THEME_MODES`/`DEFAULT_THEME` and `type ThemeMode` from constants; `getTheme`/`getUserTheme`/`getRequestTheme` and `setTheme` and `type SetThemeBody` from server; `ThemeProvider`/`ThemeScript` from client; `ThemeToggle` from components; `useTheme` from hooks.
- 10 runtime values + 2 type exports — exactly the public surface Plan 07 (layout) and Phase 9 (toggle mount) consume.
- `ThemeContext` is intentionally NOT exported: it is implementation detail of provider.tsx, and `useTheme` is the sole entry point.

## Verification Performed

- `bun run build` passes after each task (Next.js 16.2.6 Turbopack production build + TypeScript strict). Output: `Compiled successfully in ~1.7s`, `Finished TypeScript in ~2s`, 4 static pages generated.
- Grep assertions from the plan's automated verification all match:
  - `provider.tsx` starts with `"use client";`, exports `ThemeContext`, declares both `useEffect`s (`[]` and `[resolvedTheme]`), uses `addEventListener`/`removeEventListener`, sets `data-theme` + `colorScheme` in DOM sync.
  - `use-theme.ts` starts with `"use client";`, uses `use(ThemeContext)`, throws the exact `"useTheme must be used within a ThemeProvider"` message.
  - `theme-script.tsx` does NOT start with `"use client"`, imports `THEME_STORAGE` from `@/constants`, contains `document.cookie.match`, `matchMedia`, `setAttribute("data-theme"`, `colorScheme`, `try {`, and never references `process.env`.
  - `theme-toggle.tsx` starts with `"use client";`, imports `useTheme` from `../hooks/use-theme`, calls `useTranslations("settings.theme")`, renders `THEME_MODES.map`, and does NOT import from `../server/actions`.
  - `index.ts` re-exports all 10 runtime values + 2 types in spec order; does NOT re-export `ThemeContext`.

## Deviations from Plan

None — plan executed exactly as written. The provider's regex-escape pattern, the script body, the toggle shape, and the barrel order were all transcribed verbatim from RESEARCH § Pattern 2 / Pattern 3 / Pattern 4 and PATTERNS § §src/modules/theme/index.ts.

## Deferred Issues (Out of Scope — Pre-Existing)

- `src/types/intl.d.ts:16` raises a `boundaries/element-types` lint error introduced by Phase 3 (commit `ea61222`): the `.d.ts` file in `types/` imports `../modules/intl/locales/en.json` (an `infra` element), which the current boundaries config disallows. This error pre-dates Plan 04-05 and is not caused by any file in this plan — `bun lint` reports the same single error before and after this plan's commits. Logged for the verifier; future cleanup should either move the augmentation under the intl module or whitelist the `.d.ts → infra` edge.

## Threat Flags

None — all surface introduced by this plan is covered by the existing threat model entries (T-04-01 tampering via cookie value, T-04-02 XSS via interpolation, T-04-04 attribute injection). The inline script's strict enum check, regex parsing, and DOM-only writes implement the documented mitigations.

## Known Stubs

None. Every file is wired to its real consumer: `ThemeProvider` calls the real `setTheme` action; `ThemeScript` reads the real `THEME_STORAGE` cookie; `ThemeToggle` calls `useTheme().setTheme` which reaches the action via the provider. The toggle is intentionally not mounted in Phase 4 per D-45/D-46 — that is a planned mounting decision, not a stub.

## Self-Check

- File presence:
  - FOUND: src/modules/theme/client/provider.tsx
  - FOUND: src/modules/theme/client/theme-script.tsx
  - FOUND: src/modules/theme/hooks/use-theme.ts
  - FOUND: src/modules/theme/components/theme-toggle.tsx
  - FOUND: src/modules/theme/index.ts
- Commits in git log:
  - FOUND: 5fc219d (Task 1 — provider + hook)
  - FOUND: c632f95 (Task 2 — script + toggle)
  - FOUND: a409f6b (Task 3 — barrel)

## Self-Check: PASSED
