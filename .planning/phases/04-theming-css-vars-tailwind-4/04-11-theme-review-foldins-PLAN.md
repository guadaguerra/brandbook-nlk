---
phase: 04-theming-css-vars-tailwind-4
plan: 11
type: execute
wave: 1
depends_on: []
files_modified:
  - src/modules/theme/components/theme-toggle.tsx
  - src/modules/theme/server/validator.ts
  - src/modules/theme/server/actions.ts
autonomous: true
gap_closure: true
requirements: [THEME-02, THEME-04]
tags: [theming, review-foldin, error-ux, typing, jsdoc]

must_haves:
  truths:
    - "`theme-toggle.tsx::handleChange` wraps the `await setTheme(next)` call in a try/catch INSIDE the `startTransition` callback (WR-02 fix). On catch, the toggle logs the error to console with a clear tag (`\"theme switch failed\"` or equivalent) and stores the error in local component state OR surfaces it via the existing UI surface so the user is not left with a silent failure. The exact UX shape (toast vs inline) is Phase 6 territory — for Phase 4 it is acceptable to use `console.error` AND set a local `useState`-driven error message so the failure is visible (and a TODO comment marks the Phase 6 upgrade)."
    - "`validator.ts` SetThemeBody compiles cleanly under `tsc --noEmit` with no `readonly`-tuple typing drift (WR-04 fix). The `z.enum(...)` call passes a mutable string-tuple cast `[...THEME_MODES] as [ThemeMode, ...ThemeMode[]]` (or equivalent overload-satisfying expression) so the inferred type of `z.input<typeof SetThemeBody>[\"theme\"]` is the literal union `\"light\" | \"dark\" | \"system\"`, NOT `string`."
    - "`actions.ts` setTheme has a JSDoc block on the cookie write call (WR-05) explaining (a) why `httpOnly: false` is intentional (inline `<ThemeScript />` reads `document.cookie`), (b) Next 16 server-action CSRF posture (origin + action signature provided by Next 16), (c) explicit `domain` omission rationale (single-host scoping is correct for v1; subdomain auth deferred), (d) `secure` derivation from `NODE_ENV` (production HTTPS only; dev localhost HTTP intentionally non-secure)."
    - "Runtime behavior of `setTheme` is unchanged — JSDoc is documentation; the validation+cookie+DB-sync+revalidate flow stays the same."
    - "Runtime behavior of `SetThemeBody` parsing is unchanged — smoke assertion 34 (`SetThemeBody.safeParseAsync({ theme: \"dark\" })` succeeds; `{ theme: \"invalid\" }` rejects with `errors.theme_invalid` i18n key) remains green."
    - "Runtime behavior of `<ThemeToggle />` is improved on the error path (try/catch surfaces a previously-silent rollback) and unchanged on the happy path."
    - "`bun run check:foundations` exits 0 (94 assertions)."
    - "`bun run build` exits 0 (TypeScript strict + Next 16 production compile, with WR-04 typing fix verified)."
  artifacts:
    - path: "src/modules/theme/components/theme-toggle.tsx"
      provides: "ThemeToggle client component with explicit error-path handling (WR-02 closed)"
      contains: "try"
      contains_also: "catch"
    - path: "src/modules/theme/server/validator.ts"
      provides: "SetThemeBody zod schema typed to ThemeMode literal union (WR-04 closed)"
      contains: "ThemeMode"
    - path: "src/modules/theme/server/actions.ts"
      provides: "setTheme action with documented cookie-write security posture (WR-05 closed)"
      contains: "httpOnly"
  key_links:
    - from: "src/modules/theme/components/theme-toggle.tsx"
      to: "useTheme hook"
      via: "context-bound setter still imported from ../hooks/use-theme"
      pattern: 'useTheme'
    - from: "src/modules/theme/server/validator.ts"
      to: "THEME_MODES tuple"
      via: "spread + cast"
      pattern: 'THEME_MODES'
    - from: "src/modules/theme/server/actions.ts"
      to: "Next cookies API"
      via: "documented setter call"
      pattern: 'cookieStore.set'
