---
phase: 04-theming-css-vars-tailwind-4
plan: 11
subsystem: theming
tags: [theming, review-foldin, error-ux, typing, jsdoc, zod, csrf, cookies]

# Dependency graph
requires:
  - phase: 04-theming-css-vars-tailwind-4
    provides: ThemeProvider con setTheme optimistic + rollback (04-05), setTheme server action (04-04), SetThemeBody validator (04-04), ThemeToggle <select> (04-05), `errors.theme_invalid` i18n key en en + es (04-08)
provides:
  - "ThemeToggle con error path visible (try/catch + console.error + aria-live span) — WR-02 closed"
  - "SetThemeBody con typing narrow `\"light\" | \"dark\" | \"system\"` garantizado en `z.input` — WR-04 closed"
  - "setTheme cookie write con JSDoc consolidado documentando httpOnly:false, sameSite:lax+Next 16 CSRF, secure derivation, domain omission — WR-05 closed"
affects: [04-12-brand-foreground-light-dark-tokens, 06-ui-primitives-toasts, theme-audit-review-cycle]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Pattern: error-path en client components con startTransition usa try/catch + estado local + aria-live; el upgrade a toast queda como TODO Phase 6"
    - "Pattern: validators con z.enum sobre tuple readonly deben hacer spread + cast a tuple mutable no-vacío para preservar la unión literal bajo TS strict + Zod 4"
    - "Pattern: posturas de seguridad de cookies se documentan en un único JSDoc block sobre el setter call, no en comentarios scattered"

key-files:
  created: []
  modified:
    - src/modules/theme/components/theme-toggle.tsx
    - src/modules/theme/server/validator.ts
    - src/modules/theme/server/actions.ts

key-decisions:
  - "Reuso de `errors.theme_invalid` como placeholder de error UI en ThemeToggle — agregar `errors.theme_failed` requería tocar en+es catalogs, fuera de scope del gap-closure"
  - "TODO inline marca el upgrade a `useToast().error(t(\"errors.theme_failed\"))` cuando el módulo toast aterrice en Phase 6 (también el momento de remover estado local + aria-live span)"
  - "Cast a tuple mutable `[...THEME_MODES] as [ThemeMode, ...ThemeMode[]]` elegido sobre alternativas (helper function, redefinir THEME_MODES como mutable) porque mantiene el `as const` source-of-truth en `constants/themes.ts` y solo paga la cast en el sitio del validator"
  - "JSDoc en español (convención del proyecto), 10-15 líneas densas, removiendo los dos bloques de comentarios inline previos (D-31 httpOnly + mirror intl WR-04 secure) para tener una única fuente de verdad sobre la postura de seguridad"

patterns-established:
  - "Pattern: client-side error surface con aria-live='polite' (transitional hasta Phase 6 toast)"
  - "Pattern: Zod 4 enum tuple-overload pinning via spread+cast"
  - "Pattern: cookie-write security posture documentado en un JSDoc consolidado sobre el call"

requirements-completed: [THEME-02, THEME-04]

# Metrics
duration: ~6min
completed: 2026-05-29
---

# Phase 04 Plan 11: Theme Review Fold-ins Summary

**Three non-blocking REVIEW.md findings (WR-02 silent error swallowing, WR-04 enum typing widening, WR-05 cookie security JSDoc scatter) rolled into the same gap-closure wave as 04-09 / 04-10**

## Performance

- **Duration:** ~6 min
- **Started:** 2026-05-29T20:56:11Z
- **Completed:** 2026-05-29T21:02:01Z
- **Tasks:** 3
- **Files modified:** 3

## Accomplishments

- **WR-02 closed:** `ThemeToggle` no longer swallows the optimistic-rollback Exception thrown by `provider.setTheme`. The body inside `startTransition` is wrapped in try/catch; on catch `console.error("theme switch failed", error)` runs and a local `useState<string | null>` (`errorKey`) stores the i18n key. A `<span role="status" aria-live="polite">` below the `<select>` renders the resolved string when set, so the user sees the failure and assistive tech announces it. A `// TODO (Phase 6 — toast)` block above the catch documents the upgrade path (replace console + aria-live with `useToast().error(t("errors.theme_failed"))` + add `errors.theme_failed` to en+es catalogs).
- **WR-04 closed:** `SetThemeBody = z.object({ theme: z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" }) })`. The spread creates a fresh mutable array; the cast asserts a non-empty tuple shape with `ThemeMode` literal element type, forcing Zod 4 to bind the narrow tuple overload. `z.input<typeof SetThemeBody>["theme"]` stays the literal union `"light" | "dark" | "system"` rather than widening to `string`.
- **WR-05 closed:** The `setTheme` cookie write now has a single JSDoc block (Spanish, 13 dense lines) immediately above `cookieStore.set(...)` covering all four security knobs: `httpOnly: false` (FOUC contract with `<ThemeScript />`), `sameSite: "lax"` + Next 16 server-action CSRF posture (origin + action-signature verification at runtime, not cookie layer), `secure: NODE_ENV === "production"` (HTTPS-only in prod, dev localhost intentional), `domain` omitted (single-host scoping in v1, subdomain extension point documented). The two scattered inline comments (D-31 httpOnly + mirror intl WR-04 secure) were removed to keep one source of truth.

