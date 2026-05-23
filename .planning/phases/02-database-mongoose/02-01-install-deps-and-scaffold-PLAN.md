---
phase: 02-database-mongoose
plan: 01
type: execute
wave: 1
depends_on: []
files_modified:
  - package.json
  - bun.lock
  - .gitignore
  - src/modules/database/helpers/index.ts
  - src/modules/database/plugins/index.ts
  - src/modules/database/constants/index.ts
  - src/modules/database/interfaces/index.ts
  - src/modules/database/users/populates/index.ts
autonomous: true
requirements: [DB-01, DB-02, DB-05, DB-06]
tags: [mongodb, mongoose, nanoid, deps, scaffold]

must_haves:
  truths:
    - "Project depends on mongoose ^8.23.1 and nanoid ^5"
    - "Repo carries the hybrid module-wide folder structure agreed in D-13 with empty barrels ready to be populated by later plans"
    - "`.docker/` directory is git-ignored so the Mongo volume never leaks into commits"
    - "`bun run seed` is registered in package.json even before the script file lands (later plan supplies it)"
  artifacts:
    - path: package.json
      provides: "mongoose + nanoid declared in dependencies; `seed` script registered"
      contains: ["\"mongoose\":", "\"nanoid\":", "\"seed\":"]
    - path: src/modules/database/helpers/index.ts
      provides: "barrel file (empty placeholder) for helpers/"
    - path: src/modules/database/plugins/index.ts
      provides: "barrel file (empty placeholder) for plugins/"
    - path: src/modules/database/constants/index.ts
      provides: "barrel file (empty placeholder) for constants/"
    - path: src/modules/database/interfaces/index.ts
      provides: "interfaces barrel — empty placeholder (export {};) per D-13 scaffolding"
    - path: src/modules/database/users/populates/index.ts
      provides: "populates barrel (empty placeholder) for users/populates/"
    - path: .gitignore
      provides: "`.docker/` ignored (D-37)"
      contains: [".docker/"]
  key_links:
    - from: package.json
      to: bun.lock
      via: "bun install resolves and pins mongoose@^8.23.1 and nanoid@^5"
      pattern: "lockfile updated after bun add"
    - from: src/modules/database/helpers/index.ts
      to: src/modules/database/helpers/define-model.ts
      via: "Wave 2 plan 02-05 adds the actual helper and re-exports it from this barrel"
      pattern: "barrel pre-created so later plans only add an export line"
---

<objective>
Install Mongoose 8 + nanoid 5, register the `seed` package.json script, and lay down the **hybrid folder scaffold** (module-wide `helpers/`, `plugins/`, `constants/`, `interfaces/`, plus per-collection `users/populates/`) with empty barrel files. Add `.docker/` to `.gitignore`.

Purpose: Unblock every Wave 2 plan. Each later plan only needs to (a) create its target file and (b) add a single `export ...` line to the relevant barrel. The barrels existing pre-emptively also means that import paths like `@/modules/database/helpers` and `@/modules/database/constants` resolve from day one (TypeScript moduleResolution `bundler` honors `index.ts` automatically), so later plans can write imports without worrying about chicken-and-egg.

Output:
- `package.json` carries `mongoose@^8.23.1` and `nanoid@^5` under `dependencies`, plus a new `"seed": "bun run scripts/seed.ts"` line in `scripts`.
- `bun.lock` updated.
- Five empty barrel files (`helpers/index.ts`, `plugins/index.ts`, `constants/index.ts`, `interfaces/index.ts`, `users/populates/index.ts`) each containing only `export {};` (TS strict needs the empty export).
- `.gitignore` appends `.docker/`.

Out of scope:
- Writing `define-model.ts`, `auto-increment.ts`, `nanoid.ts`, etc. — those belong to Wave 2 plans.
- Creating `src/modules/database/users/model.ts` or `users/types.ts` — Wave 3 (plan 02-07) owns them.
- Creating `docker-compose.yml` — plan 02-02 (Wave 1, parallel).
- Touching `types/common.ts` — plan 02-04 (Wave 1, parallel).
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
@AGENTS.md
@src/modules/AGENTS.md
@package.json
@.gitignore

<interfaces>
<!-- Verified versions (RESEARCH § Standard Stack, npm registry checked 2026-05-22): -->
<!-- mongoose@^8.23.1 → resolves to 8.24.0 (NOT v9 — v9 is breaking, deferred to v2). -->
<!-- nanoid@^5 → resolves to 5.1.11. -->

