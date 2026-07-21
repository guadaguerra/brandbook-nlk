# Codebase Concerns

**Analysis Date:** 2026-07-21

> **Framing:** `template-next-wolfden` is a deliberately opinionated, minimal Next.js 16 scaffold. Many "gaps" below are **intentional v1 design decisions** (mock adapters, no test framework, placeholder tokens, unfinished auth) explicitly documented in `AGENTS.md`. This file distinguishes those from **genuine debt** — the items that actually erode the template's core value ("conventions so clear any AI writes code indistinguishable from the owner's"). The highest-impact concerns here are **documentation drift** and **security placeholders that could ship to prod unnoticed**, not missing features.

---

## Tech Debt

**Documentation drift: `db` described as in-memory mock, but it is real Mongoose (HIGH):**
- Issue: `AGENTS.md` and `CLAUDE.md` repeatedly describe `@/modules/database` as *"un mock en memoria"* with *"module-level mutable state that will NOT survive serverless cold starts"*. The actual code is a full Mongoose integration: `db.Users` is a `Model<DBUser>` (`src/modules/database/index.ts:20-22`), backed by `mongoose.connect()` with a global connection cache (`src/modules/database/connect.ts:42-60`), a real `docker-compose.yml` MongoDB replica set, and a `seed.ts` script.
- Files: `AGENTS.md` (§ "Acceso a datos", § "Architectural Constraints"), `CLAUDE.md` (§ Architecture, § Constraints), `src/modules/database/index.ts`, `src/modules/database/connect.ts`
- Impact: **Directly undermines the template's stated core value.** An AI or developer extending the template will read the docs, believe `db` is a throwaway in-memory array, and write code against a mock contract that no longer exists (sync `DBUser[]` vs async `Model<DBUser>`). The comment at `src/modules/database/index.ts:16-18` even says consumers "se ajustan en plan 02-09" — the swap happened, the docs did not follow.
- Fix approach: Update the "Acceso a datos" and "Architectural Constraints" sections of both `AGENTS.md` and `CLAUDE.md` to describe the Mongoose reality (connection caching, `await connect()` gate before every `db.*` call, replica set requirement, `MONGODB_URI` env var).

**Stale inline TODOs pointing at already-shipped phases (LOW):**
- Issue: `src/modules/theme/components/theme-toggle.tsx:38-41` carries a `TODO (Phase 6 — toast)` to replace `console.error` + `aria-live` with `useToast()`. The `toast` module already exists (`src/modules/toast/`), so the TODO is actionable now, not deferred. The toggle also renders a bare `<select>` with a "Phase 6 UI primitives" wrap note, though the primitives now exist under `src/components/`.
- Files: `src/modules/theme/components/theme-toggle.tsx:38-63`
- Impact: Minor. Living example code demonstrates a pattern the template itself now considers outdated.
- Fix approach: Wire `useToast().error(...)` and a dedicated `errors.theme_failed` i18n key; remove the local `errorKey` state and `<span aria-live>` fallback.

**`globals.css` vs `globals.scss` naming inconsistency in docs (LOW):**
- Issue: `CLAUDE.md` references `src/app/globals.css` (Tailwind entrypoint), but the actual file is `src/app/globals.scss` (Sass-preprocessed, as `AGENTS.md` § Theming correctly states). Two project docs disagree on the filename.
- Files: `CLAUDE.md` (Languages section), `src/app/globals.scss`
- Impact: Minor confusion; a grep for `globals.css` finds nothing.
- Fix approach: Correct the `CLAUDE.md` reference to `.scss`.

**`Observaciones` file: owner's raw backlog checked into repo root (LOW):**
- Issue: `Observaciones` is a plaintext (Spanish) scratchpad of owner change-requests (rename `cn`, add avatar props, restructure breadcrumb, "the UI is square and lifeless", etc.). It is unstructured, untracked against phases, and sits next to `AGENTS.md`/`CLAUDE.md` as if authoritative.
- Files: `Observaciones` (repo root)
- Impact: Low, but it is a parallel source of truth to the planning docs and will rot. Some items (forwardRef question, `cn` location) are already resolved in code, contradicting the note.
- Fix approach: Triage into `.planning/` phase backlog or delete; do not leave ambiguous design intent at repo root.

---

## Known Bugs

