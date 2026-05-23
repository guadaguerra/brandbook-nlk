---
phase: 02-database-mongoose
plan: 02
subsystem: infra
tags: [docker, docker-compose, mongo, mongodb, replica-set, env, devx]

# Dependency graph
requires:
    - phase: 02-database-mongoose
      provides: ".docker/ git-ignored (plan 02-01 task 3); .env.example tree-existing from CRA scaffold"
provides:
    - "docker-compose.yml at repo root with mongo:7 single-node replica set rs0, idempotent rs.initiate healthcheck, host.docker.internal host-gateway, persistent volumes under git-ignored .docker/mongo/"
    - ".env.example tracked in git with NEXT_PUBLIC_APP_NAME + MONGODB_URI documented verbatim, ready to be copied into .env.local"
    - ".gitignore !.env.example negation so the example file can be committed while real .env / .env.local stay ignored"
affects: [02-05-connect-and-define-model, 02-11-extend-smoke-check, 02-10-seed-script, phase-08-authentication, phase-11-devx]

# Tech tracking
tech-stack:
    added:
        - "Docker Compose (dev-only infra) with mongo:7 image, single-node replica set rs0"
    patterns:
        - "Compose v2 syntax (no `version:` key), idempotent `try { rs.status() } catch { rs.initiate(...) }` healthcheck, `host.docker.internal:host-gateway` extra_host for replica-set member resolution from both inside container and host"
        - ".env.example bare KEY=\"value\" convention (no comments — inline phase-tagged docstrings live in src/constants/environments.ts)"

key-files:
    created:
        - "docker-compose.yml"
        - ".env.example (newly tracked — file existed in tree but was never committed)"
    modified:
        - ".gitignore (added `!.env.example` negation to the existing `.env*` rule)"

key-decisions:
    - "Replica set ships from day one (vs single-node standalone) so Phase 8 token-consumption transactions and any future `session.startTransaction()` consumer work out of the box. Upgrade-mid-phase would burn dev time and break consumers."
    - "No Mongo auth in dev compose (no `MONGO_INITDB_ROOT_USERNAME`/`MONGO_INITDB_ROOT_PASSWORD`) per CONTEXT D-34 + RESEARCH Pattern 10 — frictionless wins for a template. Production credentials are the consumer project's responsibility (Phase 11 README documents 27017 firewall rule)."
    - "`!.env.example` negation added to `.gitignore` (deviation Rule 3) — the original `.env*` rule blocked the file from being committed despite the comment `\"can opt-in for committing if needed\"`. Standard create-next-app exception applied; real `.env` / `.env.local` stay ignored."
    - "DB-06 deliberately NOT marked complete in REQUIREMENTS.md. The req says \"`MONGODB_URI` consumida desde `src/constants/environments.ts`\" — actual consumption happens in Plan 02-05 (connect). This plan only documents the example value."

patterns-established:
    - "Pattern: idempotent docker-compose healthcheck for replica-set init — every future infra service that needs first-run setup follows the same `try { introspect } catch { initialize }` shape, with `start_interval: 1s` for fast cold-start on Compose 2.20+"
    - "Pattern: `.env.example` is the only env file tracked in git; everything else (`.env`, `.env.local`, `.env.production`, ...) is ignored by the `.env*` rule with explicit `!.env.example` exception"
    - "Pattern: bare `KEY=\"value\"` lines in `.env.example` (no comments) — the phase-tagged docstring lives in `src/constants/environments.ts`, single source of truth"

requirements-completed: []  # DB-06 stays open — Plan 02-05 (connect) consumes the env var. Per orchestrator critical_note.

# Metrics
duration: ~7min
completed: 2026-05-23
---

# Phase 2 Plan 02: docker-compose-and-env-example Summary

**Single-node MongoDB 7 replica set `rs0` via `docker-compose.yml` with idempotent `rs.initiate` healthcheck, plus `.env.example` documenting the canonical `MONGODB_URI=mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0` so a clean checkout boots with `docker compose up -d mongo`.**

## Performance

- **Duration:** ~7 min
- **Started:** 2026-05-23T01:13:00Z
- **Completed:** 2026-05-23T01:19:40Z
- **Tasks:** 2
- **Files modified:** 3 (1 created compose, 1 newly-tracked env example, 1 gitignore touched for the !negation)

## Accomplishments

- `docker-compose.yml` at repo root: `mongo:7`, `--replSet rs0`, idempotent `rs.initiate` healthcheck, `extra_hosts: host.docker.internal:host-gateway`, persistent volumes under `./.docker/mongo/{data,config}`, no auth, no deprecated `version:` key, `start_interval: 1s` for fast cold-start.
- `.env.example` now tracked in git with both `NEXT_PUBLIC_APP_NAME="wolfden"` (preserved) and `MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"` (added). The connection string's `replicaSet=rs0` matches the compose `--replSet rs0` arg verbatim.
- `.gitignore` `.env*` rule extended with `!.env.example` so the example file can be committed while real `.env` / `.env.local` stay ignored.
- `docker compose config` validates without warnings; `npx tsc --noEmit`, `bun lint`, `bun run build` all exit 0.

## Task Commits

Each task was committed atomically (single repo, no sub-repos):

1. **Task 1: Create docker-compose.yml with mongo:7 replica set + idempotent rs.initiate healthcheck** — `bee0514` (feat)
2. **Task 2: Append MONGODB_URI to .env.example so devs copy it into .env.local verbatim** — `a5b8ee1` (chore — bundles the Rule 3 `.gitignore` `!.env.example` deviation)

