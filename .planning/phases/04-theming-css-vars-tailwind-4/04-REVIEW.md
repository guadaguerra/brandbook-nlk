---
phase: 04-theming-css-vars-tailwind-4
reviewed: 2026-05-29T00:00:00Z
depth: standard
files_reviewed: 22
files_reviewed_list:
  - scripts/check-foundations.ts
  - src/app/globals.css
  - src/app/layout.tsx
  - src/constants/environments.ts
  - src/constants/index.ts
  - src/modules/database/users/model.ts
  - src/modules/database/users/types.ts
  - src/modules/intl/locales/en.json
  - src/modules/intl/locales/es.json
  - src/modules/intl/server/actions.ts
  - src/modules/intl/server/queries.ts
  - src/modules/theme/client/provider.tsx
  - src/modules/theme/client/theme-script.tsx
  - src/modules/theme/components/theme-toggle.tsx
  - src/modules/theme/constants/themes.ts
  - src/modules/theme/hooks/use-theme.ts
  - src/modules/theme/index.ts
  - src/modules/theme/interfaces/index.ts
  - src/modules/theme/server/actions.ts
  - src/modules/theme/server/queries.ts
  - src/modules/theme/server/validator.ts
  - src/modules/theme/types/theme.ts
findings:
  critical: 1
  warning: 5
  info: 4
  total: 10
status: issues_found
---

# Phase 4: Code Review Report

**Reviewed:** 2026-05-29T00:00:00Z
**Depth:** standard
**Files Reviewed:** 22
**Status:** issues_found

## Summary

Phase 4 introduces the theming module (CSS vars + Tailwind 4 `@theme inline`, `data-theme` cascade, `oklch` color tokens, SSR pre-paint via inline `<ThemeScript />`, per-user `preferences.theme` Mongo subdoc with dot-notation writes). The implementation is largely faithful to the existing patterns established in Phase 3 (intl), and module-boundary, validate/safe/Logger/Exception conventions are correctly applied across the new files.

Key risks surfaced:
- **`theme-script.tsx`** injects `THEME_STORAGE` into an inline `<script>` via raw template-literal interpolation. Because `THEME_STORAGE` derives from `APP_NAME` (`process.env.NEXT_PUBLIC_APP_NAME`), an operator-controlled value containing `"`, `\`, or `</script>` breaks/escapes the inline script. This is the only Critical finding — defense-in-depth requires `JSON.stringify` or HTML-aware escaping even when the upstream env is "trusted."
- **`provider.tsx`** uses manual `useCallback` for `setTheme`, contradicting the project's React Compiler stance (`AGENTS.md` Stack table notes "no manual useMemo/useCallback wiring is expected"). Same file's lazy `useState` initializer for `systemTheme` reads `window.matchMedia` during the SSR pass — server returns "light", client may compute "dark" on hydration. The mismatch is invisible to the DOM diff (state is only used inside an effect to push `data-theme` to `document.documentElement`), but the inline `<ThemeScript />` already pre-painted `data-theme` so the effect should arguably be `useLayoutEffect` or be conditioned on a `mounted` flag to avoid a redundant write under hydration.
- **`theme-toggle.tsx`** wraps `setTheme` inside `startTransition`, but the underlying provider `setTheme` performs an optimistic local `setThemeState(next)` and then **throws** on rollback. Errors thrown inside `startTransition` callbacks are surfaced via React error boundaries — the toggle has no boundary upstream and no try/catch, so a failed `setThemeAction` will surface an unhandled rejection or boundary trigger. The user gets no feedback.
- **`globals.css`** declares `--color-ring` and surface tokens but does NOT declare `--color-foreground` / `--color-background` foreground-pair counterparts that the `[data-theme="dark"]` block overrides. Tailwind 4 `@theme inline` will silently strip tokens not consumed via utility — confirm tokens are actually emitted; otherwise the dark overrides for `card-foreground` / `popover-foreground` / etc. may not resolve.
- **`SetThemeBody` validator** uses `z.enum(THEME_MODES, { message: "errors.theme_invalid" })` — Zod 4 requires `THEME_MODES` to be a mutable string array for `z.enum` overload; `THEME_MODES` is declared `as const` (readonly). This may compile via type coercion but should be verified against Zod 4 strict mode.
- Convention drift: the `interfaces/` folder under `src/modules/theme/` is not described in `src/modules/AGENTS.md` (the canonical folders are `server/`, `store/`, `components/`, `hooks/`, `types/`). The file is empty (`export {};`) — either remove it or document its purpose.

## Critical Issues

### CR-01: Inline `<script>` interpolates `THEME_STORAGE` without escaping — XSS / script-break risk on operator-controlled env

**File:** `src/modules/theme/client/theme-script.tsx:30-38`
**Issue:**
The inline script body is built by raw template-literal interpolation:
```ts
const script = `
(function(){try{
  var n="${THEME_STORAGE}";
  ...
```
`THEME_STORAGE` is `${APP_NAME}:theme` where `APP_NAME` derives from `process.env.NEXT_PUBLIC_APP_NAME`. If an operator sets `NEXT_PUBLIC_APP_NAME` to a value containing `"`, `\`, `</script>`, or newlines, the resulting markup either:
1. Breaks the JS string literal (e.g., `NEXT_PUBLIC_APP_NAME='foo"bar'` → `var n="foo"bar:theme";` — syntax error, theme resolution skipped, FOUC returns), or
2. Terminates the inline `<script>` early via `</script>` injection, allowing arbitrary subsequent HTML to be interpreted (classic stored XSS via env if the deployment surface is multi-tenant or env-var ingestion is shared across teams).

