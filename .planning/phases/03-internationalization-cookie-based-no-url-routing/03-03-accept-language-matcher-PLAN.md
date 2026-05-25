---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 03
type: execute
wave: 2
depends_on: [02]
files_modified:
  - src/modules/intl/helpers/accept-language.ts
autonomous: true
requirements: [I18N-01]

must_haves:
  truths:
    - "matchAcceptLanguage devuelve un SupportedLocale o null (nunca un default — el orchestrator decide)"
    - "matchAcceptLanguage('es-AR,es;q=0.9,en;q=0.8', SUPPORTED_LOCALES) === 'es'"
    - "matchAcceptLanguage('fr-FR,fr;q=0.9', SUPPORTED_LOCALES) === null"
    - "matchAcceptLanguage('', SUPPORTED_LOCALES) === null"
    - "matchAcceptLanguage(null, SUPPORTED_LOCALES) === null"
    - "matchAcceptLanguage('*', SUPPORTED_LOCALES) === null (wildcard NO auto-selecciona — cae al default por orchestrator)"
    - "matchAcceptLanguage('es;q=0.5,en;q=0.9', SUPPORTED_LOCALES) === 'en' (mayor q gana)"
    - "q-values fuera de rango [0,1] o NaN se descartan a default 1.0 si bien-formed, o se ignoran si q=0"
  artifacts:
    - path: "src/modules/intl/helpers/accept-language.ts"
      provides: "matchAcceptLanguage(header, supported): SupportedLocale | null"
      exports: ["matchAcceptLanguage"]
  key_links:
    - from: "src/modules/intl/helpers/accept-language.ts"
      to: "src/modules/intl/types/locale.ts"
      via: "type import of SupportedLocale"
      pattern: "import type \\{ SupportedLocale \\}"
---

<objective>
Implementar el matcher de `Accept-Language` (semántica RFC 4647 § 3.4 "lookup", sin best-fit CLDR distance) en ~30 LOC de TypeScript puro.

Purpose: D-07 rechaza explícitamente `@formatjs/intl-localematcher` para mantener vendor lock-in mínimo y permitir audit-by-inspection. La función es load-bearing para el resolution chain (consumida por `getRequestLocale` en plan 03-05) y debe pasar la suite de casos cross-checked contra accept-language-parser + TC39 proposal-intl-localematcher.
Output:
- `src/modules/intl/helpers/accept-language.ts` con `matchAcceptLanguage(header, supported): SupportedLocale | null`.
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
@src/modules/intl/types/locale.ts
@src/services/serialize.ts

<interfaces>
<!-- The verified reference implementation from RESEARCH § Pattern 2. Cross-checked against
     accept-language-parser source + TC39 proposal-intl-localematcher (lookup semantics, not best-fit). -->