---

<objective>
Roll in three non-blocking REVIEW.md findings on files that are NOT part of the G-01 folder move so they ship in the same gap-closure wave. WR-02: the topbar toggle currently swallows the optimistic rollback thrown by `provider.tsx::setTheme` inside `startTransition`, producing a silent UX failure; wrap in try/catch + minimum console + local error state (Phase 6 toast upgrade tracked as TODO). WR-04: `SetThemeBody = z.object({ theme: z.enum(THEME_MODES, ...) })` passes a readonly tuple to `z.enum`; under Zod 4 + TS strict the inferred type may drift to `string`; cast to a mutable tuple with the `ThemeMode` literal union preserved so consumers keep narrow typing. WR-05: the `setTheme` action cookie write documents `httpOnly: false`, `sameSite: "lax"`, `secure: NODE_ENV === "production"`, and `path: "/"` inline, but does not consolidate the security posture in one JSDoc block — add the block so future audits do not re-derive the rationale from scattered cues.

Purpose:
- WR-02: the convention "the user always knows what happened" is core to the template's audit value. A silent failure on a UI control is unacceptable even in v1; the cheapest fix is try/catch + console + local error-state placeholder.
- WR-04: TypeScript narrowness on the validator output is what makes downstream code feel "indistinguishable from the dueño's code". If `theme` types as `string` instead of `ThemeMode`, every consumer needs a redundant `as ThemeMode` cast — the antithesis of the template's promise.
- WR-05: JSDoc consolidation does not change behavior; it preserves the rationale through three audits (the verification + review + owner inspection cycle).

Output:
- `src/modules/theme/components/theme-toggle.tsx` — `handleChange` wraps `setTheme(next)` in try/catch inside `startTransition`; catch path uses `console.error` + local `useState`-driven error placeholder (TODO comment for Phase 6 toast).
- `src/modules/theme/server/validator.ts` — `z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" })` (or equivalent cast that satisfies the overload).
- `src/modules/theme/server/actions.ts` — JSDoc block above the `cookieStore.set(...)` call documenting the four-point security posture.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-CONTEXT.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-VERIFICATION.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-REVIEW.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-04-SUMMARY.md
@.planning/phases/04-theming-css-vars-tailwind-4/04-05-SUMMARY.md
@./CLAUDE.md
@./AGENTS.md

# Files being mutated
@./src/modules/theme/components/theme-toggle.tsx
@./src/modules/theme/server/validator.ts
@./src/modules/theme/server/actions.ts

<interfaces>
<!-- WR-02 — provider.tsx::setTheme throws Exception on rollback (see src/modules/theme/components/provider.tsx after 04-09 lands).
     The toggle currently calls `await setTheme(next)` bare inside startTransition.
     Inside a startTransition callback, a thrown error becomes an unhandled rejection
     (no React boundary upstream of <ThemeToggle /> exists in Phase 4). -->

From src/modules/theme/components/provider.tsx (post-04-09 shape):
- setTheme(next: ThemeMode): Promise<void>  — throws Exception on server-action failure

From src/modules/theme/components/theme-toggle.tsx (current):
- imports `useTheme` from "../hooks/use-theme"
- imports `THEME_MODES`, `ThemeMode` from "../constants/themes"
- imports `useTranslations` from "next-intl"
- imports `useTransition` from "react"
- handleChange: bare `await setTheme(next)` inside startTransition

<!-- WR-04 — Zod 4 z.enum overload selection.
     `z.enum<T extends readonly [string, ...string[]]>(values: T, params?)` vs
     `z.enum<T extends Record<string, string>>(map: T, params?)`.
     Passing `THEME_MODES` (readonly ["light","dark","system"]) lands on the readonly-tuple
     overload at runtime but TS may widen the inferred .Enum to `string` under strict mode.
     Spreading into a mutable tuple guarantees the narrow overload selection. -->