<!-- Current package.json (lines 5-18) for reference: -->
<!--
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "check:foundations": "bun run scripts/check-foundations.ts"
  },
  "dependencies": {
    "next": "16.2.6",
    "react": "19.2.4",
    "react-dom": "19.2.4",
    "zod": "^4.4.3",
    "zustand": "^5.0.13"
  }
}
-->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Install mongoose@^8.23.1 + nanoid@^5 and register the `seed` script in package.json</name>
  <files>package.json, bun.lock</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/package.json — current dependencies + scripts shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Standard Stack (versions verified) + § Architecture Patterns (why mongoose@^8 NOT v9)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `package.json (modified)` for the exact JSON shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md § Code files (lines 313-316) — confirms mongoose@^8.23.1 + nanoid@^5 + `"seed": "bun run scripts/seed.ts"`
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Stack table — Mongoose pinned to ^8 in this template
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/CLAUDE.md "Versiones congeladas en este v1" — DO NOT take mongoose to v9 even if `bun add` resolves to it
  </read_first>
  <action>
    Add Mongoose 8 and nanoid 5 as production dependencies and register the `seed` script that plan 02-11 will fulfill (per CONTEXT D-10, RESEARCH § Standard Stack, PATTERNS `package.json (modified)`).

    Run from repo root:
    1. `bun add mongoose@^8.23.1 nanoid@^5`. This updates `package.json` `dependencies` and `bun.lock`. After install, verify the resolved versions in `bun.lock` are within Mongoose 8.x and nanoid 5.x — if `bun` somehow picked Mongoose 9 (it should not because of the `^8.23.1` caret), pin to `8.24.0` explicitly with `bun add mongoose@8.24.0`. v9 is deferred to v2 per RESEARCH (breaking changes Nov 2025).
    2. Edit `package.json` `scripts` to add `"seed": "bun run scripts/seed.ts"` AFTER the existing `"check:foundations"` line. Do NOT touch any other script entry. The actual `scripts/seed.ts` file is created by plan 02-11; registering the npm-script here keeps both plans single-concern and lets later acceptance criteria reference `bun run seed`.
    3. Run `bun install --frozen-lockfile` to verify the lockfile is reproducible.

    Per the kebab-case + ordering convention from CONVENTIONS.md, preserve the existing key order in `package.json` (do not alphabetize). New dependencies are appended in lexical order INSIDE `dependencies` (i.e. `mongoose` before `next`, `nanoid` after `mongoose`, alphabetically). The final shape should mirror the PATTERNS.md `package.json (modified)` block.

    Do NOT touch `devDependencies`, `ignoreScripts`, or `trustedDependencies`. The Mongoose install does have a postinstall step for `bson` native bindings; Bun handles this — no need to add anything to `ignoreScripts`.

    Do NOT run `bun update` (would unintentionally bump pinned deps). Do NOT run `npm install` (project uses Bun).

    Project convention: never `process.env` outside `src/constants/environments.ts` — this task does not touch any source code, only manifest + lockfile.
  </action>
  <verify>
    <automated>
      jq -r '.dependencies.mongoose' package.json | grep -E '^\^8\.' &&
      jq -r '.dependencies.nanoid' package.json | grep -E '^\^5' &&
      jq -r '.scripts.seed' package.json | grep -E 'bun run scripts/seed\.ts' &&
      test -f bun.lock &&
      bun install --frozen-lockfile
    </automated>
  </verify>
  <acceptance_criteria>
    - `jq -r '.dependencies.mongoose' package.json` prints a string matching `^8.\d+\.\d+` (NOT `^9.*`).
    - `jq -r '.dependencies.nanoid' package.json` prints a string matching `^5(\..*)?`.
    - `jq -r '.scripts.seed' package.json` prints `bun run scripts/seed.ts`.
    - `jq -r '.scripts."check:foundations"' package.json` still prints `bun run scripts/check-foundations.ts` (unchanged).
    - `bun install --frozen-lockfile` exits 0 — lockfile is reproducible.
    - `grep -c '"mongoose"' bun.lock` returns ≥ 1.
    - `grep -c '"nanoid"' bun.lock` returns ≥ 1.
  </acceptance_criteria>
  <done>
    mongoose@^8.23.1 + nanoid@^5 are pinned in `package.json`; `bun.lock` reflects the install; `seed` script is registered (and resolves correctly the moment plan 02-11 lands the file). `bun install --frozen-lockfile` exits 0.
  </done>
</task>