From .planning/phases/03/03-RESEARCH.md § Pattern 2 (~30 LOC, copy verbatim, adapt JSDoc style to project convention):
```ts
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
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create src/modules/intl/helpers/accept-language.ts (matcher implementation)</name>
  <files>src/modules/intl/helpers/accept-language.ts</files>
  <read_first>
    - src/modules/intl/types/locale.ts (the type-only re-export of SupportedLocale created in plan 03-02)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pattern 2 (full ~30 LOC reference implementation, cross-check table against `@formatjs/intl-localematcher`)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-07 (rationale for hand-rolling)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/helpers/accept-language.ts`
    - src/services/serialize.ts (the only "pure function" precedent — gives the style cues for stateless helpers)
  </read_first>
  <action>
    Create the file copying the verified shape from the `<interfaces>` block above. Concrete requirements:

    1. **Import** — `import type { SupportedLocale } from "../types/locale";` — type-only import (no runtime emit; the matcher does not consume the runtime tuple).
    2. **Single named export** — `export function matchAcceptLanguage(header, supported): SupportedLocale | null` with the exact two parameters from the reference. NO `default` export.
    3. **Signature** — `header: string | null | undefined` accepts `headers().get("accept-language")` shape (Next 16 returns `string | null`). `supported: readonly SupportedLocale[]` accepts the `as const` tuple from plan 03-02 without `as` casts at the call site.
    4. **JSDoc en español** — verbatim from the reference (4 `@example` lines including the `*` wildcard case).
    5. **Implementation invariants** that the executor must preserve:
       - q-value default `1.0` per RFC 7231 (D-07 cross-check).
       - q-value clamped to `[0, 1]`; `NaN` rejected; falls back to default `1.0` for malformed.
       - `q === 0` directives skipped (explicit "don't want").
       - Wildcard `*` returns `null` (NOT auto-select — intentional divergence from `@formatjs/intl-localematcher` per RESEARCH table; lets the orchestrator (`getLocale` in plan 03-05) decide the fallback to `DEFAULT_LOCALE`).
       - Sort by q DESC; ties broken by original index to preserve user intent (e.g., `"en,es"` puts `en` first when both default to q=1.0).
       - Case-insensitive comparison: both sides lowercased.
       - Two-pass matching: exact tag first across all directives is NOT what we do — for each directive try exact then prefix, then move to next directive (this matches the reference code's structure; do NOT split into two passes).
    6. **Anti-pattern** — do NOT use the accept-language-parser regex `/((([a-zA-Z]+(-[a-zA-Z0-9]+){0,2})|\*)(;q=[0-1](\.[0-9]+)?)?)*/g` — RESEARCH explicitly calls it out as broken (greedy `*`, empty matches). The split-based parser is correct and easier to audit.
    7. **Formatting** — tabs/4-wide, 180 col, semicolons, named export, no default. NOTE: the reference uses 4-space indent (since it's GitHub-flavored code); convert to tabs when writing.
  </action>
  <verify>
    <automated>test -f src/modules/intl/helpers/accept-language.ts &amp;&amp; bun -e "import { matchAcceptLanguage } from './src/modules/intl/helpers/accept-language'; import { SUPPORTED_LOCALES } from './src/modules/intl/constants/locales'; const cases = [['es-AR,es;q=0.9,en;q=0.8','es'],['fr-FR,fr;q=0.9',null],['',null],['*',null],['en-US,fr;q=0.9','en'],['es;q=0.5,en;q=0.9','en'],['en,es','en']]; for (const [h,e] of cases){const a = matchAcceptLanguage(h, SUPPORTED_LOCALES); if(a !== e){ console.error('FAIL', h, 'got', a, 'expected', e); process.exit(1)}} console.log('all matcher cases passed')" &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export function matchAcceptLanguage' src/modules/intl/helpers/accept-language.ts` returns 1
    - `grep -c 'import type { SupportedLocale }' src/modules/intl/helpers/accept-language.ts` returns 1 (type-only import)
    - `grep -c 'from "next-intl"' src/modules/intl/helpers/accept-language.ts` returns 0 (no next-intl dependency)
    - `grep -c 'intl-localematcher' src/modules/intl/helpers/accept-language.ts` returns 0 (rejected dep per D-07)
    - `wc -l src/modules/intl/helpers/accept-language.ts` reports between 35 and 80 lines (matches the ~30 LOC + JSDoc budget; reject grossly larger)
    - Bun smoke (in the automated block above) passes ALL 7 cases including the wildcard fallthrough and the q-ordering case
    - Additional grep checks: `grep -c 'q === 0' src/modules/intl/helpers/accept-language.ts` returns 1 (explicit "don't want" handling)
    - `grep -c 'Number.isNaN' src/modules/intl/helpers/accept-language.ts` returns 1 (NaN rejection)
    - `grep -c 'b.q - a.q' src/modules/intl/helpers/accept-language.ts` returns 1 (q-DESC sort)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    `matchAcceptLanguage` is callable from any module and returns the correct locale for the verified test matrix. Wildcard returns null (delegates fallback to orchestrator). Malformed q-values do not crash.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| client (browser) → server | The `Accept-Language` header is attacker-controlled — every request from outside |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-03-01 | D (DoS) | Accept-Language parser | mitigate | No regex with catastrophic backtracking risk (split-based parser, O(n)). NaN/out-of-range q-values rejected — no infinite loops. Header length is naturally bounded by HTTP framework (Next 16 caps headers at ~8KB). RESEARCH § Pattern 2 explicit: "the accept-language-parser regex is broken — do not copy it." |
| T-03-03-02 | T (Tampering) | Locale selection via crafted header | accept | Attacker can only select among SUPPORTED_LOCALES (or trigger the null fallback). Locale is presentational — no privilege/permission tied to it. Worst case: a user sees content in the wrong language for one request (cookie wins next time). |
| T-03-03-03 | I (Info disclosure) | Header parsing reveals server logic | accept | The matching algorithm is publicly documented (RFC 4647 § 3.4). No info disclosure beyond what every web server already exposes via Vary: Accept-Language. |
| T-03-03-04 | T (Tampering) | Wildcard `*` returns null instead of auto-picking | mitigate (intentional) | This is a deliberate divergence from `@formatjs/intl-localematcher` (RESEARCH cross-check table). Wildcard handling lives in the orchestrator (`getLocale` falls to DEFAULT_LOCALE) — keeps matcher single-purpose and makes the fallback path auditable. |
</threat_model>

<verification>
- The 7-case bun smoke in the automated verify block above passes all cases
- `bun lint` exits 0
- `npx tsc --noEmit` exits 0
- No new external dependency added (matcher is pure)
- The file does NOT import from `@/modules/database`, `next-intl`, `next/server`, or `next/headers` (it's a pure helper)
- The file does NOT export a `default` (named-export-only convention per CONVENTIONS.md)
</verification>

<success_criteria>
- The full case matrix from RESEARCH § Pattern 2 cross-check table passes:
  - `"es-AR,es;q=0.9,en;q=0.8"` with `["en","es"]` → `"es"`
  - `"fr-FR,en-GB;q=0.8"` with `["en","es"]` → `"en"`
  - `"de-DE"` → `null`
  - `""` → `null`
  - `"es;q=0.5,en;q=0.9"` → `"en"`
  - `"*"` → `null` (intentional divergence)
- `bun build` exits 0 (matcher used in production import path via plan 03-05)
- File is < 80 LOC (the implementation is ~30 + JSDoc + import header ≈ 50)
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-03-SUMMARY.md` listing the smoke-test cases that passed and confirming zero external deps consumed. Note that the `*` wildcard returns null by design (RESEARCH table row 6) and that plan 03-13 (smoke check extension) will lift these cases into `scripts/check-foundations.ts`.
</output>
