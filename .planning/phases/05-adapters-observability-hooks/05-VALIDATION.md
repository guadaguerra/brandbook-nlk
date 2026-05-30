---
phase: 5
slug: adapters-observability-hooks
status: draft
nyquist_compliant: false
wave_0_complete: false
created: 2026-05-30
---

# Phase 5 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

Phase 5 introduces no new test framework. All automated coverage extends `scripts/check-foundations.ts` (Phase 1+ smoke harness). Vitest is Phase 10 territory. Manual verification (M1-M5) covers ALS request-scope propagation that cannot be exercised from a standalone script.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | `scripts/check-foundations.ts` — Bun-runtime TS script with `assert(condition, message)` + `process.exit(1)` on failure |
| **Config file** | none — single script |
| **Quick run command** | `bun run check:foundations` |
| **Full suite command** | `bun run check:foundations && bun lint && bun run build` |
| **Estimated runtime** | ~5 seconds (smoke + lint); ~30s including build |

---

## Sampling Rate

- **After every task commit:** `bun run check:foundations`
- **After every plan wave:** `bun run check:foundations && bun lint && bun run build`
- **Before `/gsd-verify-work`:** Full suite green + M1–M5 manual checks documented in VERIFICATION.md
- **Max feedback latency:** ~5 seconds

---

## Per-Task Verification Map

> Plan-level task IDs (`05-NN-MM`) are assigned by the planner. The map below pins each requirement to the invariants that prove it. The planner SHOULD allocate at least one task per row, with `<automated>` pointing at `bun run check:foundations` and `<acceptance_criteria>` citing the specific D-51 / A-F invariant.

