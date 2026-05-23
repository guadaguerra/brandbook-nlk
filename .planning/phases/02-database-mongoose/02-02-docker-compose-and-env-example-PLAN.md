---
phase: 02-database-mongoose
plan: 02
type: execute
wave: 1
depends_on: []
files_modified:
  - docker-compose.yml
  - .env.example
autonomous: true
requirements: [DB-06]
tags: [docker, mongo, replica-set, dev-infra, env]

must_haves:
  truths:
    - "Running `docker compose up -d mongo` on a clean checkout brings up a single-node MongoDB 7 replica set named `rs0` that auto-initiates on first healthcheck"
    - "Once healthy, `mongosh mongodb://localhost:27017/?replicaSet=rs0` connects and `rs.status().ok` returns 1"
    - "`.env.example` documents the connection string verbatim so devs copy it into `.env.local` and the seed/connect path works"
    - "The persistent data volume lives under `./.docker/mongo/` and is git-ignored by plan 02-01"
  artifacts:
    - path: docker-compose.yml
      provides: "single-node Mongo 7 replica set rs0 with idempotent rs.initiate healthcheck"
      contains: ["image: mongo:7", "--replSet", "rs0", "healthcheck:", "rs.initiate", "host.docker.internal:host-gateway", "./.docker/mongo/data:/data/db"]
    - path: .env.example
      provides: "documented MONGODB_URI default that matches the compose service"
      contains: ["MONGODB_URI=", "replicaSet=rs0"]
  key_links:
    - from: docker-compose.yml
      to: .env.example
      via: "the `MONGODB_URI` documented in `.env.example` resolves to the host:port the compose service exposes"
      pattern: "mongodb://localhost:27017/.*\\?replicaSet=rs0"
    - from: docker-compose.yml
      to: .gitignore
      via: "volume mount `./.docker/mongo/` is git-ignored (plan 02-01 task 3)"
      pattern: "./.docker/mongo"
---

<objective>
Ship the local-dev MongoDB infrastructure that the entire phase relies on: a `docker-compose.yml` at repo root running `mongo:7` configured as a single-node **replica set** (mandatory for transactions in later phases — Phase 8 token consumption uses them), and an updated `.env.example` documenting the canonical `MONGODB_URI`.

Purpose: A dev who clones the repo can run `docker compose up -d mongo && docker compose wait mongo && bun run seed && bun dev` and end-to-end the template against real MongoDB without any extra setup. This unblocks plan 02-05 (connect) at smoke-test time, plan 02-11 (seed), and Phase 8 (auth/session) consumers that need `session.startTransaction()`.

The replica set ships pre-emptively (vs single-node standalone) because the upgrade path mid-phase burns dev time and breaks any transaction-using consumer (RESEARCH § Pattern 10, Pitfall F).

Output:
- `docker-compose.yml` at repo root with one service (`mongo`) and an idempotent healthcheck that runs `rs.initiate()` exactly once.
- `.env.example` appended with `MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"`.

Out of scope:
- Adding `MONGO_INITDB_ROOT_PASSWORD` — explicit non-decision (D-34 + RESEARCH Pattern 10 "No auth in v1 dev"). Frictionless wins for a template; production credentials are the consumer project's responsibility.
- Atlas connection string — documented in README work (Phase 11 DEVX), not in `.env.example`.
- Running `docker compose up` — this plan ships the file only. Plan 02-11 (seed) and Phase 8 testing actually consume it.
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/02-database-mongoose/02-CONTEXT.md
@.planning/phases/02-database-mongoose/02-RESEARCH.md
@.planning/phases/02-database-mongoose/02-PATTERNS.md
@.env.example
@.gitignore

<interfaces>
<!-- Source of the compose recipe: anthonysimmon.com (verified 2026-05-22, RESEARCH § Pattern 10). -->
<!-- The `extra_hosts: host.docker.internal:host-gateway` line is REQUIRED so that the rs.initiate -->
<!-- `members: [{ host: 'host.docker.internal:27017' }]` resolves both inside the container AND -->
<!-- from the host's Mongoose driver. Without it: replica-set member resolution fails on first connect. -->