## Task Commits

Each task was committed atomically:

1. **Task 1: WR-02 — wrap `setTheme` call in try/catch with visible error surface** — `633b517` (fix)
2. **Task 2: WR-04 — cast THEME_MODES to mutable tuple for z.enum overload** — `b8b79dc` (fix)
3. **Task 3: WR-05 — add consolidated JSDoc block above the cookie write** — `50ea099` (docs)

**Plan metadata commit:** (created with this SUMMARY commit below)

## Files Created/Modified

- `src/modules/theme/components/theme-toggle.tsx` — Added `useState<string | null>` for `errorKey`; wrapped `setTheme(next)` in try/catch inside `startTransition`; rendered `<span role="status" aria-live="polite">{tErr(errorKey)}</span>` below the `<select>` conditionally; added `useTranslations()` (no namespace) bound to `tErr` to resolve the fully-qualified `errors.*` key from the existing `useTranslations("settings.theme")` scope; inline TODO documents Phase 6 toast upgrade.
- `src/modules/theme/server/validator.ts` — Imported `type ThemeMode` alongside `THEME_MODES`; replaced bare `z.enum(THEME_MODES, ...)` with `z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" })`. Inline Spanish comment documents the widening-prevention rationale.
- `src/modules/theme/server/actions.ts` — Added consolidated JSDoc block above `cookieStore.set(THEME_STORAGE, ...)` covering the four-point cookie security posture; removed the two scattered inline comments (D-31 httpOnly + mirror intl WR-04 secure) now subsumed by the JSDoc. Runtime behavior unchanged.

### WR-04 validator before/after

**Before:**
```ts
import { z } from "zod";
import { THEME_MODES } from "../constants/themes";

export const SetThemeBody = z.object({
	theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }),
});
export type SetThemeBody = z.input<typeof SetThemeBody>;
```

**After:**
```ts
import { z } from "zod";
import { THEME_MODES, type ThemeMode } from "../constants/themes";

export const SetThemeBody = z.object({
	// Spread + cast a tuple mutable no-vacía: Zod 4 + TS strict puede widenear el inferred
	// enum a `string` cuando recibe el `readonly` tuple directo. La cast preserva la unión
	// literal `"light" | "dark" | "system"` en `z.input<typeof SetThemeBody>["theme"]` (WR-04).
	theme: z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" }),
});
export type SetThemeBody = z.input<typeof SetThemeBody>;
```

### WR-05 JSDoc block (added above `cookieStore.set`)

```ts
/**
 * Postura de seguridad del cookie write (WR-05 — consolidación de los cuatro knobs).
 *
 * - `httpOnly: false` — Intencional. El inline `<ThemeScript />` lee `document.cookie`
 *   client-side antes del primer paint para resolver `theme === "system"` via
 *   `matchMedia` y evitar FOUC (D-31). Un cookie httpOnly no es legible desde JS,
 *   rompería ese contrato. El valor es un enum estricto (`SetThemeBody`), no input
 *   libre — el reader client-side no consume contenido untrusted.
 * - `sameSite: "lax"` — Default correcto para una preferencia UI top-level. Next 16
 *   ya cubre CSRF a nivel server action (origin + action-signature verification);
 *   `strict` rompería el toggle sobre cross-origin top-level navigation (deep links
 *   externos). La defensa CSRF vive en la action signature, no en la cookie.
 * - `secure: NODE_ENV === "production"` — Forza HTTPS-only en deploy productivo;
 *   en dev sobre localhost HTTP queda false a propósito para que el toggle funcione
 *   sin proxy TLS. Next 16 NO deriva Secure automático del entorno (mirror intl WR-04).
 * - `domain` omitido — Scope al host actual. Correcto para v1 (sin layout multi-
 *   subdomain). Si un consumer monta `*.app.example.com`, deberá pasar
 *   `domain: ".example.com"` desde una capa de override; v1 no expone ese knob.
 */
```