From src/modules/theme/constants/themes.ts:
- `export const THEME_MODES = ["light","dark","system"] as const`
- `export type ThemeMode = (typeof THEME_MODES)[number]` (literal union)

<!-- WR-05 — Next 16 cookie API + server-action CSRF.
     Next 16 server actions ship with built-in CSRF protection: action signatures are
     bound at compile time and the runtime verifies origin + action ID. sameSite=lax is
     correct for cross-origin top-level navigation; httpOnly=false is intentional because
     the inline <ThemeScript /> reads document.cookie pre-paint (D-31).
     domain attribute omitted: single-host scoping. Subdomain auth deferred to v2. -->

From src/modules/theme/server/actions.ts (current lines 23-34):
- cookieStore.set(THEME_STORAGE, data.theme, { maxAge, httpOnly: false, secure: NODE_ENV === "production", sameSite: "lax", path: "/" })
- inline comments on lines 26-31 partially explain `httpOnly: false` and `secure`; consolidate into one JSDoc.
</interfaces>
</context>

<tasks>

<task type="auto" tdd="false">
  <name>Task 1: WR-02 — wrap `setTheme` call in try/catch with visible error surface inside ThemeToggle</name>
  <files>src/modules/theme/components/theme-toggle.tsx</files>
  <read_first>
    @./src/modules/theme/components/theme-toggle.tsx (current — particularly lines 23-30 handleChange + startTransition)
    @./src/modules/theme/components/provider.tsx (confirm setTheme throws — verifies why catch is needed)
  </read_first>
  <action>
    Add a `useState<string | null>` for an error message at the top of the `ThemeToggle` function body — name it `errorKey` since it will hold an i18n key once Phase 6 ships toasts. Initial value `null`.

    Rework `handleChange` so the body inside `startTransition` is wrapped in try/catch:
    - On success: clear any previous error by calling the setter with `null`.
    - On catch: call `console.error("theme switch failed", error)` for developer visibility and store an i18n key in the error state — for v1 use the existing `errors.theme_invalid` key as a placeholder OR the new key `errors.theme_failed` if you choose to add it; if you do not add a new key, do not invent strings — fall back to `errors.theme_invalid` and leave a `// TODO Phase 6` comment explaining the proper error key + toast surface should land with the toast module.
    - DO NOT add new i18n keys in this task — adding keys requires editing `src/modules/intl/locales/en.json` + `es.json` which is out of scope for this plan. Use the existing `errors.theme_invalid` key as the placeholder so the user-visible string is at least localized.

    Render an `aria-live="polite"` element (visually muted; e.g., `<span>` with `role="status"`) BELOW the `<select>` that renders `errorKey ? t(errorKey) : null`. The render is conditional — when `errorKey` is null, render nothing (or `null`). When set, render the resolved i18n string so the user sees the failure. The `aria-live` attr ensures the screen reader announces the change.

    Leave a `// TODO (Phase 6 — toast)` comment above the catch block explaining the proper UX upgrade: invoke `useToast().error(t("errors.theme_failed"))` once the toast module is available, and remove the local error state + aria-live render at the same time.

    Keep all existing logic: `useTransition` for pending flag, `disabled={isPending}` on the `<select>`, `aria-label={t("title")}`, the option map over `THEME_MODES`.
  </action>
  <acceptance_criteria>
    - `grep -n "try {" src/modules/theme/components/theme-toggle.tsx` returns at least one match (try block added).
    - `grep -n "catch" src/modules/theme/components/theme-toggle.tsx` returns at least one match.
    - `grep -n "console.error" src/modules/theme/components/theme-toggle.tsx` returns at least one match.
    - `grep -n "useState" src/modules/theme/components/theme-toggle.tsx` returns at least one match (new error state).
    - `grep -n "TODO" src/modules/theme/components/theme-toggle.tsx | grep -i "phase 6"` returns at least one match (upgrade path documented).
    - `bun run build` exits 0.
  </acceptance_criteria>
  <verify>
    <automated>bun run build</automated>
  </verify>
  <done>The toggle's error path is no longer silent: failures surface to console + the user-visible aria-live region; the upgrade path to Phase 6 toast is documented inline.</done>
