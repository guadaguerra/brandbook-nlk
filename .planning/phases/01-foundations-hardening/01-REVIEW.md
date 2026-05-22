---
phase: 01-foundations-hardening
reviewed: 2026-05-11T02:16:33Z
depth: deep
files_reviewed: 14
files_reviewed_list:
  - src/services/exception.ts
  - src/services/safe.ts
  - src/services/serialize.ts
  - src/services/validate.ts
  - src/types/global.d.ts
  - src/constants/environments.ts
  - src/constants/index.ts
  - src/modules/database/index.ts
  - src/modules/AGENTS.md
  - src/modules/session/components/session-provider.tsx
  - src/proxy.ts
  - scripts/check-foundations.ts
  - eslint.config.mjs
  - package.json
findings:
  blocker: 2
  warning: 6
  info: 5
  total: 13
status: blockers_fixed
fixed:
  - BR-01
  - BR-02
fixed_at: 2026-05-11T04:35:00Z
fix_commit: d0863ef
---

# Phase 1: Foundations & Hardening — Code Review Report

**Reviewed:** 2026-05-11T02:16:33Z
**Depth:** deep
**Files Reviewed:** 14
**Status:** issues_found

## Summary

Phase 1 successfully fixed the headline `declare enum` regression (the smoke check is convincing evidence of FOUND-01 closure) and migrated to Next 16 file conventions correctly. `safe()` now propagates `notFound()`/`forbidden()`/`unauthorized()` signals via `unstable_rethrow`, which is real progress versus the broken `NEXT_NOT_FOUND` digest check that Next 16 no longer emits.

However, two BLOCKER defects were found in the very primitive (`Exception.from` / `Exception.isException`) that this phase was supposed to harden. The fix correctly emits `ExceptionCode` at runtime, but the runtime check `ExceptionCode[error.code]` walks `Object.prototype` and accepts inherited method names (`toString`, `hasOwnProperty`, `valueOf`, `constructor`, etc.) as valid codes — meaning `Exception.isException({ code: "toString" })` returns `true`. Combined with the missing type-guard on `status`, the contract that previously was "broken loudly" is now "broken silently in adversarial input". Both bugs survived the smoke check because the smoke check only validates positive lookups against the literal `USER_NOT_FOUND` and a single negative `"NOT_A_REAL_CODE"`; no inherited-property tests, no string-status case.

Additional WARNING-class concerns: `SESSION_SECRET` ships with zero validation surface (silent `undefined` in prod is a real risk for Phase 8); `.env.example` is now out of sync with the 5 new env stubs; the legacy v5 selector syntax in `eslint-plugin-boundaries` emits two `[boundaries][warning]` lines on every `bun lint` invocation, eroding the "exit 0 means clean" promise. The eslint-plugin-boundaries config also has a subtle inconsistency: it allows `services → infra` via `services → infra/services/...`... wait, it doesn't (services → only services/constants/types). On re-check the rules are coherent.

The Phase 1 changes themselves are surgical and well-scoped; the BLOCKERs predate Phase 1's exact line edits (the `ExceptionCode[error.code]` lookup pattern was in the file before the enum migration), but Phase 1 is the phase that re-touched the file and would have been the obvious place to harden the predicate against prototype pollution. The smoke check is a great new artifact but its assertions are too thin to back the "FOUND-01 closed" claim with confidence.

## Blockers

### BR-01: `Exception.from` and `Exception.isException` treat inherited `Object.prototype` properties as valid ExceptionCodes

**Status:** fixed (commit `d0863ef`, 2026-05-11)
**File:** `src/services/exception.ts:51-52, 64`
**Issue:**
`ExceptionCode` is a TypeScript string enum, which compiles to a plain JS object. The runtime check `ExceptionCode[error.code as keyof typeof ExceptionCode]` uses bracket access, which walks the prototype chain. Every plain object inherits `toString`, `hasOwnProperty`, `isPrototypeOf`, `valueOf`, `constructor`, `propertyIsEnumerable`, `toLocaleString`, `__defineGetter__`, etc. — all are truthy when accessed via bracket lookup. The `&& ExceptionCode[...]` truthiness gate therefore accepts these as valid codes.

