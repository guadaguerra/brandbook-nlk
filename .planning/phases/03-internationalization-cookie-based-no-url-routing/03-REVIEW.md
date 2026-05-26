---
phase: 03-internationalization-cookie-based-no-url-routing
reviewed: 2026-05-25T00:00:00Z
depth: deep
files_reviewed: 22
files_reviewed_list:
  - src/services/validate.ts
  - src/constants/index.ts
  - src/modules/intl/index.ts
  - src/modules/intl/server/actions.ts
  - src/modules/intl/server/queries.ts
  - src/modules/intl/server/validator.ts
  - src/modules/intl/client/locale-switcher.tsx
  - src/modules/intl/constants/locales.ts
  - src/modules/intl/helpers/accept-language.ts
  - src/modules/intl/helpers/format-number.ts
  - src/modules/intl/helpers/format-date.ts
  - src/modules/intl/helpers/format-list.ts
  - src/modules/intl/helpers/index.ts
  - src/modules/intl/types/locale.ts
  - src/modules/intl/interfaces/index.ts
  - src/modules/database/users/types.ts
  - src/modules/database/users/model.ts
  - src/types/intl.d.ts
  - src/app/layout.tsx
  - src/i18n/request.ts
  - next.config.ts
  - messages/en.json
  - messages/es.json
  - AGENTS.md
  - scripts/check-foundations.ts
  - eslint.config.mjs
  - package.json
findings:
  critical: 2
  warning: 7
  info: 6
  total: 15
  blocker: 2
status: blockers_fixed
fixed:
  - CR-01  # relativeFromNow + soft-fail siblings — Invalid Date now returns ""
  - CR-02  # setLocale — await connect() before db.Users.findOneAndUpdate
  - WR-01  # boundaries gap — src/i18n/** added as 'app' element
  - WR-04  # cookie secure flag — NODE_ENV === "production"
  - WR-05  # cookie case-sensitive match — normalized to lowercase
  - WR-07  # UNITS/DIVISORS hoisted to module scope (bundled with CR-01)
fixed_at: 2026-05-26T14:15:00Z
fix_commits:
  - 33f5205  # CR-01 + WR-07 — Invalid Date guards + module-scope constants
  - f6e3e08  # CR-02 + WR-04 — await connect + cookie secure flag
  - c5e623b  # WR-01 + WR-05 — boundaries gap + cookie lowercase
  - 08bf852  # smoke check regression assertions for CR-01
warnings_deferred:
  - WR-02  # LocaleSwitcher discards setLocale tuple — defer to Phase 9 UI wrap
  - WR-03  # barrel exports getUserLocale/getRequestLocale leak tuple shape — defer (low impact)
  - WR-06  # LocaleSwitcher renders raw locale codes — Phase 9 dashboard topbar wraps with UI primitives
---

# Phase 3: Internationalization (cookie-based) — Code Review Report

**Reviewed:** 2026-05-25
**Depth:** deep
**Files Reviewed:** 22
**Status:** issues_found

## Summary

Phase 3 lands the next-intl 4 cookie-mode integration cleanly: the four-step
locale resolution chain works end-to-end against the mock auth, the
`validate.ts` shape refactor (`params` → `fields`) is internally consistent,
the messages catalogs are deep-equal on keys, and the Mongoose schema's
`enum: SUPPORTED_LOCALES` couples DBUser to the SoT. The smoke-check script
adds 22 Phase 3 assertions and they all pass (`bun run check:foundations` →
green; `bun lint` → green; `bun x tsc --noEmit` → green).

But two defects cross the BLOCKING threshold:

1. **`relativeFromNow` crashes on Invalid Date** — `new Date("not-a-date")
   .getTime()` returns NaN, `UNITS.find(([t]) => NaN < t)` returns
   `undefined`, and the non-null assertion `find(...)!` destructures
   undefined → `TypeError`. Server actions that pipe arbitrary date strings
   (e.g. a malformed `createdAt` from a third-party source, or a future
   API-handler path) into this helper throw 500-then-masked errors. The
   peer helpers (`formatDate`, `formatTime`, `formatDateTime`) inherit a
   softer version of the bug: they pass Invalid Date into
   `Intl.DateTimeFormat.format`, which throws `RangeError: Invalid time
   value` — same failure mode, less catastrophic-looking but still a
   server-side crash on attacker-supplied input.
2. **`setLocale` mutates the DB without calling `connect()`** — the action
   calls `db.Users.findOneAndUpdate` when an auth session exists, but
   never `await connect()` first. Phase 2 (`session/actions.ts:17, 38`)
   established the invariant: every action that hits `db.*` calls
   `connect()` first because `connect.ts:52` sets `bufferCommands: false`.
   The bug is dormant in Phase 3 (mock `authorization()` always returns
   `null`, so the `findOneAndUpdate` branch never fires), but Phase 8
   (auth real) will populate that branch and the very first authenticated
   locale change will throw `MongooseError: Operation users.findOneAndUpdate
   buffering timed out` (or similar), gets wrapped, masked as 500, and the
   user sees `errors.internal` instead of "preference saved". This is a
   latent regression the moment Phase 8 ships; it must be fixed in Phase 3
   while the pattern is visible.

A separate cluster of WARNING-class issues:

- `src/i18n/` is **not categorized** in `eslint-plugin-boundaries` settings.
  `src/i18n/request.ts` imports from `@/modules/intl/server/queries` and
  `@/modules/intl/constants/locales`, but because the directory matches no
  `boundaries/elements` pattern, the dependency rule is silently bypassed.
  Future imports from `src/i18n/` into domain modules will not lint-fail.