**No functional bugs detected in shipped primitives.** The UI/forms/services layers are internally consistent and the codebase carries no `FIXME`/`HACK`/`XXX` markers. The `TODO` markers that exist are phase-deferral notes (see below), not defect markers. The items in this document are gaps and placeholders, not incorrect behavior against the current spec.

---

## Security Considerations

**Passwords stored and compared in plaintext (HIGH — placeholder, must not ship):**
- Risk: `signUp` writes `password: data.password` directly to Mongo (`src/modules/session/server/actions.ts:50-54`); `signIn` does a plaintext string compare `user.password !== password` (`src/modules/session/server/actions.ts:25`); `seed.ts` seeds `password: "12345"` (`scripts/seed.ts:37-38`). No hashing.
- Files: `src/modules/session/server/actions.ts:23-28,50-54`, `scripts/seed.ts:37-38`
- Current mitigation: **Intentional Phase 8 placeholder** — `seed.ts:23-25` and `AGENTS.md` (§ proxy) both state argon2id (`@node-rs/argon2`) lands in Phase 8. The `signUp` code does correctly `toJSON()` the doc so the password field is stripped from the client response (CR-01 fix, `actions.ts:47-49`), so the plaintext value does not leak to the client — but it *is* persisted in cleartext.
- Recommendations: Treat as blocking before any real auth ships. Add argon2id hashing in `signUp`, a verify step in `signIn`, and a re-hash sub-script for existing seeded users (as `seed.ts:23-25` anticipates). Until then, this is the single most important "do not deploy as-is" item.

**Session token is unsigned, non-persisted, non-verified (HIGH — placeholder):**
- Risk: `signIn`/`signUp` return `token: crypto.randomUUID()` (`src/modules/session/server/actions.ts:27,57`) but nothing persists it, sets a cookie, or verifies it on later requests. `SESSION_SECRET` is declared in env (`src/constants/environments.ts:8`) but **never imported or used anywhere**. `signOut` is an empty stub (`actions.ts:66-74`). There is no auth gate wired: `getUserLocale`/`getUserTheme` hardcode `return null` where session-based user preference should be read.
- Files: `src/modules/session/server/actions.ts:27,57,66-74`, `src/constants/environments.ts:8`, `src/modules/intl/server/queries.ts:15-18`, `src/modules/theme/server/queries.ts:14-17`
- Current mitigation: Intentional — real session management is deferred to Phase 8 (`TODO Phase 8` comments in both queries files).
- Recommendations: Implement signed/encrypted session cookies (jose, as `AGENTS.md` § proxy hints) in Phase 8; wire `authorization()` into the `getUserLocale`/`getUserTheme` stubs; validate `SESSION_SECRET` presence at boot once it becomes load-bearing.