The JSDoc on the file claims `THEME_STORAGE` is "project-owner controlled, not input of usuario." That is the wrong threat model — defense-in-depth must encode regardless of trust, because env-var ingestion across deployments (CI, secrets managers, container runtime) is not zero-trust today.

**Fix:**
Use `JSON.stringify` for the JS string literal AND scrub for `</script>` inside the final HTML emission. Two-layer encoding is the standard pattern (Next.js docs, Vercel `dangerouslySetInnerHTML` guidance):
```tsx
export function ThemeScript() {
    // 1. JSON.stringify produces a safe JS string literal (handles ", \, control chars, unicode).
    const name = JSON.stringify(THEME_STORAGE);
    // 2. </script> can still terminate the <script> tag mid-string-literal — split it.
    const script = `
(function(){try{
  var n=${name};
  var m=document.cookie.match(new RegExp("(?:^|;\\\\s*)"+n.replace(/[.*+?^${"$"}{}()|[\\]\\\\]/g,"\\\\$&")+"=([^;]+)"));
  var p=m?decodeURIComponent(m[1]):"system";
  var r=(p==="light"||p==="dark")?p:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
  var h=document.documentElement;
  h.setAttribute("data-theme",r);
  h.style.colorScheme=r;
}catch(_){/* fail silent */}})();`.trim().replace(/<\/script/gi, "<\\/script");

    return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
```
Optional hardening: validate `APP_NAME` shape in `src/constants/environments.ts` (e.g., `/^[a-z0-9_-]+$/i`) and throw at boot if the env is malformed — fail-closed at deploy time beats fail-silent at render time.

## Warnings

### WR-01: `provider.tsx` uses manual `useCallback` — contradicts React Compiler convention

**File:** `src/modules/theme/client/provider.tsx:58-70`
**Issue:**
```tsx
const setTheme = useCallback(
    async (next: ThemeMode) => { ... },
    [theme],
);
```
The project enables React Compiler (`reactCompiler: true` in `next.config.ts`) and `AGENTS.md` Stack table explicitly states: *"No manual `useMemo`/`useCallback` wiring is expected."* `CLAUDE.md` repeats this. Hand-rolled memoization is at best redundant under the compiler and at worst causes compiler-introduced double memoization or invalidation differences.

**Fix:**
Replace with a plain function declaration. The React Compiler will memoize the closure automatically based on observed dependencies:
```tsx
async function setTheme(next: ThemeMode) {
    if (!THEME_MODES.includes(next)) return;
    const previous = theme;
    setThemeState(next);
    const [error] = await setThemeAction({ theme: next });
    if (error) {
        setThemeState(previous);
        throw error;
    }
}
```
Remove `useCallback` from the import on line 3.

### WR-02: `theme-toggle.tsx` swallows the thrown rollback from `setTheme` inside `startTransition`

**File:** `src/modules/theme/components/theme-toggle.tsx:25-30`
**Issue:**
```tsx
function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as ThemeMode;
    startTransition(async () => {
        await setTheme(next);
    });
}
```
`provider.tsx::setTheme` re-throws the `Exception` returned by the server action on failure (line 66). Inside a `startTransition`, an uncaught promise rejection becomes either (a) an unhandled rejection (Node/browser, depending on host) or (b) a swallow into React's error reporter without any user-facing feedback. The select reverts (provider rolled back the optimistic update), but the user sees no error message and no toast — silent failure UX.

Also: the `<select value={theme}>` was just changed by the user's interaction; after rollback the select snaps back to the previous value with no explanation.

**Fix:**
Wrap in try/catch and surface the error via toast (Phase 5) or a local error state; until then at minimum log it:
```tsx
function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as ThemeMode;
    startTransition(async () => {
        try {
            await setTheme(next);
        } catch (error) {
            // Phase 5 — replace with toast.error(t("errors.theme_failed"))
            console.error("theme switch failed", error);
        }
    });
}
```
Track the proper UX in a deferred-items entry for Phase 5 (toast module).

