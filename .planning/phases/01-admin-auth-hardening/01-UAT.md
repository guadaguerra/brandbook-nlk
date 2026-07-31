---
status: testing
phase: 01-admin-auth-hardening
source: [01-01-SUMMARY.md, 01-02-SUMMARY.md, 01-03-SUMMARY.md, 01-04-SUMMARY.md]
started: 2026-07-22T19:21:18Z
updated: 2026-07-22T19:30:00Z
---

## Current Test
<!-- OVERWRITE each test - shows where we are -->

number: 3
name: Login with Valid Credentials
expected: |
  Submit joe.doe@example.com / 12345 on /login → you land on /admin and see the
  greeting with the user's name.
awaiting: user response

## Tests

### 1. Cold Start Smoke Test
expected: Kill any running dev server + clear warm state. Set SESSION_SECRET in .env, start Mongo (docker compose up -d mongo), run `bun run seed` (completes, seeds argon2-hashed joe.doe@example.com / 12345 — no plaintext), then `bun dev` boots with no errors and /login renders.
result: pass
note: "Passed after environment fixes: created .env (SESSION_SECRET + Atlas MONGODB_URI), reinstalled corrupted node_modules (mongoose import was hanging under both bun and node — root cause of the whole-phase 'sandbox hang' saga), fixed package.json seed script (node→bun), whitelisted IP in Atlas, seeded 2 users, cleared stale .next. First /login compile took ~5min (Turbopack Sass loader, D-51) then rendered the email/password/Sign-in form correctly. Slow first compile is a known DX perf note, not an auth defect."

### 2. Unauthenticated /admin Redirects to /login
expected: In a fresh/incognito window, visiting http://localhost:3000/admin redirects you to /login with no flash of admin content (server-side gate).
result: pass

### 3. Login with Valid Credentials
expected: Submit joe.doe@example.com / 12345 on /login → you land on /admin and see the greeting with the user's name.
result: [pending]

### 4. Session Persists Across Refresh
expected: While on /admin, hard-refresh (Cmd/Ctrl+Shift+R) → you stay authenticated on /admin, not bounced to /login (AUTH-04).
result: [pending]

### 5. Session Cookie Is Signed & HttpOnly
expected: DevTools → Application → Cookies: the `*:auth:token` cookie has HttpOnly set, and its value is an opaque JWT (three dot-separated base64url segments) — never the password or plaintext.
result: [pending]

### 6. Sliding Renewal Extends Session
expected: Note the auth cookie's current expiry, navigate around the app (plain GET requests) → the cookie's expiry advances (token reissued by the proxy) and you stay logged in (D-04).
result: [pending]

### 7. Tampered Token Is Rejected
expected: In DevTools, edit the `*:auth:token` cookie value to garbage text → the next request bounces you to /login (AUTH-03/AUTH-06 — invalid/tampered tokens rejected).
result: [pending]

### 8. No Public Sign-Up Route
expected: There is no /signup route (visiting it 404s), and no way to self-provision an account — admin accounts exist only via seed (AUTH-05).
result: [pending]

### 9. Foundations Check Passes
expected: `bun run check:foundations` exits 0 — the Phase 1 (AUTH) assertion block (hash round-trip, DUMMY_HASH safety, token round-trip, garbage/wrong-secret/expired rejection, i18n keys) all pass.
result: [pending]

## Summary

total: 9
passed: 2
issues: 0
pending: 7
skipped: 0
blocked: 0

## Gaps

<!-- Environment/tooling findings during Test 1 cold-start. Not auth-code defects. -->
- truth: "`bun run seed` seeds the argon2-hashed admin user, enabling login"
  status: fixed
  reason: "package.json 'seed' script was `node scripts/seed.ts` — Node cannot resolve the `@/` TS path alias (user hit ERR_MODULE_NOT_FOUND '@/modules'). Contradicts CLAUDE.md convention and the sibling `check:foundations` script (both must use bun). FIXED: changed to `bun run scripts/seed.ts`."
  severity: major
  test: 1
  artifacts:
    - path: "package.json"
      issue: "seed script used node instead of bun; @/ alias unresolvable under node"
  missing: []
- truth: "Developer can run `bun run seed` / `bun dev` from a fresh shell"
  status: env
  reason: "`bun` is not on the shell PATH (installed at ~/.bun/bin/bun). User must add `export PATH=\"$HOME/.bun/bin:$PATH\"` to their shell profile. Not a repo defect."
  severity: minor
  test: 1
  artifacts: []
  missing: []

<!-- NOTE: The verify-work agent's own sandbox cannot import mongoose (hangs on node_modules FS reads under BOTH bun and node) — the same limitation documented in all four 01-0X-SUMMARY files. The app/seed must be exercised in the developer's real terminal; the agent cannot run them. -->

