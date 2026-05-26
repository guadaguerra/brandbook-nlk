---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 09
subsystem: intl
tags: [intl, server-action, setLocale, cookies, revalidatePath, safe-wrapper, validator, zod, infra]

# Dependency graph
requires:
  - phase: 03-internationalization-cookie-based-no-url-routing/01
    provides: src/modules/intl/ module scaffolding + LOCALE_COOKIE/LOCALE_COOKIE_MAX_AGE constants
  - phase: 03-internationalization-cookie-based-no-url-routing/02
    provides: SUPPORTED_LOCALES tuple, SupportedLocale type
  - phase: 03-internationalization-cookie-based-no-url-routing/06
    provides: DBUser.locale field + Mongoose schema enum (consumed by opportunistic sync)
  - phase: 03-internationalization-cookie-based-no-url-routing/07
    provides: authorization() mock contract from session/server/queries (Phase 8 wires real auth)
  - phase: 01-foundation
    provides: safe() wrapper + validate() + Logger + Exception scaffold
  - phase: 02-database-mongoose
    provides: db.Users Mongoose Model with findOneAndUpdate API
provides:
  - "setLocale safe-wrapped server action ({ locale } → cookie + opportunistic DB sync + revalidatePath)"
  - "SetLocaleBody zod validator (z.enum over SUPPORTED_LOCALES) + same-name z.input type"
  - "Public re-export of setLocale + SetLocaleBody type from @/modules/intl barrel"
affects:
  - 03-10-provider-mount-and-augmentation (NextIntlClientProvider re-renders via revalidatePath layout invalidation triggered by setLocale)
  - 03-12-locale-switcher (LocaleSwitcher invokes setLocale on user change)
  - 08-auth-real (Phase 8 will activate the opportunistic user.locale sync branch — currently dormant since authorization() mock returns null)

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Auth-gate INVERSION: setLocale validates first, then writes cookie, then OPPORTUNISTICALLY checks authorization() to sync user.locale. Anonymous users are first-class — there is no `if (!auth) throw` gate. Inverse of the canonical signIn/protected-action skeleton."
    - "revalidatePath('/', 'layout') as the LAST step of a state-mutating server action (D-45). Invalidates the root layout so that the next render of <NextIntlClientProvider> picks up the new catalog without client-side router.refresh() — server-side invalidation is authoritative."
    - "Cookie shape for UI preference (httpOnly:false intentional): the locale is a UI no-secret, not an auth token. Documented in CONTEXT D-30 + RESEARCH Pitfall 6. Trade-off accepted: client JS can read it (irrelevant — public preference) in exchange for not coupling to a future auth-cookie semantic."
    - "No explicit `secure` flag on cookie write: Next 16 auto-infers from request protocol (RESEARCH Pitfall 7). Avoids the `secure: NODE_ENV === 'production'` boilerplate present in older Next versions."
    - "Validator + type same-name (`z.input<typeof Schema>`): mirror of session/server/validator.ts:16-20 — keeps consumer ergonomic (`SetLocaleBody` works as both schema and type at call sites)."

key-files:
  created:
    - "src/modules/intl/server/validator.ts — SetLocaleBody schema (z.object with z.enum(SUPPORTED_LOCALES)) + same-name z.input type"
    - "src/modules/intl/server/actions.ts — setLocale safe-wrapped action implementing D-30 4-step flow + D-45 revalidate"
  modified:
    - "src/modules/intl/index.ts — re-exports setLocale + SetLocaleBody type (D-21 public surface)"