</task>

<task type="auto" tdd="false">
  <name>Task 2: WR-04 — cast THEME_MODES to mutable tuple for z.enum overload</name>
  <files>src/modules/theme/server/validator.ts</files>
  <read_first>
    @./src/modules/theme/server/validator.ts (current — 7 lines total)
    @./src/modules/theme/constants/themes.ts (verifies THEME_MODES is `as const` readonly tuple + ThemeMode literal union)
  </read_first>
  <action>
    Edit the `z.enum(THEME_MODES, ...)` call so it passes a mutable string tuple typed against the `ThemeMode` literal union. Import `ThemeMode` from `../constants/themes` alongside `THEME_MODES` (the type is already exported as `type ThemeMode = (typeof THEME_MODES)[number]`).

    Required call shape: `z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" })`. The spread creates a fresh mutable array; the cast asserts a non-empty tuple shape so Zod's tuple-overload binds and the inferred enum type stays the `"light" | "dark" | "system"` union — not widened to `string`.

    Keep the rest of the file unchanged: `SetThemeBody = z.object({ theme: ... })` and `export type SetThemeBody = z.input<typeof SetThemeBody>` stay.

    Run `tsc --noEmit` (`bunx tsc --noEmit` or equivalent) to confirm the inferred type narrows correctly. If `bunx tsc` is not configured in scripts, run the full `bun run build` (Next 16 invokes tsc as part of the production build) and let the build serve as the type-check.
  </action>
  <acceptance_criteria>
    - `grep -n "\.\.\.THEME_MODES" src/modules/theme/server/validator.ts` returns one match.
    - `grep -n "as \[ThemeMode" src/modules/theme/server/validator.ts` returns one match.
    - `grep -n "ThemeMode" src/modules/theme/server/validator.ts` returns at least two matches (import + cast).
    - `bun run check:foundations` exits 0 — invariant 34 (`SetThemeBody.safeParseAsync({ theme: "dark" })` succeeds; `{ theme: "invalid" }` rejects with `errors.theme_invalid`) stays green; this is the runtime regression check.
    - `bun run build` exits 0 — type-check passes; no widening drift.
  </acceptance_criteria>
  <verify>
    <automated>bun run check:foundations</automated>
  </verify>
  <done>Validator typing is narrow and stable; any consumer destructuring `z.input<typeof SetThemeBody>["theme"]` receives the literal union, not `string`.</done>
</task>

