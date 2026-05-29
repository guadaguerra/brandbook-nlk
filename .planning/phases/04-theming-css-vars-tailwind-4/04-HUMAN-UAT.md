---
status: partial
phase: 04-theming-css-vars-tailwind-4
source: [04-VERIFICATION.md]
started: 2026-05-29T00:00:00Z
updated: 2026-05-29T00:00:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. SSR reload on dark theme — no white flash
expected: DevTools → Network → 'Disable cache'. Set cookie `${APP_NAME}:theme=dark`, reload `/`. view-source: shows `<html data-theme="dark">`. No white flash visible between first paint and hydration.
result: [pending]

### 2. Toggle persists across navigation + reload
expected: Open `/`, mount `<ThemeToggle />` in dev fixture or use existing form. Select 'Dark'. Navigate to any route. Reload. Theme stays dark. DevTools Cookies inspector shows `${APP_NAME}:theme=dark` with maxAge ~31536000.
result: [pending]

### 3. No flash when cookie absent + OS = dark
expected: Clear cookies. Set OS dark mode. Reload `/`. No white flash. `<html data-theme="dark">` set by inline ThemeScript before first paint (via matchMedia).
result: [pending]

### 4. matchMedia listener cleanup (no leak across StrictMode remounts)
expected: Run dev with React StrictMode. DevTools console: `getEventListeners(window)` before and after multiple mounts. Listener count must not grow across remounts.
result: [pending]

### 5. setTheme cookie roundtrip + DB sync (Hidden-A)
expected: Manual cURL of server action with `{theme: 'dark'}`; inspect Set-Cookie response header for `THEME_STORAGE`; if authed session existed, Mongo query shows `user.preferences.theme === 'dark'`. (Auth mock returns null in Phase 4 so the DB branch is dormant — verify code path inspectionally; Phase 8 activates real auth.)
result: [pending]

## Summary

total: 5
passed: 0
issues: 0
pending: 5
skipped: 0
blocked: 0

## Gaps
