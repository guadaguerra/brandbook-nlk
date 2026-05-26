---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 03-accept-language-matcher
completed: 2026-05-25
duration_min: 2
tasks_complete: 1
tasks_total: 1
status: complete
requirements: [I18N-01]
key_files:
  created:
    - src/modules/intl/helpers/accept-language.ts
  modified: []
commits:
  - dd501ea  # feat(03-03): add matchAcceptLanguage helper (RFC 4647 lookup)
dependency_graph:
  requires:
    - src/modules/intl/types/locale.ts          # plan 03-02 — type-only import of SupportedLocale
  provides:
    - src/modules/intl/helpers/accept-language.ts # matchAcceptLanguage(header, supported): SupportedLocale | null
  affects:
    - src/modules/intl/server/queries.ts        # plan 03-07 — getRequestLocale will consume this matcher
tech_stack:
  added: []
  patterns:
    - "Pure stateless helper (~30 LOC) — no service imports, no runtime side effects, named export only"
    - "Type-only import of SupportedLocale (no runtime coupling to constants tuple)"
    - "Split-based parser — explicitly rejects accept-language-parser greedy regex (RESEARCH § Pattern 2)"
decisions:
  - "Hand-rolled matcher chosen over @formatjs/intl-localematcher (D-07) — audit-by-inspection ≫ best-fit CLDR"
  - "Wildcard '*' returns null by design — orchestrator (getLocale, plan 03-07) decides DEFAULT_LOCALE; matcher is single-purpose"
  - "Lookup semantics (RFC 4647 § 3.4): exact tag first per directive, then language-prefix; NO two-pass exact-everywhere-first"
metrics:
  duration_min: 2
  loc_added: 59
  loc_removed: 0
---

# Phase 3 Plan 03: Accept-Language Matcher Summary

## One-liner

Hand-rolled `matchAcceptLanguage(header, supported)` RFC 4647 lookup matcher (~30 LOC + JSDoc, zero deps) for the cookie-less resolution chain.

## Outcome

`src/modules/intl/helpers/accept-language.ts` lands as a single named export — pure function, no service imports, no `next-intl` dependency. Type-only import of `SupportedLocale` from `../types/locale` (re-exported by plan 03-02). The implementation copies the verified reference shape from `03-RESEARCH.md § Pattern 2` verbatim, converting 4-space indent → tabs to match `.prettierrc` (tabs, width 4, 180 col, semicolons).

Plan 03-07 (`getRequestLocale`) is now unblocked.

## Smoke matrix passed (all 13 cases)

The 7 plan-mandated cases plus 6 extended edge cases verified via `bun -e`:

| Header                          | Expected | Got    | Notes                                              |
| ------------------------------- | -------- | ------ | -------------------------------------------------- |
| `"es-AR,es;q=0.9,en;q=0.8"`     | `"es"`   | `"es"` | exact match after es-AR prefix-collapses to es     |
| `"fr-FR,fr;q=0.9"`              | `null`   | `null` | neither tag in supported                           |
| `""`                            | `null`   | `null` | empty header → early return                        |
| `"*"`                           | `null`   | `null` | wildcard intentionally ignored (D-07 divergence)   |
| `"en-US,fr;q=0.9"`              | `"en"`   | `"en"` | en-US prefix-collapses to en                       |
| `"es;q=0.5,en;q=0.9"`           | `"en"`   | `"en"` | q-DESC sort wins (en's 0.9 > es's 0.5)             |
| `"en,es"`                       | `"en"`   | `"en"` | tied q=1.0, original-index tiebreak preserves user |
| `"fr-FR,en-GB;q=0.8"`           | `"en"`   | `"en"` | en-GB prefix collapses to en                       |
| `"de-DE"`                       | `null`   | `null` | single unsupported tag                             |
| `null`                          | `null`   | `null` | `headers().get(...)` returns null in Next 16       |
| `undefined`                     | `null`   | `null` | defensive                                          |
| `"es;q=2.5,en;q=0.5"`           | `"es"`   | `"es"` | out-of-range q falls back to default 1.0 → es wins |
| `"en;q=0,es;q=0.5"`             | `"es"`   | `"es"` | q=0 directive dropped, es survives                 |

## Verification gates (all green)

- `npx tsc --noEmit` → exit 0
- `bun lint` → clean (only pre-existing v5→v6 boundaries warnings from Phase 1)
- `bun run build` → ✓ Compiled successfully in 2.5s (4/4 static pages, Proxy registered)
- `wc -l src/modules/intl/helpers/accept-language.ts` → 59 LOC (within 35–80 budget)

All acceptance greps returned the expected counts:

| Grep                                                | Expected | Got |
| --------------------------------------------------- | -------- | --- |
| `^export function matchAcceptLanguage`              | 1        | 1   |
| `import type { SupportedLocale }`                   | 1        | 1   |
| `from "next-intl"`                                  | 0        | 0   |
| `intl-localematcher`                                | 0        | 0   |
| `q === 0`                                           | 1        | 1   |
| `Number.isNaN`                                      | 1        | 1   |
| `b.q - a.q`                                         | 1        | 1   |

## Deviations from plan

None — plan executed exactly as written. Reference implementation copied verbatim with the documented indent conversion (4-space → tabs).

## Decisions made (locked in code)

- **Wildcard `*` returns `null`** — intentional divergence from `@formatjs/intl-localematcher`. The orchestrator (`getLocale`, plan 03-07) folds null → `DEFAULT_LOCALE`. Keeps the matcher single-purpose and the fallback path auditable.
- **q-value clamping** — `[0,1]` valid range, `NaN` rejected, malformed falls back to default `1.0` per RFC 7231. `q=0` directives explicitly dropped ("don't want").
- **Sort stability** — `b.q - a.q || a.idx - b.idx` preserves original order on q-ties; matches user-intent ordering for headers like `"en,es"`.
- **Per-directive exact-then-prefix** — NOT two-pass (all-exact-first then all-prefix). Each directive in q-DESC order tries exact then prefix before moving on. Matches reference code and RFC 4647 § 3.4 lookup semantics.

## Threat surface scan

No new threat surface introduced. The plan's `<threat_model>` mitigations are honored:

- **T-03-03-01 (DoS via parser):** split-based parser is O(n), no catastrophic backtracking; the accept-language-parser regex explicitly rejected.
- **T-03-03-02 (locale tampering):** accepted — locale is presentational, no privilege coupling.
- **T-03-03-04 (wildcard divergence):** `q === 0` check + wildcard-skip + null-on-no-match leave the fallback decision in the orchestrator.

## Next

- Plan 03-07 (`intl/server/queries`) consumes `matchAcceptLanguage` inside `getRequestLocale`. The 4-step resolution chain (cookie → header → user.locale → DEFAULT_LOCALE) can be wired now.
- Plan 03-13 (smoke check extension) will lift this 13-case matrix into `scripts/check-foundations.ts` as a permanent invariant.

## Self-Check: PASSED

- src/modules/intl/helpers/accept-language.ts → FOUND
- commit dd501ea → FOUND
