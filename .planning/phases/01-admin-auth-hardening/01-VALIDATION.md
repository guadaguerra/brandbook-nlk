---
phase: 1
slug: admin-auth-hardening
status: approved
nyquist_compliant: true
wave_0_complete: false
created: 2026-07-21
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | None installed (`jest`/`vitest`/`@testing-library`/`playwright` all absent — confirmed via `package.json` + zero `*.test.*`/`*.spec.*` files). De-facto regression suite: `scripts/check-foundations.ts`, a hand-rolled `assert()`-based script extended per phase. |
| **Config file** | none — Wave 0 appends a "Phase 1 (AUTH)" section to `scripts/check-foundations.ts` |
| **Quick run command** | `bun run check:foundations` |
| **Full suite command** | `bun run check:foundations` (no separate quick/full tier in this project) |
| **Estimated runtime** | ~5 seconds |

---

## Sampling Rate

- **After every task commit:** Run `bun run check:foundations`
- **After every plan wave:** Run `bun run check:foundations`
- **Before `/gsd:verify-work`:** Full suite green + manual browser checkpoint (below)
- **Max feedback latency:** ~5 seconds (for `bun run check:foundations`, the per-task/per-wave sampling command)

> **Latency exception (Check 8b):** the one-time end-of-phase type gate — `bun run build` / `bunx tsc --noEmit` (Plan 01-02 verify + Plan 01-04 Task 1) — runs well past 5s (`next build` is ~30s+). This is an intentional exception to the ~5s budget: a full type-check is a phase-gate control, not a per-task sampling loop, so it does not belong to the fast feedback contract above.

---

## Per-Task Verification Map

Task IDs are assigned by the planner; this map binds requirements → verification and is the contract the tasks must satisfy.

| Requirement | Behavior | Test Type | Automated Command | File Exists | Status |
|-------------|----------|-----------|-------------------|-------------|--------|
| AUTH-02 | `hashPassword`/`verifyPassword` round-trip; wrong password rejected; verify-always (dummy hash) on unknown email | unit (script assert) | `bun run check:foundations` | ❌ W0 — append to `scripts/check-foundations.ts` | ⬜ pending |
| AUTH-03 | `signSessionToken`/`verifySessionToken` round-trip; tampered/garbage token → `null`; wrong-secret token → `null`; manually-expired token → `null` | unit (script assert) | `bun run check:foundations` | ❌ W0 — append | ⬜ pending |
| AUTH-06 | `authorization()` → `null` (401 via protected action) for missing/invalid/expired cookie | manual/checkpoint | N/A — `cookies()`-dependent code cannot be unit-tested outside a request scope | ⬜ pending |
| AUTH-01 / AUTH-04 / AUTH-05 | E2E: seeded admin logs in, session persists across refresh, `/admin` unreachable unauth, no public sign-up route | manual (`checkpoint:human-verify`) | Browser checkpoint (below) | N/A — no E2E framework installed (intentional v1 gap) | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `scripts/check-foundations.ts` — append a "Phase 1 (AUTH)" section asserting: `hashPassword`/`verifyPassword` round-trip + wrong-password rejection; `signSessionToken`/`verifySessionToken` round-trip; `verifySessionToken` → `null` for a garbage string, a wrong-secret token, and a manually-expired token (`setExpirationTime()` in the past — no real sleep).
- [ ] No new test framework install — the project's `assert()`-script convention is the correct extension point (the file itself notes "Phase 10 (Testing) migrará estos asserts a Vitest"; introducing Vitest now is out of scope).

*Pure-crypto helpers (`hashPassword`/`verifyPassword`, `signSessionToken`/`verifySessionToken`) MUST be importable without a request context or DB connection so the script can assert them directly.*

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Login → cookie → persistence → gate | AUTH-01, AUTH-04, AUTH-06 | `cookies()`/proxy behavior needs a real request + browser; no E2E framework | (1) Visit `/admin` unauth → redirected to `/login`; (2) log in with seeded email/password → land on `/admin`; (3) hard refresh → still authenticated; (4) DevTools cookie inspect → `HttpOnly` set, value is an opaque JWT (not the password); (5) tamper the cookie value → next request bounces to `/login`. |
| No public sign-up route | AUTH-05 | Absence-of-route is a negative assertion | Confirm no `/signup`-equivalent route exists and `signUp`/`SignUpBody` are deleted from the session module. |
| Sliding renewal in proxy | AUTH-03 (D-04, D-10) | Cookie rewrite happens in `src/proxy.ts` on every request | After login, note cookie `exp`; navigate (GET) after some time → cookie `exp` advanced (token reissued), still authenticated. |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (crypto-helper asserts in `check-foundations.ts`)
- [x] No watch-mode flags
- [x] Feedback latency < 5s (per-task sampling; end-of-phase `bun run build` type gate is an explicit exception — see Sampling Rate)
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-07-21 (plan-check cycle passed)
