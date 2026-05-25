---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 04
type: execute
wave: 2
depends_on: [02]
files_modified:
  - src/modules/intl/helpers/format-number.ts
  - src/modules/intl/helpers/format-date.ts
  - src/modules/intl/helpers/format-list.ts
  - src/modules/intl/helpers/index.ts
autonomous: true
requirements: [I18N-01]

must_haves:
  truths:
    - "formatNumber(1234, 'en') === '1,234' (separadores en del locale)"
    - "formatCurrency(9.5, 'USD', 'en') retorna '$9.50' o similar (ICU-driven)"
    - "formatPercent(0.125, 'en') === '13%' (default sin fraction digits)"
    - "formatDate(new Date('2026-01-15'), 'en') retorna formato medium ('Jan 15, 2026')"
    - "formatList(['A','B','C'], 'en') === 'A, B, and C' (conjunction default)"
    - "formatRelativeTime(-3, 'day', 'en') con numeric:'auto' produce '3 days ago' o similar"
    - "relativeFromNow(date_3_days_ago, 'en') produce string idiomática sin que el caller calcule el diff"
    - "Todos los helpers aceptan locale: SupportedLocale como parámetro explícito (no leen request context)"
    - "El barrel src/modules/intl/helpers/index.ts re-exporta accept-language + format-number + format-date + format-list"
  artifacts:
    - path: "src/modules/intl/helpers/format-number.ts"
      provides: "formatNumber, formatCurrency, formatPercent, formatThousand"
      exports: ["formatNumber", "formatCurrency", "formatPercent", "formatThousand"]
    - path: "src/modules/intl/helpers/format-date.ts"
      provides: "formatDate, formatTime, formatDateTime, formatRelativeTime, relativeFromNow"
      exports: ["formatDate", "formatTime", "formatDateTime", "formatRelativeTime", "relativeFromNow"]
    - path: "src/modules/intl/helpers/format-list.ts"
      provides: "formatList"
      exports: ["formatList"]
    - path: "src/modules/intl/helpers/index.ts"
      provides: "barrel re-export of all helpers"
  key_links:
    - from: "src/modules/intl/helpers/index.ts"
      to: "src/modules/intl/helpers/{accept-language,format-number,format-date,format-list}"
      via: "re-exports"
      pattern: "export \\* from"
---

<objective>
Implementar los 10 formatters locale-aware basados en `Intl.*` nativo (cero deps externas) y el barrel del subdir `helpers/`.

Purpose: Helpers puros que server components y client components usan SIN bifurcar API (D-40 pattern). El caller pasa el `locale` explícitamente, así no hace falta acceso a request context. Cubre los casos D-41..D-43 + D-47 (relativeFromNow convenience) verbatim del CONTEXT.md. NO se cachean instancias de `Intl.*` en v1 (RESEARCH Pattern 8 — defer hasta que un profiler muestre hot path).
Output:
- `helpers/format-number.ts` — 4 funciones: formatNumber, formatCurrency, formatPercent, formatThousand.
- `helpers/format-date.ts` — 5 funciones: formatDate, formatTime, formatDateTime, formatRelativeTime, relativeFromNow.
- `helpers/format-list.ts` — 1 función: formatList.
- `helpers/index.ts` — barrel que re-exporta los 4 archivos (matcher + 3 formatters).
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
@src/modules/database/helpers/index.ts

<interfaces>
<!-- D-41..D-43 + D-47 verbatim shapes. Copy these into the corresponding files,
     adapting only formatting (tabs/4-wide, semicolons, named exports). -->

From CONTEXT D-41 (format-number.ts — 4 functions):
```ts
import type { SupportedLocale } from "../types/locale";

/** Formatea un número con separadores de miles del locale activo. */
export function formatNumber(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(locale, options).format(value);
}

/** Formatea un valor monetario en la moneda y locale especificados. */
export function formatCurrency(value: number, currency: string, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(locale, { style: "currency", currency, ...options }).format(value);
}

/** Formatea un valor como porcentaje. `value` se espera en 0..1 (0.125 → 12.5%). */
export function formatPercent(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
    return new Intl.NumberFormat(locale, { style: "percent", ...options }).format(value);
}

/** Alias semántico: formato con separadores de miles del locale. */
export function formatThousand(value: number, locale: SupportedLocale): string {
    return new Intl.NumberFormat(locale, { useGrouping: true }).format(value);
}
```