<task type="auto">
  <name>Task 2: Scaffold module-wide and per-collection barrels with empty `export {};` placeholders</name>
  <files>
    src/modules/database/helpers/index.ts,
    src/modules/database/plugins/index.ts,
    src/modules/database/constants/index.ts,
    src/modules/database/interfaces/index.ts,
    src/modules/database/users/populates/index.ts
  </files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md § Folder structure (D-13) — the EXACT tree this task lays down
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md § Claude's Discretion — confirms "barrel files: sí, los exportamos"
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § "src/modules/database/helpers/index.ts" + § "src/modules/database/users/populates/index.ts" (barrel role, trivial match quality)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/types/global.d.ts — current `export {};` placeholder shape (this is the analog for "module file that exists but exports nothing yet")
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md — kebab-case files convention, JSDoc en español opcional
  </read_first>
  <action>
    Create FIVE empty barrel files. Each file contains EXACTLY this content (no extra blank lines, no JSDoc, no imports):

    ```ts
    export {};
    ```

    Files to create (all paths absolute from repo root):
    1. `src/modules/database/helpers/index.ts`
    2. `src/modules/database/plugins/index.ts`
    3. `src/modules/database/constants/index.ts`
    4. `src/modules/database/interfaces/index.ts`
    5. `src/modules/database/users/populates/index.ts`

    Why `export {};` and not just an empty file:
    - An empty `.ts` file is treated by TypeScript as a script (global), not a module — which would pollute the global namespace. `export {};` makes it a module with zero exports. This is the pattern used by `src/types/global.d.ts` post-Phase-1.
    - Wave 2 plans (02-05 connect+defineModel, 02-06 plugins) only need to REPLACE this file with the appropriate `export * from "./define-model";` etc. line(s). Single-line diff, no chicken-and-egg with the parent module's `tsconfig` includes.

    Folder creation: Bun/Next don't need explicit folder creation — writing the file creates the parent dirs. But verify after creation that the empty subdirectories `users/` (top-level) doesn't have a `model.ts` or `types.ts` yet (plan 02-07 creates them); only `users/populates/index.ts` is scaffolded in this task.

    Do NOT create:
    - `src/modules/database/users/model.ts` (plan 02-07 — Wave 3)
    - `src/modules/database/users/types.ts` (plan 02-07 — Wave 3)
    - `src/modules/database/users/populates/with-user.ts` (plan 02-07 — Wave 3, since it depends on `users/types`)
    - `src/modules/database/types/index.ts` — `types/common.ts` is owned by plan 02-04 (Wave 1, parallel); it does not need a barrel for v1
    - `src/modules/database/helpers/define-model.ts` (plan 02-05 — Wave 2)
    - `src/modules/database/connect.ts` (plan 02-05 — Wave 2)

    Naming compliance check: all five paths use kebab-case folders (`helpers`, `plugins`, `constants`, `interfaces`, `populates`) and lowercase filenames (`index.ts`). Matches CONVENTIONS.md § Naming Patterns § Files.
  </action>
  <verify>
    <automated>
      test -f src/modules/database/helpers/index.ts &&
      test -f src/modules/database/plugins/index.ts &&
      test -f src/modules/database/constants/index.ts &&
      test -f src/modules/database/interfaces/index.ts &&
      test -f src/modules/database/users/populates/index.ts &&
      grep -c '^export {};$' src/modules/database/helpers/index.ts | grep -qx 1 &&
      grep -c '^export {};$' src/modules/database/plugins/index.ts | grep -qx 1 &&
      grep -c '^export {};$' src/modules/database/constants/index.ts | grep -qx 1 &&
      grep -c '^export {};$' src/modules/database/interfaces/index.ts | grep -qx 1 &&
      grep -c '^export {};$' src/modules/database/users/populates/index.ts | grep -qx 1 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - All five files exist (test -f for each path above).
    - Each file's body matches the regex `^export \{\};$` (single line, exactly).
    - `npx tsc --noEmit` exits 0 — TypeScript treats each as a valid empty module.
    - `ls src/modules/database/users/model.ts` returns non-zero (file must NOT exist yet — owned by plan 02-07).
    - `ls src/modules/database/users/types.ts` returns non-zero (file must NOT exist yet — owned by plan 02-07).
  </acceptance_criteria>
  <done>
    Five barrel placeholders exist; TypeScript treats each as a valid module; later plans only add export lines.
  </done>
</task>