<!-- Connection string anatomy verified in RESEARCH § Pattern 10:                                    -->
<!--   mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0                                -->
<!--   - localhost:27017          → compose maps host 27017 to container 27017                       -->
<!--   - template-next-wolfden    → db name (the project name)                                       -->
<!--   - replicaSet=rs0            → tells the Mongoose driver "this is a replica set, not standalone" -->
<!--                                 enables transactions; no `directConnection=true` needed (RESEARCH A5) -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create docker-compose.yml with mongo:7 replica set + idempotent rs.initiate healthcheck</name>
  <files>docker-compose.yml</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 10 (verified pattern) + Pitfall F (cold-start timing) + § Code Examples ("Docker single-node replica set")
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `docker-compose.yml (infra config)` — verbatim shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-34..D-37 — locked decisions on the service shape, volume mount, missing auth (deliberate)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.gitignore — confirm `.docker/` is ignored (plan 02-01 task 3 — if not yet landed, this task is OK because plan 02-01 is in same wave and the executor sees them sequenced via dependencies, but volume mount points at `.docker/mongo/` regardless)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/PROJECT.md — "Vendor lock-in: minimizar" — reinforces Docker (commodity) over Atlas (vendor)
  </read_first>
  <action>
    Create `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/docker-compose.yml` with EXACTLY the content below. The recipe is verbatim from PATTERNS.md § `docker-compose.yml (infra config)` / RESEARCH § Pattern 10 / anthonysimmon.com (verified 2026-05-22).

    Critical pieces (do NOT omit any of these):

    1. `image: mongo:7` — pinned major. Do NOT use `mongo:latest` (drift risk) or `mongo:6` (transactions semantics differ).
    2. `command: ["--replSet", "rs0", "--bind_ip_all", "--port", "27017"]` — `--replSet rs0` is what makes it a replica set instead of standalone. `--bind_ip_all` is required because the container needs to accept connections from `host.docker.internal`. Quotes around array items keep YAML's tokenizer from interpreting them.
    3. `ports: ["27017:27017"]` — exposes the standard Mongo port to the host. Bind explicitly to localhost via the YAML `"27017:27017"` form (the docker default is `0.0.0.0`, but on a dev machine that's fine and matches the verified recipe; the security caveat — never expose 27017 publicly — is documented in `.env.example` task 2).
    4. `extra_hosts: ["host.docker.internal:host-gateway"]` — **MANDATORY** per RESEARCH § Pattern 10 gotcha. Without this, the replica set's `members: [{ host: 'host.docker.internal:27017' }]` advertised hostname is not resolvable from inside the container, and the Mongoose driver from the host machine connects but then gets redirected to an unresolvable hostname for replica-set operations. This is the single most common breakage in single-node replica-set compose setups.
    5. `healthcheck:` with the `try { rs.status() } catch { rs.initiate(...) }` `mongosh` invocation. This is what makes the replica set self-initiate. The first probe fails (`rs.status()` errors because no rs config yet) → catch block runs `rs.initiate(...)` → subsequent probes succeed (`rs.status()` returns OK). Docker only flips the container to `healthy` once a probe succeeds.
    6. Volume mounts to `./.docker/mongo/data` (data files) and `./.docker/mongo/config` (replica-set config). The `./.docker/` prefix lives under repo root and is git-ignored by plan 02-01.
    7. `start_interval: 1s` — Docker Compose 2.20+ feature. Without it, Docker only re-runs the healthcheck every `interval` seconds during initialization, which means cold-start takes ~30s instead of ~5s. If a consumer's Docker Compose < 2.20 the field is ignored — safe to include.

    EXACT FILE CONTENT (write verbatim, including the leading/trailing newline):

    ```yaml
    services:
      mongo:
        image: mongo:7
        container_name: template-mongo
        command: ["--replSet", "rs0", "--bind_ip_all", "--port", "27017"]
        ports:
          - "27017:27017"
        extra_hosts:
          - "host.docker.internal:host-gateway"
        healthcheck:
          test: |
            echo "try { rs.status() } catch (err) { rs.initiate({_id:'rs0',members:[{_id:0,host:'host.docker.internal:27017'}]}) }" | mongosh --port 27017 --quiet
          interval: 5s
          timeout: 30s
          start_period: 0s
          start_interval: 1s
          retries: 30
        volumes:
          - ./.docker/mongo/data:/data/db
          - ./.docker/mongo/config:/data/configdb
    ```

    Indentation: 2 spaces (YAML convention). Do NOT use tabs — YAML rejects them.

    Do NOT add:
    - `version: "3.8"` (deprecated in Compose v2 — emits a warning).
    - `networks:` section (compose creates a default bridge automatically; explicit network adds noise).
    - `restart: unless-stopped` (this is a dev compose, not prod; restart policies are the consumer's call).
    - Any `MONGO_INITDB_*` env vars (explicit non-decision per D-34 + RESEARCH Pattern 10).
    - A second service for the seed (the seed runs from the host via `bun run seed`, not in a container).

    Naming compliance: file at repo root (NOT under `.docker/` or `infra/`) per CONTEXT D-34 verbatim wording "`docker-compose.yml` en repo root". Filename `docker-compose.yml` is the Docker Compose default; `compose.yaml` would also work but the verified pattern uses `docker-compose.yml`.
  </action>
  <verify>
    <automated>
      test -f docker-compose.yml &&
      grep -c 'image: mongo:7$' docker-compose.yml | grep -qx 1 &&
      grep -c '"--replSet", "rs0"' docker-compose.yml | grep -qx 1 &&
      grep -c 'host.docker.internal:host-gateway' docker-compose.yml | grep -qx 1 &&
      grep -c 'rs.initiate' docker-compose.yml | grep -qx 1 &&
      grep -c './.docker/mongo/data:/data/db' docker-compose.yml | grep -qx 1 &&
      grep -c './.docker/mongo/config:/data/configdb' docker-compose.yml | grep -qx 1 &&
      grep -c 'start_interval' docker-compose.yml | grep -qx 1 &&
      ! grep -q '^version:' docker-compose.yml &&
      ! grep -q 'MONGO_INITDB_ROOT_USERNAME' docker-compose.yml &&
      ! grep -q 'MONGO_INITDB_ROOT_PASSWORD' docker-compose.yml &&
      ! grep -P '^\t' docker-compose.yml
    </automated>
  </verify>
  <acceptance_criteria>
    - `docker-compose.yml` exists at repo root.
    - `grep '^services:' docker-compose.yml` returns 1 match.
    - `grep 'image: mongo:7$' docker-compose.yml` returns 1 match (NOT `mongo:latest`, NOT `mongo:6`).
    - `grep '"--replSet", "rs0"' docker-compose.yml` returns 1 match (replica set name `rs0` — matches `.env.example` connection string).
    - `grep 'host.docker.internal:host-gateway' docker-compose.yml` returns 1 match.
    - `grep 'rs.initiate' docker-compose.yml` returns 1 match (idempotent healthcheck).
    - `grep '"27017:27017"' docker-compose.yml` returns 1 match (port exposed).
    - `grep './.docker/mongo/data:/data/db' docker-compose.yml` returns 1 match.
    - `grep './.docker/mongo/config:/data/configdb' docker-compose.yml` returns 1 match.
    - `grep 'start_interval: 1s' docker-compose.yml` returns 1 match.
    - `grep '^version:' docker-compose.yml` returns 0 matches (no deprecated `version:` key).
    - `grep -i 'MONGO_INITDB_ROOT' docker-compose.yml` returns 0 matches (no auth — explicit non-decision).
    - File uses spaces, not tabs: `grep -P '^\t' docker-compose.yml` returns 0 matches.
    - Optional smoke (if Docker is installed on the executor's machine): `docker compose config` exits 0 and emits no warnings (skip if Docker absent — the file presence + grep gates above are the gating contract).
  </acceptance_criteria>
  <done>
    `docker-compose.yml` exists at repo root, configures `mongo:7` as a single-node replica set `rs0` with idempotent `rs.initiate` healthcheck, mounts persistent volumes under git-ignored `.docker/mongo/`, and exposes port 27017 to the host. No auth, no deprecated keys.
  </done>
</task>

<task type="auto">
  <name>Task 2: Append MONGODB_URI to .env.example so devs copy it into .env.local verbatim</name>
  <files>.env.example</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.env.example — current single-line content
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-35 — exact connection-string string
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Runtime State Inventory ("Secrets / env vars") + § Pattern 10 connection string
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `.env.example (modified)` — exact target shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/constants/environments.ts — `MONGODB_URI` already declared as stub in Phase 1 (D-14)
  </read_first>
  <action>
    Append the `MONGODB_URI` entry to `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.env.example` so the file ends up as (verbatim — newline-terminated):

    ```
    NEXT_PUBLIC_APP_NAME="wolfden"
    MONGODB_URI="mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0"
    ```

    Each variable on its own line, double-quoted (matches the existing `NEXT_PUBLIC_APP_NAME` quoting style). The value `mongodb://localhost:27017/template-next-wolfden?replicaSet=rs0` is the connection string a dev needs after running `docker compose up -d mongo` from Task 1. The `replicaSet=rs0` query param matches the `--replSet rs0` arg in the compose file.

    Do NOT add other env vars in this task:
    - `SESSION_SECRET` — Phase 8 (AUTH-10). Its stub is already in `src/constants/environments.ts` but `.env.example` documents it when Phase 8 lands so the comment can explain rotation/format.
    - `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE` — Phase 5 / Phase 4. Same logic.
    - `NODE_ENV` — never goes in `.env.example` (set by the runner).

    DEVX-06 (the "all env vars documented in `.env.example`") closes in Phase 11. This task only pulls forward `MONGODB_URI` because plan 02-05 (connect) consumes it.

    Do NOT add comments to `.env.example` — the current file has no comments; the convention is bare KEY="value" lines. A consumer who needs context reads the corresponding declaration in `src/constants/environments.ts` (it has a phase tag inline).

    Do NOT commit `.env.local` or `.env` — they are git-ignored (`.env*` rule in `.gitignore`). `.env.example` is the only env file that ships.
  </action>
  <verify>
    <automated>
      grep -c '^MONGODB_URI="mongodb://localhost:27017/template-next-wolfden\?replicaSet=rs0"$' .env.example | grep -qx 1 &&
      grep -c '^NEXT_PUBLIC_APP_NAME="wolfden"$' .env.example | grep -qx 1 &&
      wc -l < .env.example | awk '$1 >= 2 { exit 0 } { exit 1 }'
    </automated>
  </verify>
  <acceptance_criteria>
    - `grep '^MONGODB_URI="mongodb://localhost:27017/template-next-wolfden\?replicaSet=rs0"$' .env.example` returns 1 match.
    - `grep '^NEXT_PUBLIC_APP_NAME="wolfden"$' .env.example` returns 1 match (existing line preserved).
    - `wc -l < .env.example` returns ≥ 2 (was 1, now ≥ 2 after append).
    - `grep '#' .env.example` returns 0 matches (no comments — convention).
    - `grep 'SESSION_SECRET' .env.example` returns 0 matches (out of scope).
    - `grep 'EMAIL_DRIVER' .env.example` returns 0 matches.
    - `grep 'UPLOAD_DRIVER' .env.example` returns 0 matches.
  </acceptance_criteria>
  <done>
    `.env.example` has both `NEXT_PUBLIC_APP_NAME` (preserved) and `MONGODB_URI` documented with the canonical connection string that matches `docker-compose.yml`'s replica-set config.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Host machine ↔ MongoDB container | Port 27017 is exposed; anything that reaches the host on 27017 can read/write the DB (no auth in dev). |
| `.env.example` ↔ developer | The example connection string is committed to the repo (public); using it verbatim in production would be catastrophic. |
| `.docker/` volume ↔ filesystem | Mongo data files at rest on disk; only the local user matters in v1 template scope. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-02-01 | Information Disclosure | Exposed Mongo port 27017 with no auth | accept | Dev-only convention. Document in Phase 11 README that 27017 must NOT be exposed publicly (firewall rule). For v1 the friction tradeoff is intentional (RESEARCH § Pattern 10 — "frictionless wins for a template"). |
| T-02-02-02 | Information Disclosure | `.env.example` connection string committed | accept | The string has no secret — it's a localhost address with no credentials. Committing is the whole point of `.env.example`. |
| T-02-02-03 | Tampering | Image tag drift if `mongo:7` becomes `mongo:7.0.x` floating | mitigate | `mongo:7` IS the floating major; for v1 we accept minor patches inside the 7.x line. If a consumer wants reproducibility, they pin `mongo:7.0.16` in their fork. Documented as discretion. |
| T-02-02-04 | Denial of Service | Local user runs `docker compose down -v` and loses data | accept | Dev workflow — data is mock. Seed (plan 02-11) re-creates everything. No mitigation needed. |
| T-02-02-05 | Information Disclosure | Replica set bind to `0.0.0.0` (--bind_ip_all) accepts external connections inside container | mitigate | The `ports: 27017:27017` mapping is to the docker default interface (typically `0.0.0.0`). On a workstation that's behind a NAT this is fine; on a public-facing server this would be a hole. README warning in Phase 11 SEC-01 covers it. v1 dev template accepts the tradeoff. |

The plan adds **zero application code**, **zero new attack surface in app**, and **one development-time service** that's clearly labeled as dev-only.
</threat_model>

<verification>
- `docker-compose.yml` exists with required keys verified by grep.
- `.env.example` contains `MONGODB_URI=...` matching the compose service.
- `npx tsc --noEmit` exits 0 (no source files touched).
- `bun lint` exits 0 (no source files touched).
- Optional manual: `docker compose up -d mongo && docker compose wait mongo` brings up a `healthy` container in ~5–10 s (skip if Docker absent on executor).
</verification>

<success_criteria>
- A clean checkout can run `docker compose up -d mongo` and end up with a `healthy` Mongo 7 replica set on port 27017.
- `MONGODB_URI` in `.env.example` matches the compose service.
- No deprecated `version:` key, no Mongo auth, no extra services.
- `tsc` and `lint` remain green.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-02-docker-compose-and-env-example-SUMMARY.md` capturing:
- Compose file location + image tag.
- Any deviations from the verified anthonysimmon.com / RESEARCH § Pattern 10 recipe.
- Whether `docker compose config` was run successfully (optional).
- `.env.example` final state.
</output>