- `getRequestLocale` ignores its own `Logger` for the unsupported-cookie
  case beyond `warn`, but more importantly: when the cookie value matches
  no `SUPPORTED_LOCALE`, the action falls through to Accept-Language —
  but never offers a fix path. The CONTEXT D-08 explicitly says "no
  auto-borra" (don't auto-delete), which is a defensible choice, but every
  request from a user with a stale cookie pays the log cost forever. A
  follow-up Phase 9 `/settings/language` change must eventually clear or
  overwrite the cookie.
- The `LocaleSwitcher` client component invokes `await setLocale(...)`
  inside `startTransition` and **discards the tuple result**. If
  `setLocale` returns `[error, null]` (e.g., user tampers with select via
  DevTools to submit `"fr"`), the failure is silent. The `<select>`
  snaps back to the old value (because `useLocale()` didn't change) but
  the user gets no feedback.
- `getUserLocale` and `getRequestLocale` are exported from the module
  barrel (`src/modules/intl/index.ts`). Both are `safe()`-wrapped, so
  their public signature is `Promise<[ExceptionPrimitive | null,
  SupportedLocale | null]>` — a tuple. The CONTEXT D-05 specifies
  `getLocale` is THE external surface; the lower helpers are
  implementation detail. Exporting them through the barrel invites
  consumers to use the tuple shape directly, which couples them to the
  `safe()` envelope unnecessarily.
- The `interfaces/` placeholder per-module is fine, but
  `src/modules/intl/interfaces/index.ts` ships `export {};` and is never
  imported by anyone. Either remove or document the placeholder contract.
- Cookie write in `setLocale` does NOT set `secure`. Next.js's
  `cookies().set` does NOT auto-add `Secure` based on `NODE_ENV`. In
  production over HTTPS, the cookie is still written without `Secure`.
  Non-critical (locale is not a secret) but inconsistent with the
  "production-default-secure" expectation the CONTEXT Discretion section
  set.
- `matchAcceptLanguage` handles malformed inputs gracefully (NaN q, out-of-
  range q, empty tags, wildcard) — verified by inspection. But the smoke
  test covers only happy paths; pathological inputs (`";q=0.9"`,
  `"es;q=2.0,en;q=-1"`, `"\\x00es"`) aren't asserted. Not a bug, but the
  template's value prop is "audit by inspection" and the regression suite
  should mirror that ambition.

The `IntlMessages` augmentation in `src/types/intl.d.ts` works as
documented: keys present in `en.json` are autocompleted in
`useTranslations()` and missing keys produce compile errors. The
"type-safety theater" concern from the prompt is mostly unfounded BUT —
critically — `es.json` is NOT type-checked against the shape. If `es.json`
is missing a key (or has an extra key, or has a wrong-type value where en
had an object), TypeScript stays silent and next-intl only logs a runtime
warning. The smoke test catches missing keys via deep equality (line 222-
229), which compensates, but only when run. CI doesn't run it.

The `<NextIntlClientProvider messages={messages}>` payload size for 21
leaf keys is ~1 KB serialized — well within SSR-to-client serialization
limits. Unicode (`á`, `é`) is preserved correctly through `JSON.parse` /
`JSON.stringify` cycles (encoding verified as UTF-8 JSON).

The `LocaleSwitcher` component is correctly wired with `useTransition`
(disable-while-pending) but is not yet mounted (mount deferred to Phase 9
per D-33). No issue with the standalone delivery.

The `validate.ts` shape refactor is correct: `details.fields:
Record<string, string>` with dot-path keys (`"items.0.name"`), first-wins
semantics (line 25: `if (!(key in fields))`), and the smoke test
confirms `params` is no longer emitted. Zod's `issue.path` is typed as
`(PropertyKey | _)[]` — `path.map(String).join(".")` handles `string |
number` cleanly and degrades on `symbol` to `"Symbol(...)"` which would
produce a weird-but-not-broken field key. Acceptable.

The `messages/en.json` placeholder→real overwrite from plan 03-10→03-11
is not a real concern: Next/Turbopack reads JSON at build time (or
dynamic-import time per request), so the final `en.json` content is what
ships. No cache pollution.

The cross-infra import `database/users/model.ts → @/modules/intl/constants/locales`
is correctly permitted by `eslint.config.mjs` (`intl` is added to the
`infra` patterns at line 18). The first-match-wins ordering is respected:
`intl/**` is listed before the domain catch-all.

The AGENTS.md i18n section (lines 185-223) is complete and covers the
D-39 list: resolution order, cookie spec, conventions, patterns, anti-
patterns, Turbopack caveat (D-51), type-safety augmentation. No gap vs
CONTEXT.

## Blockers

### CR-01: `relativeFromNow` throws TypeError on Invalid Date input — non-null assertion on `Array.find()` result; format-{date,time,dateTime} throw RangeError on the same input

**File:** `src/modules/intl/helpers/format-date.ts:27-54` (`relativeFromNow`); `src/modules/intl/helpers/format-date.ts:4-19` (`formatDate`, `formatTime`, `formatDateTime`)

**Issue:**
```ts
export function relativeFromNow(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
    const target = typeof date === "string" ? new Date(date) : date;
    const diffMs = target.getTime() - Date.now();
    const absSec = Math.abs(diffMs) / 1000;

    const UNITS: Array<[number, Intl.RelativeTimeFormatUnitSingular]> = [
        [60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"],
        [2592000, "week"], [31536000, "month"], [Number.POSITIVE_INFINITY, "year"],
    ];
    // ...
    const [, unit] = UNITS.find(([threshold]) => absSec < threshold)!;
    //                                                                  ^ non-null assertion
```

Call site reproduction:
```ts
relativeFromNow("not-a-date", "en");
// → new Date("not-a-date") = Invalid Date
// → target.getTime() = NaN
// → diffMs = NaN - Date.now() = NaN
// → absSec = NaN
// → UNITS.find(([t]) => NaN < t) → NaN < anything is FALSE → returns undefined
// → const [, unit] = undefined! → TypeError: Cannot destructure property '1' of 'undefined' as it is undefined.
```

Verified with `node -e "console.log([[60,'a'],[Infinity,'b']].find(([t]) => NaN < t))"` → `undefined`.

Same input class crashes peer helpers `formatDate` / `formatTime` /
`formatDateTime` via `Intl.DateTimeFormat.format(InvalidDate)` →
`RangeError: Invalid time value`. The crash is one level deeper but the
caller-visible result is the same: server action throws, `safe()` catches,
`Exception.from` wraps as 500, masking layer hides the real cause, client
sees `errors.internal`.

Threat model:
- **Internal callers** (server components passing model `Date`) won't
  hit this because Mongoose schema enforces `Date` type. Low-risk.
- **String inputs from form submissions / query params** WILL hit it
  if a malformed ISO string reaches a server component or action. Phase
  3 doesn't have such a path yet, but the helper is part of the public
  surface (barrel-exported) and Phase 7+ will consume it.
- **Third-party API integrations** (Phase 5 adapters) routinely return
  date strings of inconsistent format. The first such consumer who
  forwards a payload field directly into `relativeFromNow` ships a 500.

**Fix:** Validate `getTime()` result before using it. Return a stable
fallback (e.g., empty string or the original input untransformed) so the
helper never throws on user-controlled input:

```ts
export function relativeFromNow(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
    const target = typeof date === "string" ? new Date(date) : date;
    const ms = target.getTime();
    if (!Number.isFinite(ms)) {
        // Invalid Date — return empty string (callers can branch on emptiness)
        // OR throw a typed Exception. Decision: empty string for parity with
        // formatList(["nothing"]) style — pure helpers don't throw.
        return "";
    }
    const diffMs = ms - Date.now();
    const absSec = Math.abs(diffMs) / 1000;
    // ... rest unchanged
}
```

Apply the same guard to `formatDate`, `formatTime`, `formatDateTime`:

```ts
export function formatDate(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
    const date = typeof value === "string" ? new Date(value) : value;
    if (!Number.isFinite(date.getTime())) return "";
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
}
```

Add a regression assertion to `scripts/check-foundations.ts`:
```ts
// Phase 3 regression — date helpers degrade gracefully on Invalid Date.
assert(formatDate("not-a-date", "en") === "", "Phase 3 — formatDate('not-a-date') returns empty string, not RangeError");
assert(relativeFromNow("not-a-date", "en") === "", "Phase 3 — relativeFromNow('not-a-date') returns empty string, not TypeError");
```

Alternative (slightly nicer if the template wants typed failure): throw
a typed `Exception("BAD_REQUEST", 400, { message: "intl.invalid_date" })`
and add `intl.invalid_date` to both catalogs. This makes the failure
visible to callers and translatable. The trade-off is that the helpers
are no longer "pure formatters" — they now have a failure mode.
Recommendation: **empty string** for v1; revisit if a real consumer
needs the typed failure.

---

### CR-02: `setLocale` writes to `db.Users` without calling `await connect()` — silently broken the moment Phase 8 populates the auth branch

**File:** `src/modules/intl/server/actions.ts:32-35`

**Issue:**
```ts
const [authError, auth] = await authorization();
if (!authError && auth) {
    await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
}
```

`db.Users` is the Mongoose `Model<DBUser>` exported from
`src/modules/database/index.ts`. Per the Phase 2 invariant established in
`src/modules/database/connect.ts:38-41`:

> "Llamar como `await connect()` al principio de cada server action/query
> que toque el `db` registry."

And in `connect.ts:52`:

> "`bufferCommands: false`"

With `bufferCommands: false`, Mongoose does NOT queue operations while
disconnected — they fail immediately. The session module follows this
correctly:

```ts
// src/modules/session/server/actions.ts:17 (signIn)
await connect();
// src/modules/session/server/actions.ts:38 (signUp)
await connect();
```

`setLocale` skips it.

**Phase 3 impact:** Zero. The mock `authorization()` returns `null` for
every call, so the `if (!authError && auth)` branch is dead. The bug
never executes.

**Phase 8 impact:** The first authenticated user who clicks the locale
switcher triggers:
1. `authorization()` returns `{type: "auth", userId: "..."}`.
2. `db.Users.findOneAndUpdate(...)` dispatches to Mongoose.
3. Mongoose has no active connection (`bufferCommands: false`).
4. Throws `MongooseError: Operation users.findOneAndUpdate buffering timed out`
   (or `MongooseError: Model.findOneAndUpdate() requires a connection`,
   depending on internal state).
5. `safe()` catches via `Exception.from(error)`. The native `Error`
   branch wraps as `INTERNAL_SERVER_ERROR` / 500.
6. `isSensitive` returns `true` (status >= 500). Masking fires.
7. Client receives `{ code: "INTERNAL_SERVER_ERROR", details: { message:
   "errors.internal" } }`.
8. Cookie was already set on line 22-27 (BEFORE the DB call), so the
   browser holds the new locale and `revalidatePath` fires on line 37
   (BEFORE the throw exits via `safe`'s catch). The page reloads with
   the new locale, but the toast shows "errors.internal". UI/state is
   inconsistent.

(Actually re-reading: the throw inside the try doesn't reach
`revalidatePath` — line 37 is after the `if` block. So
`findOneAndUpdate` throws → catch block fires → re-throws → no
`revalidatePath`. Cookie is set in browser; layout cache stale; client
receives the masked error. UX is "language changed but error shown",
worse than I described above.)

**Fix:** Add `await connect()` immediately after the validation:

```ts
export const setLocale = safe(async (body: SetLocaleBody) => {
    try {
        const [error, data] = await validate(SetLocaleBody, body);
        if (error) throw error;

        const cookieStore = await cookies();
        cookieStore.set(LOCALE_COOKIE, data.locale, {
            maxAge: LOCALE_COOKIE_MAX_AGE,
            httpOnly: false,
            sameSite: "lax",
            path: "/",
        });

        const [authError, auth] = await authorization();
        if (!authError && auth) {
            await connect();  // <-- ADD THIS
            await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
        }

        revalidatePath("/", "layout");

        return { locale: data.locale };
    } catch (error) {
        // ...
    }
});
```

Add the import:
```ts
import { connect } from "@/modules/database/connect";
```

Add a regression assertion in Phase 8 (Phase 3 has nothing to assert
because the mock `authorization()` short-circuits). For now, a
defensive grep in `check-foundations.ts` would suffice:
```ts
// Phase 3 — setLocale follows the connect-before-db invariant.
const setLocaleSrc = (await import("fs")).readFileSync(
    "./src/modules/intl/server/actions.ts", "utf8"
);
assert(
    /findOneAndUpdate[\s\S]*\.\.\.connect/.test(setLocaleSrc) ||
    /connect\(\)[\s\S]*findOneAndUpdate/.test(setLocaleSrc),
    "Phase 3 — setLocale calls connect() before findOneAndUpdate (Phase 8 prep)"
);
```

(Slightly ugly because it's grep-based, but the alternative is mocking
Mongoose, which is heavier than the smoke check's scope.)

## Warnings

### WR-01: `src/i18n/` is not categorized in `eslint-plugin-boundaries` — dependency rules silently bypass any file under `src/i18n/`

**File:** `eslint.config.mjs:13-30` (settings); `src/i18n/request.ts` (the bypassed file)

**Issue:**
`eslint.config.mjs` defines `boundaries/elements` patterns for:
- `src/modules/database/**` → `infra`
- `src/modules/session/**` → `infra`
- `src/modules/intl/**` → `infra`
- ... (other modules)
- `src/services/**` → `services`
- `src/constants/**` → `constants`
- `src/types/**` → `types`
- `src/app/**` → `app`
- `src/proxy.ts` → `app`

`src/i18n/request.ts` matches NONE of these. The
`eslint-plugin-boundaries` plugin documents that files matching no
element type produce a warning by default, but the lint run on this repo
is clean (`bun lint` → 0 errors, only the v5→v6 deprecation warnings).
That means either:
- The plugin's "no element type" warning is suppressed by some config
  default, or
- The file IS being checked but the matching catch-all `default:
  "disallow"` rule doesn't apply because the source has no element
  type to evaluate.

Either way, `src/i18n/request.ts` imports from `@/modules/intl/server/queries`
and `@/modules/intl/constants/locales` — both INFRA. If this file were
classified as `app` (it's a Next.js convention file like `next.config.ts`),
the rule `{ from: "app", allow: ["app", "infra", ...] }` would permit
the imports. But because there's no classification, the rule simply
isn't evaluated.

Consequences:
- Future code in `src/i18n/` (e.g., a `formats.ts` extracted from
  `request.ts`) could import from a **domain** module without
  lint-failing. The boundary contract collapses silently.
- Audit-by-inspection suffers: a reviewer can't tell at a glance whether
  a file is governed by boundaries or not.

**Fix:** Add `src/i18n/**` (or specifically `src/i18n/request.ts`) to
the elements list. Since it's a Next.js convention file analogous to
`next.config.ts` / `proxy.ts`, classify as `app`:

```js
settings: {
    "boundaries/elements": [
        // ... existing entries ...
        // Next 16 file conventions (i18n/request.ts is invoked by createNextIntlPlugin).
        { type: "app", pattern: "src/proxy.ts" },
        { type: "app", pattern: "src/i18n/**" },  // <-- ADD
    ],
},
```

The `app → infra` rule already exists (`allow: ["app", "infra", ...]`),
so the current imports from `request.ts` to `@/modules/intl/*` continue
to lint clean.

---

### WR-02: `LocaleSwitcher` discards the `setLocale` tuple result — failures are silently swallowed

**File:** `src/modules/intl/client/locale-switcher.tsx:24-29`

**Issue:**
```tsx
function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as SupportedLocale;
    startTransition(async () => {
        await setLocale({ locale: next });  // <-- result discarded
    });
}
```

`setLocale` is `safe()`-wrapped, so it returns `Promise<[ExceptionPrimitive |
null, { locale: SupportedLocale } | null]>`. The component ignores the
tuple. Failure modes:

- User opens DevTools, edits the `<option value="fr">` directly, picks
  it. `event.target.value` is `"fr"`, `setLocale` throws
  `INVALID_REQUEST_BODY` (`errors.locale_invalid`), `safe()` returns
  `[errorEnvelope, null]`. Client sees nothing happen.
- Network error during the server action invocation. Same silent
  swallow.
- Future Phase 8: DB write fails (CR-02 above). Same silent swallow.

The `<select>` value is bound to `useLocale()`, so it snaps back to the
old value on the next re-render after `revalidatePath` completes —
giving the visual impression that the change reverted, with no
explanation.

The CONTEXT D-31 only specifies "useTransition desactiva el select
mientras setLocale está in-flight" — it doesn't mandate error display.
But the template's pattern (per AGENTS.md "Patrones obligatorios" >
"Server actions") is `[error, data]` tuple consumption. Ignoring the
error is a convention break.

**Fix:** Surface the error. Two paths:

(a) Minimal — emit a console warning (sufficient for v1 since toast
infrastructure lands in Phase 5):
```tsx
startTransition(async () => {
    const [error] = await setLocale({ locale: next });
    if (error) {
        // Phase 5 will route this through useToast(). For now, log so devs see it.
        console.warn("setLocale failed:", error);
    }
});
```

(b) Idiomatic — defer to a Phase 5 / Phase 7 toast hook once available.
Mark with TODO:
```tsx
startTransition(async () => {
    const [error] = await setLocale({ locale: next });
    if (error) {
        // TODO Phase 5: route through useToast() once available.
        console.warn("setLocale failed:", error);
    }
});
```

The template's "audit by inspection" core value is violated when a
canonical client-component pattern silently drops `error` from `[error,
data]`. Even a `console.warn` documents the intent.

---

### WR-03: `getUserLocale` and `getRequestLocale` are re-exported from the module barrel — leaks the `safe()` tuple shape as a public API

**File:** `src/modules/intl/index.ts:7`

**Issue:**
```ts
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
```

Per CONTEXT D-05: "`getLocale()` es el helper público que orquesta los 4
pasos. Server actions y server components lo invocan vía `import {
getLocale } from \"@/modules/intl/server/queries\"`."

The two helpers `getUserLocale` and `getRequestLocale` are
implementation details of `getLocale`. They're `safe()`-wrapped, so
their type signature is:

```ts
const getUserLocale: (...args: never[]) => Promise<SafeResult<SupportedLocale | null>>;
// = Promise<[ExceptionPrimitive | null, Serialized<SupportedLocale | null>]>
```

A consumer who does `import { getUserLocale } from "@/modules/intl"`
gets the tuple-returning version. They have to manually handle the
error envelope and the type system gives them no nudge toward the
intended orchestrator `getLocale`. This:
- Inflates the module's external surface unnecessarily.
- Risks consumers building parallel resolution chains that don't match
  the CONTEXT D-03 priority order (e.g., calling `getRequestLocale`
  first, skipping the user preference).
- Couples downstream code to the `safe()` envelope unnecessarily.

**Fix:** Remove the two helpers from the barrel. Keep `getLocale` as
the sole exported query:

```ts
// src/modules/intl/index.ts
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "./constants/locales";
export type { SupportedLocale } from "./types/locale";
export * from "./helpers";
export { getLocale } from "./server/queries";  // ONLY getLocale
export { setLocale } from "./server/actions";
export type { SetLocaleBody } from "./server/validator";
export { LocaleSwitcher } from "./client/locale-switcher";
```

If `src/i18n/request.ts` needs `getLocale` (it does, line 14), that
import path stays valid. The internal helpers remain accessible via
explicit deep imports for tests / smoke checks:

```ts
import { getUserLocale, getRequestLocale } from "@/modules/intl/server/queries";
```

The deep path is verbose enough that consumers will gravitate to
`getLocale`, which is the intent.

---

### WR-04: `setLocale` writes the cookie without `secure` — Next.js does NOT auto-add Secure based on NODE_ENV

**File:** `src/modules/intl/server/actions.ts:22-27`

**Issue:**
```ts
cookieStore.set(LOCALE_COOKIE, data.locale, {
    maxAge: LOCALE_COOKIE_MAX_AGE,
    httpOnly: false,
    sameSite: "lax",
    path: "/",
});
// secure is NOT set
```

CONTEXT Discretion section (line 397-398):

> "Cookie secure: depende del env — true en prod (HTTPS only), false en
> dev (localhost HTTP). Helper cookies().set lo respeta vía Next."

This is **incorrect**. Next.js's `cookies().set` does not auto-derive
`secure` from `NODE_ENV`. It writes the cookie attributes you pass,
verbatim. Verified against `node_modules/next/dist/server/web/spec-extension/adapters/request-cookies.js`
(set method does not consult NODE_ENV).

Risk profile:
- The locale cookie is NOT a secret. An attacker reading it (via a
  network MITM on HTTP) learns the user's display language. Low impact.
- BUT — production users routinely visit HTTPS, then sometimes HTTP (a
  link they clicked, an HTTP-only health-check endpoint, etc.). On
  the HTTP request, the browser sends the (non-Secure) cookie in
  plaintext. The attacker can also overwrite the cookie with a
  Set-Cookie response on the HTTP page. The locale flips.
- The bigger concern is **convention drift**: if a future developer
  patterns the next cookie off this one (e.g., a theme cookie, a feature-
  flag cookie), they'll inherit the missing `secure` attribute. Eventually
  a cookie that DOES carry sensitive data inherits the pattern.

**Fix:** Set `secure` based on NODE_ENV (true in production, false
elsewhere):

```ts
import { NODE_ENV } from "@/constants/environments";
// ...
cookieStore.set(LOCALE_COOKIE, data.locale, {
    maxAge: LOCALE_COOKIE_MAX_AGE,
    httpOnly: false,
    sameSite: "lax",
    path: "/",
    secure: NODE_ENV === "production",
});
```

This restores the "true in prod, false in dev" semantics the CONTEXT
intended.

---

### WR-05: `getRequestLocale` lower-cases the cookie value via `.includes()` on the literal supported list — case-sensitive match fails for `"EN"` / `"En"`

**File:** `src/modules/intl/server/queries.ts:28-31`

**Issue:**
```ts
if (cookieValue) {
    if ((SUPPORTED_LOCALES as readonly string[]).includes(cookieValue)) {
        return cookieValue as SupportedLocale;
    }
    // D-08: cookie con valor unsupported se ignora ...
    logger.warn("unsupported locale in cookie, falling back to Accept-Language", { cookieValue });
}
```

`SUPPORTED_LOCALES` is `["en", "es"] as const`. A cookie value of
`"EN"` or `"En"` (which a misbehaving browser extension or buggy
sister-app could write) fails `.includes("EN")` and falls through to
Accept-Language. That's "acceptable" per D-08 (cookie ignored), but:

1. The smoke test (line 195: `matchAcceptLanguage("en-US,en;q=0.9",
   SUPPORTED_LOCALES) === "en"`) verifies the matcher lowercases its
   input. `getRequestLocale` does NOT. Inconsistency.
2. The user with a stale `"EN"` cookie pays the AL parse cost on every
   request, forever, instead of getting the (case-insensitive) match.
3. Conceptually: locale codes per RFC 5646 ARE case-insensitive
   (region-subtag is uppercase by convention, but consumers MUST
   compare case-insensitively).

**Fix:** Lowercase the cookie value before comparison:

```ts
if (cookieValue) {
    const normalized = cookieValue.toLowerCase();
    if ((SUPPORTED_LOCALES as readonly string[]).includes(normalized)) {
        return normalized as SupportedLocale;
    }
    logger.warn("unsupported locale in cookie, falling back to Accept-Language", { cookieValue });
}
```

Note: this only normalizes for COMPARISON; the cookie stays whatever the
client sent (writing back is `setLocale`'s job, and it writes
lowercase because `SetLocaleBody` validates against `SUPPORTED_LOCALES`
which is lowercase).

Add a regression assertion:
```ts
// Phase 3 — getRequestLocale tolerates case-variant cookie values (RFC 5646 case-insensitive).
// (Requires mocking next/headers cookies() — defer to Phase 10 vitest harness OR test the
// pure helper if it's extracted.)
```

---

### WR-06: `LocaleSwitcher` renders raw locale codes (`"en"`, `"es"`) as user-facing labels — fails the convention "no hardcoded UI strings"

**File:** `src/modules/intl/client/locale-switcher.tsx:33-37`

**Issue:**
```tsx
{SUPPORTED_LOCALES.map((locale) => (
    <option key={locale} value={locale}>
        {locale}  {/* ← "en" / "es" — raw locale code */}
    </option>
))}
```

The dropdown shows literal `"en"` and `"es"` to the user. The catalog
already has `settings.language.title` ("Language" / "Idioma") for the
label, but no entries for the per-locale display name. Per the AGENTS.md
anti-pattern list (line 215-219): "Hardcodear strings UI en componentes:
usá `t(\"namespace.key\")`."

The CONTEXT D-31 spec says: "Renderiza un `<select>` o `<Menu>` con
`SUPPORTED_LOCALES`" — it doesn't specify display labels. D-33 defers
the mount and presumably the labels.

But the component is delivered now, with no TODO, and reviewers may
assume "shipped = polished". A consumer who mounts it in Phase 9 inherits
the raw-code labels.

**Fix:** Two paths:

(a) Add per-locale display labels to the catalog and use `useTranslations`:
```jsonc
// messages/en.json
{
    "settings": {
        "language": {
            "title": "Language",
            "locale_en": "English",
            "locale_es": "Spanish"
        }
    }
}
// messages/es.json
{
    "settings": {
        "language": {
            "title": "Idioma",
            "locale_en": "Inglés",
            "locale_es": "Español"
        }
    }
}
```
Component:
```tsx
import { useTranslations } from "next-intl";
// ...
const t = useTranslations("settings.language");
return (
    <select ...>
        {SUPPORTED_LOCALES.map((locale) => (
            <option key={locale} value={locale}>
                {t(`locale_${locale}` as "locale_en" | "locale_es")}
            </option>
        ))}
    </select>
);
```

(b) Use the native `Intl.DisplayNames` API for self-displaying language
names (no catalog needed):
```tsx
const labels = new Intl.DisplayNames([current], { type: "language" });
// ...
<option ...>{labels.of(locale) ?? locale}</option>
```
This shows "English" / "Spanish" when current=en; "Inglés" / "Español"
when current=es. Zero catalog edits, locale-aware self-naming.

Recommendation: **(b)** — it's the convention for language pickers in
the wild, requires no catalog churn, and is locale-aware by definition.
Add a regression note in CONTEXT D-31 that the helper is the rendering
choice.

---

### WR-07: `relativeFromNow`'s `DIVISORS` and `UNITS` are re-allocated on every call — minor inefficiency, hides the constant nature

**File:** `src/modules/intl/helpers/format-date.ts:32-50`

**Issue:**
```ts
export function relativeFromNow(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
    // ...
    const UNITS: Array<[number, Intl.RelativeTimeFormatUnitSingular]> = [
        [60, "second"],
        // ...
    ];
    const DIVISORS: Record<Intl.RelativeTimeFormatUnitSingular, number> = {
        second: 1, minute: 60, /* ... */
    };
    // ...
}
```

Both arrays/objects are constant (immutable, no closure capture) but
re-built per call. In a list rendering 100 items with `relativeFromNow`,
that's 100 allocations of 7-entry array + 8-entry record = ~1500
objects per render.

Not a correctness issue; not in the v1 review scope (perf). But it
visually signals "these are constants" if hoisted, improving audit-by-
inspection.

**Fix:** Hoist to module scope:
```ts
const RELATIVE_UNITS: Array<[number, Intl.RelativeTimeFormatUnitSingular]> = [
    [60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"],
    [2592000, "week"], [31536000, "month"], [Number.POSITIVE_INFINITY, "year"],
];
const RELATIVE_DIVISORS: Record<Intl.RelativeTimeFormatUnitSingular, number> = {
    second: 1, minute: 60, hour: 3600, day: 86400, week: 604800,
    month: 2592000, quarter: 7776000, year: 31536000,
};

export function relativeFromNow(...) {
    // use the hoisted constants
}
```

(Flagged as Warning rather than Info because it directly contradicts the
"audit by inspection" core value — module-level constants signal intent
more clearly than function-locals.)

## Info

### IN-01: `getRequestLocale` returns the cookie value as-typed without re-validating the literal — runtime trust on type assertion

**File:** `src/modules/intl/server/queries.ts:29-30`

**Issue:**
```ts
if ((SUPPORTED_LOCALES as readonly string[]).includes(cookieValue)) {
    return cookieValue as SupportedLocale;
}
```

The `as SupportedLocale` cast is safe because the `.includes()` check
narrows membership. Acceptable but indicates manual narrowing — a type
predicate would lift this to a compile-checked invariant:

```ts
function isSupportedLocale(value: unknown): value is SupportedLocale {
    return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
// ...
if (cookieValue && isSupportedLocale(cookieValue)) {
    return cookieValue;
}
```

Combined with WR-05's case-normalization fix, the predicate becomes the
canonical entry point for cookie/header → SupportedLocale conversion
elsewhere in the codebase. Future modules that read locale from any
source benefit.

---

### IN-02: `src/modules/intl/interfaces/index.ts` is `export {};` placeholder, never imported — convention drift

**File:** `src/modules/intl/interfaces/index.ts:1`

**Issue:**
```ts
export {};
```

Per `src/modules/AGENTS.md`, the `interfaces/` folder is part of the
module structure convention. Phase 3 (and 2 before it) ships the
placeholder unused. The convention is fine; the file IS audit-by-
inspection signal that "this module follows the convention".

But: `export {};` is a TypeScript trick to mark a file as a module (vs
script). For a file that's never imported, it serves no purpose. A
comment-only file would convey the same intent more clearly:

```ts
// Placeholder per module-AGENTS convention. Phase 5+ may export interfaces
// for hooks of transport / format presets / etc.
```

Minor.

---

### IN-03: `helpers/index.ts` doesn't re-export from `format-list.ts` in the same way... wait, it does. False alarm — but the order of `export *` lines doesn't match the helper file load order

**File:** `src/modules/intl/helpers/index.ts`

(After reading: file exports correctly. No issue.)

Removing — keeping the number for stable IDs.

---

### IN-04: `matchAcceptLanguage` smoke-test coverage misses pathological inputs (NaN q, out-of-range q, empty q, wildcard, leading/trailing commas)

**File:** `scripts/check-foundations.ts:194-198`

**Issue:**
The smoke check covers 4 cases:
- `"es-AR,es;q=0.9,en;q=0.8"` → `"es"` (prefix match wins)
- `"en-US,en;q=0.9"` → `"en"` (prefix match)
- `"fr-FR,fr;q=0.9"` → `null` (no match)
- `""` → `null` (empty)

The matcher's logic actually handles a long tail of malformed inputs
correctly (verified by inspection):
- `";q=0.9"` (no tag) → null after split, filtered out
- `"es;q=2.0"` (out-of-range q) → q stays default 1.0
- `"es;q=abc"` (NaN q) → q stays default 1.0
- `"es;q=-1"` (negative q) → q stays default 1.0
- `"es;q=0"` (zero q) → explicitly filtered (line 35)
- `"*,en"` → wildcard filtered, en remains
- `"es,es,es"` → exact match returns first; idx tie-break preserves order
- `",,es"` → empty splits filtered, es remains
- `"es;q=0.5;extra=ignored"` → params loop tolerates extra keys

But the smoke check doesn't ASSERT any of these. The template's "audit
by inspection" core value would be served by encoding the pathological-
input handling as live assertions:

```ts
// Phase 3 — matchAcceptLanguage handles malformed inputs gracefully.
assert(matchAcceptLanguage(";q=0.9", SUPPORTED_LOCALES) === null, "Phase 3 — leading-semicolon directive ignored");
assert(matchAcceptLanguage("es;q=2.0", SUPPORTED_LOCALES) === "es", "Phase 3 — out-of-range q falls back to default 1.0, match preserved");
assert(matchAcceptLanguage("es;q=abc", SUPPORTED_LOCALES) === "es", "Phase 3 — NaN q falls back to default 1.0, match preserved");
assert(matchAcceptLanguage("es;q=0", SUPPORTED_LOCALES) === null, "Phase 3 — q=0 explicit non-want, skipped");
assert(matchAcceptLanguage("*", SUPPORTED_LOCALES) === null, "Phase 3 — wildcard alone returns null");
assert(matchAcceptLanguage("*,en", SUPPORTED_LOCALES) === "en", "Phase 3 — wildcard skipped, next directive matched");
assert(matchAcceptLanguage(",,es", SUPPORTED_LOCALES) === "es", "Phase 3 — empty directives skipped");
```

**Fix:** Add the assertions. Cost: ~10 lines. Benefit: every future
edit to the matcher (e.g., to add RFC 4647 "filtering" semantics, or
add region-fallback) is guarded against regressing the malformed-input
tolerance.

---

### IN-05: `IntlMessages` augmentation type-checks ONLY against `en.json` shape — `es.json` shape drift is invisible to TypeScript

**File:** `src/types/intl.d.ts:16, 23`

**Issue:**
```ts
import type messagesEn from "../../messages/en.json";
declare global {
    interface IntlMessages extends Messages {}
}
type Messages = typeof messagesEn;
```

Per the file's own JSDoc (lines 11-12): "Si `es.json` está incompleto,
next-intl loguea warning en runtime pero TS sólo infiere el shape de
en.json."

This is documented and accepted. The smoke check (line 222-229)
compensates by deep-equality-checking the key shapes. Acceptable.

But: the smoke check only runs when invoked manually
(`bun run check:foundations`). There's no pre-commit hook (Phase 11
DEVX). A developer who edits `en.json` and forgets `es.json` ships a
broken build that TypeScript accepts.

**Fix:** Future Phase 11 (Husky pre-commit) should run
`check:foundations` as part of the hook. Phase 3 doesn't introduce the
hook, so this is an INFO note for Phase 11 to action. Alternative
mitigation: a TypeScript-level deep-equality check via conditional
types, but it's >100 lines of type machinery and not worth the
complexity.

---

### IN-06: Cookie write in `setLocale` precedes the auth gate / DB sync — partial-success ordering can surprise

**File:** `src/modules/intl/server/actions.ts:21-39`

**Issue:**
Current order:
1. validate input
2. write cookie (line 22-27)
3. read auth (line 32)
4. sync DB if authed (line 34)
5. revalidatePath (line 37)
6. return locale

If step 4 throws (CR-02 condition or any other DB error), step 5 doesn't
run, but the cookie is already set. The browser holds the new locale,
the server's router cache holds the old layout, and the next navigation
shows the OLD locale UI (because revalidate didn't fire) — but the
cookie says NEW locale. On the navigation after THAT, the cookie wins
and the user finally sees the new locale.

Net: a 1-navigation lag between cookie commit and visible layout
update, only on the failure path.

Not a correctness break (eventual consistency is fine for a cosmetic
preference), but the order is suboptimal. A cleaner sequence:

1. validate
2. (parallel) read auth, no-op if not present
3. sync DB if authed (FAILS HERE → return error, cookie NOT yet set)
4. write cookie
5. revalidatePath

This way, cookie write and DB sync are atomic from the user's
perspective: either both succeed or neither. The only state that
escapes is the locale catalog hit on the layout, which is harmless.

**Fix:** Reorder once CR-02 is fixed (`connect()` added):

```ts
const [authError, auth] = await authorization();
if (!authError && auth) {
    await connect();
    await db.Users.findOneAndUpdate({ uid: auth.userId }, { locale: data.locale });
}

const cookieStore = await cookies();
cookieStore.set(LOCALE_COOKIE, data.locale, { ... });

revalidatePath("/", "layout");
return { locale: data.locale };
```

If DB sync fails, the user sees the typed error and the cookie stays at
the previous value. If DB succeeds and cookie write throws (rare —
`cookies().set` is synchronous-ish), DB has the new locale but cookie
doesn't — next request reads the DB preference via getUserLocale, so the
user still sees the intended locale. Consistent.

Decision: minor. Flag as INFO since the current order is "good enough"
once CR-02 is fixed.

---

## Files Reviewed

- `src/services/validate.ts` — clean (shape refactor correct; first-wins
  semantics; `String(symbol)` edge case degrades non-fatally)
- `src/constants/index.ts` — clean (`LOCALE_COOKIE` + `LOCALE_COOKIE_MAX_AGE`
  follow the `SESSION_STORAGE` derivation pattern)
- `src/modules/intl/index.ts` — WARNING on barrel exporting internal helpers
  (WR-03)
- `src/modules/intl/server/actions.ts` — BLOCKING on missing `connect()`
  before `findOneAndUpdate` (CR-02); WARNING on cookie `secure` absence
  (WR-04); INFO on partial-success ordering (IN-06)
- `src/modules/intl/server/queries.ts` — WARNING on case-sensitive
  cookie match (WR-05); INFO on type-predicate refactor (IN-01)
- `src/modules/intl/server/validator.ts` — clean
- `src/modules/intl/client/locale-switcher.tsx` — WARNING on discarded
  error tuple (WR-02); WARNING on raw locale codes as labels (WR-06)
- `src/modules/intl/constants/locales.ts` — clean
- `src/modules/intl/helpers/accept-language.ts` — clean per inspection;
  INFO on smoke-test coverage gap (IN-04)
- `src/modules/intl/helpers/format-number.ts` — clean (`formatNumber("es",
  1234)` correctly does NOT group due to CLDR `minimumGroupingDigits=2`;
  the smoke test uses 7-digit values to exercise grouping)
- `src/modules/intl/helpers/format-date.ts` — BLOCKING on Invalid Date
  crashes in `relativeFromNow` + peer helpers (CR-01); WARNING on
  hoisting UNITS/DIVISORS (WR-07)
- `src/modules/intl/helpers/format-list.ts` — clean
- `src/modules/intl/helpers/index.ts` — clean
- `src/modules/intl/types/locale.ts` — clean
- `src/modules/intl/interfaces/index.ts` — INFO on placeholder ergonomics
  (IN-02)
- `src/modules/database/users/types.ts` — clean (locale field correctly
  optional, `User` client type inherits it via Omit)
- `src/modules/database/users/model.ts` — clean (cross-infra import to
  `intl/constants/locales` correctly permitted by eslint-plugin-boundaries)
- `src/types/intl.d.ts` — INFO on shape only inferred from en.json
  (IN-05); smoke test compensates
- `src/app/layout.tsx` — clean (async server component correctly wraps
  with `<NextIntlClientProvider>`; `<html lang>` reflects resolved locale)
- `src/i18n/request.ts` — WARNING on missing boundary classification
  (WR-01); try/catch fallback is correct; the catch-fallback chain
  doesn't itself catch (acceptable since en.json is mandatory)
- `next.config.ts` — clean
- `messages/en.json` / `messages/es.json` — clean (deep-key parity
  verified by smoke; UTF-8 special chars preserved)
- `AGENTS.md` — clean (i18n section covers all D-39 items including
  Turbopack caveat D-51 and IntlMessages augmentation D-48)
- `scripts/check-foundations.ts` — INFO on missing pathological-input
  coverage for matchAcceptLanguage (IN-04); all 22 Phase 3 assertions
  pass
- `eslint.config.mjs` — WARNING on `src/i18n/` missing classification
  (WR-01)
- `package.json` — clean (`next-intl@^4.11.1` pin)

---

_Reviewed: 2026-05-25_
_Reviewer: Claude Opus 4.7 (gsd-code-reviewer)_
_Depth: deep_
