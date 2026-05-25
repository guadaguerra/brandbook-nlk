# Phase 3: Internationalization (cookie-based, no URL routing) - Research

**Researched:** 2026-05-25
**Domain:** i18n with next-intl 4 in "no URL routing" mode + native `Intl.*` formatter helpers + validate.ts shape refactor
**Confidence:** HIGH on next-intl 4 API + Intl.* native behaviors; MEDIUM on Turbopack dynamic-import HMR (known regression with non-build-breaking workaround); HIGH on Next 16 cookies() API.

---

## Summary

Phase 3 wires next-intl 4 into the template in the lesser-documented "no URL routing" mode (locale resolved per-request via `getRequestConfig`, no `/[locale]/` segments). All major design decisions are locked in CONTEXT.md (D-01..D-44); this research drills into the bespoke details that the planner needs but that are not well-covered by canonical docs.

**Five verified-against-source findings drive the plan:**

1. **`getRequestConfig` with `cookies()` works in Next 16** — next-intl wraps its execution in React's `cache()`, and `cookies()` is async in Next 16 (returns a `Promise<ReadonlyRequestCookies>`). Reading the cookie **opts the request into dynamic rendering**, but for a template that already serves user-personalized content, this is the desired behavior. `setRequestLocale` is **NOT needed** in cookie-mode; it's only required to recover static rendering when using URL routing.
2. **next-intl 4 peer dependency officially supports React 19 + Next 16** (verified via `npm view next-intl peerDependencies`). Plugin works with `reactCompiler: true` — no known interactions.
3. **`NextIntlClientProvider` auto-inherits `locale`, `messages`, `timeZone`, `formats`, `now`** from the server context when rendered in a Server Component (App Router default). The CONTEXT.md D-27 example explicitly passes `locale` and `messages` — that's still valid, just redundant. **Recommendation: keep them explicit** for audit-by-inspection.
4. **Dynamic message import `await import(\`../../messages/${locale}.json\`)` works in Next 16 builds** (production + dev), but Turbopack has a known HMR regression (#91768): only the *first* edit to a JSON file triggers HMR; subsequent edits are silent until restart. Production builds are unaffected. No code change needed for v1; document the gotcha.
5. **The hand-rolled Accept-Language matcher** can be ~30 LOC of TypeScript that matches the semantics of `@formatjs/intl-localematcher`'s "lookup" algorithm (NOT the "best fit" / CLDR-distance variant). Reference implementation provided below; cross-checked against `accept-language-parser` regex.

**Primary recommendation:** Follow CONTEXT.md D-01..D-44 verbatim. The hand-rolled matcher in `helpers/accept-language.ts` should follow the reference implementation in § Pattern 1 below. Cache `Intl.NumberFormat` / `Intl.DateTimeFormat` instances inside the helpers using a `Map` keyed on `JSON.stringify({locale, options})` to recover the ~50× perf delta documented by `intl-format-cache` — but only if a real screen exercises the helpers in a hot path. For Phase 3 v1 the helpers can ship without caching and add it later.

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| **I18N-01** | next-intl integrated in "no i18n routing" mode — locale from cookie → Accept-Language → DEFAULT_LOCALE, no `/[locale]/` segments. | § Pattern 1 (no-routing `getRequestConfig`), § Pattern 2 (Accept-Language matcher), § Pitfall 1 (static rendering implications). |
| **I18N-02** | Module `src/modules/intl/` with `server/queries.ts` (`getLocale()`, `getUserLocale()`, `getRequestLocale()`), `client/locale-switcher.tsx`, `server/validator.ts`, constants. | § Pattern 3 (module structure with infra-import rules), § Code Examples (queries + actions). |
| **I18N-03** | Bridge zod → i18n: validate returns `Exception.details.fields` flat object (key=`path.join(".")`, value=message key). **No server-side translation — frontend resolves keys.** Original I18N-03 wording said "validate resolves the keys" but CONTEXT D-13..D-15 explicitly inverted this; the new contract is what the planner implements. | § Pattern 4 (validate.ts refactor shape), § Pitfall 4 (zod path number elements). |
| **I18N-04** | Dictionaries `messages/en.json` + `messages/es.json` with auth/db/errors/ui/settings namespaces. | § Pattern 5 (catalog structure), § Pitfall 3 (dynamic import + Turbopack HMR). |
| **I18N-05** | `<LocaleSwitcher />` (client) that writes cookie via server action + dispatches revalidate. | § Pattern 6 (setLocale action + LocaleSwitcher), § Pitfall 5 (cookies() in Server Components vs Server Actions). |
| **I18N-06** | `/settings/language` page using the switcher. **Phase 3 entrega solo el building block standalone** (D-32, D-33); the page UI itself lands in Phase 9. Phase 3 satisfies I18N-06 by providing the components + action; Phase 9 mounts. | § Pattern 6 (LocaleSwitcher usage), CONTEXT D-32..D-33. |
</phase_requirements>

---

## Project Constraints (from CLAUDE.md / AGENTS.md)

These are non-negotiable directives that bound every implementation decision:

- **kebab-case files** — `accept-language.ts`, `locale-switcher.tsx`, `format-number.ts`. Identifiers/funciones in camelCase.
- **`safe()` + `Exception` + `Logger` + `validate` pattern** mandatory for every server action/query (AGENTS.md § "Patrones obligatorios"). `setLocale` follows this exactly.
- **Auth gate**: server actions that touch user state call `authorization()` BEFORE `validate()`. In `setLocale`, `authorization()` is called **after** validation because the validation runs unconditionally but the DB write only happens if there's a session — confirm this nuance with the planner (D-30 step order).
- **`ExceptionCode` closed enum** — Phase 3 introduces no new codes. Validation errors use the existing `INVALID_REQUEST_BODY` / 400.
- **Zod messages = i18n keys** — already convention (`auth.email.required`). Phase 3 extends to `intl.locale.invalid`.
- **No `process.env` outside `src/constants/environments.ts`** — `LOCALE_COOKIE` is derived from `APP_NAME` and lives in `src/constants/index.ts` (D-10), not in `environments.ts`.
- **No data access outside `@/modules/database`** — `setLocale` calls `db.Users.findOneAndUpdate` directly (D-30), which is fine because `database/` exports `db`.
- **No cross-imports between domain modules** — enforced by `eslint-plugin-boundaries`. Phase 3 adds `src/modules/intl/**` to the `infra` list in `eslint.config.mjs` (D-22, Phase 1 D-20).
- **`services/validate.ts` MUST NOT import from `modules/intl/`** — services → modules boundary preserved. The refactor is shape-only.
- **JSDoc en español** for primitives/services where it clarifies intent (CONVENTIONS).

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Locale resolution (per request) | Backend / server query (`getLocale()` in `intl/server/queries.ts`) | — | Cookie + Accept-Language are HTTP-request data; the server is the single source of truth. Client uses `useLocale()` which reads server-hydrated context. |
| Locale persistence (cookie write) | Backend / server action (`setLocale` in `intl/server/actions.ts`) | — | `cookies().set()` is forbidden in Server Components; only Server Actions and Route Handlers can mutate cookies (verified against Next 16 docs). |
| User-preference sync (`user.locale`) | Backend / server action — calls `db.Users.findOneAndUpdate` | — | Database write requires the `db` namespace, server-only. |
| Translation rendering (server components) | Backend / `getTranslations()` from `next-intl/server` | — | RSC executes server-side; no provider context needed (next-intl reads from React `cache()`). |
| Translation rendering (client components) | Frontend server (RSC layout wraps in `<NextIntlClientProvider>`) → Browser / client component reads via `useTranslations()` | — | The provider hydrates the client with messages serialized from the server. |
| Locale switcher UI | Browser / client component (`'use client'`) | Backend (invokes `setLocale` server action) | UI interaction must be client-side; the persistence is delegated to a server action. |
| Native format helpers (`formatDate`, `formatCurrency`...) | Pure helpers (work in both tiers) | — | They're stateless wrappers around `Intl.*` — usable from any execution context. Caller passes `locale` explicitly (D-40). |
| Accept-Language parsing | Pure helper (`helpers/accept-language.ts`) | Used by backend `getRequestLocale()` | Stateless string parsing; could in theory run anywhere but only consumed server-side. |

---

## Standard Stack

### Core (verified against `node_modules` + npm registry on 2026-05-25)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| `next-intl` | `^4.11.1` (latest stable: `4.12.0` released 2026-05-13) | i18n primitives — `getRequestConfig`, `NextIntlClientProvider`, `useTranslations`, `getTranslations`, `useLocale`, `getLocale`, `getMessages`, `createNextIntlPlugin`. | Only library with first-class App Router + Server Components support. Already pinned in init research SUMMARY.md. Peer deps officially support `react: ^19.0.0` and `next: ^16.0.0` (verified `npm view next-intl peerDependencies`). [VERIFIED: npm view next-intl, 2026-05-25] |
| `Intl.*` (native) | ES2020+ | `Intl.NumberFormat`, `Intl.DateTimeFormat`, `Intl.RelativeTimeFormat`, `Intl.ListFormat` — formatter helpers (D-40..D-44). | Zero deps, ships in every Node 18+ and modern browser. Native runtime data (CLDR-backed). [VERIFIED: MDN reference] |

**Verified versions (npm registry, 2026-05-25):**
- `next-intl@4.12.0` published 2026-05-13. CONTEXT.md pin `^4.11.1` is safe: minor releases follow semver, 4.12 was a minor bump.
- next-intl ships `@formatjs/intl-localematcher@^0.8.1` and `negotiator@^1.0.0` as direct dependencies (they're used internally for the locale negotiation in routing mode). This means: **even though our hand-rolled matcher avoids depending on them directly, they will already be in `node_modules` after `bun add next-intl`.** This is fine — we still own our matcher's source for audit-by-inspection. [VERIFIED: npm view next-intl dependencies]

**Install command (single line for Phase 3):**

```bash
bun add next-intl@^4.11.1
```

### Supporting (no install required)

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `next/headers` (`cookies`, `headers`) | bundled with Next 16.2.6 | Async accessors for HTTP request cookies/headers in server contexts. | Inside `getRequestConfig`, server queries, server actions. **Both are `async` in Next 16 — must `await`** (verified against `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md`). |
| `next/cache` (`revalidatePath`) | bundled with Next 16.2.6 | Invalidate cached output after `setLocale` runs so the next render uses the new locale. | `setLocale` action calls `revalidatePath("/")` after writing the cookie (D-31 nota implícita — owner specified "dispara revalidate via server action"). |

### Alternatives Considered

| Instead of | Could Use | Why Rejected |
|------------|-----------|--------------|
| Hand-rolled Accept-Language matcher | `@formatjs/intl-localematcher` (will be in `node_modules` anyway as transitive of next-intl) | CONTEXT D-07 explicit: keep vendor lock-in minimal. Auditing 30 LOC of our own matcher is faster than auditing the library's algorithm. The two semantics are equivalent for the "lookup" mode we need (see § Pattern 2 cross-check). |
| Hand-rolled formatter helpers | `useFormatter()` / `getFormatter()` from next-intl | CONTEXT D-40: same API server + client without provider context. next-intl's formatter requires `useFormatter()` (client, needs provider) or `getFormatter()` (server, needs request context) — bifurcates the API. Pure helpers work everywhere. Loss is the `messages.json` `formats: {}` preset binding — deferred (CONTEXT § Deferred). |
| `intl-format-cache` (memoization of `Intl.*` instances) | Use it directly | ~50× perf delta is real for hot paths, but Phase 3 v1 has no measured hot path. Add caching when (and if) a measured screen needs it. [CITED: intl-format-cache benchmarks] |
| `setRequestLocale(locale)` to recover static rendering | Use it everywhere | CONTEXT decided cookie-mode (D-06) → reading the cookie in `getRequestConfig` already opts the request into dynamic rendering. `setRequestLocale` only helps in URL routing mode. See § Pitfall 1. |

---

## Architecture Patterns

### System Architecture Diagram

```text
                    ┌──────────────────────────────────┐
   HTTP Request →   │  Next.js Server (Node runtime)   │
   (cookie +        └──────────────────┬───────────────┘
    Accept-Lang)                       │
                                       ▼
                    ┌──────────────────────────────────┐
                    │  src/i18n/request.ts             │
                    │  getRequestConfig(async () => {  │
                    │    const locale = await getLocale()
                    │    const messages = await import(...)
                    │    return { locale, messages }   │
                    │  })                              │
                    └──────────────────┬───────────────┘
                                       │ React.cache() — request-scoped
                                       ▼
                    ┌──────────────────────────────────┐
                    │  src/modules/intl/server/queries │
                    │  getLocale() — orchestration:    │
                    │    1. getUserLocale() (session)  │─→ mock returns null in v1
                    │    2. cookie LOCALE_COOKIE       │
                    │    3. matchAcceptLanguage(hdr)   │
                    │    4. DEFAULT_LOCALE             │
                    └──────────────────┬───────────────┘
                                       │
              ┌────────────────────────┼────────────────────────┐
              ▼                        ▼                        ▼
    ┌─────────────────┐      ┌─────────────────┐     ┌──────────────────┐
    │ getTranslations │      │  RootLayout     │     │ Server Component │
    │ (RSC, server-  │      │ <NextIntlClient │     │  uses formatDate │
    │  side directly)│      │  Provider>      │     │ (locale, opts)   │
    └─────────────────┘      └────────┬────────┘     └──────────────────┘
                                      │ hydrates messages → client context
                                      ▼
                            ┌──────────────────────┐
                            │  Client Components   │
                            │  useTranslations()   │
                            │  useLocale()         │
                            │  <LocaleSwitcher/>   │
                            └──────────┬───────────┘
                                       │ onChange → server action
                                       ▼
                            ┌──────────────────────┐
                            │  setLocale (action)  │
                            │  1. validate body    │
                            │  2. cookies().set()  │
                            │  3. authorization()? │
                            │  4. db.Users.update  │
                            │  5. revalidatePath() │
                            └──────────────────────┘
```

### Recommended Project Structure (verbatim from CONTEXT D-20)

```
src/modules/intl/
├── index.ts                       # barrel
├── server/
│   ├── actions.ts                 # setLocale
│   ├── queries.ts                 # getLocale, getUserLocale, getRequestLocale
│   └── validator.ts               # SetLocaleBody (z.enum)
├── client/
│   └── locale-switcher.tsx        # <LocaleSwitcher />
├── constants/
│   └── locales.ts                 # SUPPORTED_LOCALES, DEFAULT_LOCALE, SupportedLocale
├── helpers/
│   ├── accept-language.ts
│   ├── format-number.ts
│   ├── format-date.ts
│   ├── format-list.ts
│   └── index.ts                   # barrel
├── types/
│   └── locale.ts
└── interfaces/                    # placeholder (per module-AGENTS convention)
```

Plus:
- `src/i18n/request.ts` — next-intl entry point (outside the module by convention)
- `messages/en.json`, `messages/es.json` — at project root

### Pattern 1: `getRequestConfig` with cookies() in no-routing mode

**What:** Read locale per request, return `{ locale, messages }`. No `requestLocale` parameter (that's for URL-routing mode).

**When to use:** Always in cookie-mode setup. Single file.

**Source-verified example** (next-intl 4 docs `/getting-started/app-router/without-i18n-routing` + Next 16 `cookies.md`):

```ts
// src/i18n/request.ts
import { getRequestConfig } from "next-intl/server";
import { getLocale } from "@/modules/intl/server/queries";

export default getRequestConfig(async () => {
    const locale = await getLocale();

    return {
        locale,
        messages: (await import(`../../messages/${locale}.json`)).default,
    };
});
```

**Gotchas (HIGH confidence):**
- `getRequestConfig` runs via React `cache()` — called **at most once per request**, even if 50 server components call `useTranslations()`. Verified: [next-intl docs](https://next-intl.dev/docs/usage/configuration) "The configuration object is created once for each request by internally using React's cache".
- Reading `cookies()` inside `getRequestConfig` **opts the entire route into dynamic rendering**. For this template (auth-aware, personalized content) this is the correct behavior, but it means `force-static` pages will fail — document in AGENTS.md.
- `getRequestConfig` is async — return value is `Promise<{locale, messages, ...}>`. The `locale` field **MUST be returned** in next-intl 4 even when not using URL routing (verified: [next-intl 4.0 blog](https://next-intl.dev/blog/next-intl-4-0) "Require locale to be returned from getRequestConfig").
- Cookie read uses Next 16 async API: `await cookies()` — never the legacy sync form.
- If the cookie value is not in `SUPPORTED_LOCALES`, the helper returns null and `getLocale()` falls through to Accept-Language → `DEFAULT_LOCALE` (CONTEXT D-08).

### Pattern 2: Accept-Language matcher (hand-rolled, ~30 LOC)

**What:** Parse the HTTP `Accept-Language` header, sort directives by quality factor, return the first directive that matches a `SUPPORTED_LOCALES` entry (exact match first, language-prefix match second). Return `null` if no match.

**When to use:** Inside `getRequestLocale()`, after the cookie path returns null.

**Reference implementation** (cross-checked against `accept-language-parser`'s regex and `@formatjs/intl-localematcher`'s "lookup" algorithm):

```ts
// src/modules/intl/helpers/accept-language.ts
import type { SupportedLocale } from "../types/locale";

/**
 * Parsea el header Accept-Language y devuelve el primer locale soportado.
 * Implementa la semántica del "lookup" matcher (RFC 4647 § 3.4): exact match
 * primero, language-prefix match después, sin "best-fit" CLDR distance.
 *
 * @example
 *   matchAcceptLanguage("es-AR,es;q=0.9,en;q=0.8", ["en", "es"]) // "es"
 *   matchAcceptLanguage("fr-FR,fr;q=0.9", ["en", "es"])          // null
 *   matchAcceptLanguage("", ["en", "es"])                        // null
 *   matchAcceptLanguage("*", ["en", "es"])                       // null (wildcard ignored — fallback)
 */
export function matchAcceptLanguage(
    header: string | null | undefined,
    supported: readonly SupportedLocale[],
): SupportedLocale | null {
    if (!header) return null;

    // 1. Parse directives: "es-AR;q=0.9" → { tag: "es-AR", q: 0.9 }
    const directives = header
        .split(",")
        .map((raw, idx) => {
            const [tagRaw, ...params] = raw.trim().split(";");
            const tag = tagRaw?.trim().toLowerCase();
            if (!tag || tag === "*") return null;

            // q-value (default 1.0 per RFC 7231). Reject NaN and out-of-range.
            let q = 1.0;
            for (const p of params) {
                const [k, v] = p.split("=").map((s) => s.trim());
                if (k === "q" && v !== undefined) {
                    const parsed = parseFloat(v);
                    if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) q = parsed;
                }
            }
            // Skip q=0 (explicit "don't want")
            if (q === 0) return null;

            return { tag, q, idx };
        })
        .filter((d): d is { tag: string; q: number; idx: number } => d !== null)
        // Sort by q DESC; ties broken by original position (preserve user intent).
        .sort((a, b) => b.q - a.q || a.idx - b.idx);

    // 2. For each directive, try exact match against supported, then prefix match.
    const supportedLower = supported.map((s) => s.toLowerCase());
    for (const { tag } of directives) {
        // Exact match (e.g. "es" against ["en", "es"])
        const exact = supportedLower.indexOf(tag);
        if (exact !== -1) return supported[exact];

        // Prefix match: "es-AR" → "es"
        const primary = tag.split("-")[0];
        if (primary && primary !== tag) {
            const prefix = supportedLower.indexOf(primary);
            if (prefix !== -1) return supported[prefix];
        }
    }

    return null;
}
```

**Semantic cross-check with `@formatjs/intl-localematcher`:**

| Input | Our matcher | `@formatjs/intl-localematcher` (lookup mode) | Match? |
|-------|-------------|----------------------------------------------|--------|
| `"es-AR,es;q=0.9,en;q=0.8"` with `["en","es"]` | `"es"` (es-AR prefix-matches es; q=1.0 wins) | `"es"` | ✓ |
| `"fr-FR,en-GB;q=0.8"` with `["en","es"]` | `"en"` (en-GB prefix-matches en) | `"en"` | ✓ |
| `"de-DE"` with `["en","es"]` | `null` | falls back to defaultLocale arg | Equivalent (we let caller decide fallback) |
| `""` | `null` | error/default | ✓ |
| `"es;q=0.5,en;q=0.9"` | `"en"` (higher q wins) | `"en"` | ✓ |
| `"*"` | `null` | matches anything | **DIFFERENT** — intentional; wildcard should not auto-pick a locale, fall through to DEFAULT_LOCALE per CONTEXT D-03 |

[VERIFIED: cross-checked against accept-language-parser source code (raw github) and TC39 proposal-intl-localematcher]

**Pitfalls:**
- Don't trust q-values blindly — clamp to `[0, 1]` and reject `NaN` (some old user-agents send malformed). Implementation above does this.
- Stable sort matters when multiple directives share a q — preserve original position to honor user intent (e.g., `en,es` puts `en` first even though both default to q=1.0).
- Case-insensitive comparison (HTTP spec) — both sides lowercased.
- The accept-language-parser regex `/((([a-zA-Z]+(-[a-zA-Z0-9]+){0,2})|\*)(;q=[0-1](\.[0-9]+)?)?)*/g` is broken in subtle ways (greedy `*`, empty matches) — **do not copy it**. Our split-based parser is cleaner and easier to audit.

### Pattern 3: Module structure with infra-import rules

**What:** `intl/` joins `database/` and `session/` as the third infra module (CONTEXT D-22). Domain modules consume it; it consumes other infra (database for the user.locale sync) but never domain modules.

**ESLint config update** (mandatory — Phase 1 D-20 explicit):

```js
// eslint.config.mjs — settings.boundaries/elements
// MUST insert "intl" BEFORE the catch-all domain pattern
{ type: "infra", pattern: "src/modules/database/**" },
{ type: "infra", pattern: "src/modules/session/**" },
{ type: "infra", pattern: "src/modules/intl/**" },            // ← NEW
{ type: "domain", pattern: "src/modules/*/**" },              // catch-all (first-match-wins)
```

Without this, `intl/` would be classified as `domain`, and `database/users/model.ts` importing `SUPPORTED_LOCALES` from `intl/constants/locales` would be a lint error (infra → domain forbidden).

### Pattern 4: `validate.ts` shape refactor (D-13..D-15)

**What:** Convert `details.params: [[path, message], ...]` (tuple array) to `details.fields: Record<string, string>` (flat object keyed by `path.join(".")`).

**Source-verified shape** (current vs new):

```ts
// CURRENT (src/services/validate.ts:21-22)
const issues = validated.error.issues.map((issue) => [issue.path, issue.message]);
const error = new Exception("INVALID_REQUEST_BODY", 400, { params: issues });

// NEW (Phase 3)
const fields: Record<string, string> = {};
for (const issue of validated.error.issues) {
    const key = issue.path.map(String).join(".");
    // Duplicate-path policy: FIRST issue wins (zod emits in schema order; first
    // is usually the most specific/actionable). LAST-wins would mask required
    // checks with type-coercion errors.
    if (!(key in fields)) fields[key] = issue.message;
}
const error = new Exception("INVALID_REQUEST_BODY", 400, { fields });
```

**Key implementation decisions (with rationale):**

| Question | Answer | Why |
|----------|--------|-----|
| `path` can contain `number` (Zod 4: `(string \| number)[]`) — how to join? | `path.map(String).join(".")` — yields `"items.0.name"` | Simpler than `items[0].name`; client-side consumers parse with `.split(".")` which is symmetric. Discuss with planner if owner prefers bracket notation. |
| Empty path (root-level issue) | `""` (empty string key) | Acceptable; consumer treats as form-level error. Alternative: skip & put in `details.message`. Recommend keeping empty key for symmetry. |
| Duplicate paths | First-wins (loop guards with `if (!(key in fields))`) | Zod emits in schema order; first issue is usually most actionable (`required` before `min_length`). |
| Empty `issues` array | Don't construct Exception — code path doesn't reach (only entered on `validated.error`). | N/A |
| Should `details.fields` be `undefined` when there's no validation error? | The action never gets to the masked shape because validate returns early. From client perspective: `exception.details?.fields ?? {}` — treat as optional Record. | Owner-specified pattern (CONTEXT § Specifics). |
| `details.params` consumers in current codebase? | `grep` reveals zero readers — `Exception.details.params` is never consumed (only written by validate). Migration is risk-free. | Audit pre-implementation step. |

**`validate.ts` does NOT import next-intl** — verified in CONTEXT D-13. The shape is pure refactor; the i18n key stays as the zod-supplied string, the client component resolves via `useTranslations()`.

### Pattern 5: Catalog structure + dynamic import

**What:** Two flat JSON files, nested per CONTEXT D-36 namespace structure. Dynamic import via string template.

**Source-verified pattern** (template literal in `await import()`):

```ts
// inside getRequestConfig
messages: (await import(`../../messages/${locale}.json`)).default
```

**Gotchas:**
- Webpack and Turbopack both **support template-literal dynamic imports for builds** (verified: Next 16 docs + community examples). Production builds work.
- **Turbopack HMR regression (#91768, opened 2026-03-21):** only the *first* edit to a JSON file triggers HMR. Subsequent edits are silent until the dev server is restarted or the user switches to `next dev --webpack`. Document this in AGENTS.md § i18n.
- File path resolution: `../../messages/${locale}.json` resolves relative to `src/i18n/request.ts` → root `/messages/{locale}.json`. Confirm planner uses this path; aliases like `@/messages/...` are reported broken in Turbopack (older issue #61279) so the relative path is safer.
- If a locale's JSON file is missing, `await import` throws a `MODULE_NOT_FOUND` error — uncaught it crashes `getRequestConfig` and produces a Next.js 500. Recovery: wrap the import in a try/catch and fall back to `DEFAULT_LOCALE`. CONTEXT does not specify this; **recommend planner adds the try/catch** as a defensive measure (every locale in `SUPPORTED_LOCALES` MUST have a corresponding file, but defense-in-depth catches typos and unsynced sets).

```ts
// Suggested defensive variant
export default getRequestConfig(async () => {
    const locale = await getLocale();
    try {
        return {
            locale,
            messages: (await import(`../../messages/${locale}.json`)).default,
        };
    } catch {
        return {
            locale: DEFAULT_LOCALE,
            messages: (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default,
        };
    }
});
```

### Pattern 6: `setLocale` action + `<LocaleSwitcher />`

**What:** A server action wrapped in `safe()` that validates, writes the cookie, optionally syncs `user.locale`, calls `revalidatePath`. A client component that calls it.

**Source-verified setLocale shape** (follows AGENTS.md mandatory pattern + Next 16 cookies API + CONTEXT D-30):

```ts
// src/modules/intl/server/actions.ts
"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";
import { db } from "@/modules/database";
import { authorization } from "@/modules/session/server/queries";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { validate } from "@/services/validate";
import { SetLocaleBody } from "./validator";

const logger = new Logger("intl/actions");

export const setLocale = safe(async (body: SetLocaleBody) => {
    try {
        // 1. Validate (no auth gate — locale change works for anonymous too).
        const [error, data] = await validate(SetLocaleBody, body);
        if (error) throw error;

        // 2. Write cookie.
        const cookieStore = await cookies();
        cookieStore.set(LOCALE_COOKIE, data.locale, {
            maxAge: LOCALE_COOKIE_MAX_AGE,
            httpOnly: false,              // UI no-secret (D-30 nota)
            sameSite: "lax",
            path: "/",
            // `secure` is auto-detected by Next per protocol — explicit not needed.
        });

        // 3. If logged in, sync user.locale.
        const [authError, auth] = await authorization();
        if (!authError && auth) {
            await db.Users.findOneAndUpdate({ uid: auth.user.uid }, { locale: data.locale });
        }

        // 4. Force re-render with new locale.
        revalidatePath("/", "layout");

        return { locale: data.locale };
    } catch (error) {
        if (Exception.isException(error)) throw error;
        logger.error("unexpected error in set locale", error);
        throw new Exception();
    }
});
```

**Source-verified validator** (CONTEXT D-34, zod 4 enum):

```ts
// src/modules/intl/server/validator.ts
import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "intl.locale.invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

> Note: zod 4 changed `z.enum`'s API to accept a tuple of literals + an options object. The old `z.enum(values, "errorMessage")` shorthand is gone; use `{ message: "..." }`. Verify in planner against `node_modules/zod/dist/...`.

**Source-verified LocaleSwitcher** (CONTEXT D-31, useLocale + useTransition for pending state):

```tsx
// src/modules/intl/client/locale-switcher.tsx
"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { setLocale } from "../server/actions";

export function LocaleSwitcher() {
    const current = useLocale() as SupportedLocale;
    const [isPending, startTransition] = useTransition();

    return (
        <select
            disabled={isPending}
            defaultValue={current}
            onChange={(e) => {
                const next = e.target.value as SupportedLocale;
                startTransition(async () => {
                    await setLocale({ locale: next });
                });
            }}
        >
            {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc} value={loc}>
                    {loc}
                </option>
            ))}
        </select>
    );
}
```

**Gotchas:**
- `revalidatePath("/", "layout")` — the second arg tells Next to invalidate the layout cache (which holds the `<html lang>` and the `<NextIntlClientProvider>` boundary). Without it, only the page is revalidated and the layout-level locale is stale.
- `cookies().set()` is **only valid in Server Actions and Route Handlers** (verified: Next 16 cookies.md "Setting cookies is not supported during Server Component rendering"). Our setLocale is a Server Action — compliant.
- Don't put `setLocale` import inside a Client Component that doesn't tree-shake the server-only `safe()` etc. — the `"use server"` boundary in actions.ts is what allows the cross-boundary call.
- `useTransition` gives UX continuity (no flash, disables select during round-trip).
- `useLocale()` returns the string `locale` — cast to `SupportedLocale` is safe because `getRequestConfig` always returns one of `SUPPORTED_LOCALES` (defensive: assert with `if (!SUPPORTED_LOCALES.includes(current))` if paranoid).

### Pattern 7: `NextIntlClientProvider` in root layout

**What:** Wrap `{children}` in `<NextIntlClientProvider>` from a Server Component. Auto-inherits `locale`, `messages`, `timeZone`, `formats`, `now` from `getRequestConfig` context.

**Source-verified pattern** (next-intl 4 docs + CONTEXT D-27):

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = { /* ... */ };

export default async function RootLayout({ children }: LayoutProps<"/">) {
    const locale = await getLocale();
    const messages = await getMessages();

    return (
        <html lang={locale} className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <body className="min-h-full">
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Session>{children}</Session>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
```

**Verified design choices:**
- **Provider ordering:** `<NextIntlClientProvider>` wraps `<Session>` (CONTEXT D-27). Either order works — neither depends on the other's context. Recommendation: intl OUTER so future modules that need both translations + session don't break if `<Session>` calls something locale-aware in its provider tree.
- **Explicit `locale={locale} messages={messages}` props:** next-intl 4 auto-inherits these from server context, but CONTEXT D-27 passes them explicitly. **Keep explicit** — audit-by-inspection: a reader sees what's passed without needing to know about magic context inheritance.
- **`<html lang={locale}>`** — required for accessibility (a11y) and SEO. `lang` value should be a BCP 47 tag; our `SupportedLocale` ("en", "es") values are valid BCP 47 primary tags.
- **No hydration mismatch** — server pre-renders the locale-correct messages; client hydrates with the same. Pitfall to watch: if a child component renders `new Date()` directly in JSX without `Intl.DateTimeFormat`, server-vs-client time differences will cause mismatches (general Next issue, not next-intl-specific). The formatter helpers (D-41..D-43) prevent this by always using `Intl.DateTimeFormat` with explicit options.
- **React Compiler:** verified peer dep `react: ^19.0.0`. No known interaction between next-intl 4 + `babel-plugin-react-compiler@1.0.0`. The provider passes plain serializable props (`messages` is a plain object); no callback identities to memoize.

### Pattern 8: Native `Intl.*` formatter helpers (D-40..D-44)

The CONTEXT specifies the signatures exactly (D-41..D-43). This research confirms the behavior choices:

**`Intl.DateTimeFormat` — "en" vs "en-US":**
- When you pass `"en"` (language-only), Node's V8/ICU resolves to the runtime's regional best-match. On Linux/macOS this typically resolves to `"en-US"` (MM/DD/YYYY). [CITED: MDN Intl.DateTimeFormat]
- **Recommendation:** for production deterministic output, use `"en-US"` explicitly. But since CONTEXT `SUPPORTED_LOCALES = ["en", "es"]` uses primary tags, the helpers will inherit runtime defaults. This is acceptable for v1; document in AGENTS.md that locale-tag-with-region is the migration path when users complain.

**`Intl.NumberFormat({style:"currency", currency:"ARS"})`:**
- Auto-uses the ISO 4217 minor-unit count for fraction digits. For ARS this is 2. No manual `minimumFractionDigits` needed. [CITED: MDN Intl.NumberFormat — "The default for currency formatting is the number of minor unit digits provided by the ISO 4217 currency code list"]

**`Intl.RelativeTimeFormat` — Date → relative helper:**
- The native `format(value, unit)` takes a number + unit ("second", "minute", ..., "year"). It does NOT take a Date directly.
- **Best-UX pattern**: a `formatRelative(from: Date, locale)` wrapper that computes the difference, picks the largest unit, and calls `format`:

```ts
// Suggested addition to format-date.ts (NOT in CONTEXT D-42 — propose to planner)
const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 60 * 60 * 24 * 365],
    ["month", 60 * 60 * 24 * 30],
    ["week", 60 * 60 * 24 * 7],
    ["day", 60 * 60 * 24],
    ["hour", 60 * 60],
    ["minute", 60],
    ["second", 1],
];

/** Convierte un Date a tiempo relativo respecto a `now`. Pasado = negativo, futuro = positivo. */
export function formatRelative(from: Date | string, locale: SupportedLocale, now: Date = new Date()): string {
    const fromDate = typeof from === "string" ? new Date(from) : from;
    const diffSec = Math.round((fromDate.getTime() - now.getTime()) / 1000);
    const absDiff = Math.abs(diffSec);
    const [unit, secondsInUnit] = RELATIVE_UNITS.find(([, s]) => absDiff >= s) ?? ["second", 1];
    const value = Math.round(diffSec / (secondsInUnit as number));
    return new Intl.RelativeTimeFormat(locale, { numeric: "auto" }).format(value, unit as Intl.RelativeTimeFormatUnit);
}
```

CONTEXT D-42 only specifies `formatRelativeTime(value, unit, locale)` (the raw wrapper). **Propose to planner:** add the `formatRelative(date, locale)` convenience as a second export — `formatRelativeTime` for power users, `formatRelative` for the 90% case. Decision belongs to owner.

**`Intl.ListFormat` defaults:**
- Default is `{ type: "conjunction", style: "long" }` → "A, B, and C" / "A, B y C".
- No known locale where the default surprises (Spanish + English both produce idiomatic output).

**Performance — should we cache `Intl.*` instances?**
- Yes by ~50× per benchmark (intl-format-cache). But irrelevant unless a single render constructs the same formatter > 100 times. For Phase 3 v1: skip caching, add `Map`-based memoization later if a profiler shows it.
- Concrete shape if needed later:

```ts
const cache = new Map<string, Intl.NumberFormat>();
function getNumberFormat(locale: string, options?: Intl.NumberFormatOptions) {
    const key = `${locale}|${JSON.stringify(options ?? {})}`;
    let fmt = cache.get(key);
    if (!fmt) {
        fmt = new Intl.NumberFormat(locale, options);
        cache.set(key, fmt);
    }
    return fmt;
}
```

### Anti-Patterns to Avoid

- **DON'T** call `setRequestLocale(locale)` in cookie-mode setup. It's a URL-routing-only API and adds no value when the cookie already opts the request into dynamic rendering. (Source: next-intl docs "with-i18n-routing#static-rendering")
- **DON'T** import next-intl primitives from `services/validate.ts`. Boundary violation; the refactor is shape-only (CONTEXT D-13).
- **DON'T** translate keys server-side and send strings to client. Client resolves via `useTranslations()` — preserves the option to swap keys, sets a single resolution point, keeps `validate.ts` pure. (CONTEXT D-15, owner declared.)
- **DON'T** use the legacy `unstable_setRequestLocale` import — it was renamed to `setRequestLocale` in next-intl 3.22 and the unstable export is removed in 4.x. (Source: next-intl 3.22 blog "marked stable").
- **DON'T** put `cookies().set()` in a Server Component or in `getRequestConfig`. Only Server Actions and Route Handlers can mutate cookies. (Source: Next 16 cookies.md.)
- **DON'T** rely on `cookies()` synchronous form. Next 16 made it async; CLAUDE.md FOUND-05 already enforces `await`.
- **DON'T** hand-roll a CLDR distance "best fit" matcher. The "lookup" semantics in § Pattern 2 are sufficient for v1's 2-locale set.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Locale negotiation framework (URL routing, prefix detection) | Custom proxy parsing | next-intl 4's plugin + getRequestConfig | We're NOT using URL routing — but if we were, hand-rolling locale prefix matching is a swamp. We're already using next-intl; consume its non-routing API. |
| ICU MessageFormat for plurals | Custom plural logic | next-intl's ICU support OR defer | CONTEXT § Out of scope: pluralization is deferred to v2. When it arrives, use next-intl's built-in ICU MessageFormat — don't build it. |
| Date / number / list formatting | Custom string concatenation | `Intl.*` native | CONTEXT D-40..D-44 already specifies. CLDR data weight is in the runtime, not your bundle. |
| Locale-aware sorting | Custom string compare | `Intl.Collator` | If/when a table needs locale-correct sort. Defer to first real use case. |
| CLDR best-fit distance for Accept-Language | Custom algorithm | Lookup mode (Pattern 2) is sufficient for 2 locales | "best fit" is over-engineering for a 2-locale template; revisit only if SUPPORTED_LOCALES grows past 5 with regional variants. |
| Hash a translation key to detect missing | Custom audit script | next-intl's TypeScript augmentation (typed messages) — DEFERRED per CONTEXT but RECOMMENDED 1-commit opt-in | Catalogues divergence is silent until prod. Even minimal typing prevents typos. |

**Key insight:** the `Intl.*` browser/Node APIs are exhaustive — almost every locale-aware operation has a built-in. Reach for a library only when a real screen needs something Intl doesn't cover (e.g., calendar math, week-of-year, fancy duration parsing — `date-fns` becomes worth it then).

---

## Runtime State Inventory

**Skipped — this is a greenfield feature phase.** No rename/refactor/migration; no pre-existing runtime state to inventory. The only "data migration" concern is the new `DBUser.locale` field, addressed in § Pitfall 8.

---

## Common Pitfalls

### Pitfall 1: Static rendering vs cookie-based locale (HIGH risk, CONTEXT-acknowledged)

**What goes wrong:** Reading `cookies()` inside `getRequestConfig` opts every page that uses `useTranslations` into dynamic rendering. Pages that were intended to be statically generated (`export const dynamic = "force-static"`) will fail at build time.

**Why it happens:** `cookies()` is a Next.js "Request-time API" (Next 16 docs explicitly: "Using it in a layout or page will opt a route into dynamic rendering"). The next-intl `cache()` mechanism scopes the result per-request but doesn't make the underlying API static.

**How to avoid:**
- Accept dynamic rendering as the default for this template. Owner has already chosen cookie-mode (CONTEXT D-06) → dynamic rendering is the intended cost.
- Document in AGENTS.md § i18n: "Pages cannot use `force-static` because locale is per-request."
- Public marketing pages that don't need locale-personalization can opt out by mounting `<NextIntlClientProvider>` with hardcoded `locale="en"` in a sub-layout — defer to v2.

**Warning signs:** Build error `Dynamic server usage: cookies()` on a page marked `force-static`.

[VERIFIED: Next 16 docs cookies.md "Request-time API" note + next-intl docs cache mechanism]

### Pitfall 2: Forgetting `revalidatePath` in setLocale → stale layout

**What goes wrong:** After `setLocale` writes the cookie, the next render of the page might still use the old locale because the layout (which holds `<html lang>` and the provider) is cached.

**Why it happens:** `<NextIntlClientProvider>` and `<html lang>` are computed in the root layout. Without `revalidatePath("/", "layout")`, only the page tree below is invalidated.

**How to avoid:** Always call `revalidatePath("/", "layout")` at the end of `setLocale`. The CONTEXT D-31 implicitly mentions "dispara revalidate via server action" — confirm planner includes the `"layout"` second arg.

**Warning signs:** User changes locale, page text updates, but `<html lang>` stays on previous value (visible in DevTools).

### Pitfall 3: Turbopack HMR + dynamic JSON import (LOW risk, dev-only)

**What goes wrong:** In `next dev` (Turbopack default in Next 16), editing `messages/en.json` triggers HMR only on the FIRST edit per dev-server session. Subsequent edits are silent.

**Why it happens:** Turbopack can't statically analyze the template literal in `await import(\`../../messages/${locale}.json\`)`, so after the first resolve the file isn't tracked in the module graph for change detection. (next.js issue #91768, opened 2026-03-21.)

**How to avoid:**
- Workaround for dev: `next dev --webpack` works correctly.
- Production builds are unaffected — only dev HMR.
- Document in AGENTS.md § i18n: "If editing message catalogs and changes aren't reflected, restart `next dev` (Turbopack HMR limitation; use `--webpack` flag to avoid)."

**Warning signs:** Dev server quiet after editing JSON; new strings not appearing.

[VERIFIED: github.com/vercel/next.js/issues/91768]

### Pitfall 4: Zod path with array elements → ambiguous flat keys

**What goes wrong:** A schema `z.object({ items: z.array(z.object({ name: z.string("required") })) })` validating `{items:[{name:""}]}` produces an issue with `path: ["items", 0, "name"]`. Joined: `"items.0.name"`. Form-bridge consumers must parse this back to indexed access.

**Why it happens:** Zod 4 stores `path` as `(string | number)[]` (number for array indices).

**How to avoid:**
- Confirm with owner: `"items.0.name"` (dot) vs `"items[0].name"` (bracket). Defaulting to dot keeps `.split(".")` symmetric and trivial to parse on the client. Either is valid; pick one in the planner.
- Document the convention in AGENTS.md.
- Form-bridge phase (FORM-03, Phase 7) must know the chosen convention to map back to field instances.

**Warning signs:** Client form unable to highlight the right field when an array element fails validation.

### Pitfall 5: `cookies().set()` outside Server Action

**What goes wrong:** Attempting to call `(await cookies()).set(...)` in a Server Component throws: "Cookies can only be modified in a Server Action or Route Handler."

**Why it happens:** Cookies are sent as response headers; once the server starts streaming the response body, headers are locked.

**How to avoid:** Confirm `setLocale` is marked `"use server"` (verified in Pattern 6). Don't accidentally pull the cookie-write code into a server query.

**Warning signs:** Runtime error in dev console when calling `setLocale`.

[VERIFIED: Next 16 cookies.md "Setting cookies is not supported during Server Component rendering"]

### Pitfall 6: `httpOnly: false` on locale cookie (security review)

**What goes wrong:** Locale cookie is readable by client JS. If a future feature stuffs user-identifying data into a locale-themed cookie, it leaks.

**Why it happens:** CONTEXT D-30 explicitly sets `httpOnly: false` so client-side code can read the locale string if needed.

**How to avoid:** Document the constraint: "the locale cookie carries ONLY a locale code, no user data, no session info. Adding anything else to it would require revisiting `httpOnly`." Add to AGENTS.md.

**Warning signs:** A future PR adds something like a `LOCALE_USERID` field — reject in review.

### Pitfall 7: Cookie `secure` flag on localhost

**What goes wrong:** If you hardcode `secure: true`, the cookie is rejected in `localhost` HTTP dev → switcher appears to do nothing.

**Why it happens:** Browser drops `Set-Cookie: ...; Secure` over non-HTTPS connections.

**How to avoid:** Don't pass `secure` explicitly — Next infers from request protocol. Verified in `cookies.md` options table: `secure` defaults are runtime-managed. CONTEXT § Claude's Discretion already calls this out correctly.

**Warning signs:** Switcher click does nothing in dev; cookie missing in DevTools application tab.

### Pitfall 8: `DBUser.locale` migration on existing documents

**What goes wrong:** Mongoose adds new fields to existing documents only on `save()` (not retroactively). Existing users keep an undefined `locale` field until they next update.

**Why it happens:** Mongoose schemas don't run migrations; they document the shape but don't force-write defaults to historical docs.

**How to avoid:**
- The Phase 2 mock `db` is in-memory — there are no historical docs to migrate, so v1 is unaffected.
- When Phase 6/8 swaps to real Mongo: document that existing users will have `locale: null` until they hit `setLocale`. Fallback chain (CONTEXT D-03) already handles null cleanly.
- BasicUser (Phase 2 D-16) excludes `locale`; FullUser includes it. Confirm planner extends both type definitions and the populate `VARIANT_SELECTS.basic` exclusion list in `populates/with-user.ts`.

**Warning signs:** Post-Phase-2 production users not getting their persisted locale on login. Test by manually inserting `{locale: "es"}` into a user doc and verifying the chain picks it up.

### Pitfall 9: `getMessages()` returning stale messages after locale change

**What goes wrong:** `getMessages()` is `cache()`-scoped per request — works correctly across a render pass. But if you somehow call it from a place that escapes the cache (e.g., a long-lived background job), you get the messages from the request that initialized the cache.

**Why it happens:** React `cache()` is request-scoped; outside the request, behavior is undefined.

**How to avoid:** Only call `getMessages()` from server components and server actions invoked from a request. Never from a startup script, never from a background job. (Phase 3 has no such call sites — defensive note.)

---

## Code Examples

Verified patterns from next-intl 4 official docs + Next 16 docs. All examples reproduced here are designed to be copy-pasted into the planner's task body verbatim.

### Example 1: `getLocale()` orchestration query

```ts
// src/modules/intl/server/queries.ts
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { matchAcceptLanguage } from "../helpers/accept-language";

const logger = new Logger("intl/queries");

/**
 * Lee `user.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db.
 */
export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
    // TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.locale) return auth.user.locale;
    return null;
});

/**
 * Lee el locale del cookie LOCALE_COOKIE. Si el valor no está en SUPPORTED_LOCALES,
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
 * Orquesta la resolución del locale per request (CONTEXT D-03):
 *   getUserLocale() → cookie → Accept-Language → DEFAULT_LOCALE.
 * NOTA: este helper se llama desde `src/i18n/request.ts` (getRequestConfig);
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

**Note:** `getLocale` itself is **NOT** wrapped in `safe()`. Reason: `getRequestConfig` doesn't expect a tuple — it expects a string. Wrapping in `safe()` would force the caller into `[err, locale]` shape and add complexity. `getLocale` is a thin orchestrator; the wrapped helpers it calls already do the safe-wrapping. **Confirm with planner.** Alternative: also wrap `getLocale` in `safe()` and have `request.ts` unwrap the tuple. Slightly more verbose but consistent. Recommendation: leave `getLocale` un-wrapped because its return type is non-nullable and it has no try/catch surface.

### Example 2: `src/i18n/request.ts` (the next-intl entry point)

```ts
// src/i18n/request.ts
import { getRequestConfig } from "next-intl/server";
import { getLocale } from "@/modules/intl/server/queries";
import { DEFAULT_LOCALE } from "@/modules/intl/constants/locales";

export default getRequestConfig(async () => {
    const locale = await getLocale();
    try {
        return {
            locale,
            messages: (await import(`../../messages/${locale}.json`)).default,
        };
    } catch {
        // Defense: missing message file. Fall back to DEFAULT_LOCALE.
        return {
            locale: DEFAULT_LOCALE,
            messages: (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default,
        };
    }
});
```

### Example 3: `next.config.ts` with plugin (CONTEXT D-26)

```ts
// next.config.ts
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
    reactCompiler: true,
};

export default withNextIntl(nextConfig);
```

**Verified:** `createNextIntlPlugin` returns a function `(config: NextConfig) => NextConfig`. Wrap order: plugin OUTER, config INNER. No conflict with `reactCompiler: true`. [VERIFIED: next-intl docs /usage/plugin]

### Example 4: `messages/en.json` skeleton (CONTEXT D-36)

```json
{
    "auth": {
        "email": { "required": "Email is required" },
        "password": { "required": "Password is required" },
        "token": { "required": "Token is required" },
        "unauthorized": "You are not authorized",
        "user_exists": "User already exists",
        "wrong_credentials": "Wrong email or password",
        "invalid_credentials": "Invalid credentials",
        "email_not_verified": "Email is not verified",
        "user_already_exists": "User already exists",
        "invalid_reset_token": "Invalid reset token",
        "expired_reset_token": "Reset token expired",
        "weak_password": "Password is too weak",
        "token_invalid": "Token is invalid",
        "rate_limited": "Too many attempts, try again later",
        "email_taken": "Email is already taken"
    },
    "db": {
        "uri": { "required": "MONGODB_URI environment variable is required" }
    },
    "errors": {
        "internal": "Something went wrong. Please try again."
    },
    "intl": {
        "locale": { "invalid": "Unsupported locale" }
    },
    "ui": {
        "button": { "loading": "Loading…" }
    },
    "settings": {
        "language": { "title": "Language" }
    }
}
```

**Note:** CONTEXT D-36 lists 5 top-level namespaces (`auth`, `db`, `errors`, `ui`, `settings`). Adding `intl.locale.invalid` makes 6 — it's small but logically belongs in its own namespace since it's the validator's own message. **Confirm with planner:** either add `intl` namespace OR add `locale.invalid` under `errors`. Recommendation: dedicated `intl` namespace for symmetry.

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `unstable_setRequestLocale` (next-intl v3.0–v3.21) | `setRequestLocale` (stable, but **NOT NEEDED** in cookie mode) | next-intl 3.22 (2024) | Use the stable name when consulting docs; ignore both in our setup. |
| `locale` argument to `getRequestConfig` | `requestLocale` argument (Promise) | next-intl 3.22 | We don't use the parameter at all in cookie-mode; `getRequestConfig(async () => ...)` is parameter-less for us. |
| `getRequestConfig` not requiring `locale` in return | `locale` REQUIRED in return | next-intl 4.0 | Confirmed in our example — `locale` is always returned. |
| `NextIntlClientProvider` requiring explicit `messages` prop | Auto-inherits from server context | next-intl 4.0 | We pass explicit — overcommunication for clarity. |
| `middleware.ts` for next-intl negotiation | `proxy.ts` in Next 16 (rename) | Next 16 (2025) | We don't use proxy for i18n (CONTEXT D-06); proxy stays no-op. |
| Sync `cookies()` / `headers()` | Async (must `await`) | Next 15 RC, removed sync entirely in 16 | Already addressed by FOUND-05 codemod. |

**Deprecated / outdated:**
- `unstable_setRequestLocale` — removed in next-intl 4.
- `middleware.ts` — superseded by `proxy.ts` in Next 16.
- The old "use `locale` from `getRequestConfig` args" pattern — superseded by `requestLocale` Promise param (only relevant in URL routing).

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | `revalidatePath("/", "layout")` with the "layout" arg invalidates the root layout so `<html lang>` re-renders. CONTEXT D-31 only says "router.refresh()". `revalidatePath` may not be needed if client-side `router.refresh` is enough. | Pattern 6, Pitfall 2 | LOW — if wrong, planner can swap to `router.refresh()` in the client OR adjust the action. Both approaches work; the trade-off is "server-side cache invalidation" vs "client-side soft refresh". Recommend planner asks owner which they prefer. |
| A2 | Defensive try/catch around `await import(...)` in `getRequestConfig` is desirable. CONTEXT does not specify. | Pattern 5 | LOW — if rejected, drop the try/catch; ungrok'd missing locale file crashes the page (probably an acceptable failure mode if every supported locale file is guaranteed to exist). |
| A3 | `formatRelative(date, locale)` convenience helper is worth adding alongside the raw `formatRelativeTime(value, unit, locale)` wrapper. CONTEXT D-42 only specifies the raw form. | Pattern 8 | LOW — if rejected, helper is omitted; consumers compute the diff and pick the unit manually each time. |
| A4 | First-wins duplicate-path resolution in `validate.ts` refactor. CONTEXT D-14 doesn't specify the policy. | Pattern 4 | LOW — last-wins is the alternative; both are valid. First-wins is more common in form libraries (HTMLs5 `required` before `min-length` is the convention). |
| A5 | Dot-separated paths (`items.0.name`) over bracket (`items[0].name`). CONTEXT D-14 doesn't specify. | Pattern 4, Pitfall 4 | MEDIUM — Phase 7 (FORM-03) will depend on this. Confirm with owner before commit. |
| A6 | `intl.locale.invalid` belongs in a dedicated `intl` namespace, not under `errors`. CONTEXT D-36 lists 5 namespaces; this adds a 6th. | Code Example 4 | LOW — single message, easy to relocate. |
| A7 | `getLocale` (the orchestrator) is NOT wrapped in `safe()` because it returns a non-nullable `SupportedLocale`. CONTEXT D-05 doesn't specify safe-or-not. | Pattern 6 example | LOW — wrapping `getLocale` in safe() would require unwrapping in `i18n/request.ts`, slight verbosity. Both shapes work; un-wrapped is cleaner for the simple orchestrator. |
| A8 | `getRequestLocale` returns null on no match (instead of falling through to `DEFAULT_LOCALE` itself). The single fallthrough point is `getLocale`. CONTEXT D-05 implies orchestration in `getLocale`. | Example 1 | LOW — the alternative (cascade fallback within `getRequestLocale`) merges responsibilities. Current shape keeps each query single-purpose. |

---

## Open Questions

1. **`revalidatePath` vs `router.refresh()` after setLocale** — CONTEXT D-31 says "router.refresh()". This research recommends `revalidatePath("/", "layout")` server-side. Both are valid; which does the owner prefer?
   - What we know: both produce a re-render with the new locale. `revalidatePath` clears the server cache; `router.refresh()` triggers a client soft refresh that re-fetches the server payload.
   - What's unclear: owner intent. Possibly both should fire (server invalidates cache, client refreshes).
   - Recommendation: planner asks owner; default to `revalidatePath` server-side + nothing on client (server action result triggers re-render automatically).

2. **Path separator for `validate.details.fields`** — dot or bracket for array indices?
   - What we know: dot is simpler (symmetric `.split(".")`) and works for most form libraries; bracket is more "JavaScript-y".
   - What's unclear: owner intent. Affects Phase 7 FORM-03 form bridge.
   - Recommendation: planner asks owner; default to dot.

3. **`formatRelative(date, locale)` convenience helper** — add alongside `formatRelativeTime`?
   - What we know: native API requires manual diff+unit selection; the helper hides that.
   - What's unclear: whether owner wants both or only the raw.
   - Recommendation: add the convenience; it's ~15 LOC and unblocks 90% of UX use cases.

4. **`intl` namespace in messages catalogs** — or fold `locale.invalid` under `errors`?
   - What we know: CONTEXT D-36 lists 5 namespaces; adding `intl` makes 6.
   - What's unclear: owner's symmetry preference.
   - Recommendation: add `intl` namespace (consistent with module name).

5. **TypeScript augmentation for typed messages** — deferred per CONTEXT § Deferred Ideas but "RECOMENDADO sumar en planning si entra fácil — feels like 1 commit."
   - What we know: declaring `declare global { interface IntlMessages extends Messages {} }` opt-in adds compile-time autocomplete for `t("auth.email.required")` keys.
   - What's unclear: does the owner want it in Phase 3 or strictly deferred?
   - Recommendation: include as the final commit of Phase 3 if the planner has bandwidth. ROI is huge for a 1-commit cost.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js 20+ | next-intl 4 + Next 16 runtime | ✓ (project pinned) | 20+ (CLAUDE.md) | — |
| `Intl.*` runtime data (CLDR) | Formatter helpers (D-41..D-43) | ✓ (built into V8 / Node ICU) | bundled with Node 20+ | — |
| `next` 16.2.6 | All next-intl patterns | ✓ (installed) | 16.2.6 | — |
| `react` 19.2.4 | `NextIntlClientProvider`, hooks | ✓ (installed) | 19.2.4 | — |
| Bun | Install + dev | ✓ | (lockfile present) | npm/pnpm work too — `bun.lock` is the source of truth |
| `next-intl` | All i18n APIs | ✗ (NOT installed yet) | will install `^4.11.1` | — |
| `node_modules/next-intl/dist/` for verification | Pre-implementation API check | will become available after install | — | Read source post-install for any final API doubt |

**Missing dependencies with no fallback:** none — `next-intl` is the single new dependency and a direct `bun add` resolves it.

**Missing dependencies with fallback:** none.

---

## Sources

### Primary (HIGH confidence — verified against source / official docs)

- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md` — Next 16 async cookies API, set-only-in-action constraint
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md` — proxy.ts (referenced by AGENTS.md, no DB/native modules)
- `npm view next-intl peerDependencies` (2026-05-25) — `next: ^12-16, react: ^16.8-19`
- `npm view next-intl version` (2026-05-25) — latest stable 4.12.0
- `npm view next-intl dependencies` — confirms internal `@formatjs/intl-localematcher`, `negotiator`
- [next-intl docs — without i18n routing](https://next-intl.dev/docs/getting-started/app-router/without-i18n-routing) — primary pattern reference
- [next-intl docs — configuration](https://next-intl.dev/docs/usage/configuration) — getRequestConfig return shape, cache mechanism
- [next-intl docs — plugin](https://next-intl.dev/docs/usage/plugin) — createNextIntlPlugin signature
- [next-intl 4.0 blog](https://next-intl.dev/blog/next-intl-4-0) — breaking changes (locale required, NextIntlClientProvider auto-inheritance)
- [next-intl 3.22 blog](https://next-intl.dev/blog/next-intl-3-22) — setRequestLocale rename history
- [MDN — Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat) — locale resolution semantics
- [MDN — Intl.NumberFormat constructor](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat) — currency fraction digits (ISO 4217 default)
- [MDN — Intl.RelativeTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/RelativeTimeFormat) — format(value, unit) signature

### Secondary (MEDIUM confidence — multiple sources / community-verified)

- [accept-language-parser source](https://raw.githubusercontent.com/opentable/accept-language-parser/master/index.js) — regex + algorithm cross-check
- [tc39/proposal-intl-localematcher](https://github.com/tc39/proposal-intl-localematcher) — lookup vs best-fit semantics
- [next.js issue #91768](https://github.com/vercel/next.js/issues/91768) — Turbopack HMR + dynamic JSON import regression (opened 2026-03-21)
- [next-intl issue #1779](https://github.com/amannn/next-intl/issues/1779) — older Turbopack path-resolution issue (closed not-planned)
- [GitHub discussion #1081 — no-routing setup](https://github.com/amannn/next-intl/discussions/1081) — author maintainer guidance on cookie-mode
- [Zod v4 changelog](https://zod.dev/v4/changelog) — `path: (string | number)[]` confirmation, `.flatten()` deprecation
- [Build with Matija — next-intl + Next 16 guide](https://www.buildwithmatija.com/blog/nextjs-internationalization-guide-next-intl-2025) — 2026 setup walkthrough
- [intl-format-cache benchmarks](https://github.com/formatjs/intl-format-cache) — 50× perf delta data point

### Tertiary (LOW confidence — single source / community claim, flagged for validation)

- Anecdotal "React Compiler + next-intl" compatibility — no canonical source confirms or denies; we rely on the peer-dep declaration + absence of GitHub issues. Validate empirically during Phase 3 build.

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — versions verified via npm registry on research date.
- Architecture / no-routing setup: HIGH — next-intl 4 docs + maintainer's discussion guidance + cross-check against working examples.
- Pitfalls: MEDIUM-HIGH — known issues documented from GitHub issues with dates; one (Turbopack HMR) is current and open.
- Validator refactor: HIGH — Zod 4 path semantics confirmed; current validate.ts shape read directly.
- Formatter helpers: HIGH — `Intl.*` native APIs are stable and MDN-documented.
- Accept-Language matcher: HIGH — cross-checked against reference implementation source + ECMAScript proposal.

**Research date:** 2026-05-25
**Valid until:** 2026-06-24 (30 days for stable libraries; flag for re-check if Next 16 minor / next-intl 4 minor releases occur)