**Environment variables read with zero validation (MEDIUM):**
- Risk: `src/constants/environments.ts` reads `MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER` as raw `process.env.X` with no presence check, no schema, no throw (`environments.ts:7-10`). Only `connect()` throws (at first DB call) when `MONGODB_URI` is missing (`connect.ts:46-48`). A misconfigured deploy fails lazily, mid-request, per-subsystem, instead of loudly at boot.
- Files: `src/constants/environments.ts:7-10`
- Current mitigation: Documented as intentional Phase-1 stubs (`environments.ts:4-6`: "La fase consumidora decide si agregar default o throw cuando se vuelva load-bearing"). Sensitive DB errors are masked to the client by `safe.ts` (`SENSITIVE_PREFIXES` includes `DB_`).
- Recommendations: When these become load-bearing, add a boot-time validation (a small Zod schema over `process.env` in `environments.ts`, consistent with the template's Zod-everywhere convention) so misconfiguration fails fast and legibly.

**Mock upload key trust boundary (LOW — documented):**
- Risk: `PutInput.key` is server-trusted; the mock uses `input.key ?? generateUploadKey(input.name)` (`src/modules/upload/server/adapters/mock.ts:24`). If a caller forwards a user-supplied `key`, path handling depends on the caller sanitizing it.
- Files: `src/modules/upload/server/adapters/mock.ts:24`, `src/modules/upload/helpers/key-generator.ts`
- Current mitigation: `generateUploadKey` sanitizes traversal chars; the dev file-serving route independently rejects `..`/NUL segments (`src/app/api/dev/uploads/[...key]/route.ts:31-33`) and 404s in production (`route.ts:24-26`). `AGENTS.md` § Adapters documents that server actions MUST omit user-supplied `key` and let the generator run.
- Recommendations: None for the template itself — it is defended in depth. Consumers implementing real adapters must replicate the "drop caller `key` when it comes from user input" rule.

---

## Performance Bottlenecks

**No performance bottlenecks identified.** This is a scaffold with no data-volume paths, no N+1 query surfaces, and no hot loops. The Mongoose connection is globally cached (`connect.ts:22-23`) to avoid per-invocation connection storms, and `bufferCommands: false` + `serverSelectionTimeoutMS: 5000` are set to fail fast rather than hang (`connect.ts:51-55`). React Compiler handles memoization, so the absence of manual `useMemo`/`useCallback` is by design, not a perf gap. Revisit once real domain modules with data access land.

---

## Fragile Areas

**`scripts/check-foundations.ts` — a 51 KB hand-rolled test substitute (MEDIUM):**
- Files: `scripts/check-foundations.ts` (~51 KB, single file)
- Why fragile: With no test framework in the project (see Test Coverage Gaps), this single script is the de-facto regression suite for the services/database/adapter foundations. A 51 KB monolithic assertion script is hard to extend, gives coarse failure output vs a real runner, and is the one place allowed to import mocks directly (`AGENTS.md` § Adapters names it as the sole exception). Its correctness is load-bearing but unverified by anything else.
- Safe modification: Run `bun run check:foundations` after any change to `src/services/`, `src/modules/database/`, `src/modules/email/`, or `src/modules/upload/`. Do not delete or shrink it without a replacement.
- Test coverage: This script *is* the coverage; nothing covers the script itself.

**Adapter wire-up depends on a consumer file the template does not ship (MEDIUM):**
- Files: `src/modules/email/server/adapters/mock.ts`, `src/modules/upload/server/adapters/mock.ts`, `src/modules/email/server/factory.ts`, `src/modules/upload/server/factory.ts`
- Why fragile: The default email/upload services write to the local filesystem (`.dev/email-outbox/`, `.dev/uploads/`). On a read-only serverless FS (Vercel/Lambda) these `mkdir`/`writeFile` calls throw, surfacing as `EMAIL_SEND_FAILED`/`UPLOAD_FAILED` (424). The only thing standing between "works in dev" and "broken in prod" is the consumer remembering to create an `instrumentation.ts` that registers a real driver — and **there is no `instrumentation.ts` (nor a stub/example) in the repo.** `AGENTS.md` documents the pattern but ships no starting point.
- Safe modification: When a consumer deploys, they must add `instrumentation.ts` with real driver registration *before* first deploy. The template deliberately does not add a fail-loud guard (owner decision, `AGENTS.md` § Adapters).
- Test coverage: `check-foundations.ts` covers the mock/override contract; nothing covers the "no real driver registered in prod" failure path (it is a runtime environment condition).

**Turbopack HMR caveat for translation catalogs (LOW — documented, D-51):**
- Files: `src/modules/intl/locales/en.json`, `src/modules/intl/locales/es.json`
- Why fragile: Next.js issue #91768 means only the *first* edit to a `locales/*.json` triggers HMR in dev; subsequent edits silently do not hot-reload, so a developer can believe a translation change "didn't work."
- Safe modification: Run `bun dev --turbo=false` (webpack dev) when actively editing catalogs. Production build is unaffected.
- Test coverage: N/A (dev-tooling issue). Remove the workaround note when Next/next-intl fix the upstream issue.

---

## Scaling Limits

**Not applicable at this stage.** No multi-tenant, queue, cache, or rate-limit surfaces exist yet. The one structural note: the global Mongoose connection cache (`connect.ts:22-23`) uses `maxPoolSize: 10` (`connect.ts:54`) — adequate for a scaffold, but a consumer running many concurrent serverless instances should revisit pool sizing against their Mongo tier. This is a consumer tuning concern, not template debt.

---

## Dependencies at Risk

**Frozen v1 versions require doc-verification before assuming Next patterns (MEDIUM — by design):**
- Risk: The stack is intentionally version-pinned to bleeding-edge releases: `next` `16.2.6`, `react`/`react-dom` `19.2.4`, `@base-ui/react` `1.5.0`, `next-intl` `^4.11.1`, `zod` `^4.4.3`, `mongoose` `^8.23.1`. Next 16 has breaking changes vs training-data-era Next (App Router `proxy.ts` replacing `middleware.ts`, `runtime` export forbidden, React Compiler on). LLM-written code that assumes "typical Next" patterns will be wrong.
- Impact: Any code touching a Next 16 API risks using a deprecated/removed pattern. `AGENTS.md` opens with a dedicated warning ("Esta NO es la Next.js que conocés") mandating verification against `node_modules/next/dist/docs/`.
- Migration plan: Not a migration — a discipline. Before writing Next-API code, read the relevant doc under `node_modules/next/dist/docs/`. This is enforced socially via the pre-commit checklist, not tooling.

**`@base-ui/react` `1.5.0` — young dependency underpinning many primitives (LOW):**
- Risk: A large share of `src/components/*` and `src/modules/toast/` wrap Base UI. It is a relatively new library; API churn could ripple through the primitive layer.
- Impact: Contained — Base UI is only imported through `@/components/*` wrappers (enforced by `eslint-plugin-boundaries`), so a breaking change is localized to the wrapper files, not scattered across the app.
- Migration plan: The wrapper/adapter boundary is the mitigation. Keep Base UI imports out of pages/modules (already an `AGENTS.md` anti-pattern).

---

## Missing Critical Features

> All items below are **intentional deferrals**, not accidental omissions. Listed so extenders know the boundary of what exists.

**Authentication is scaffolding only:**
- Problem: No password hashing, no session persistence/verification, `signOut`/`forgotPassword`/`resetPassword` are empty stubs (`src/modules/session/server/actions.ts:66-104`).
- Blocks: Any protected route, any real user preference resolution (`getUserLocale`/`getUserTheme` return `null`).
- Status: Deferred to Phase 8 (documented throughout).

**No CI/CD pipeline:**
- Problem: No `.github/workflows/`, no lint/build/type-check automation on push or PR.
- Blocks: Automated enforcement of the very conventions the template exists to guarantee. The `boundaries`/lint/`tsc` checks that make the codebase auditable run only locally/manually.
- Status: Not present; likely deferred (a Phase 11 Husky/pre-commit setup is referenced in `scripts/seed.ts:29-30`). Adding a minimal CI (`bun install`, `bun lint`, `tsc --noEmit`, `bun run check:foundations`) would materially protect the template's core promise.

**No deployment config:**
- Problem: No `Dockerfile`, no `vercel.json`, no CI deploy. `docker-compose.yml` exists only for a *local* Mongo replica set, not app deployment. `README.md` is still the unmodified `create-next-app` boilerplate (Vercel/Geist blurb) and describes none of the actual template.
- Blocks: Reproducible deployment; onboarding. The stale README is itself a documentation-drift concern — it tells a new user nothing true about this project.
- Status: Deployment intentionally left to the consumer, but the boilerplate README should be replaced with real getting-started docs (env vars, `docker compose up`, `bun run seed`, `instrumentation.ts` requirement).

---

## Test Coverage Gaps

**No automated test framework or unit/integration/E2E tests (HIGH visibility, intentional v1 scope):**
- What's not tested: Everything, by conventional definition. There is no `jest`/`vitest`/`@testing-library`/`playwright`/`cypress` dependency and zero `*.test.*` / `*.spec.*` files. `AGENTS.md`/`CLAUDE.md` state test tooling is deliberately out of scope for v1.
- Files: entire `src/` tree; the only executable verification is `scripts/check-foundations.ts` (services/db/adapter foundations) invoked via `bun run check:foundations`.
- Risk: The forms engine (`src/modules/forms/` — a genuinely complex reactive-forms + Zod state machine with async validation, nesting, debounce, cancellation) and the ~40 UI primitives are entirely unguarded against regression except by the showcase routes (`/showcase`, `/showcase/form`) exercised manually. A refactor to `materialize.ts`, `zod-adapter.ts`, or the sync/async split logic could break silently.
- Priority: **High-value, but a deliberate v1 boundary.** If/when the template graduates from scaffold to actively-extended base, the forms engine and services layer are the first things that warrant a real test runner. Until then, `check:foundations` + the showcase pages are the safety net — treat them as mandatory pre-commit gates.

**Untested runtime-environment failure paths:**
- What's not tested: Mock adapter behavior on read-only FS; missing-env boot behavior; "no real driver registered in prod" degradation.
- Files: `src/modules/email/server/adapters/mock.ts`, `src/modules/upload/server/adapters/mock.ts`, `src/constants/environments.ts`
- Risk: These only fail in a real serverless deploy, which nothing simulates.
- Priority: Low for the template; high awareness required for consumers before their first deploy.

---

*Concerns audit: 2026-07-21*
