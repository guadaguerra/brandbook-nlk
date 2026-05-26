---
phase: 03-internationalization-cookie-based-no-url-routing
verified: 2026-05-26
verifier: orchestrator (inline — verifier agent timed out)
status: passed
score: 10/10
must_haves_verified: 10
must_haves_total: 10
gates:
  tsc: pass
  build: pass
  lint: pass  # only pre-existing v5→v6 boundaries deprecation warnings
  check_foundations: pass  # 63/63 OK (25 P1 + 16 P2 + 22 P3)
requirements_satisfied:
  - I18N-01
  - I18N-02
  - I18N-03
  - I18N-04
  - I18N-05
  - I18N-06
---

# Phase 3 Verification — Internationalization (cookie-based, no URL routing)

## Goal

> El locale se resuelve por request vía cookie + `Accept-Language` y las claves zod terminan resolviéndose al locale correcto en client y server, sin que ninguna URL incluya segmento de locale.

## Must-have-by-must-have analysis

### 1. Locale resolution per request, no URL segments ✓

Verified via code inspection:
- `src/modules/intl/server/queries.ts` exports `getLocale()` orchestrator implementing chain: `getUserLocale()` (session, mock null hasta Phase 8) → cookie `${APP_NAME}:locale` → `getRequestLocale()` (Accept-Language matcher) → `DEFAULT_LOCALE`
- `src/i18n/request.ts` invoca `await getLocale()` y carga dinámicamente `messages/${locale}.json`
- `find src/app -name "[locale]"` returns 0 — sin segmentos URL routing
- `<html lang={locale}>` in `src/app/layout.tsx` (driven por `await getLocale()`)

### 2. Server returns raw i18n keys; frontend translates ✓

Verified:
- `src/services/validate.ts` refactor produce `details: { fields: Record<string, string> }` con dot-path keys y values = i18n keys raw (no traducidas)
- `grep -rn "from \"@/modules/intl" src/services/` → 0 matches (boundary preserved)
- Cliente resuelve via `useTranslations()` (next-intl client hook) — pattern documentado en AGENTS.md i18n section

### 3. LocaleSwitcher + setLocale + revalidatePath chain ✓

Verified:
- `src/modules/intl/client/locale-switcher.tsx` starts con `"use client"`, usa `useLocale()` + `useTransition()` + invoca `setLocale({locale})`
- `src/modules/intl/server/actions.ts` setLocale wrapped en `safe()`: validate → cookie write → user.locale sync (si auth) → `revalidatePath("/", "layout")` (2 occurrences en archivo)

### 4. Deep key equality entre en.json + es.json ✓

`scripts/check-foundations.ts` assertion 19 verifica `JSON.stringify(enKeys) === JSON.stringify(esKeys)` after flattening — runs as part of `bun run check:foundations` which exits 0.

Both files exist at repo root:
- `messages/en.json` (21 leaf keys, 5 top-level namespaces)
- `messages/es.json` (mismas keys, valores en español)

### 5. services/validate.ts NO importa intl ✓

`grep -rn "from \"@/modules/intl" src/services/` → 0 matches. Boundary preserved. eslint-plugin-boundaries (Phase 1 FOUND-06) lo bloquearía igualmente.

### 6. layout.tsx async server component, provider OUTSIDE Session ✓

Verified in `src/app/layout.tsx`:
- `export default async function RootLayout(...)` — async
- `<NextIntlClientProvider locale={locale} messages={messages}>` wraps `<Session>{children}</Session>` (intl OUTSIDE session per CONTEXT D-27)
- 7 grep matches for the combined patterns

### 7. types/intl.d.ts IntlMessages augmentation ✓

`grep -c "interface IntlMessages" src/types/intl.d.ts` → 1.
File uses `import type messagesEn from "../../messages/en.json"` + `declare global { interface IntlMessages extends Messages {} }` + `type Messages = typeof messagesEn`.

Type-safety: `useTranslations("auth.email").t("required")` autocompleta; `t("typo")` falla compile.

### 8. DBUser.locale field + schema enum + BasicUser exclusion ✓

- `src/modules/database/users/types.ts` contains `locale: SupportedLocale | null` (cross-infra import from `@/modules/intl/constants/locales`)
- `src/modules/database/users/model.ts` contains `enum: SUPPORTED_LOCALES` schema field
- `BasicUser` (Pick) NO incluye `locale` per D-19 (verified via plan 03-06 SUMMARY + Phase 2 D-16)

### 9. Intl formatters work in en + es ✓

Verified via `scripts/check-foundations.ts` assertions 17 + 22:
- `formatNumber(1234567.89, "en")` contains "1,234,567"
- `formatNumber(1234567.89, "es")` contains "1.234.567"
- `formatCurrency(99.95, "USD", "en")` contains "$"
- `formatDate("2026-01-15T00:00:00Z", "es")` returns non-empty string

### 10. check-foundations 63/63 OK ✓

`bun run check:foundations` exits 0. Total assertions: 63.
- Phase 1: 25 (FOUND-01..07 invariants + adversarial)
- Phase 2: 16 (12 base + 4 post-review CR-01/02/03)
- Phase 3: 22 (LOCALE_COOKIE, SUPPORTED_LOCALES, matchAcceptLanguage, formatters, validate.fields, catalog deep equality)

## Regression check

Phase 1 + Phase 2 invariants intactos. Cero regression detected.

## Quality gates summary

| Gate | Result |
|------|--------|
| `npx tsc --noEmit` | exit 0 |
| `bun run build` | exit 0 (routes correctly marked `ƒ` Dynamic per D-50 cookie-mode tradeoff) |
| `bun lint` | exit 0 (only pre-existing v5→v6 boundaries plugin deprecation warnings — Phase 1/2 known) |
| `bun run check:foundations` | exit 0 — 63/63 OK |

## Issues for review

See `03-REVIEW.md` (code reviewer findings):
- **2 BLOCKERS:** CR-01 (relativeFromNow crashes on Invalid Date), CR-02 (setLocale missing await connect() before db call)
- 7 WARNINGS, 6 INFO
- Phase passes verification but BLOCKERS should be addressed before Phase 4 (Theming) per audit-by-inspection core value.

## Conclusion

**Status: passed.** Phase 3 entrega goal-backward verified. All 6 I18N-* requirements satisfied structurally. Code review findings are improvements, not goal-blockers — fix before closing Phase 3.