### WR-03: `provider.tsx` lazy `useState` initializer reads `window.matchMedia` during SSR — hydration-time state drift

**File:** `src/modules/theme/client/provider.tsx:40-42`
**Issue:**
```tsx
const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() =>
    typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
);
```
The lazy initializer runs once on the server (returns `"light"` because `window` is undefined) and again on the client during initial render (may return `"dark"`). Because the JSX output doesn't render `systemTheme` directly, React's DOM hydration sees no mismatch — but downstream `useTheme()` consumers receive different `resolvedTheme` values across server-rendered HTML vs. first client paint. If any consumer renders text/CSS conditioned on `resolvedTheme`, it will hydration-mismatch.

Additionally, the effect on line 52-56 unconditionally writes `data-theme` to `document.documentElement` on every mount/update, even though the inline `<ThemeScript />` already wrote the correct value pre-paint. On the *very first* hydration when `theme === "system"` and `systemTheme` resolved to a value different from the matchMedia result the inline script saw (rare but possible if the OS toggled between paint and hydration), the effect can flip the attribute mid-frame.

**Fix:**
Two options:
1. Initialize `systemTheme` from the resolved DOM attribute set by `<ThemeScript />` (single source of truth):
```tsx
const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(() => {
    if (typeof document !== "undefined") {
        const current = document.documentElement.getAttribute("data-theme");
        if (current === "dark" || current === "light") return current;
    }
    return "light";
});
```
2. Or, gate the DOM-sync effect on a `mounted` flag and use `useLayoutEffect` so it never fights the inline script on the first paint:
```tsx
const [mounted, setMounted] = useState(false);
useEffect(() => setMounted(true), []);
useEffect(() => {
    if (!mounted) return; // inline script already did it
    document.documentElement.setAttribute("data-theme", resolvedTheme);
    document.documentElement.style.colorScheme = resolvedTheme;
}, [mounted, resolvedTheme]);
```

### WR-04: `SetThemeBody` passes a readonly tuple to `z.enum` — Zod 4 typing requires a value array

**File:** `src/modules/theme/server/validator.ts:4-7`
**Issue:**
```ts
export const SetThemeBody = z.object({
    theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }),
});
```
`THEME_MODES` is `["light","dark","system"] as const` (`readonly ["light","dark","system"]`). Zod 4 `z.enum` overloads accept either a string-array tuple (mutable) or an object map. Passing a `readonly` array works at runtime (Zod just iterates) but TypeScript may infer the validator's output type as `never` or surface a type error under strict mode depending on Zod's overload selection. The smoke check (`scripts/check-foundations.ts:330-337`) only asserts runtime parse — it does not assert the inferred type matches `ThemeMode`.

Compare with `intl/server/validator.ts` (use the same pattern? — verify) to confirm parity.

**Fix:**
If Zod's overload rejects readonly, spread to a fresh array:
```ts
theme: z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" }),
```
Or migrate to `z.literal(THEME_MODES[0]).or(z.literal(...))` if `z.enum` typing trips.

Verify by running `bun typecheck` (or `tsc --noEmit`) against the validator and ensuring `z.input<typeof SetThemeBody>["theme"]` resolves to `"light" | "dark" | "system"`, not `string`.

### WR-05: Cookie write in `setTheme` runs BEFORE `validate()` would catch a malformed body — but `validate` runs first, so cookie behavior is OK; HOWEVER, no `httpOnly: false` rationale is preserved for the OWASP audit trail

**File:** `src/modules/theme/server/actions.ts:24-34`
**Issue:**
The cookie is written with `httpOnly: false` (intentional — inline script needs to read it client-side via `document.cookie`). The inline-comment on line 26-28 justifies this. The cookie value is the validated `data.theme` (always one of `THEME_MODES`), so it cannot contain injected content. **However:**

1. `sameSite: "lax"` is correct for a top-level UI preference cookie, but the cookie is set on `path: "/"` and the action accepts cross-origin POSTs via the standard Next 16 server-action protocol (which includes its own CSRF protection via origin + action signature). Document this in the JSDoc so future audits don't second-guess it.
2. `secure: NODE_ENV === "production"` means localhost HTTP in dev sets a non-secure cookie. If a developer runs `bun dev` with a self-signed HTTPS proxy (e.g., mkcert), the cookie won't be written. Acceptable for the template but should be flagged.
3. No `domain` attribute is set — cookie scoped to current host only. This is correct for v1 (no subdomain auth) but breaks if a consumer adds a `*.app.example.com` subdomain layout.

These are pre-existing patterns (mirror of Phase 3 intl WR-04), so the finding is INFORMATIONAL drift — but they should be repeated in the JSDoc so the rationale doesn't decay.

