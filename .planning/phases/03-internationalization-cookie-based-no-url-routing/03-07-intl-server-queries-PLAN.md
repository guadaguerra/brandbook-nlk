---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 07
type: execute
wave: 3
depends_on: [01, 02, 03, 04]
files_modified:
  - src/modules/intl/server/queries.ts
autonomous: true
requirements: [I18N-01, I18N-02]

must_haves:
  truths:
    - "getUserLocale es safe-wrapped y devuelve SupportedLocale | null (Phase 3 mock siempre returns null; Phase 8 lo pobla)"
    - "getRequestLocale es safe-wrapped, lee cookie LOCALE_COOKIE, valida que el valor este en SUPPORTED_LOCALES, falla a Accept-Language matcher"
    - "getLocale NO esta wrapped en safe() (devuelve SupportedLocale non-nullable, no tiene try/catch surface)"
    - "Resolution chain en getLocale: getUserLocale -> cookie -> Accept-Language -> DEFAULT_LOCALE (CONTEXT D-03)"
    - "Si cookie tiene un valor no soportado, se ignora y cae al siguiente nivel (D-08)"
    - "Tres exports: getUserLocale, getRequestLocale, getLocale"
  artifacts:
    - path: "src/modules/intl/server/queries.ts"
      provides: "getUserLocale, getRequestLocale, getLocale"
      exports: ["getUserLocale", "getRequestLocale", "getLocale"]
  key_links:
    - from: "src/modules/intl/server/queries.ts"
      to: "next/headers"
      via: "await cookies() + await headers()"
      pattern: "import \\{ cookies, headers \\} from \"next/headers\""
    - from: "src/modules/intl/server/queries.ts"
      to: "src/modules/intl/helpers/accept-language.ts"
      via: "matchAcceptLanguage call"
      pattern: "matchAcceptLanguage"
    - from: "src/modules/intl/server/queries.ts"
      to: "src/constants/index.ts"
      via: "LOCALE_COOKIE import"
      pattern: "import.*LOCALE_COOKIE"
---

<objective>
Implementar el orchestrator de locale resolution + sus dos helpers safe-wrapped en `src/modules/intl/server/queries.ts`.

Purpose: Estos tres exports son el corazon de I18N-01: el resolution chain `getUserLocale -> cookie -> Accept-Language -> DEFAULT_LOCALE`. `getLocale` lo consume `getRequestConfig` (plan 03-08) por request, y `setLocale` (plan 03-09) lo usa para sync user.locale cuando hay sesion.
Output:
- `src/modules/intl/server/queries.ts` con tres exports: `getUserLocale`, `getRequestLocale` (ambos safe-wrapped), `getLocale` (NO safe-wrapped — RESEARCH A7).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md
@.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md
@AGENTS.md
@src/modules/AGENTS.md
@src/modules/session/server/queries.ts
@src/modules/intl/constants/locales.ts
@src/modules/intl/helpers/accept-language.ts
@src/constants/index.ts
@src/services/safe.ts
@src/services/exception.ts
@src/services/logger.ts

<interfaces>
RESEARCH § Example 1 verbatim (the planner-vetted shape for this file):
```ts
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { matchAcceptLanguage } from "../helpers/accept-language";

const logger = new Logger("intl/queries");

/**
 * Lee `user.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populara leyendo la cookie de sesion + hydratando User desde db.
 */
export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
    return null;
});

/**
 * Lee el locale del cookie LOCALE_COOKIE. Si el valor no esta en SUPPORTED_LOCALES,
 * devuelve null (fallback al siguiente nivel — CONTEXT D-08).
 */
export const getRequestLocale = safe(async (): Promise<SupportedLocale | null> => {
    const cookieStore = await cookies();
    const cookieValue = cookieStore.get(LOCALE_COOKIE)?.value;
    if (cookieValue && (SUPPORTED_LOCALES as readonly string[]).includes(cookieValue)) {
        return cookieValue as SupportedLocale;
    }

    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    return matchAcceptLanguage(acceptLanguage, SUPPORTED_LOCALES);
});

/**
 * Orquesta la resolucion del locale per request (CONTEXT D-03):
 *   getUserLocale() -> cookie -> Accept-Language -> DEFAULT_LOCALE.
 * NOTA: este helper se llama desde src/i18n/request.ts (getRequestConfig);
 * siempre devuelve un SupportedLocale, nunca null.
 */
