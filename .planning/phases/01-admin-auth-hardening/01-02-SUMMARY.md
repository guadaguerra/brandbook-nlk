---
phase: 01-admin-auth-hardening
plan: 02
subsystem: auth
tags: [argon2, jose, jwt, session, cookies, zustand, exception, d-11]

# Dependency graph
requires:
  - phase: 01-admin-auth-hardening (Plan 01-01)
    provides: "hashPassword/verifyPassword + DUMMY_HASH (password.ts), signSessionToken/verifySessionToken (jwt.ts)"
provides:
  - "signIn: real argon2 verify-always (anti-enumeration) + isEnabled gate + signed httpOnly session cookie, returns user-only"
  - "signOut: stateless cookie delete"
  - "authorization(): read-only cookie verify via verifySessionToken, never writes cookies"
  - "getSession(): hydrates DBUser from AuthPayload, returns Auth { user }"
  - "signUp/SignUpBody deleted entirely from server + client session surface (D-02/AUTH-05)"
  - "Client session store/provider/hooks expose only user — raw JWT never reaches client state (D-11)"
affects: [01-03, 01-04]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "authorization()/getSession() strictly read-only (no cookies().set()/.delete()) — sliding renewal deferred to src/proxy.ts (Plan 01-03, D-10)"
    - "Verify-always anti-enumeration pattern: signIn always calls verifyPassword, against DUMMY_HASH when the user doesn't exist"
    - "Client session state carries only non-secret data (user); secrets never cross the RSC→client props/store boundary (D-11)"

key-files:
  created: []
  modified:
    - src/modules/session/server/actions.ts
    - src/modules/session/server/queries.ts
    - src/modules/session/server/validator.ts
    - src/modules/session/types/auth.ts
    - src/modules/session/store/session.ts
    - src/modules/session/components/session-provider.tsx
    - src/modules/session/components/session.tsx
    - src/modules/session/hooks/use-auth.ts
    - src/modules/session/hooks/use-user.ts

key-decisions:
  - "Followed D-11/D-05/D-02/D-06/D-07 exactly as locked in 01-CONTEXT.md — no role field, no requireAdmin(), signUp fully deleted, client never sees the raw JWT"
  - "W#4 (client store not resynced after login via router.refresh()) documented inline in store/session.ts per the plan's <phase5_flag> block, deferred to Phase 5 — not fixed in this plan since no Phase 1 UI depends on it (getSession() server-side is the only Phase 1 read path)"

patterns-established:
  - "authorization()-then-db gate pattern (theme/server/actions.ts precedent) now has a real, non-stub authorization() to call"

requirements-completed: [AUTH-01, AUTH-02, AUTH-05, AUTH-06]

# Metrics
duration: 55min
completed: 2026-07-22
---

# Phase 1 Plan 02: Session Auth Core Summary

**signIn/signOut/authorization()/getSession() turned real — argon2 verify-always + signed httpOnly cookie on login, read-only cookie verification on every gated read, signUp fully deleted, and the raw JWT removed from all client-visible state (D-11).**

## Performance

- **Duration:** ~55 min
- **Started:** 2026-07-22T14:55:00Z (approx)
- **Completed:** 2026-07-22T15:09:11Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- `signIn` (`src/modules/session/server/actions.ts`) replaced the plaintext `user.password !== password` compare with a timing-safe verify-always pattern: `verifyPassword(user.password, password)` when the user exists, else `verifyPassword(DUMMY_HASH, password)` — imported from `./password` (01-01), never re-declared locally. Added the missing `isEnabled` gate (`USER_INACTIVE`, 403) and a signed httpOnly session cookie (`SESSION_STORAGE`, `maxAge: SESSION_EXPIRES_IN / 1000`, `secure` in prod, `sameSite: "lax"`). Returns `{ user }` only — no token, no expiresAt (D-11).
- `signOut` is now a stateless cookie delete (D-05) — no DB lookup, no server-side session state.
- `signUp` and `SignUpBody` deleted entirely, from the server (`actions.ts`, `validator.ts`) and the client store/hooks (D-02/AUTH-05) — no route exists to bypass seed-only provisioning.
- `authorization()` (`src/modules/session/server/queries.ts`) is now real and strictly read-only: reads the `SESSION_STORAGE` cookie, delegates verification to `verifySessionToken` (01-01), and never calls `cookies().set()/.delete()` — sliding renewal is deferred entirely to `src/proxy.ts` (Plan 01-03, D-10) since Next 16 forbids cookie writes during Server Component render.
- `getSession()` destructures the `authorization()` tuple, hydrates the `DBUser` via `db.Users.findOne({ uid })`, and returns `Auth { user }`.
- `types/auth.ts`'s `Auth` type dropped `token`/`expiresAt` entirely (D-11); `AuthPayload` untouched.
- Client surface (`store/session.ts`, `session-provider.tsx`, `session.tsx`, `use-auth.ts`, `use-user.ts`) now threads only `user` — no raw JWT ever reaches Zustand state or RSC→client props, reducing XSS token-theft surface. `use-auth.ts`'s `isAuth` now derives from `user !== null` alone.

## Task Commits

Each task was committed atomically:

1. **Task 1: Server write path — signIn (real), signOut (stateless), delete signUp; validator cleanup** - `54313bb` (feat)
2. **Task 2: Server read path — authorization()/getSession() real + Auth type drops token** - `b4c4f5e` (feat)
3. **Task 3: Client state (D-11) — drop token + signUp from store, provider, RSC bridge, hooks** - `9e31799` (feat)

**Plan metadata:** (this commit, following this summary)

## Files Created/Modified