From CONTEXT D-42 (format-date.ts — 4 functions, plus D-47 5th `relativeFromNow`):
```ts
import type { SupportedLocale } from "../types/locale";

/** Formatea solo la fecha (sin hora). Default style: medium. */
export function formatDate(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
    const date = typeof value === "string" ? new Date(value) : value;
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
}

/** Formatea solo la hora. Default style: short. */
export function formatTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
    const date = typeof value === "string" ? new Date(value) : value;
    return new Intl.DateTimeFormat(locale, { timeStyle: "short", ...options }).format(date);
}

/** Formatea fecha + hora juntas. Default: medium + short. */
export function formatDateTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
    const date = typeof value === "string" ? new Date(value) : value;
    return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", ...options }).format(date);
}

/** Formatea tiempo relativo. Wrapper puro — el caller calcula el diff. */
export function formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
    return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
}

/** Calcula diff vs ahora y elige unit automáticamente. "hace 3 días" / "3 days ago". */
export function relativeFromNow(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
    const target = typeof date === "string" ? new Date(date) : date;
    const diffMs = target.getTime() - Date.now();
    const absSec = Math.abs(diffMs) / 1000;

    const UNITS: Array<[number, Intl.RelativeTimeFormatUnit]> = [
        [60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"],
        [2592000, "week"], [31536000, "month"], [Number.POSITIVE_INFINITY, "year"],
    ];
    const DIVISORS: Record<Intl.RelativeTimeFormatUnit, number> = {
        second: 1, minute: 60, hour: 3600, day: 86400, week: 604800,
        month: 2592000, quarter: 7776000, year: 31536000,
    };
    const [, unit] = UNITS.find(([threshold]) => absSec < threshold)!;
    const value = Math.round(diffMs / 1000 / DIVISORS[unit]);
    return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
}
```

From CONTEXT D-43 (format-list.ts):
```ts
import type { SupportedLocale } from "../types/locale";

/** Une items en una lista locale-aware ("A, B y C" / "A, B, and C"). */
export function formatList(items: string[], locale: SupportedLocale, options?: Intl.ListFormatOptions): string {
    return new Intl.ListFormat(locale, options).format(items);
}
```