_Final plan-metadata commit will follow after STATE.md / ROADMAP.md updates._

## Files Created/Modified

- `docker-compose.yml` (created) — mongo:7 single-node replica set rs0 with idempotent healthcheck, persistent volumes at `./.docker/mongo/{data,config}`, port 27017 exposed.
- `.env.example` (newly tracked) — adds `MONGODB_URI=...?replicaSet=rs0` line below the existing `NEXT_PUBLIC_APP_NAME` line.
- `.gitignore` (modified) — adds `!.env.example` line directly under the `.env*` rule.

## Decisions Made

- **No auth in dev compose (D-34 preserved).** The compose file omits `MONGO_INITDB_ROOT_USERNAME`/`MONGO_INITDB_ROOT_PASSWORD` deliberately — a template optimizes for "clone → up → work" friction, and production credentials are the consumer's responsibility. Phase 11 README will document the firewall rule for port 27017.
- **Image pinned to `mongo:7` (major only).** Floating inside the 7.x line is the verified pattern. Consumer projects who want bit-for-bit reproducibility pin `mongo:7.0.x` in their fork. Documented in threat register T-02-02-03 (mitigate via consumer pinning).
- **`start_interval: 1s` included even though it's a Compose 2.20+ feature.** Older versions silently ignore unknown fields — net positive for users on 2.20+ (~5s cold start vs ~30s without).
- **DB-06 stays OPEN.** Per orchestrator instruction: the requirement closes when `MONGODB_URI` is *consumed* (Plan 02-05's `connect()`), not when it's *documented*. `requirements-completed: []`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `.gitignore` `.env*` rule blocked `.env.example` from being committed**

- **Found during:** Task 2 (Append MONGODB_URI to .env.example)
- **Issue:** The repo's `.gitignore` line 34 (`.env*`) matched `.env.example` and blocked `git add .env.example` with `paths are ignored by one of your .gitignore files`. Confirmed via `git log --all -- .env.example` → no history (the file existed in the working tree from the original Create-Next-App scaffold but was never tracked). Without this fix, the plan's must-haves (`artifacts[1].path: .env.example` + `contains: ["MONGODB_URI=", "replicaSet=rs0"]`) literally cannot be satisfied — a fresh clone wouldn't see the file.
- **Fix:** Added `!.env.example` immediately below the `.env*` rule in `.gitignore`. This is the canonical create-next-app convention; the existing comment `# env files (can opt-in for committing if needed)` already anticipated the need. Real `.env` / `.env.local` / `.env.production` stay ignored.
- **Files modified:** `.gitignore`
- **Verification:** `git check-ignore -v .env.example` reports the `!.env.example` rule matched (i.e., not ignored); `git add --dry-run .env.example` succeeds; `git status` shows `.env.example` as a tracked new file.
- **Committed in:** `a5b8ee1` (bundled with Task 2 commit — the deviation existed to unblock Task 2)

---

**Total deviations:** 1 auto-fixed (1 blocking)
**Impact on plan:** Necessary to satisfy the plan's must-have artifact contract. No scope creep — the change is a single-line `!` negation on an existing rule, plus the file the plan itself mandated.

## Issues Encountered

None beyond the deviation above. Both tasks landed without rework.

## User Setup Required

None — no external service configuration required by this plan. A consumer who wants to run the compose stack only needs `docker` installed:

```
docker compose up -d mongo && docker compose wait mongo
```

(Optional — actual `bun run seed` and `bun dev` consumption arrives in Plans 02-10 / 02-11.)

## Known Stubs

None. This plan ships dev-infra config files only — no application code stubs, no placeholder UI, no mocked data sources.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: surface-expanded | docker-compose.yml | Port 27017 now reachable from `0.0.0.0` on the host when the container is running. Already captured in plan's threat register T-02-02-01 / T-02-02-05 — accept in dev; firewall hardening in Phase 11. No new surface beyond what the plan analyzed. |

## Next Phase Readiness

- Plan 02-03 (add `DB_URI_REQUIRED` ExceptionCode) — UNBLOCKED, parallelizable with this plan in Wave 1.
- Plan 02-04 (split common types) — UNBLOCKED, parallelizable.
- Plan 02-05 (connect-and-define-model) — UNBLOCKED for Wave 2. Will *consume* `MONGODB_URI` and complete DB-06 at that point.
- Plan 02-10 (seed) and Plan 02-11 (smoke check) — gain a real Mongo to point at via `docker compose up -d mongo`.
- Phase 8 (auth) — transaction-capable Mongo is ready, so token rotation can use `session.startTransaction()` without infra rework.

## Self-Check: PASSED

- `docker-compose.yml` — FOUND at `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/docker-compose.yml`
- `.env.example` — FOUND, contents verified (`NEXT_PUBLIC_APP_NAME` + `MONGODB_URI` both present, no comments, no other env vars)
- `.gitignore` `!.env.example` line — FOUND on line 35
- Commit `bee0514` (Task 1) — FOUND in `git log --oneline`
- Commit `a5b8ee1` (Task 2) — FOUND in `git log --oneline`
- `docker compose config` — exit 0, no warnings
- `npx tsc --noEmit` — exit 0
- `bun lint` — exit 0 (only pre-existing v5→v6 boundaries deprecation warnings — out of scope, documented since Plan 01-07)
- `bun run build` — exit 0, ƒ Proxy (Middleware) route still registered

---

*Phase: 02-database-mongoose*
*Completed: 2026-05-23*