**Inline comments removed (now subsumed by the JSDoc):**
- `// D-31: httpOnly false intencional — el inline <ThemeScript /> de Plan 05 / lee la cookie client-side via document.cookie para evitar FOUC.`
- `// Mirror intl WR-04: Next 16 NO setea Secure auto basado en NODE_ENV. En prod / HTTPS-only forzamos secure; en dev sobre localhost HTTP queda false.`

## Decisions Made

- **Reuse `errors.theme_invalid` as placeholder for the UI error message** — adding a dedicated `errors.theme_failed` key requires editing `src/modules/intl/locales/{en,es}.json` which is out of scope for this plan (and out of the WR-02 fix surface). The semantic mismatch (the key currently means "invalid theme value passed to validator", but here surfaces on any rollback) is acceptable for v1 because both failure modes are "tema no aplicado" from the user POV. The TODO marks the proper key + toast surface for Phase 6.
- **Use a separate `useTranslations()` (no namespace) instance for the error message** — `useTranslations("settings.theme")` is scoped to `settings.theme.*` keys; resolving `errors.theme_invalid` requires either a second `useTranslations("errors")` or a no-namespace instance. Picked the no-namespace form because it generalizes when Phase 6 swaps to `errors.theme_failed` without forcing a per-key namespace decision.
- **Cast over alternative typings for WR-04** — considered (a) redefining `THEME_MODES` as mutable, (b) a helper `toMutableTuple<T>` generic, (c) `as const` + cast. Chose (c) because it keeps `THEME_MODES` as the canonical `as const` source-of-truth (other consumers — provider, script, toggle — rely on the readonly shape) and pays the cast only at the validator boundary where the Zod overload needs the mutable shape.
- **JSDoc consolidation removes the scattered inline comments** — picked this over "JSDoc summary + inline details" because the inline details would re-state what the JSDoc already covers. One source of truth aligns with the audit-friendly convention (`CLAUDE.md`: "Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño").

## Deviations from Plan

None — plan executed exactly as written. All three tasks landed on the first attempt; both gates (`bun run build`, `bun run check:foundations`) exited 0 after every task. No auto-fixes triggered, no architectural questions raised.

## Issues Encountered

None — straightforward review fold-in, file scope did not overlap with 04-09 (folder move) or 04-10 (SCSS migration), so no merge friction.

## User Setup Required

None — no environment variables, no external service configuration, no manual steps. Pure code + JSDoc changes.

## Gate Confirmation

- `bun run build` — exit 0 (Next.js 16.2.6 production compile + TypeScript strict pass). Verified after Task 1 and after Task 3.
- `bun run check:foundations` — exit 0 (94 assertions green, including invariant 34 `SetThemeBody.safeParseAsync({ theme: "dark" })` succeeds / `{ theme: "invalid" }` rejects with `errors.theme_invalid`). Verified after Task 2 and after Task 3.
- `git status` — clean after each task commit; three files modified in this plan, no untracked files left behind.

## Next Phase Readiness

- Plan 04-12 (brand-foreground light/dark tokens) is independent of these three changes — it touches `src/app/globals.scss` (`@theme inline` brand-50..950 scales for light + dark), not the theme module's TS files. Ready to proceed.
- Phase 6 (UI primitives + toasts) inherits two open TODOs from this plan:
  1. `theme-toggle.tsx` — replace `console.error` + local `errorKey` state + `aria-live` span with `useToast().error(t("errors.theme_failed"))`.
  2. Add `errors.theme_failed` key to `src/modules/intl/locales/{en,es}.json` (dedicated semantic — "theme switch failed at runtime", distinct from the existing `errors.theme_invalid` validator key).
- Phase 4 REVIEW.md WR-02 / WR-04 / WR-05 entries can be marked closed in the next review pass.

## Self-Check: PASSED

- File `src/modules/theme/components/theme-toggle.tsx` exists and contains `try {`, `catch`, `console.error`, `useState`, and `TODO (Phase 6 — toast)`.
- File `src/modules/theme/server/validator.ts` exists and contains `...THEME_MODES` and `as [ThemeMode`.
- File `src/modules/theme/server/actions.ts` exists and contains the consolidated JSDoc block with `httpOnly`, `sameSite`, `CSRF`, `cross-origin`, `secure`, and `domain` references.
- Commit `633b517` exists in `git log --all` (Task 1).
- Commit `b8b79dc` exists in `git log --all` (Task 2).
- Commit `50ea099` exists in `git log --all` (Task 3).

---
*Phase: 04-theming-css-vars-tailwind-4*
*Completed: 2026-05-29*