From src/modules/database/helpers/index.ts (sub-barrel analog — 1 line):
```ts
export * from "./define-model";
```
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Create format-number.ts (4 functions)</name>
  <files>src/modules/intl/helpers/format-number.ts</files>
  <read_first>
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-41 (verbatim shape)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/helpers/format-number.ts`
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pattern 8 (Intl.NumberFormat behavior — ISO 4217 minor-unit count default, no manual minimumFractionDigits needed)
    - src/modules/intl/types/locale.ts (type-only import of SupportedLocale)
  </read_first>
  <action>
    Copy the verbatim D-41 shape from the `<interfaces>` block above into the file. Four functions:
    - `formatNumber(value, locale, options?)` — base `Intl.NumberFormat` wrapper
    - `formatCurrency(value, currency, locale, options?)` — `style: "currency"` preset; user-provided `options` spread last to allow override
    - `formatPercent(value, locale, options?)` — `style: "percent"` preset
    - `formatThousand(value, locale)` — alias for `{ useGrouping: true }` (no `options?` param — semantic alias)

    Conventions:
    - `import type { SupportedLocale } from "../types/locale";` (type-only)
    - Named exports only
    - JSDoc en español verbatim from D-41 (each function preceded by a 1-line `/** ... */`)
    - Tabs/4-wide indent
    - Pure functions — no caching, no logging, no I/O (RESEARCH Pattern 8 explicit defer of caching)
    - **DO NOT** add a `useFormatter()` import from next-intl — D-40 rationale: helpers funcionan en server+client sin provider context.
  </action>
  <verify>
    <automated>test -f src/modules/intl/helpers/format-number.ts &amp;&amp; bun -e "import { formatNumber, formatCurrency, formatPercent, formatThousand } from './src/modules/intl/helpers/format-number'; const cases = [formatNumber(1234, 'en'), formatCurrency(9.5, 'USD', 'en'), formatPercent(0.125, 'en'), formatThousand(1000000, 'en')]; for (const c of cases) if (typeof c !== 'string' || c.length === 0) process.exit(1); console.log(cases.join(' | '))" &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export function formatNumber' src/modules/intl/helpers/format-number.ts` returns 1
    - `grep -c '^export function formatCurrency' src/modules/intl/helpers/format-number.ts` returns 1
    - `grep -c '^export function formatPercent' src/modules/intl/helpers/format-number.ts` returns 1
    - `grep -c '^export function formatThousand' src/modules/intl/helpers/format-number.ts` returns 1
    - `grep -c 'next-intl' src/modules/intl/helpers/format-number.ts` returns 0 (no next-intl dep)
    - `grep -c 'import type { SupportedLocale }' src/modules/intl/helpers/format-number.ts` returns 1
    - All 4 functions produce non-empty strings for the bun smoke (in the automated block above)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    4 number formatters callable with the documented signatures. `formatCurrency(9.5, "USD", "en")` produces an ICU-formatted USD string (exact format may vary by ICU version; the bun smoke validates it's a non-empty string).
  </done>
</task>

<task type="auto">
  <name>Task 2: Create format-date.ts (5 functions including relativeFromNow)</name>
  <files>src/modules/intl/helpers/format-date.ts</files>
  <read_first>
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-42 (formatDate/formatTime/formatDateTime/formatRelativeTime verbatim)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-47 (relativeFromNow convenience — verbatim 15 LOC implementation)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pattern 8 (Intl.DateTimeFormat resolution semantics, RelativeTimeFormat format(value, unit) signature)
    - src/modules/intl/types/locale.ts
  </read_first>
  <action>
    Copy the verbatim D-42 + D-47 shapes from the `<interfaces>` block above. Five functions:
    - `formatDate(value, locale, options?)` — `dateStyle: "medium"` default
    - `formatTime(value, locale, options?)` — `timeStyle: "short"` default
    - `formatDateTime(value, locale, options?)` — both styles default
    - `formatRelativeTime(value, unit, locale, options?)` — raw `Intl.RelativeTimeFormat` wrapper (caller provides number + unit)
    - `relativeFromNow(date, locale, options?)` — convenience: calcula diff vs `Date.now()`, elige unit automáticamente

    `relativeFromNow` specifics (D-47):
    - Accepts `Date | string` (parses string via `new Date(...)`)
    - `UNITS` table: `[60, "second"], [3600, "minute"], [86400, "hour"], [604800, "day"], [2592000, "week"], [31536000, "month"], [Number.POSITIVE_INFINITY, "year"]` — covers the natural log thresholds
    - `DIVISORS` table includes `quarter: 7776000` even though no UNITS row picks it (defensive; allows manual `formatRelativeTime(-1, "quarter", locale)` consistency)
    - The non-null assertion `UNITS.find(...)!` is safe because `Number.POSITIVE_INFINITY` guarantees a match.
    - Coexists with `formatRelativeTime` — caller picks which one (99% use cases hit `relativeFromNow`; `formatRelativeTime` for custom diff logic)

    Conventions identical to Task 1: tabs/4-wide, semicolons, JSDoc en español, `import type` for the SupportedLocale.
  </action>
  <verify>
    <automated>test -f src/modules/intl/helpers/format-date.ts &amp;&amp; bun -e "import { formatDate, formatTime, formatDateTime, formatRelativeTime, relativeFromNow } from './src/modules/intl/helpers/format-date'; const now = new Date(); const past = new Date(now.getTime() - 3 * 86400 * 1000); const cases = [formatDate(now, 'en'), formatTime(now, 'en'), formatDateTime(now, 'en'), formatRelativeTime(-3, 'day', 'en'), relativeFromNow(past, 'en')]; for (const c of cases) if (typeof c !== 'string' || c.length === 0) process.exit(1); console.log(cases.join(' | '))" &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export function formatDate' src/modules/intl/helpers/format-date.ts` returns 1
    - `grep -c '^export function formatTime' src/modules/intl/helpers/format-date.ts` returns 1
    - `grep -c '^export function formatDateTime' src/modules/intl/helpers/format-date.ts` returns 1
    - `grep -c '^export function formatRelativeTime' src/modules/intl/helpers/format-date.ts` returns 1
    - `grep -c '^export function relativeFromNow' src/modules/intl/helpers/format-date.ts` returns 1
    - `grep -c 'Number.POSITIVE_INFINITY' src/modules/intl/helpers/format-date.ts` returns 1 (proves D-47 thresholds table present)
    - `grep -c 'quarter: 7776000' src/modules/intl/helpers/format-date.ts` returns 1 (proves DIVISORS table complete)
    - `grep -c 'next-intl' src/modules/intl/helpers/format-date.ts` returns 0
    - Bun smoke runs all 5 functions and gets non-empty strings
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    5 date formatters callable. `relativeFromNow` picks the appropriate unit for inputs from seconds to years.
  </done>
</task>

<task type="auto">
  <name>Task 3: Create format-list.ts (1 function) and helpers/index.ts barrel</name>
  <files>src/modules/intl/helpers/format-list.ts, src/modules/intl/helpers/index.ts</files>
  <read_first>
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-43 (formatList verbatim)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-44 (helpers barrel composition: matcher + 3 formatters)
    - src/modules/database/helpers/index.ts (sub-barrel analog: `export * from "./define-model";`)
  </read_first>
  <action>
    1. **`src/modules/intl/helpers/format-list.ts`** — Single function:
       ```ts
       import type { SupportedLocale } from "../types/locale";

       /** Une items en una lista locale-aware ("A, B y C" / "A, B, and C"). */
       export function formatList(items: string[], locale: SupportedLocale, options?: Intl.ListFormatOptions): string {
           return new Intl.ListFormat(locale, options).format(items);
       }
       ```

       Format with tabs/4-wide. The function accepts `string[]` (not `readonly string[]`) to match the `Intl.ListFormat.format(list: Iterable<string>)` signature; if a caller has a readonly array, the function still works because TS allows `readonly T[]` to widen to `T[]` in this contravariant position via the iterable contract. Do NOT widen the param to `Iterable<string>` — keeps the inspection-friendly signature.

    2. **`src/modules/intl/helpers/index.ts`** — Sub-barrel, 4 re-export lines:
       ```ts
       export * from "./accept-language";
       export * from "./format-number";
       export * from "./format-date";
       export * from "./format-list";
       ```

       Order matches D-44 listing. `export *` is safe here because each helper file has named-only exports (no conflicts: matcher → `matchAcceptLanguage`; number → 4 fns; date → 5 fns; list → 1 fn — 10 unique symbols).
  </action>
  <verify>
    <automated>test -f src/modules/intl/helpers/format-list.ts &amp;&amp; test -f src/modules/intl/helpers/index.ts &amp;&amp; bun -e "import * as helpers from './src/modules/intl/helpers'; const expected = ['matchAcceptLanguage','formatNumber','formatCurrency','formatPercent','formatThousand','formatDate','formatTime','formatDateTime','formatRelativeTime','relativeFromNow','formatList']; for (const name of expected) if (typeof (helpers as any)[name] !== 'function') { console.error('MISSING', name); process.exit(1) } console.log('barrel re-exports all 11 helpers')" &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c '^export function formatList' src/modules/intl/helpers/format-list.ts` returns 1
    - `wc -l src/modules/intl/helpers/index.ts` shows 4 lines (the 4 `export *` lines, no JSDoc — matches the analog density)
    - `grep -c '^export \* from "./accept-language"' src/modules/intl/helpers/index.ts` returns 1
    - `grep -c '^export \* from "./format-number"' src/modules/intl/helpers/index.ts` returns 1
    - `grep -c '^export \* from "./format-date"' src/modules/intl/helpers/index.ts` returns 1
    - `grep -c '^export \* from "./format-list"' src/modules/intl/helpers/index.ts` returns 1
    - Bun smoke verifies all 11 symbols (1 matcher + 4 number + 5 date + 1 list) are importable from the barrel as functions
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    All 10 formatters + matcher importable from `@/modules/intl/helpers` via the barrel. No symbol collisions.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| caller → helpers | The caller controls the locale string and the value being formatted; helpers are pure transformations |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-04-01 | D (DoS) | relativeFromNow Number.POSITIVE_INFINITY find | mitigate | The find() call is O(7) — bounded by the UNITS table. The non-null assertion is safe because POSITIVE_INFINITY guarantees a match. No unbounded loops. |
| T-03-04-02 | T (Tampering) | locale parameter | accept | Caller-controlled. If caller passes a locale outside SUPPORTED_LOCALES (forced via `as` cast), `Intl.*` does best-fit resolution at runtime — degrades gracefully, no crash. Type system enforces SupportedLocale at compile time. |
| T-03-04-03 | I (Info disclosure) | formatCurrency exposes amount | accept | Helpers don't log. The caller is responsible for not formatting sensitive amounts in user-facing contexts where leakage matters. |
| T-03-04-04 | D (DoS) | Intl.* instantiation cost per call | accept | RESEARCH Pattern 8: ~50× perf delta is real for hot paths, but Phase 3 v1 has no measured hot path. Memoization (Map keyed on locale|JSON.stringify(options)) is the documented add-later path. Concretely: shipping without caching saves 100 LOC + a cache eviction policy debate. |
</threat_model>

<verification>
- 11 named exports importable from `@/modules/intl/helpers`
- No imports from `next-intl`, `next/headers`, `next/cache`, or `@/modules/database`
- `npx tsc --noEmit` exits 0
- `bun lint` exits 0
- `bun build` exits 0
</verification>

<success_criteria>
- All 4 format-number functions produce non-empty strings for sample inputs
- All 5 format-date functions produce non-empty strings; `relativeFromNow` produces a localized string for a 3-day-old date
- `formatList(["A", "B", "C"], "en")` produces a string containing "A, B" (validates the `Intl.ListFormat` invocation)
- Barrel re-exports all 11 symbols (verified by bun smoke)
- Helpers are pure (no logger, no cookies, no DB calls)
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-04-SUMMARY.md` listing the 11 helper exports, confirming the helpers do not depend on next-intl or any request-context API (`useFormatter`/`getFormatter` explicitly rejected per D-40), and noting that caching is intentionally deferred per RESEARCH Pattern 8.
</output>