Reproduction (verified live in this repo via `bun -e`):

```ts
Exception.isException({ code: "toString" });        // → true  (expected false)
Exception.isException({ code: "hasOwnProperty" });  // → true  (expected false)
Exception.isException({ code: "valueOf" });         // → true  (expected false)

const r = Exception.from({ code: "toString" });
// r.code is now `[Function: toString]`, not a string.
// r.toString() returns '{"code":"toString",...}' because Error.name was set to the function,
// but consumers reading r.code at runtime get a function value.
```

Concrete downstream consequences:
1. **Auth gate bypass surface** (Phase 8 risk): `if (Exception.isException(error)) throw error;` in the canonical `safe()` skeleton (and used in every server action's catch — see `src/modules/session/server/actions.ts:27, 60, 70, 84, 100`) treats `{ code: "toString" }` as a known business error and re-throws it. A future remote endpoint that returns `{ code: "constructor", status: 200 }` would be classified as an Exception and propagated back to the client untouched, with `code: [Function: Object]` in memory.
2. **`Exception.toJSON()` serializes a function as a code**: `JSON.stringify` drops functions, so the wire shape is `{ code: undefined, status: ..., details: ... }`. Client-side handlers that switch on `error.code` get `undefined`.
3. **Defeats the very smoke check that "closed FOUND-01"**: `scripts/check-foundations.ts:43` asserts the negative `Exception.isException({ code: "NOT_A_REAL_CODE" })` is false, but the smoke check never tests a prototype-method name. The bug is invisible to the regression script.

**Fix:** Replace the bracket lookup with `Object.values(...).includes(...)` (or `Object.prototype.hasOwnProperty.call`) so only own enumerable enum members count.

```ts
// src/services/exception.ts
const isKnownCode = (code: unknown): code is ExceptionCode =>
    typeof code === "string" && (Object.values(ExceptionCode) as string[]).includes(code);

static from = (error: unknown) => {
    if (error instanceof Exception) return error;

    if (error instanceof Error) {
        return new Exception("INTERNAL_SERVER_ERROR", 500, { error });
    }

    if (typeof error === "object" && error !== null) {
        const candidate = "code" in error ? (error as { code: unknown }).code : undefined;
        const code: ExceptionCode = isKnownCode(candidate) ? candidate : ExceptionCode.INTERNAL_SERVER_ERROR;
        const rawStatus = "status" in error ? (error as { status: unknown }).status : 500;
        const status = typeof rawStatus === "number" && Number.isFinite(rawStatus) ? rawStatus : 500;
        const rawDetails = "details" in error ? (error as { details: unknown }).details : undefined;
        const details = typeof rawDetails === "object" && rawDetails !== null ? (rawDetails as Record<string, unknown>) : undefined;
        return new Exception(code, status, details);
    }

    return new Exception(ExceptionCode.INTERNAL_SERVER_ERROR, 500, { error });
};

static isException = (error: unknown): error is Exception => {
    if (error instanceof Exception) return true;
    if (typeof error === "object" && error !== null && "code" in error) {
        return isKnownCode((error as { code: unknown }).code);
    }
    return false;
};
```

And extend `scripts/check-foundations.ts` with prototype-pollution assertions:

```ts
assert(!Exception.isException({ code: "toString" }),       "Exception.isException rejects inherited Object.prototype method names");
assert(!Exception.isException({ code: "hasOwnProperty" }), "Exception.isException rejects hasOwnProperty");
assert(!Exception.isException({ code: "__proto__" }),      "Exception.isException rejects __proto__");
```

### BR-02: `Exception.from` propagates non-numeric `status` values without coercion

**Status:** fixed (commit `d0863ef`, 2026-05-11)
**File:** `src/services/exception.ts:54, 56`
**Issue:**
```ts
const status = "status" in error ? error.status : 500;
// ...
return new Exception(code, status as number, ...);
```

`error.status` is `unknown` (no narrowing), and `status as number` is a lying cast. If a caller does `Exception.from({ code: "USER_NOT_FOUND", status: "404" })`, the resulting `Exception.status` is the string `"404"`. Verified live:

```
Exception.from({ code: "USER_NOT_FOUND", status: "200" }).status  // → "200" (string)
typeof Exception.from(...).status                                  // → "string"
```

This breaks every downstream consumer that does `response.status = exception.status` or `if (exception.status >= 500)` — string `"500"` compares with `>=` via implicit coercion, but `>= 400` is non-deterministic across runtimes when the value is something like `"OK"`.

Concrete downstream consequences:
1. `safe()` returns `[exception.toJSON(), null]` — the wire shape carries `status: "404"` (string). Client store dispatches that look at `error.status` get a string instead of a number.
2. Future Phase 8 / Phase 5 code that maps to HTTP responses (`res.status(exception.status)`) will crash on a string in Express-style adapters or send `200 OK` in Next route handlers.

**Fix:** Guard the type explicitly (see BR-01 fix snippet above — the `typeof rawStatus === "number" && Number.isFinite(rawStatus)` check handles this).

Also add to `scripts/check-foundations.ts`:

```ts
const stringStatus = Exception.from({ code: "USER_NOT_FOUND", status: "404" as unknown as number });
assert(stringStatus.status === 500, "Exception.from coerces non-numeric status to default 500");
```

## Warnings

### WR-01: `SESSION_SECRET` env stub has no validation — silent `undefined` in production

**File:** `src/constants/environments.ts:8`
**Issue:**
```ts
export const SESSION_SECRET = process.env.SESSION_SECRET;
```

The stub is intentionally undefended per CONTEXT.md D-14 ("la fase consumidora decide si default-set o `throw` cuando falta en prod"). The problem: `SESSION_SECRET` is the only env var in the new block whose default-undefined is a **security-relevant failure**. If Phase 8 ships and forgets to add `if (!SESSION_SECRET) throw ...` at module load, the auth pipeline will sign sessions with `undefined` (or use an empty string fallback), producing predictable / forgeable tokens.

The other 4 stubs (`MONGODB_URI`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE`) are infrastructure config — failure modes are connectivity / driver-not-found errors that surface loudly. `SESSION_SECRET` fails silently.

**Fix:** Either (a) throw at module-load in `environments.ts` when `NODE_ENV === "production" && !SESSION_SECRET`, OR (b) leave the stub but add a `TODO(phase-8)` comment AND a top-line note in `AGENTS.md`'s pre-commit checklist: "Phase 8 MUST add load-time validation of `SESSION_SECRET`." The second is acceptable given the planned phase ordering, but the current state has no marker for Phase 8 to remember.

Minimum recommended marker:

```ts
// SECURITY: Phase 8 MUST assert this at module load before any session sign/verify.
// Silent undefined → forgeable session tokens.
export const SESSION_SECRET = process.env.SESSION_SECRET; // Phase 8 (AUTH-10)
```

### WR-02: `.env.example` out of sync with new env stubs

**File:** `.env.example` (root)
**Issue:**
Phase 1 added 5 new env exports in `src/constants/environments.ts` (`MONGODB_URI`, `SESSION_SECRET`, `EMAIL_DRIVER`, `UPLOAD_DRIVER`, `THEME_STORAGE`), but `.env.example` still contains only `NEXT_PUBLIC_APP_NAME="wolfden"`. A new dev cloning the repo cannot discover the expected env surface without reading `src/constants/environments.ts` directly.

The phase summary (`01-03-declare-environment-stubs-SUMMARY.md`) explicitly states "consumer phases will document their `.env.example` entries when they wire usage" — that's a valid sequencing choice, but at minimum the stubs should be listed as commented placeholders so `.env.example` remains the single discoverable contract.

**Fix:**
```bash
# .env.example
NEXT_PUBLIC_APP_NAME="wolfden"

# Phase 2 (database)
# MONGODB_URI=""

# Phase 8 (auth)
# SESSION_SECRET=""

# Phase 5 (adapters)
# EMAIL_DRIVER="mock"
# UPLOAD_DRIVER="mock"

# Phase 4 (theme)
# THEME_STORAGE=""
```

### WR-03: `validate.ts` leaks raw `Error` object into the wire response on the synchronous-throw path

**File:** `src/services/validate.ts:30-32`
**Issue:**
```ts
} catch (error) {
    const exception = new Exception("INVALID_REQUEST_BODY", 400, { params: error });
    if (NODE_ENV === "development") logger.warn(validate.name, error);
    return [exception, null as unknown as z.infer<T>];
}
```

When zod's `safeParseAsync` throws synchronously (e.g., an async `.refine()` callback throws — verified live in this repo), `error` is the raw `Error` instance, and the entire object is placed in `exception.details.params`. `safe()` returns `[exception.toJSON(), null]` to the client. While `JSON.stringify` of an Error returns `"{}"` (non-enumerable `message`/`stack`), the in-memory Exception still holds the live Error, and Next.js's RSC server-action serialization may encode additional properties (custom subclasses, properties added via `Object.assign`).

Two issues:
1. **Information disclosure**: any custom Error subclass with enumerable properties (`code`, internal IDs, file paths in error messages stored on enum props) is shipped to the client.
2. **i18n contract violation**: the project's invariant is "validation errors carry i18n keys in `details`, never raw user-facing strings or server-internal data". A raw stack-bearing Error breaks both invariants.

**Fix:**
```ts
} catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    const exception = new Exception("INVALID_REQUEST_BODY", 400, { message: "validation.unexpected" });
    if (NODE_ENV === "development") logger.warn(validate.name, message, error);
    return [exception, null as unknown as z.infer<T>];
}
```

This preserves the dev-side log fidelity while sending only an i18n key over the wire.

### WR-04: `eslint.config.mjs` boundaries plugin uses deprecated v5 rule name — every `bun lint` run emits warnings

**File:** `eslint.config.mjs:38`
**Issue:**
The installed plugin resolved to `eslint-plugin-boundaries@6.0.2`. The rule name `boundaries/element-types` is deprecated in v6 (renamed to `boundaries/dependencies`), and the legacy selector syntax used in this config triggers a second warning. Every `bun lint` run prints:

```
[boundaries][warning]: Rule name "boundaries/element-types" is deprecated. Use "boundaries/dependencies" instead.
[boundaries][warning]: [boundaries/element-types] Detected legacy selector syntax in 6 rule(s) at indices: 0, 1, 2, 3, 4, 5.
```

This erodes the audit-by-inspection promise: `bun lint` exit 0 still shows warnings the developer must scan past, training them to ignore plugin output. CI logs accumulate noise. Once a real warning surfaces from another rule, it will be lost among the boundaries chatter.

The phase 01-07 summary acknowledges this and marks it deferred to "any later plan that touches `eslint.config.mjs`". That's a fine deferral strategy but leaves the warning live in the meantime.

**Fix:** Either (a) migrate to `boundaries/dependencies` with object-based selectors now (this is what the migration guide describes; ~15 minutes of work), or (b) pin `eslint-plugin-boundaries@^5` until the migration is scheduled. The current state (v6 + deprecated rule) is the worst of both worlds.

### WR-05: `safe.ts` retains a structural `as object` cast that hides type errors for primitive returns

**File:** `src/services/safe.ts:43`
**Issue:**
```ts
return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
```

`serialize`'s signature is `<T extends object>(data: T, ...)`. When the wrapped function returns a primitive (`number`, `string`, `boolean`, `null`, `undefined`), the cast `result as object` is a lie. Runtime works because `serialize` has explicit primitive guards (`typeof data === "string" ...`), but TypeScript no longer verifies the type relationship — future changes to `serialize` that assume `object` (e.g., calling `Object.keys` unguarded) would silently break callers of `safe()` returning primitives.

This was noted as out-of-scope in Phase 1 summaries (deferred to Phase 2 tightening), but it deserves an explicit reference comment now so the next reader doesn't see "cero `any` in safe.ts" and assume the file is fully tight.

**Fix:** Either (a) widen `serialize` to `<T>(data: T, ...)` and let the runtime guards do their job (the cleaner option — `T extends object` is fictional anyway), or (b) leave the cast but add `// TODO(phase-2): widen serialize<T> to accept primitives without the cast`.