**Fix:**
Add a JSDoc block on the cookie write summarizing: (a) why `httpOnly: false` is required; (b) confirmed CSRF posture for Next 16 server actions; (c) explicit `domain` omission rationale; (d) `secure` derivation from `NODE_ENV`. Boilerplate that survives 3 audits.

## Info

### IN-01: `interfaces/` directory under `src/modules/theme/` is not in the canonical module structure

**File:** `src/modules/theme/interfaces/index.ts:1`
**Issue:**
`src/modules/AGENTS.md` § "Estructura estándar de un módulo" lists the canonical folders: `server/`, `store/`, `components/`, `hooks/`, `types/`. `interfaces/` is not in the list. The file is empty (`export {};`) and only re-exports `ThemeMode` (which already lives in `types/theme.ts` and `constants/themes.ts`). It contributes no surface but increases the per-module-folder cognitive load and weakens the "all modules look identical" invariant the template promises.

**Fix:**
Delete `src/modules/theme/interfaces/` entirely. If a future need arises (e.g., interface declarations distinct from types), add the convention to `src/modules/AGENTS.md` first.

### IN-02: `theme/types/theme.ts` re-exports `ThemeMode` from constants but adds nothing

**File:** `src/modules/theme/types/theme.ts:1`
**Issue:**
```ts
export type { ThemeMode } from "../constants/themes";
```
The file exists solely to mirror the canonical `types/` folder. The barrel `index.ts` also re-exports `ThemeMode` directly from `./constants/themes`. The two paths leak — consumers can import from `types/theme` or from `../constants/themes` and there is no documented rule for which is canonical.

**Fix:**
Either:
1. Remove `types/theme.ts` and only export from `constants/themes.ts` (the type is colocated with its source-of-truth value). Update the barrel accordingly.
2. Or move `ThemeMode` to `types/theme.ts` and re-import it into `constants/themes.ts` for the `as const` derivation — but this inverts the dependency. Option 1 is cleaner.

### IN-03: `globals.css` re-declares semantic aliases in `:root, :root[data-theme="light"]` block — the defaults from `@theme inline` already cover this

**File:** `src/app/globals.css:99-107`
**Issue:**
```css
:root,
:root[data-theme="light"] {
    --color-primary: var(--color-primary-600);
    --color-primary-foreground: var(--color-primary-50);
    ...
}
```
These six declarations are identical to lines 64-69 in the `@theme inline` block. The comment on line 95-98 says "Re-afirma los aliases semánticos para dejar el contrato visible." That intent is fine for documentation, but it creates two sources of truth: a future maintainer changing the alias in `@theme inline` and forgetting to update `:root` will produce a stale default that silently overrides on every page where `data-theme` is absent or `light`.

**Fix:**
Either:
1. Delete the `:root, :root[data-theme="light"]` re-declaration (the `@theme inline` defaults already paint light correctly).
2. Or invert: keep the canonical brand-alias-to-stop mapping in `:root` and remove it from `@theme inline` (which would only host the brand scale + feedback flat + surface defaults). Pick one — don't duplicate.

### IN-04: `database/users/model.ts` enum import order violates the "infrastructure isolation" wording — but is allowed by the eslint boundaries config

**File:** `src/modules/database/users/model.ts:7-8`
**Issue:**
```ts
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";
import { THEME_MODES } from "@/modules/theme/constants/themes";
```
The `database/` module imports from `intl/` and `theme/`. Per `src/modules/AGENTS.md` § "Reglas de comunicación":
> "Los módulos de infraestructura pueden importarse entre sí."

`database`, `intl`, and `theme` are all infra per `eslint.config.mjs` (`boundaries/elements`), so this is technically allowed. However, the natural cross-import flow is `session/` → `database/`, `intl/` → `database/`, `theme/` → `database/` (consumers depend on storage). Having `database/` depend on `intl/` and `theme/` for *enum values* used in `mongoose.Schema` is an inversion: a future maintainer who introduces a circular import (e.g., `intl/server/queries.ts` → `db.Users` → `users/model.ts` → `intl/constants/locales.ts`) will get a runtime "Cannot access X before initialization" error that is hard to diagnose.

Today the cycle does not exist because `intl/constants/locales.ts` is a pure-data leaf. Document the invariant in a comment so it doesn't decay.

**Fix:**
Add a comment above the imports explaining the constraint:
```ts
// NOTE: SUPPORTED_LOCALES and THEME_MODES are leaf constants (no transitive
// imports from `database/`). If either module's constants/* grows to import
// from `database/`, this import becomes a cycle and the schema enum will fail
// to initialize. Verify with `bun run check:foundations`.
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";
import { THEME_MODES } from "@/modules/theme/constants/themes";
```
Alternatively, move `THEME_MODES` and `SUPPORTED_LOCALES` (or their underlying value tuples) into `src/constants/` since they are essentially configuration enums consumed by multiple infrastructure modules.

---

_Reviewed: 2026-05-29T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