- `src/modules/session/server/actions.ts` - `signIn` (argon2 verify-always + isEnabled + cookie set), `signOut` (stateless delete), `signUp` deleted, forgot/reset annotated `TODO(EMAIL_DRIVER phase)`
- `src/modules/session/server/queries.ts` - `authorization()` (read-only verify), `getSession()` (hydrate)
- `src/modules/session/server/validator.ts` - `SignUpBody` deleted
- `src/modules/session/types/auth.ts` - `Auth = { user: User }` (token/expiresAt dropped); `AuthPayload` unchanged
- `src/modules/session/store/session.ts` - `SessionState`/`SessionActions` drop `token`/`signUp`; W#4 comment documents the Phase-5-deferred resync gap
- `src/modules/session/components/session-provider.tsx` - `token` prop dropped, lazy-init (`useState`) preserved
- `src/modules/session/components/session.tsx` - `token={session?.token}` pass-through dropped
- `src/modules/session/hooks/use-auth.ts` - `isAuth` no longer checks `token`; `signUp` selector removed
- `src/modules/session/hooks/use-user.ts` - `token` selector, guard, and return field removed

## Decisions Made

- Followed the plan's locked decisions verbatim: no `role` field, no separate `requireAdmin()` (D-06/D-07), `signUp` fully deleted (D-02), sliding renewal deferred to `src/proxy.ts` (D-10, not this plan's scope), raw JWT dropped from client state (D-11).
- Kept the W#4 client-store resync gap (documented in the plan's `<phase5_flag>` block) as an inline comment in `store/session.ts` rather than fixing it — no Phase 1 UI depends on `useAuth()`/`useUser()` reflecting a just-logged-in user (every Phase 1 read goes through `getSession()` server-side), and fixing it would require touching `login-form.tsx`'s `<Form>` bridge wiring that belongs to Plan 01-04.

## Deviations from Plan

None — plan executed exactly as written. All three tasks match their `<action>` blocks and acceptance criteria (verified via grep, see Issues Encountered for the tooling caveat).

## Issues Encountered

- **Sandbox environment cannot run `bun`, `eslint`, or `tsc` — reproduces the exact hang documented in 01-01-SUMMARY.md, now confirmed to also affect a plain `grep -r` over `src/` in this session.** `bun` is not on `PATH` at all in this session (`command not found: bun`). `./node_modules/.bin/eslint` and `./node_modules/.bin/tsc --noEmit` both hung indefinitely (45-60s+ with the process alive but making no progress) and were killed. This matches 01-01's finding that the hang is a sandbox/infrastructure limitation, not specific to this plan's changes (it reproduced on unmodified files there too).
  - **Compensating verification performed instead:** every `<acceptance_criteria>` grep check specified in the plan was run directly (`grep -c "user.password !== password"` → 0, `grep -c "verifyPassword"`/`"signSessionToken"`/`"DUMMY_HASH"` → present, `grep -c "USER_INACTIVE"` → 1, `grep -rn "signUp\|SignUpBody"` → clean, `grep -c "\.set(\|\.delete("` in `queries.ts` → 0, `grep -c "token"` in `types/auth.ts` → 0, `grep -rn "token"` across the 5 client files → clean, lazy-init `useState(() => createSessionStore(` preserved). Additionally performed a full manual type-review of every changed symbol against its pre-existing, already-compiling analog (`theme/server/actions.ts`'s `auth.userId` destructure pattern, the original `Auth`-with-token return shape that structurally matches `DBUser` → `User` assignability, `safe()`/`validate()`/`serialize()` signatures read directly from `src/services/`) — no type mismatch identified. A repo-wide grep confirmed no other file (`src/app/layout.tsx` is the only consumer of `<Session>`, passing no props beyond `children`) references the removed `token`/`signUp`/`SignUpBody` surface.
  - **Not resolved:** actually executing `bun run lint` / `bun run build` end-to-end in this session's sandbox. Per the context note for this plan, this is a known, pre-existing environment limitation and not a blocker — it should be re-run in a healthy environment before/at phase-gate (`/gsd:verify-work`), consistent with 01-01's same caveat. All evidence gathered (grep + manual type-review against known-compiling precedents) indicates it will pass.

## User Setup Required

None - no new external service configuration required (SESSION_SECRET was already documented in `.env.example` by Plan 01-01).

## Next Phase Readiness

- `signIn`/`signOut`/`authorization()`/`getSession()` are ready to be consumed by Plan 01-03 (sliding renewal in `src/proxy.ts`, D-10) and Plan 01-04 (`/login` page + `/admin` placeholder, end-to-end browser checkpoint).
- **`bun run lint` / `bun run build` MUST be re-run in a healthy environment before/at phase-gate** to get an actual green/red signal on the W#1 type-check gate (Task 3's stated purpose) — this plan's compensating grep + manual type-review is a strong but not equivalent substitute.
- No blockers for Plan 01-03 — `authorization()` is now strictly read-only as Plan 01-03 requires (it can safely call `verifySessionToken`/`signSessionToken` from `src/proxy.ts` without touching this plan's files).
- W#4 (client store post-login resync) remains an open, documented gap for Phase 5 — Plan 01-04's login-form must NOT route through the store's `signIn` method (breaks the `<Form>` field-error bridge, per the plan's `<phase5_flag>` rationale) and should wire `<Form action={signIn}>` directly instead.

## Self-Check: PASSED

All 9 modified source files + this SUMMARY.md confirmed present via `[ -f "path" ]`. All 3 task commit hashes (`54313bb`, `b4c4f5e`, `9e31799`) confirmed present in `git log --oneline --all`.

---
*Phase: 01-admin-auth-hardening*
*Completed: 2026-07-22*