<task type="auto">
  <name>Task 3: Ignore the Docker Mongo volume directory</name>
  <files>.gitignore</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.gitignore — current shape
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-37 — ".docker/ se agrega a .gitignore (volumen persistente)"
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `.gitignore (modified)` — exact append shape
  </read_first>
  <action>
    Append the following two lines to the END of `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.gitignore` (right after the existing `next-env.d.ts` line — keep the trailing newline):

    ```
    # docker compose mongo volume
    .docker/
    ```

    Why this section ordering: matches the existing convention of grouping with a header comment + entries (compare the `# vercel`, `# typescript` blocks already in the file). The Docker volume (mounted by `docker-compose.yml` from plan 02-02) persists DB state on disk under `./.docker/mongo/`; committing it would leak local DB state and bloat the repo.

    Do NOT add `docker-compose.yml` to gitignore — it's part of the template and MUST be committed (plan 02-02 creates it).
    Do NOT add `.env.example` to gitignore — it's the template's env reference (plan 02-02 modifies it).
    Do NOT touch the existing `.env*` rule — it stays.
  </action>
  <verify>
    <automated>
      grep -c '^\.docker/$' .gitignore | grep -qx 1 &&
      grep -c '^# docker compose mongo volume$' .gitignore | grep -qx 1 &&
      grep -c '^\.env\*$' .gitignore | grep -qx 1
    </automated>
  </verify>
  <acceptance_criteria>
    - `grep '^\.docker/$' .gitignore` returns exactly one match.
    - `grep '^# docker compose mongo volume$' .gitignore` returns exactly one match.
    - `grep '^\.env\*$' .gitignore` still returns exactly one match (existing rule preserved).
    - The line `.docker/` appears AFTER the existing `next-env.d.ts` line (i.e. it's an append, not a re-arrange): `awk '/^\.docker\/$/{print NR; exit}' .gitignore` returns a line number > the line number of `next-env.d.ts`.
  </acceptance_criteria>
  <done>
    `.docker/` is ignored by git; the existing `.env*` rule is preserved; the new entry sits in its own labeled section.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Developer machine ↔ npm registry | `bun add` fetches mongoose + nanoid tarballs; supply-chain risk if registry returns a tampered package. |
| Developer machine ↔ filesystem | Future `.docker/mongo/` directory holds the running DB's data files; sensitive only if a future Mongo dev instance stores real customer data (template scope: only mock seed). |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-01-01 | Tampering | npm packages mongoose, nanoid | accept | Bun pins via `bun.lock`; CI/local `bun install --frozen-lockfile` blocks silent drift. v1 trusts the registry (no SBOM / signature verification in scope; defer to Phase 11 SEC-01). |
| T-02-01-02 | Information Disclosure | `.docker/` mongo data dir leaking via git | mitigate | `.gitignore` line added in Task 3 — pre-emptive before plan 02-02 creates the compose file. |
| T-02-01-03 | Tampering | bumping mongoose to v9 accidentally | mitigate | Caret `^8.23.1` does NOT match `9.x`; Task 1's acceptance criteria explicitly grep for `^8.` and reject `^9.*`. AGENTS.md "versiones congeladas" reinforces. |
| T-02-01-04 | Repudiation | Accidental commit of `bun.lock` divergence | accept | `bun install --frozen-lockfile` ran in verify — catches drift at task close. |

No new attack surface (no code, no endpoints, no inputs). The plan is scaffolding only.
</threat_model>

<verification>
- `jq -r '.dependencies.mongoose' package.json` matches `^8.`.
- `jq -r '.dependencies.nanoid' package.json` matches `^5`.
- `jq -r '.scripts.seed' package.json` equals `bun run scripts/seed.ts`.
- All five barrel files exist with body `export {};`.
- `.gitignore` contains `.docker/`.
- `bun install --frozen-lockfile` exits 0.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0 (no regression — Phase 1 left it green).
</verification>

<success_criteria>
- Mongoose 8 and nanoid 5 declared in `package.json` and resolved in `bun.lock`.
- `seed` npm-script registered (target file lands in plan 02-11).
- Hybrid module-wide + per-collection folder scaffold (5 barrel files) exists and TypeScript-compiles.
- `.docker/` git-ignored.
- No regressions: `npx tsc --noEmit` and `bun lint` both exit 0.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-01-install-deps-and-scaffold-SUMMARY.md` capturing:
- Resolved versions (`mongoose@<x.y.z>` and `nanoid@<x.y.z>` from `bun.lock`).
- Files created and modified.
- Confirmation that `bun install --frozen-lockfile` + `npx tsc --noEmit` + `bun lint` exit 0.
- Any deviations (none expected).
</output>