key-decisions:
  - "D-30 honored verbatim: 4-step flow validate → cookie.set → opportunistic authorization()+sync → revalidatePath. revalidatePath is the LAST step — invalidates layout AFTER state mutations are committed."
  - "D-45 honored: revalidatePath('/', 'layout') (second arg `layout`). Without it the root <html lang> + NextIntlClientProvider stays stale; with only `page` the layout-mounted provider would not re-render."
  - "D-49 honored: validator error message is `errors.locale_invalid` under the `errors.*` namespace, NOT `intl.locale.invalid`. No `intl.*` namespace created."
  - "D-30 cookie shape: `httpOnly: false`, `sameSite: 'lax'`, `path: '/'`, `maxAge: LOCALE_COOKIE_MAX_AGE` (1 year in seconds, from src/constants). NO explicit `secure` — Next auto-detects per RESEARCH Pitfall 7."
  - "Auth-gate INVERSION (D-30 step 3 invariant): setLocale runs for anonymous users too. The `await authorization()` call sits AFTER cookie write and DOES NOT throw on `null`/`error` — the sync block is gated by `if (!authError && auth)`. Phase 3 mock returns `[null, null]` so the branch never enters; Phase 8 will activate it."
  - "Type-correctness deviation (Rule 1 - Bug): the plan's literal `auth.user.uid` does not type-check against the current AuthPayload mock (`{ type: 'auth'; userId: string }` — `Auth` has `user.uid` but `authorization()` returns `AuthPayload`, not `Auth`). Used `auth.userId` which is the correct current shape and maps directly to `DBUser.uid` in the Mongoose query."
  - "Zod 4 enum API: `z.enum(SUPPORTED_LOCALES, { message: 'errors.locale_invalid' })` — object form with `message` key. The legacy `z.enum(values, 'errorMessage')` string-positional form is gone in zod 4 (verified against `node_modules/zod/v4/classic/schemas.d.ts:567`). `SUPPORTED_LOCALES` is `readonly ['en','es']`; zod 4 accepts the readonly tuple directly (no spread needed)."
  - "Barrel update beyond PLAN.md `files_modified`: re-exported `setLocale` + `SetLocaleBody` from `@/modules/intl/index.ts` per CONTEXT D-21 (`consumers escriban import { setLocale, ... } from \"@/modules/intl\"`). User prompt explicitly requested this update; aligns with D-21 even though the PLAN.md frontmatter only lists the two server/ files."

requirements-completed: [I18N-02, I18N-05]

# Metrics
duration: ~14min
completed: 2026-05-26
---

# Phase 03 Plan 09: set-locale-action Summary

**Implemented `setLocale` server action and its `SetLocaleBody` validator in `src/modules/intl/server/`, following the D-30 four-step contract (validate → cookie write → opportunistic user.locale sync → `revalidatePath('/', 'layout')`) with auth-gate INVERSION so anonymous users can switch locale, and the safe + validate + Logger + Exception scaffold preserved verbatim from the session/actions.ts analog.**

## Performance

- **Duration:** ~14 minutes
- **Started:** 2026-05-26T03:53:34Z
- **Completed:** 2026-05-26T04:08:03Z
- **Tasks:** 3 (2 file-edit + 1 verification-only smoke)
- **Files modified:** 3 (2 created, 1 barrel updated)

## Accomplishments

- `src/modules/intl/server/validator.ts` exports `SetLocaleBody` schema + same-name `z.input` type, using zod 4 `z.enum(SUPPORTED_LOCALES, { message: 'errors.locale_invalid' })` shape.
- `src/modules/intl/server/actions.ts` exports `setLocale` wrapped in `safe()` with the verbatim 4-step D-30+D-45 flow:
  1. `validate(SetLocaleBody, body)` — rejects unsupported locales with `INVALID_REQUEST_BODY` + `details.fields.locale = "errors.locale_invalid"`.
  2. `(await cookies()).set(LOCALE_COOKIE, data.locale, { maxAge: LOCALE_COOKIE_MAX_AGE, httpOnly: false, sameSite: "lax", path: "/" })`.
  3. `await authorization()` (opportunistic — Phase 3 mock returns null so branch never enters; Phase 8 will activate `db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale })`).
  4. `revalidatePath("/", "layout")` AFTER the cookie + sync are committed.