<task type="auto" tdd="false">
  <name>Task 3: WR-05 — add consolidated JSDoc block above the cookie write in `setTheme`</name>
  <files>src/modules/theme/server/actions.ts</files>
  <read_first>
    @./src/modules/theme/server/actions.ts (current — lines 22-35 cookie write, lines 26-31 existing inline justifications)
  </read_first>
  <action>
    Add a JSDoc block immediately above the `cookieStore.set(THEME_STORAGE, data.theme, { ... })` call (current line 24) consolidating the four-point security posture. The block must address:

    1. **`httpOnly: false` rationale** — The inline `<ThemeScript />` (server component, see `src/modules/theme/components/theme-script.tsx`) reads `document.cookie` client-side before the first paint to resolve `theme === "system"` via `matchMedia`. An httpOnly cookie cannot be read from JavaScript; setting this to true would defeat the FOUC-avoidance contract. The cookie value is a strict enum (`"light" | "dark" | "system"`) validated by `SetThemeBody`, so no untrusted content reaches the client-side reader.

    2. **`sameSite: "lax"` rationale + Next 16 CSRF posture** — Next 16 server actions ship with built-in CSRF protection (action signature + origin verification at the runtime layer). `sameSite: "lax"` is the correct default for a top-level UI preference cookie — it travels with same-site top-level navigations but not with cross-site sub-requests. `sameSite: "strict"` would break the toggle on cross-origin top-level loads (e.g., a deep link from an external referrer). The CSRF surface is covered at the action signature layer, not the cookie layer.

    3. **`secure: NODE_ENV === "production"`** — Forces HTTPS-only cookie on production deploys. Dev localhost HTTP intentionally allows non-secure transmission so the toggle works locally. If a developer runs `bun dev` behind a self-signed HTTPS proxy (e.g., mkcert), they will need to bump the cookie inspect manually; that is acceptable for v1.

    4. **`domain` attribute omitted** — Cookie scoped to the current host only. Correct for v1 (no subdomain layout in any planned page). If a consumer adds a `*.app.example.com` subdomain layout, they will need to set `domain: ".example.com"`; the consumer-side override path is the natural extension point.

    The JSDoc lives directly above the `cookieStore.set(...)` call. Style: spanish (project convention from existing inline comments). Length: ~10-15 lines, dense not verbose. Cross-reference D-31 for traceability if helpful. Existing inline comments on lines 26-28 ("httpOnly false intencional...") and 29-30 ("Mirror intl WR-04: Next 16 NO setea Secure auto...") MAY be removed once the JSDoc covers their content — pick one home for each fact. Recommended: remove the now-duplicated inline comments to keep one source of truth.

    Do NOT change any runtime behavior. The cookie shape, validation order, DB sync, and revalidatePath calls stay exactly as they are.
  </action>
  <acceptance_criteria>
    - `grep -B2 -A2 "cookieStore.set" src/modules/theme/server/actions.ts | grep -c "httpOnly"` returns ≥ 1 (rationale is co-located with the call).
    - `grep -c "CSRF\|cross-origin\|sameSite" src/modules/theme/server/actions.ts` returns ≥ 1 (sameSite + CSRF posture documented).
    - `grep -c "domain" src/modules/theme/server/actions.ts` returns ≥ 1 (omission rationale documented).
    - `bun run check:foundations` exits 0 (no runtime change; smoke gate remains green).
    - `bun run build` exits 0.
  </acceptance_criteria>
  <verify>
    <automated>bun run check:foundations</automated>
  </verify>
  <done>The cookie write is documented in a single JSDoc block covering all four security knobs; future audits no longer require re-deriving the rationale from scattered inline comments.</done>
</task>

</tasks>

<verification>
After all three tasks:
- `bun run build` exits 0 (toggle compiles, validator typing is narrow, actions unchanged at runtime).
- `bun run check:foundations` exits 0 (94 assertions green).
- `git status` shows three modifications (`theme-toggle.tsx`, `validator.ts`, `actions.ts`).
- No file in this plan overlaps with 04-09 or 04-10 (`theme-toggle.tsx` was already in `components/` before 04-09 ran; `validator.ts` and `actions.ts` live in `server/`).
</verification>

<success_criteria>
- WR-02 closed: ThemeToggle has try/catch + console + local error placeholder + Phase 6 TODO.
- WR-04 closed: Validator passes `[...THEME_MODES] as [ThemeMode, ...ThemeMode[]]` to `z.enum`; tsc narrows correctly.
- WR-05 closed: setTheme cookie write has a consolidated JSDoc covering httpOnly / sameSite+CSRF / secure / domain.
- Smoke gate + build remain green.
</success_criteria>

<output>
After completion, create `.planning/phases/04-theming-css-vars-tailwind-4/04-11-SUMMARY.md` summarizing:
- The try/catch + error-surface change to ThemeToggle (including the Phase 6 TODO).
- The validator cast change with before/after diff snippet.
- The JSDoc block added above the cookie write (and any inline comments removed for non-duplication).
- Confirmation that smoke gate + build remain green.
</output>