export async function getLocale(): Promise<SupportedLocale> {
    const [userErr, userLocale] = await getUserLocale();
    if (!userErr && userLocale) return userLocale;

    const [reqErr, reqLocale] = await getRequestLocale();
    if (!reqErr && reqLocale) return reqLocale;

    return DEFAULT_LOCALE;
}
```

Analog (src/modules/session/server/queries.ts:9-29 — the safe + Logger + Exception scaffolding for server queries) — Phase 3 follows the same skeleton for `getUserLocale` and `getRequestLocale` but omits the explicit try/catch on the simple ones (no logic that can throw beyond the cookies/headers async access, which already throws clean errors that safe() handles). Optional: add try/catch blocks for symmetry with session/queries.ts.

Logger naming (PATTERNS § Logger Naming Convention): `new Logger("intl/queries")` per Phase 1 D-3 — module/file format without extension.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create src/modules/intl/server/queries.ts with three exports</name>
  <files>src/modules/intl/server/queries.ts</files>
  <read_first>
    - RESEARCH § Example 1 (the full ~50 LOC verbatim implementation — copy directly)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-03 (resolution order), D-04 (getUserLocale Phase 3 mock), D-05 (getLocale orchestrator), D-08 (unknown cookie value ignored)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Assumption A7 (getLocale NOT safe-wrapped, rationale), § Assumption A8 (getRequestLocale returns null on no match — single fallthrough point in getLocale)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/server/queries.ts`
    - src/modules/session/server/queries.ts (canonical server-query skeleton)
    - src/modules/intl/constants/locales.ts (consumed for SUPPORTED_LOCALES + DEFAULT_LOCALE)
    - src/modules/intl/helpers/accept-language.ts (consumed for matchAcceptLanguage)
    - src/constants/index.ts (consumed for LOCALE_COOKIE)
  </read_first>
  <action>
    Create `src/modules/intl/server/queries.ts` copying the verbatim shape from the `<interfaces>` block. Concrete invariants:

    1. **File header** — Start with `"use server";` (per src/modules/AGENTS.md § server/ — every file in server/ begins with the directive).

    2. **Imports** — Exactly 7 lines (one import block, no blank lines between):
       - `import { cookies, headers } from "next/headers";` — Next 16 async API; both must be awaited.
       - `import { LOCALE_COOKIE } from "@/constants";` — alias to barrel (Phase 3 plan 01 added this export).
       - `import { Logger } from "@/services/logger";` — convention even if not used in this file (per src/modules/AGENTS.md skeleton; instantiating the logger is the consistency contract).
       - `import { safe } from "@/services/safe";` — used by getUserLocale + getRequestLocale.
       - `import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";` — single import combining runtime + type from the same source-of-truth file.
       - `import { matchAcceptLanguage } from "../helpers/accept-language";` — relative import within the module.

       NO import of `Exception` (we don't throw business errors in queries — safe() handles unexpected throws). NO import of `authorization` from `@/modules/session/server/queries` — that's the Phase 8 TODO; leave the comment in-place per RESEARCH Example 1.

    3. **Logger declaration** — `const logger = new Logger("intl/queries");` (Phase 1 D-3 pattern `module/file`). Unused in v1 (no logger calls in the simple implementations) but instantiated for consistency + future unexpected-error logging when Phase 8 wires authorization.

    4. **Three named exports** in this order (matches RESEARCH Example 1):
       - `getUserLocale = safe(async (): Promise<SupportedLocale | null> => { ... return null; });` — returns null in Phase 3 (mock). Include the `// TODO Phase 8:` comment verbatim explaining how Phase 8 will populate it.
       - `getRequestLocale = safe(async (): Promise<SupportedLocale | null> => { ... });` — reads cookie, validates against SUPPORTED_LOCALES, falls back to Accept-Language matcher.
       - `getLocale = async function(): Promise<SupportedLocale> { ... return DEFAULT_LOCALE; }` — orchestrator. **NOT safe-wrapped** (RESEARCH A7). Non-nullable return type. No try/catch (the wrapped helpers already handle errors).

    5. **D-08 invariant** (cookie value not in SUPPORTED_LOCALES is ignored, NOT auto-cleared) — the check `(SUPPORTED_LOCALES as readonly string[]).includes(cookieValue)` does exactly this. Do NOT call `cookieStore.delete(LOCALE_COOKIE)` when invalid — that would mutate state in a query (forbidden — cookies().delete only in actions/route handlers, mirrors Pitfall 5).

    6. **Type cast `as readonly string[]`** is necessary because `SUPPORTED_LOCALES` is `readonly ["en", "es"]` and `Array.includes` on a `readonly ("en"|"es")[]` doesn't accept a `string` argument under strict mode. The cast is safe (we're only reading, not writing).

    7. **`as SupportedLocale` cast on cookieValue** is safe AFTER the includes check passed (TS narrowing limitation with `as readonly string[]` cast above).

    8. **JSDoc en espanol** verbatim from RESEARCH Example 1 for each function (3 blocks).

    Conventions:
    - Tabs/4-wide
    - Named exports only
    - Semicolons
    - 180 col
  </action>
  <verify>
    <automated>test -f src/modules/intl/server/queries.ts &amp;&amp; grep -q '^"use server";' src/modules/intl/server/queries.ts &amp;&amp; grep -q 'import { cookies, headers } from "next/headers"' src/modules/intl/server/queries.ts &amp;&amp; grep -q 'import { LOCALE_COOKIE } from "@/constants"' src/modules/intl/server/queries.ts &amp;&amp; grep -q 'new Logger("intl/queries")' src/modules/intl/server/queries.ts &amp;&amp; grep -q '^export const getUserLocale = safe' src/modules/intl/server/queries.ts &amp;&amp; grep -q '^export const getRequestLocale = safe' src/modules/intl/server/queries.ts &amp;&amp; grep -q '^export async function getLocale' src/modules/intl/server/queries.ts &amp;&amp; grep -q 'return DEFAULT_LOCALE' src/modules/intl/server/queries.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - First line of file is `"use server";` (verified by `head -1 src/modules/intl/server/queries.ts | grep -c '^"use server";'` returning 1)
    - `grep -c '^export ' src/modules/intl/server/queries.ts` returns 3 (three exports)
    - `grep -c '^export const getUserLocale = safe(async' src/modules/intl/server/queries.ts` returns 1
    - `grep -c '^export const getRequestLocale = safe(async' src/modules/intl/server/queries.ts` returns 1
    - `grep -c '^export async function getLocale' src/modules/intl/server/queries.ts` returns 1 (NOT `safe(` — D-05 + A7)
    - `grep -c 'await cookies()' src/modules/intl/server/queries.ts` returns 1 (Next 16 async API)
    - `grep -c 'await headers()' src/modules/intl/server/queries.ts` returns 1
    - `grep -c 'matchAcceptLanguage' src/modules/intl/server/queries.ts` returns 1 (one call site)
    - `grep -c 'TODO Phase 8' src/modules/intl/server/queries.ts` returns 1 (D-04 carry-forward note preserved)
    - `grep -c 'SUPPORTED_LOCALES' src/modules/intl/server/queries.ts` >= 2 (cookie validation + matcher invocation)
    - `grep -c 'return DEFAULT_LOCALE' src/modules/intl/server/queries.ts` returns 1 (final fallback)
    - `grep -c 'Exception' src/modules/intl/server/queries.ts` returns 0 (no Exception throws — queries don't have business errors)
    - `grep -c 'cookieStore.delete' src/modules/intl/server/queries.ts` returns 0 (D-08: ignore, don't delete invalid cookies)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0 (intl is infra, can import from `@/constants` + `next/headers`)
  </acceptance_criteria>
  <done>
    Three exports exist with the documented shapes. `getLocale` orchestrates the four-step fallback. `getUserLocale` returns null (Phase 3 mock). `getRequestLocale` reads cookie + Accept-Language. File compiles + lints clean.
  </done>
</task>

<task type="auto">
  <name>Task 2: Runtime smoke — verify getLocale falls through to DEFAULT_LOCALE without request context</name>
  <files>(verification only — no edits)</files>
  <read_first>
    - src/modules/intl/server/queries.ts (Task 1 result)
  </read_first>
  <action>
    Server queries that call `cookies()` and `headers()` REQUIRE a Next request context — they cannot be invoked from a plain bun script (will throw `Error: cookies() was called outside a request scope`). So the smoke is limited to import-side verification (proves module evaluates + exports are functions/async-functions). Full integration verification happens implicitly when `bun build` succeeds (the plan 03-08 root layout calls `getMessages()` -> `getRequestConfig` -> `getLocale` during build prerender of static routes — for dynamic routes the runtime test happens on first request).

    Bun smoke:
    ```bash
    bun -e "
    import { getUserLocale, getRequestLocale, getLocale } from '@/modules/intl/server/queries';
    if (typeof getUserLocale !== 'function') process.exit(1);
    if (typeof getRequestLocale !== 'function') process.exit(1);
    if (typeof getLocale !== 'function') process.exit(1);
    // getUserLocale is safe-wrapped and Phase 3 mock returns null unconditionally — safe to invoke without request context.
    const [err, val] = await getUserLocale();
    if (err !== null || val !== null) {
      console.error('getUserLocale Phase 3 mock should return [null, null]', err, val);
      process.exit(1);
    }
    console.log('queries module + getUserLocale mock OK');
    "
    ```

    Expected: exit 0 with `queries module + getUserLocale mock OK`. Note we do NOT call `getRequestLocale()` or `getLocale()` directly here — both invoke `cookies()`/`headers()` which throw outside a request scope. Their behavior is asserted indirectly when `bun build` succeeds and integration-tested when plan 03-13 extends `check-foundations.ts`.
  </action>
  <verify>
    <automated>bun -e "import { getUserLocale, getRequestLocale, getLocale } from '@/modules/intl/server/queries'; if (typeof getUserLocale !== 'function' || typeof getRequestLocale !== 'function' || typeof getLocale !== 'function') process.exit(1); const [e, v] = await getUserLocale(); if (e !== null || v !== null) process.exit(1); console.log('OK')"</automated>
  </verify>
  <acceptance_criteria>
    - Module evaluates without error (imports resolve clean — proves the cross-infra chain works)
    - `getUserLocale()` Phase 3 mock returns `[null, null]` (no error, null value — Phase 8 will replace the body)
    - Bun smoke exits 0
  </acceptance_criteria>
  <done>
    Module loads, three symbols are functions, Phase 3 mock returns null cleanly. The cookie/header-dependent paths are deferred to integration verification in plan 03-08 (root layout build) and plan 03-13 (smoke check extension).
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| HTTP request -> server | Both cookie and Accept-Language are attacker-controlled |
| getRequestLocale -> matchAcceptLanguage | Validates and degrades cleanly |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-07-01 | T (Tampering) | Attacker sets cookie to invalid locale | mitigate | D-08 ignores unknown cookie values and falls through. The cookie value never reaches Mongoose (only set via the validated setLocale action) so no DB corruption risk. |
| T-03-07-02 | T (Tampering) | Attacker sends crafted Accept-Language header | mitigate | matchAcceptLanguage (plan 03-03) is hardened: NaN/out-of-range q-values rejected, wildcard returns null, header length bounded by Next framework. |
| T-03-07-03 | I (Info disclosure) | Locale resolution chain leaks server logic | accept | The chain is publicly documented (CONTEXT D-03) — there's no secret about it. Reading a public cookie + Accept-Language is industry-standard behavior. |
| T-03-07-04 | D (DoS) | cookies()/headers() async cost per request | accept | Inherent to cookie-mode (RESEARCH Pitfall 1). Already a known cost of the architecture choice (D-50). Documented in AGENTS.md update (plan 03-12). |
| T-03-07-05 | E (EoP) | getLocale escapes safe() wrapping | accept | RESEARCH A7 — getLocale orchestrates already-safe-wrapped helpers and returns non-nullable. It has no try/catch surface because the only failure modes are exceptional (cookies/headers throwing outside request context) and would be unrecoverable. If the helpers fail, getLocale falls to DEFAULT_LOCALE — safe by design. |
</threat_model>

<verification>
- All grep gates in Task 1 acceptance pass
- Task 2 bun smoke prints `OK` and exits 0
- `bun lint` exits 0 (intl/server/queries.ts can import from `@/constants` + `next/headers` per boundaries config)
- `npx tsc --noEmit` exits 0
- `bun build` exits 0 (proves the file participates in the production graph cleanly)
- Module-level invariants (manual code review):
  - getUserLocale: TODO Phase 8 comment present
  - getRequestLocale: D-08 cookie-validation branch present, no cookies().delete() call
  - getLocale: NOT wrapped in safe(), returns DEFAULT_LOCALE as final fallback
</verification>

<success_criteria>
- 3 exports: getUserLocale, getRequestLocale, getLocale
- getLocale orchestrates the 4-step chain returning a non-nullable SupportedLocale
- Cookie-mode invariant (D-08): unknown cookie values do NOT auto-clear, they fall through silently
- Compatible with next-intl 4 getRequestConfig contract (Phase 03-08 will consume getLocale from src/i18n/request.ts)
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-07-SUMMARY.md` documenting: (1) the three function signatures, (2) the safe-wrapped vs un-wrapped split rationale (A7), (3) the Phase 8 TODO for authorization integration, (4) confirmation that no body throws Exception (queries are read-only and the safe wrapper handles cookies/headers failures).
</output>