| Req | Behavior | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|-----|----------|-----------|-----------------|-----------|-------------------|------------|--------|
| ADPT-01 | `getEmailService()` returns mock without throwing when `EMAIL_DRIVER` unset | — | N/A | unit (smoke) | `bun run check:foundations` — invariant D-51 #1 | ❌ W0 | ⬜ pending |
| ADPT-02 | `registerEmailDriver("test", fake)` busts cache; subsequent `getEmailService()` returns the new instance | T-V10 driver-override | warn-on-override is auditable; no API-side prevention | unit (smoke) | `bun run check:foundations` — D-51 #2 | ❌ W0 | ⬜ pending |
| ADPT-03 | `getUploadService()` returns mock without throwing | — | N/A | unit (smoke) | `bun run check:foundations` — D-51 #1 (combined) | ❌ W0 | ⬜ pending |
| ADPT-04 | `registerUploadDriver(...)` cache bust + driver lookup | T-V10 driver-override | warn-on-override | unit (smoke) | `bun run check:foundations` — extend D-51 #2 | ❌ W0 | ⬜ pending |
| ADPT-05 | `Logger.onLog(handler)` receives `{level, tag, timestamp, messages, correlationId?}`; returned unsubscribe removes the handler | T-V8 logged secrets | consumer-side handlers responsible for redaction (doc'd in AGENTS.md) | unit (smoke) | `bun run check:foundations` — D-51 #3 + #4 | ❌ W0 | ⬜ pending |
| ADPT-06 | `Exception.onReport(handler)` fires from `safe()` catch for `EMAIL_SEND_FAILED` (visible) AND `EMAIL_DRIVER_NOT_REGISTERED` (masked); does NOT fire for `WRONG_CREDENTIALS` (4xx, no `_FAILED`, not sensitive) | T-V7 masking-vs-reporting | report dispatched BEFORE masking so handlers see real code | unit (smoke) | `bun run check:foundations` — D-51 #5 + #6 | ❌ W0 | ⬜ pending |
| ADPT-07 | `correlation.run("X", () => log(...))` produces entry with `correlationId: "X"`; absent run yields `undefined`; two parallel runs do not contaminate each other | T-V5 header poisoning | regex `/^[\w-]{1,128}$/` rejects malicious inbound `x-request-id` | unit (smoke) | `bun run check:foundations` — D-51 #7 + #8 + #9 | ❌ W0 | ⬜ pending |
| ADPT-07 (success #5) | Two concurrent `correlation.run` blocks interleaved via `setImmediate` keep distinct ids | T-V5 ALS contamination | ALS native isolation per scope | unit (smoke) | `bun run check:foundations` — D-51 #9 | ❌ W0 | ⬜ pending |
| D-30 status table | `EMAIL_SEND_FAILED` status 424 + visible after safe(); `EMAIL_DRIVER_NOT_REGISTERED` status 500 + masked to `INTERNAL_SERVER_ERROR` | T-V7 error envelope | masking strips internal code | unit (smoke) | `bun run check:foundations` — D-51 #10 | ❌ W0 | ⬜ pending |
| RESEARCH A | `Exception` constructor reads `correlation.get()` and writes `details.correlationId` | — | N/A | unit (smoke) | `bun run check:foundations` — new invariant A | ❌ W0 | ⬜ pending |
| RESEARCH B | Outside `correlation.run`, `new Exception()` omits `correlationId` from details | — | N/A | unit (smoke) | `bun run check:foundations` — new invariant B | ❌ W0 | ⬜ pending |
| RESEARCH C | `Exception.from(primitive)` preserves serialized `details.correlationId` (round-trip) | — | N/A | unit (smoke) | `bun run check:foundations` — new invariant C | ❌ W0 | ⬜ pending |
| RESEARCH D | `nanoid(12)` output matches inbound regex `/^[\w-]{1,128}$/` | T-V5 ALS contamination | shared accept-shape | unit (smoke) | `bun run check:foundations` — new invariant D | ❌ W0 | ⬜ pending |
| RESEARCH E | Discriminated union compile-only: `Extract<EmailTemplate, { template: "_placeholder" }>["data"]` is `Record<string, never>` | — | N/A | type-only assertion | `bun run build` (tsc) | ❌ W0 | ⬜ pending |
| RESEARCH F | Importing `@/modules/email` side-effect registers the `"mock"` driver; same for `@/modules/upload` | T-V10 driver-override | warn on duplicate register | unit (smoke) | `bun run check:foundations` — new invariant F | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] Extend `scripts/check-foundations.ts` with 10 CONTEXT-D-51 invariants (#1–#10) + 6 RESEARCH-derived invariants (A–F)
- [ ] No new framework, no new config file — entire Phase 5 verification lives in one extended script
- [ ] M1–M5 manual checks documented as VERIFICATION.md steps (executor responsibility)
- [ ] `.gitignore` adds `/.dev/` so smoke runs do not leak generated artifacts into git status

---

## Manual-Only Verifications

| ID | Behavior | Requirement | Why Manual | Test Instructions |
|----|----------|-------------|------------|-------------------|
| M1 | ALS scope propagates proxy → server action → Logger entry → Exception details | ADPT-05/06/07, Success #5 | Requires a running dev server + request path; standalone Node script cannot exercise `proxy.ts` | (1) `bun dev` (2) Add a temporary server action invoking `new Logger("test").info("hello")` then `throw new Exception("EMAIL_SEND_FAILED", 424)`. (3) Register a `Logger.onLog` handler in a local `instrumentation.ts` that pushes entries to a global. (4) Hit the page invoking the action. (5) Confirm: response has `x-request-id: <id>`; received LogEntry has `correlationId: <same id>`; safe()'s returned envelope has `details.correlationId: <same id>`. |
| M2 | Inbound `x-request-id` is respected when sanity-valid; rejected when not | ADPT-07 (header poisoning V5) | Requires `curl` against running server | (1) `curl -i -H "x-request-id: my-trace-abc" http://localhost:3000/` → response should echo `x-request-id: my-trace-abc`. (2) `curl -i -H "x-request-id: bad!chars"` → response should carry a generated nanoid distinct from input. |
| M3 | `.dev/` artifacts are git-ignored | D-44 hygiene | git status output not capturable in smoke | (1) Trigger mock email send (via M1 setup). (2) Verify `.dev/email-outbox/<file>.json` exists. (3) `git status` — `.dev/` must NOT appear. |
| M4 | Mock route handler returns 404 in production | D-43, V12 | Requires production build + env switch | (1) `NODE_ENV=production bun run build && bun start`. (2) `curl -i http://localhost:3000/api/dev/uploads/anything` → HTTP/1.1 404. |
| M5 | Two concurrent requests get distinct ids and isolated log streams | Success #5 | Requires browser/multiple curl + observation of both response headers | (1) `bun dev`. (2) Two simultaneous `curl -i http://localhost:3000/` (e.g., `&`). (3) Confirm distinct `x-request-id` values. (4) If a Logger.onLog handler accumulates entries with correlationId, confirm grouping per id is clean (no cross-talk). |

---

## Threat Coverage Map

| Threat Ref | STRIDE | Mitigation | Validation |
|-----------|--------|-----------|-----------|
| T-V5 header-poisoning | Tampering | Inbound `x-request-id` regex `/^[\w-]{1,128}$/` + length cap | M2 + invariant D |
| T-V5 ALS contamination | Tampering | Native AsyncLocalStorage scope isolation | D-51 #9 + M5 |
| T-V7 masking-vs-reporting | Info Disclosure | Report dispatched on real code BEFORE masking; client sees `INTERNAL_SERVER_ERROR` for sensitive codes | D-51 #5 + #6 + #10 |
| T-V8 logged secrets | Info Disclosure | Consumer-side redaction in `Logger.onLog` handlers (documented; no template-side enforcement) | AGENTS.md "observability" anti-pattern |
| T-V10 driver-override | Tampering | `Logger("…/factory").warn(...)` on duplicate register; auditable, runtime-trusted code only | invariant F |
| T-V12 path-traversal in dev route handler | Tampering / Info Disclosure | Sanitize `[...key]` segments against `..` and `\0`; 400 on violation; production-guard already returns 404 | M4 + planner-added path-traversal smoke (RESEARCH Pitfall 6) |

---

## Validation Sign-Off

- [ ] All planned tasks declare `<automated>` verify or document Wave 0 dependency
- [ ] Sampling continuity: no 3 consecutive plan tasks lacking automated verification
- [ ] Wave 0 covers every `❌ W0` reference in the per-task map
- [ ] No watch-mode flags introduced
- [ ] Feedback latency < 10 seconds for `bun run check:foundations`
- [ ] M1–M5 documented in VERIFICATION.md before phase verify
- [ ] `nyquist_compliant: true` set in frontmatter once all rows are ✅

**Approval:** pending