- Auth-gate INVERSION confirmed: there is NO `if (!auth) throw` before validate. The locale switcher works for anonymous users. The opportunistic sync only fires when `!authError && auth` (gracefully skips otherwise).
- D-49 namespace decision honored: validator message is `"errors.locale_invalid"` — zero `intl.*` keys in the file. `grep -c '"intl\.' src/modules/intl/server/validator.ts` returns 0.
- Logger declared at module top: `const logger = new Logger("intl/actions")` per Phase 1 D-3 + CONTEXT D-24. Used in the catch fallback path (no unused-var warning).
- Barrel `src/modules/intl/index.ts` re-exports `setLocale` (value) and `SetLocaleBody` (type) so consumers can `import { setLocale, SetLocaleBody } from "@/modules/intl"` per D-21.
- `npx tsc --noEmit` exits 0 — strict mode passes including `await cookies()` returning `ReadonlyRequestCookies`'s mutable form (within server action context) and the `findOneAndUpdate({ uid: auth.userId }, { locale })` shape against `Model<DBUser>`.
- `bun lint` exits 0 — eslint-plugin-boundaries permits cross-infra import (`intl/server/actions.ts → @/modules/session/server/queries` and → `@/modules/database`) because all three are tagged `infra` in `eslint.config.mjs:19-25`.
- `bun run build` exits 0 — production graph clean; setLocale participates as a server action.
- Task 3 bun smoke verifies module evaluation (`typeof setLocale === 'function'`), schema methods (`SetLocaleBody.parse/.safeParse`), and rejection of unsupported locales (`safeParse({ locale: 'zz' }).success === false`) plus acceptance of supported ones (`'en'`, `'es'`).

## Task Commits

Each task was committed atomically:

1. **Task 1: Create SetLocaleBody validator** — `a0733d9` (`feat(03-09): add SetLocaleBody validator for intl setLocale action`).
2. **Task 2: Create setLocale action** — `feaee2b` (`feat(03-09): add setLocale server action (D-30 + D-45)`).
3. **Barrel update (companion to Task 2, requested by user + D-21)** — `2e8e0c5` (`feat(03-09): re-export setLocale + SetLocaleBody from intl barrel (D-21)`).

Task 3 was verification-only — no separate commit.

## Function Signatures (for downstream plans)

```ts
// Validator
export const SetLocaleBody: z.ZodObject<{ locale: z.ZodEnum<...> }>;
export type SetLocaleBody = { locale: "en" | "es" };  // z.input shape

// Action
export const setLocale: (body: SetLocaleBody) => Promise<SafeResult<{ locale: "en" | "es" }>>;
```

Downstream consumers:
- **Plan 03-12** (`<LocaleSwitcher />`): client calls `await setLocale({ locale: chosen })`. Tuple shape: `[error, data]`. On error → toast/log; on success → revalidatePath has already fired server-side, no `router.refresh()` needed (D-45).
- **Phase 8** (auth real): when `authorization()` returns a real `AuthPayload`, the opportunistic sync branch will execute `db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale })`. No setLocale changes needed — only the mock body of `authorization()` swaps.

## Cookie Configuration Rationale

| Option       | Value                     | Why                                                                                                                          |
| ------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `maxAge`     | `LOCALE_COOKIE_MAX_AGE`   | 1 year in seconds (60*60*24*365), from `src/constants/index.ts`. Persistent UI preference; survives sessions (D-02).         |
| `httpOnly`   | `false`                   | **Intentional** (D-30 + RESEARCH Pitfall 6). Locale is UI preference, NOT a secret/credential. Client JS can read for diagnostic; no escalation surface. Threat T-03-09-02 documents `accept` disposition. |
| `sameSite`   | `"lax"`                   | Not an auth token — `strict` is overkill (would block top-level GETs). `lax` matches the SaaS norm for UI preferences.        |
| `path`       | `"/"`                     | App-wide locale; not scoped to a route segment.                                                                              |
| `secure`     | (omitted)                 | Next 16 auto-infers from request protocol (RESEARCH Pitfall 7). Avoids `NODE_ENV === 'production'` branching boilerplate.    |

## Auth-Gate INVERSION Rationale

The canonical scaffold (e.g. `session/server/actions.ts` for `signIn`/`signUp`) has NO auth gate (those actions ARE the auth). The canonical protected-action skeleton (AGENTS.md "Patrones obligatorios") puts `authorization()` BEFORE `validate()` and throws on `!auth`. `setLocale` inverts this:

1. **No upfront gate.** Anonymous users can switch locale (it's a public preference). Removing the gate is a deliberate D-30 invariant.
2. **`authorization()` runs AFTER cookie write.** The cookie is the authoritative public-side state; the DB sync is bonus enrichment for authenticated users.
3. **No throw on auth failure or missing session.** The sync block is `if (!authError && auth)` — graceful skip. Threat T-03-09-04 (CSRF) is mitigated by Next 16's built-in server action Origin/Host check; an attacker can at worst change THEIR OWN locale.

## Threat Model Confirmation

All 6 threats from PLAN.md `<threat_model>` accounted for:

| Threat ID | Disposition | Status                                                                                                                                            |
| --------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-03-09-01 | mitigate    | `SetLocaleBody` rejects unsupported locales before any cookie/DB mutation. `safeParse({ locale: 'zz' }).success === false` verified in Task 3.   |
| T-03-09-02 | accept      | `httpOnly: false` intentional (UI no-secret). Documented in CONTEXT D-30 + this SUMMARY's Cookie Configuration table.                            |
| T-03-09-03 | mitigate    | `getRequestLocale` (plan 03-07) re-validates cookie value against `SUPPORTED_LOCALES` server-side; client-injected arbitrary values are ignored. |
| T-03-09-04 | accept      | Next 16 server action Origin/Host CSRF protection (built-in). Attacker can only change their own locale.                                          |
| T-03-09-05 | accept      | DB sync only on session present; Phase 8 will add rate limit on auth surface.                                                                     |
| T-03-09-06 | accept      | `revalidatePath` is per-user (Next cache isolation); cannot purge other users' caches.                                                            |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Type-correctness fix: `auth.user.uid` → `auth.userId`**
- **Found during:** Task 2 (writing the action body)
- **Issue:** The PLAN.md literal shape (RESEARCH § Pattern 6) reads `await db.Users.findOneAndUpdate({ uid: auth.user.uid }, ...)`. This does NOT type-check against the current codebase. `authorization()` is typed `() => Promise<SafeResult<AuthPayload | null>>` where `AuthPayload = { type: "auth"; userId: string }` (src/modules/session/types/auth.ts:9-12). There is no `.user.uid` accessor on `AuthPayload`.
- **Fix:** Used `auth.userId` which is the actual current field. It maps semantically to `DBUser.uid` (the nanoid) — the Mongoose query `findOneAndUpdate({ uid: auth.userId }, { locale })` works against the current Phase 2 schema.
- **Files modified:** `src/modules/intl/server/actions.ts`
- **Commit:** `feaee2b`
- **Phase 8 carry-forward:** when real auth lands and `AuthPayload` grows to include the full `User` (or migrates to the `Auth` shape that has `user.uid`), this line may need to swap to `auth.user.uid`. Currently inert because Phase 3 mock returns `null` — never enters the branch.

**2. [Rule 2 - Missing critical functionality] Barrel re-export of `setLocale` + `SetLocaleBody`**
- **Found during:** Task 2 completion (cross-check against CONTEXT D-21)
- **Issue:** PLAN.md `files_modified` lists only the two new server/ files; the barrel `src/modules/intl/index.ts` is NOT in the list. But CONTEXT D-21 mandates `import { setLocale, ... } from "@/modules/intl"` for consumers, and the user prompt explicitly requested the barrel update.
- **Fix:** Appended `export { setLocale } from "./server/actions";` and `export type { SetLocaleBody } from "./server/validator";` to the barrel. Aligns with D-21 + the user's prompt + the established pattern (the barrel already re-exports queries).
- **Files modified:** `src/modules/intl/index.ts`
- **Commit:** `2e8e0c5`

## Self-Check: PASSED

- `src/modules/intl/server/validator.ts` exists (Task 1).
- `src/modules/intl/server/actions.ts` exists (Task 2).
- `src/modules/intl/index.ts` re-exports `setLocale` + `SetLocaleBody` (barrel update).
- All 3 commits (`a0733d9`, `feaee2b`, `2e8e0c5`) are on the branch.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0 (no errors; only pre-existing `boundaries/element-types` deprecation warnings).
- `bun run build` exits 0.
- Task 3 bun smoke prints `OK` (validates schema methods + rejects unsupported + accepts supported locales).
- `revalidatePath("/", "layout")` is verifiably the LAST step before `return` (D-45): visual inspection of actions.ts:38-40 confirms cookie → auth-sync → revalidate ordering.