### WR-06: `Logger.supportColors` semantics are inverted, and Phase 1's smoke check exercises the inversion without noting it

**File:** `src/services/logger.ts:17` (logger pre-dates Phase 1, but `scripts/check-foundations.ts` ships logs that demonstrate the inversion in production output)
**Issue:**
```ts
public blue = (message: string | number) => (this.supportColors ? `${message}` : `\x1b[34m${message}\x1b[0m`);
```

When `supportColors === true`, no color codes are emitted. When `supportColors === false` (the default), ANSI codes ARE emitted. The flag's name and behavior are inverted. Verified live: default Logger output contains `\x1b[34m...\x1b[0m` everywhere.

Phase 1 introduced `scripts/check-foundations.ts` which uses `new Logger("scripts/check-foundations")` with default options — every `bun run check:foundations` invocation emits ANSI codes regardless of whether the terminal supports them. In CI without TTY, the output is full of escape sequences (visible in the smoke check evidence block of `01-08-SUMMARY.md`).

CONTEXT.md `Claude's Discretion` block explicitly defers this to v2. **Out of strict Phase 1 scope** — but the smoke check is a new artifact that bakes the inversion into the foundations infrastructure. Worth flagging because (a) the Phase 1 deliverable now relies on the inverted behavior, and (b) Phase 11 (DevX) plans to wire the smoke check into pre-commit, where stripped-ANSI output would be useful.

**Fix:** Either rename to `noColor` / `stripColors` (preserving the current default behavior under the new name), or invert the conditional so `supportColors: false` strips ANSI codes (breaking change to default behavior, may surprise existing users — but the existing users are zero since this is a template). Defer to v2 is OK; mention it in `deferred-items.md`.

## Info

### IN-01: `scripts/check-foundations.ts` smoke check has thin negative coverage

**File:** `scripts/check-foundations.ts:42-45, 65-67`
**Issue:**
The smoke check correctly validates positive cases (USER_NOT_FOUND exists, the 9 new codes exist, the happy-path round trip works). Negative cases are limited to `"NOT_A_REAL_CODE"` and `null`/`"string"`. This is exactly the kind of test surface that misses BR-01 (prototype pollution). The script's claimed purpose is "regression of the `declare enum` bug" — but the bug class is broader than the literal regression.

**Fix:** Add the three prototype-pollution assertions (see BR-01 fix) and the string-status assertion (see BR-02 fix) when implementing those fixes.

### IN-02: `AGENTS.md` script list is out of date

**File:** `AGENTS.md:31`
**Issue:**
> Scripts: `bun dev`, `bun build`, `bun start`, `bun lint`.

Phase 1 added `bun run check:foundations` (via `01-08-foundations-smoke-check`). AGENTS.md was updated in many other places for the convention changes but missed this script. Minor doc-drift.

**Fix:** Append `bun run check:foundations` to the scripts list, with a one-line description of when to run it.

### IN-03: `src/proxy.ts` parameter name shows underscored prefix for an unused arg, but no body — confusing for new contributors

**File:** `src/proxy.ts:20`
**Issue:**
```ts
export function proxy(_request: NextRequest) {
    return NextResponse.next();
}
```

The `_request` convention signals "intentionally unused" — but a contributor seeing a Next 16 proxy file for the first time may wonder if removing the param would break Next's file convention. The JSDoc on lines 7-9 mentions Phase 3 and Phase 5 will use the request, but the connection between the underscore and "future phase uses it" is implicit.

**Fix:** One-line inline comment:
```ts
export function proxy(_request: NextRequest) {
    // _request intentionally unused: Phase 3 (i18n) and Phase 5 (correlation-id) read from it.
    return NextResponse.next();
}
```

### IN-04: `eslint.config.mjs` infra-list contains unrealized modules (intl, theme, toast, email, upload) — fail-open if a future module name diverges

**File:** `eslint.config.mjs:21-25`
**Issue:**
```ts
{ type: "infra", pattern: "src/modules/intl/**" },
{ type: "infra", pattern: "src/modules/theme/**" },
{ type: "infra", pattern: "src/modules/toast/**" },
{ type: "infra", pattern: "src/modules/email/**" },
{ type: "infra", pattern: "src/modules/upload/**" },
```

These directories don't exist yet (verified — only `database/` and `session/` exist under `src/modules/`). The intent is correct (pre-declare so future phases inherit the classification), but if a phase renames the module (e.g., `intl/` → `i18n/`, or `toast/` → `notifications/`), the classification silently falls into the `domain` catch-all without a warning, and the new infra module becomes un-importable from other modules. The fail-closed behavior is intentional per AGENTS.md, but a typo in the future phase's path is then a real bug.

**Fix:** Add a comment block warning that adding a new infra module requires keeping these names in sync, OR move the speculative entries out of the config and accept that each phase adds its own entry when it lands. The second is cleaner (less speculative config), but the first requires only a comment.

### IN-05: `Exception.from` discards the original message for `Error` instances

**File:** `src/services/exception.ts:45-47`
**Issue:**
```ts
if (error instanceof Error) {
    return new Exception("INTERNAL_SERVER_ERROR", 500, { error });
}
```

The whole `Error` object is shoved into `details.error`. JSON-stringifying an Error returns `"{}"` because `message` and `stack` are non-enumerable. So the client receives `details: { error: {} }` — the original message is lost on the wire.

Server-side logs still see the Error (via `details.error` reference), so this isn't a debugging regression. But the **client-side** error display has no message to render. This is "as designed" per the convention "don't leak server-internal errors", but it's worth being explicit:

**Fix:** Either (a) preserve the message explicitly: `new Exception("INTERNAL_SERVER_ERROR", 500, { error: { message: error.message } })`, OR (b) keep current behavior but add a comment explaining the i18n-key fallback in clients.

---

## Files Reviewed

- `src/services/exception.ts` — BLOCKER on prototype pollution + status type guard; INFO on Error message loss
- `src/services/safe.ts` — WARNING on `as object` cast; otherwise clean
- `src/services/serialize.ts` — clean (out-of-scope tightening deferred)
- `src/services/validate.ts` — WARNING on raw Error in details
- `src/types/global.d.ts` — clean (proper empty placeholder)
- `src/constants/environments.ts` — WARNING on SESSION_SECRET silent undefined; WARNING on .env.example drift
- `src/constants/index.ts` — clean
- `src/modules/database/index.ts` — clean (DBCollection co-located correctly)
- `src/modules/AGENTS.md` — clean (provider pattern doc updated)
- `src/modules/session/components/session-provider.tsx` — clean (useState migration correct)
- `src/proxy.ts` — INFO on _request comment clarity
- `scripts/check-foundations.ts` — INFO on thin negative coverage
- `eslint.config.mjs` — WARNING on v5 deprecation chatter; INFO on speculative infra paths
- `package.json` — clean

---

_Reviewed: 2026-05-11T02:16:33Z_
_Reviewer: Claude Opus 4.7 (gsd-code-reviewer)_
_Depth: deep_
