---
phase: 4
slug: theming-css-vars-tailwind-4
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-28
---

# Phase 4 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `scripts/check-foundations.ts` (Bun-runner smoke script — Phase 10 introduces Vitest) |
| **Config file** | None — single executable Bun script |
| **Quick run command** | `bun run check:foundations` |
| **Full suite command** | `bun run check:foundations && bun lint && bun build` |
| **Estimated runtime** | ~5–15 seconds (smoke), ~60–90 seconds (full suite incl. build) |

---

## Sampling Rate

- **After every task commit:** Run `bun run check:foundations`
- **After every plan wave:** Run `bun run check:foundations && bun lint && bun build`
- **Before `/gsd-verify-work`:** Full suite must be green + manual UAT of THEME-03 passing
- **Max feedback latency:** ~15 seconds (smoke), ~90 seconds (full)

---

## Per-Task Verification Map

> Concrete task IDs are assigned by gsd-planner. The grid below maps each phase requirement to its test type and command so the planner can attach the right `<automated>` block to each task.

| Req | Behavior (must be TRUE) | Test Type | Automated Command | File Exists | Status |
|-----|--------------------------|-----------|-------------------|-------------|--------|
| THEME-01 | `src/app/globals.css` contains `@theme inline { ... }` block + `[data-theme="dark"]` rule; no `tailwind.config.js`; no `next-themes` import anywhere | smoke + manual | `bun run check:foundations` (regex inspect globals.css; grep package.json + src/ for `next-themes`) | ❌ W0 — extend check-foundations.ts | ⬜ pending |
| THEME-02 | Module `src/modules/theme/` exposes `getTheme`, `setTheme`, `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `useTheme`, `THEME_MODES`, `DEFAULT_THEME`, `ThemeMode` from `index.ts` barrel; sub-paths `server/queries.ts`, `server/actions.ts`, `server/validator.ts`, `client/provider.tsx`, `client/theme-script.tsx`, `components/theme-toggle.tsx`, `hooks/use-theme.ts`, `constants/themes.ts`, `types/theme.ts` exist | smoke | `bun run check:foundations` (assert file presence + barrel exports) | ❌ W0 | ⬜ pending |
| THEME-03 | Root layout SSR-renders `<html data-theme="light\|dark">` when cookie ∈ {light,dark}; omits attr when cookie is `system` or absent; `<ThemeScript />` is the first child of `<head>`; inline script resolves system pref before first paint | manual UAT | DevTools `Network → Disable cache`, reload `/` with cookie set, observe `<html>` markup; toggle OS theme with pref=`system`, confirm no flash | manual-only | ⬜ pending |
| THEME-04 | `<ThemeToggle />` component is exportable from `@/modules/theme` and renders 3 options (`light`, `dark`, `system`) with i18n labels via `useTranslations("settings.theme")`; clicking an option calls `setTheme` and updates `<html data-theme>` | smoke + manual | `bun run check:foundations` (assert export resolves); manual UAT in `/` | ❌ W0 | ⬜ pending |
| THEME-05 | `THEME_STORAGE` constant in `src/constants/index.ts` equals `${APP_NAME}:theme`; `THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365`; old env stub at `src/constants/environments.ts:11` removed | smoke | `bun run check:foundations` (assert value equality + grep environments.ts for removed stub) | ❌ W0 | ⬜ pending |
| Hidden-A | `setTheme({ theme: "dark" })` → cookie write + `revalidatePath("/", "layout")` + (if authed) DB `findOneAndUpdate({ uid }, { 'preferences.theme': "dark" })` | manual / Phase 10 | Defer to Phase 10 Playwright cookie roundtrip; manual cURL during planning | manual-only | ⬜ pending |
| Hidden-B | `DBUser` type allows `preferences?: { locale?, theme? }`; Mongoose schema auto-inits `preferences` via `default: () => ({})`; `_id: false` on subdoc | smoke | `bun run check:foundations` (instantiate `new UserModel({ ... })` and assert `user.preferences` exists as `{}` for new docs) | ❌ W0 | ⬜ pending |
| Hidden-C | `setLocale` action uses dot-notation `'preferences.locale'` (not flat `locale`); `getUserLocale` reads `auth.user.preferences?.locale` | smoke | `bun run check:foundations` (grep `setLocale` + `getUserLocale` for the right paths) | ❌ W0 | ⬜ pending |
| Hidden-D | `THEME_MODES === ["light","dark","system"]`; `DEFAULT_THEME === "system"`; `SetThemeBody` zod schema rejects values not in the literal set with `errors.theme_invalid` key | smoke | `bun run check:foundations` (import + value assertion; `SetThemeBody.safeParse({ theme: "invalid" })` returns `success: false` with the expected i18n key) | ❌ W0 | ⬜ pending |
| Hidden-E | `matchMedia` listener attaches once on mount and cleans up on unmount (no leak across remounts) | manual UAT | Mount/unmount provider repeatedly in dev StrictMode; verify no listener accumulation via DevTools `getEventListeners(window)` | manual-only | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] **Extend `scripts/check-foundations.ts`** (existing file from Phase 1; no new framework needed) with assertions:
    - `THEME_STORAGE === ${APP_NAME}:theme`
    - `THEME_STORAGE_MAX_AGE === 60 * 60 * 24 * 365`
    - `THEME_MODES` deep-equals `["light","dark","system"]`
    - `DEFAULT_THEME === "system"`
    - Barrel `@/modules/theme` exports: `ThemeProvider`, `ThemeScript`, `ThemeToggle`, `useTheme`, `getTheme`, `setTheme`, `THEME_MODES`, `DEFAULT_THEME`, `ThemeMode`
    - File presence: every file listed in `<canonical_refs>` "Code files que Phase 4 CREA" exists
    - `src/app/globals.css` content matches `/@theme inline\s*{/` and `/\[data-theme="dark"\]/`
    - No `tailwind.config.{js,ts,mjs}` exists at repo root
    - No `next-themes` import in `src/**` or `package.json`
    - `src/constants/environments.ts` does NOT contain `THEME_STORAGE` (stub removed)
    - `DBUser` compile-time check via `satisfies`: `preferences?: { locale?, theme? }` shape resolves
    - `setLocale` action source contains `'preferences.locale'` dot-notation
    - `getUserLocale` source contains `auth.user.preferences?.locale` (or equivalent optional chain)
    - `SetThemeBody.safeParse({ theme: "invalid" }).success === false` and error path is `errors.theme_invalid`

*No new test runner installed in Phase 4. Vitest arrives in Phase 10.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| No flash of white on SSR reload with `data-theme=dark` | THEME-03 (SC #1) | Visual perception; requires real browser render pipeline | DevTools → Network → "Disable cache", reload `/` with cookie `${APP_NAME}:theme=dark` set. Observe `<html>` in `view-source:` already has `data-theme="dark"`. No flash visible. |
| Toggle persists across navigation + reload | THEME-03 (SC #2) | Cookie roundtrip with browser-native storage; cleanest via real navigation | Open `/`, click `<ThemeToggle />` → "Dark". Navigate to any other route. Reload. Theme stays dark. Cookie inspector shows `${APP_NAME}:theme=dark`. |
| No flash when cookie absent + OS = dark | THEME-03 (SC #3) | Inline script timing; only observable in a real browser pre-paint | Clear cookies. Set OS dark mode. Reload `/`. Observe no white flash; `<html data-theme="dark">` set by inline script before first paint. |
| Token swap propagates to all utilities | THEME-04 (SC #4) | Visual; verifies `@theme inline` correctly generates utility classes from CSS vars | In `globals.css`, change `--color-primary-600` placeholder value. Save. Without touching components, observe every Tailwind `bg-primary` / `text-primary` surface reflect the new color. |
| `/settings/theme` and topbar toggle stay in sync | THEME-05 (SC #5) | Cross-component behavior; both consume same hook + action | Phase 4 only ships `<ThemeToggle />` standalone. SC #5 is satisfied by composition in Phase 9 (`/settings/theme`). Phase 4 UAT proves toggle works in isolation; SC #5 verification deferred to Phase 9 acceptance. |
| `setTheme` cookie roundtrip + DB sync | Hidden-A | No HTTP testing infra in Phase 4 | Manual cURL: `curl -X POST -H "Content-Type: application/json" -d '{"theme":"dark"}' http://localhost:3000/<form-action>`; inspect `Set-Cookie` response header; if authed session, query Mongo for `user.preferences.theme === "dark"`. |
| matchMedia listener cleanup | Hidden-E | React StrictMode behavior; no automated assertion without test infra | Mount provider in dev StrictMode (forces double-mount). Use DevTools console: `getEventListeners(window)` before and after. Listener count must not grow across remounts. |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references (every smoke assertion above is added to `check-foundations.ts`)
- [ ] No watch-mode flags
- [ ] Feedback latency < 90s (full suite incl. `bun build`)
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
