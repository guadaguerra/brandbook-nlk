---
phase: 05-adapters-observability-hooks
plan: 05
subsystem: infra

tags: [phase-5, proxy, correlation-id, header-bridge, nanoid, observability]

requires:
  - plan: 05-01
    provides: CORRELATION_HEADER + CORRELATION_ID_LENGTH constants in @/constants

provides:
  - "src/proxy.ts — Active proxy with correlation-id generation + header propagation (header-bridge pattern, RESEARCH §Pattern 3)"

affects:
  - 05-04 (safe.ts — reads the injected x-request-id header and opens the ALS scope via correlation.run)
  - 05-08 (check-foundations — invariants D #7-9 test the safe.ts/ALS side; manual M1/M2 test this proxy)

tech-stack:
  added: []
  patterns:
    - "Header-bridge pattern: proxy writes x-request-id to request headers via NextResponse.next({ request: { headers } }); safe.ts reads it back via await headers()"
    - "Module-scope INBOUND_REGEX constant avoids per-request regex recompilation"
    - "Inbound header sanitization: regex rejects anything outside [A-Za-z0-9_-] + caps at 128 chars (T-V5)"

key-files:
  created: []
  modified:
    - src/proxy.ts

key-decisions:
  - "NO correlation.run wrap in proxy.ts — ALS scope does NOT propagate proxy→RSC in Next 16 (vercel/next.js#67305, #69298; proxy.md line 19). JSDoc explicitly documents this with rationale."
  - "CONTEXT D-33 verbatim superseded by RESEARCH §Pattern 3 — the corrected wiring is: proxy.ts writes headers, safe.ts reads them and opens the ALS scope"
  - "INBOUND_REGEX defined at module scope (not inside the function) to avoid recompiling on every request"
  - "No Logger in proxy.ts — runs on every request including static assets; per-request logging would dominate stdout"

metrics:
  duration: ~2min
  completed: 2026-06-03
  tasks: 1
  files_modified: 1
---

# Phase 5, Plan 05: Proxy Correlation-ID Header Bridge Summary

**Active proxy.ts with header-bridge correlation-id pattern: generates or sanitizes inbound x-request-id, propagates downstream via NextResponse.next({ request: { headers } }), and echoes upstream via response header**

## Performance

- **Duration:** ~2 min
- **Started:** 2026-06-03T23:54:05Z
- **Completed:** 2026-06-03T23:56:39Z
- **Tasks:** 1
- **Files modified:** 1

## Accomplishments

- Rewrote `src/proxy.ts` from a pass-through stub to an active correlation-id bridge
- Implemented RESEARCH §Pattern 3: header-write in proxy, ALS-open in safe.ts (plan 05-04)
- Added `INBOUND_REGEX = /^[\w-]{1,128}$/` — module-scoped, anchored, length-capped for T-V5 header poisoning defense
- Inbound `x-request-id` that fails regex is silently replaced by `nanoid(CORRELATION_ID_LENGTH)` (no throw, per D-37 "no throw" discipline)
- Both downstream (request headers via Next's `x-middleware-override-headers` mechanism) and upstream (response header) propagation implemented
- JSDoc documents the §Pitfall 1 rationale with issue refs and proxy.md line 19 citation — future contributors cannot miss why `correlation.run` is absent

## Task Commits

1. **Task 1: Rewrite src/proxy.ts with correlation-id generation + header propagation** — `d392b3d` (feat)

## Files Modified

- `src/proxy.ts` — Full body rewrite: imports nanoid + CORRELATION_HEADER + CORRELATION_ID_LENGTH; INBOUND_REGEX constant; proxy() consumes request param (was `_request`); header read → regex → generate/reuse → clone → set → NextResponse.next with headers → response header set; JSDoc in Spanish with §Pattern 3 + §Pitfall 1 rationale

## Acceptance Gate Results

### Presence gates (all must be 1)

| Gate | Result |
|------|--------|
| `import { nanoid } from "nanoid"` | 1 |
| `import { CORRELATION_HEADER, CORRELATION_ID_LENGTH } from "@/constants"` | 1 |
| `INBOUND_REGEX` defined | 2 (definition + usage — correct) |
| `request.headers.get(CORRELATION_HEADER)` | 1 |
| `INBOUND_REGEX.test(inbound)` | 1 |
| `nanoid(CORRELATION_ID_LENGTH)` | 1 |
| `new Headers(request.headers)` | 1 |
| `requestHeaders.set(CORRELATION_HEADER, id)` | 1 |
| `NextResponse.next({ request: { headers: requestHeaders } })` | 1 |
| `response.headers.set(CORRELATION_HEADER, id)` | 1 |

### Anti-pattern gates (all must be 0 in code; JSDoc mentions are textual references, not code)

| Gate | Code occurrences | Notes |
|------|-----------------|-------|
| `correlation.run` in code | 0 | JSDoc uses the phrase to explain why it's NOT here — required per plan |
| `export const runtime` | 0 | Confirmed absent |
| `argon2\|bcrypt\|sharp` in imports | 0 | JSDoc lists them as forbidden heavy libs — textual only |
| `new Logger\|Logger(` | 0 | Confirmed absent |

### Verification

| Check | Result |
|-------|--------|
| `bun run build` | FAIL (pre-existing Turbopack error in session-provider.tsx — verified pre-existing via git stash) |
| `bun lint` — proxy.ts specific | PASS (no proxy.ts lint errors) |
| `bun run check:foundations` | PASS (all Phase 1-4 invariants green) |

**Note on build:** The Turbopack build failure (`Code generation for chunk item errored` in `session-provider.tsx`) is pre-existing — verified by running `git stash && bun run build` before this plan's changes. It fails identically without the proxy.ts changes. This is out of scope per the scope boundary rule.

## CONTEXT D-33 Override — Documented in JSDoc

The plan explicitly supersedes CONTEXT D-33's verbatim pattern (`correlation.run(id, () => NextResponse.next())` inside proxy.ts). RESEARCH §Pitfall 1 verified via:

- Next 16 `proxy.md` line 19: *"Proxy is meant to be invoked separately of your render code [...] you should not attempt relying on shared modules or globals"*
- `vercel/next.js#67305` and `vercel/next.js#69298`: ALS scope does NOT propagate from proxy to server actions/RSC/route handlers in Next 16
- The corrected wiring: `proxy.ts` writes `x-request-id` to request headers; `safe.ts` (plan 05-04) reads it back via `await headers()` and calls `correlation.run(id, fn)`

This rationale is embedded in `src/proxy.ts` JSDoc so any future contributor reading the file sees it directly.

## End-to-End Loop Expectation

With plans 05-01 + 05-04 + 05-05 all shipped:

1. Inbound request → `proxy.ts` generates/sanitizes correlation-id → sets `x-request-id` header
2. Downstream server action → `safe.ts` reads `await headers().get("x-request-id")` → calls `correlation.run(id, fn)` → ALS scope is open
3. Inside `fn`: `Logger.emit()` calls `correlation.get()` → `LogEntry.correlationId` = the request id
4. Inside `fn`: `Exception` constructor reads `correlation.get()` → `details.correlationId` = the request id
5. Response → `x-request-id: <id>` header echoed back for LBs/CDNs/browser dev tools

Manual M1 (dev server + temp action throwing `EMAIL_SEND_FAILED`) + Manual M2 (curl with `x-request-id: bad!chars` header) verify the full chain once plan 05-04 is also shipped.

## Deviations from Plan

None — plan executed exactly as written.

## Known Stubs

None — `src/proxy.ts` is fully functional for its described purpose. The end-to-end chain requires plan 05-04 (safe.ts ALS bridge) to be complete for Logger/Exception auto-injection to work.

## Threat Surface Scan

No new network endpoints, auth paths, file access patterns, or schema changes introduced. The proxy modification only adds header read/write logic to an existing file-convention entry point.

## Self-Check

Checking created files and commits exist:

- FOUND: src/proxy.ts
- FOUND: commit d392b3d
- FOUND: 05-05-SUMMARY.md

## Self-Check: PASSED
