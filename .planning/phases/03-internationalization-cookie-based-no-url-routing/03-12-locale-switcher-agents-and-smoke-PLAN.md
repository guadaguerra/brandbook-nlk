---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 12
type: execute
wave: 5
depends_on: [09, 10]
files_modified:
  - src/modules/intl/client/locale-switcher.tsx
  - src/modules/intl/index.ts
  - AGENTS.md
  - CLAUDE.md
  - scripts/check-foundations.ts
autonomous: true
requirements: [I18N-05, I18N-06]

must_haves:
  truths:
    - "<LocaleSwitcher /> es client component (use client directive) y consume useLocale() de next-intl"
    - "<LocaleSwitcher /> invoca setLocale({ locale }) del action y maneja loading/error states"
    - "El componente NO se mounted en root layout (mount real es Phase 9 dashboard topbar) — entrega-standalone (D-32)"
    - "src/modules/intl/index.ts re-exporta LocaleSwitcher + helpers + queries + actions para `import { LocaleSwitcher, formatCurrency } from \"@/modules/intl\"`"
    - "AGENTS.md tiene nueva sub-sección 'i18n' con resolution order + cookie name + conventions + anti-patterns + Turbopack HMR caveat (D-39, D-51)"
    - "scripts/check-foundations.ts extendido con assertions Phase 3: LOCALE_COOKIE existe, SUPPORTED_LOCALES contiene en+es, validate devuelve details.fields object, matchAcceptLanguage funciona, formatters funcionan, en/es deep key equality"
  artifacts:
    - path: "src/modules/intl/client/locale-switcher.tsx"
      provides: "Standalone client switcher — phase 9 lo monta en topbar"
      contains: "useLocale"
    - path: "src/modules/intl/index.ts"
      provides: "Top-level intl barrel"
      contains: "LocaleSwitcher"
    - path: "AGENTS.md"
      provides: "i18n conventions section"
      contains: "## i18n"
    - path: "scripts/check-foundations.ts"
      provides: "Phase 3 regression assertions"
      contains: "Phase 3"
  invariants:
    - "tsc --noEmit clean post-additions"
    - "bun run check:foundations exit 0 — Phase 1 (25) + Phase 2 (12+4 post-review) + Phase 3 additions = ~47+ assertions"
    - "bun run build exit 0"
    - "bun lint clean (solo pre-existing v5→v6 boundaries warnings)"

<threat_model>
ASVS L1, severity low.

- **Threat**: LocaleSwitcher es client component que invoca setLocale server action — risk CSRF.
- **Mitigation**: Next 16 server actions tienen Origin/Host check built-in. No additional token machinery needed (verified RESEARCH § CSRF).
- **Threat**: Race condition si user clickea switcher múltiples veces rápido — múltiples setLocale en flight + revalidatePath redundante.
- **Mitigation**: componente trackea isPending state (useTransition); disabled durante in-flight. Idempotente — repetir setLocale con mismo locale no rompe.
- **Threat**: AGENTS.md i18n section debe documentar el contrato sin filtrar internals — risk de exponer paths internos.
- **Mitigation**: sección documenta API pública + conventions + anti-patterns, NO detalles de implementación. Review en code-review post-execute.
- **Threat**: smoke check extensions cargan messages JSON in test runtime — risk de circular dep si los imports no están bien.
- **Mitigation**: usar import dinámico await import en el script donde aplique; las assertions son pure JS, no requieren bun runtime hooks.
</threat_model>

<tasks>
  <task>
    <name>Create <LocaleSwitcher /> client component + update intl barrel</name>
    <description>Build the standalone client component that lets users change locale. Uses useLocale() from next-intl to read current, useTransition for pending state, calls setLocale action on change. Re-exports from src/modules/intl/index.ts so consumers can `import { LocaleSwitcher } from "@/modules/intl"`. NOT mounted anywhere in this plan — Phase 9 (dashboard topbar) does the mount.</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (D-31, D-32, D-33)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md (useLocale + setLocale composition pattern)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/session/components/session-provider.tsx (analog client component pattern — useState lazy init, useEffect, etc.)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/intl/server/actions.ts (setLocale signature)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/intl/constants/locales.ts (SUPPORTED_LOCALES enumeration)
    </read_first>
    <action>Create `src/modules/intl/client/locale-switcher.tsx`:

```tsx
"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { setLocale } from "../server/actions";

/**
 * Switcher de locale standalone.
 *
 * Consumer-side responsibility:
 *   - Wrap en algo visual (Phase 6 UI primitives) — este componente solo es <select>
 *   - Mount real en Phase 9 dashboard topbar; este plan NO lo mounta en ningún lado (D-33)
 *
 * Behaviour:
 *   - useLocale() lee el locale activo del context (provider montado en root layout)
 *   - On change → setLocale(action) → action escribe cookie + sync user.locale + revalidatePath
 *   - useTransition desactiva el select mientras setLocale está in-flight (D-31)
 */
export function LocaleSwitcher() {
    const current = useLocale() as SupportedLocale;
    const [isPending, startTransition] = useTransition();

    function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
        const next = event.target.value as SupportedLocale;
        startTransition(async () => {
            await setLocale({ locale: next });
        });
    }

    return (
        <select value={current} onChange={handleChange} disabled={isPending} aria-label="Language">
            {SUPPORTED_LOCALES.map((locale) => (
                <option key={locale} value={locale}>
                    {locale}
                </option>
            ))}
        </select>
    );
}
```

Then update `src/modules/intl/index.ts` (barrel) to re-export LocaleSwitcher + everything else public:

```ts
export { LocaleSwitcher } from "./client/locale-switcher";
export { setLocale } from "./server/actions";
export { getLocale, getUserLocale, getRequestLocale } from "./server/queries";
export type { SetLocaleBody } from "./server/validator";
export { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "./constants/locales";
export type { SupportedLocale } from "./constants/locales";
export * from "./helpers";
```

(Adjust the existing barrel if it already has partial exports — merge cleanly.)</action>
    <verify>
      - test -f src/modules/intl/client/locale-switcher.tsx
      - grep -c '"use client"' src/modules/intl/client/locale-switcher.tsx  # expect 1 — first line
      - grep -c 'useLocale' src/modules/intl/client/locale-switcher.tsx  # expect ≥ 1
      - grep -c 'setLocale' src/modules/intl/client/locale-switcher.tsx  # expect ≥ 1
      - grep -c 'useTransition' src/modules/intl/client/locale-switcher.tsx  # expect ≥ 1 (loading state)
      - grep -c 'SUPPORTED_LOCALES' src/modules/intl/client/locale-switcher.tsx  # expect ≥ 1
      - grep -c 'export { LocaleSwitcher }' src/modules/intl/index.ts  # expect 1
      - grep -c 'export { setLocale }' src/modules/intl/index.ts  # expect 1
      - grep -c 'export { getLocale' src/modules/intl/index.ts  # expect 1
      - grep -c 'export \* from "./helpers"' src/modules/intl/index.ts  # expect 1 (formatters re-exported)
      - npx tsc --noEmit  # exit 0
      - bun run build  # exit 0
    </verify>
    <done>LocaleSwitcher exists as standalone client component, barrel re-exports it + all helpers. Build clean.</done>
    <acceptance_criteria>
      - File `src/modules/intl/client/locale-switcher.tsx` exists with `"use client"` directive on first line
      - Component uses `useLocale()`, `useTransition()`, `setLocale()`
      - Renders `<select>` with options derived from `SUPPORTED_LOCALES`
      - Disabled during pending state
      - `src/modules/intl/index.ts` re-exports `LocaleSwitcher`, `setLocale`, `getLocale`, `getUserLocale`, `getRequestLocale`, `SUPPORTED_LOCALES`, `DEFAULT_LOCALE`, `SupportedLocale` type, plus `export * from "./helpers"`
      - Component is NOT imported/mounted anywhere else in this plan (Phase 9 mounts it)
    </acceptance_criteria>
  </task>

  <task>
    <name>Add i18n section to AGENTS.md + Turbopack HMR caveat</name>
    <description>Document the i18n conventions in AGENTS.md as a new sub-section. Covers resolution order, cookie name + TTL, validate.ts fields shape (frontend translates), getLocale vs useLocale patterns, anti-patterns (no next-intl from services/), and the Turbopack HMR known-issue workaround (D-51).</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md (current state — find a logical insertion point near other module docs)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (D-39 section content + D-51 Turbopack caveat)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/CLAUDE.md (companion update — keep both files in sync; the auto-generated section structure may already reflect this)
    </read_first>
    <action>Append a new section to AGENTS.md (find a good anchor near other module conventions — e.g. after the "Validación con Zod" or before "Pre-commit Checklist"). The section content:

```markdown
### i18n (next-intl 4, cookie-based)

El módulo `src/modules/intl/` es infra (mirror de `database/` y `session/`). Provee resolución de locale, traducción client-side y formatters locale-aware.

**Resolution order** (priority alto→bajo):
1. `getUserLocale()` — preferencia stored en `user.locale` (session activa)
2. Cookie `${APP_NAME}:locale` — preferencia persistida del browser
3. `Accept-Language` header — matcher hand-rolled (`matchAcceptLanguage`)
4. `DEFAULT_LOCALE` (`"en"`)

**Cookie:** `${APP_NAME}:locale`, TTL 1 año, sameSite lax, httpOnly false, path /. Constants en `@/constants` (`LOCALE_COOKIE`, `LOCALE_COOKIE_MAX_AGE`).

**Locales soportados:** `en`, `es` (constants en `src/modules/intl/constants/locales.ts`). Sumar uno requiere agregar a `SUPPORTED_LOCALES` + crear `messages/<locale>.json` con la misma shape que `en.json`.

**Convenciones de traducción:**

- **Zod messages = i18n keys** (`"auth.email.required"`, `"errors.internal"`). NUNCA strings finales al usuario.
- **`validate()` devuelve `details.fields: Record<string, string>`** con dot-path keys (`"email"`, `"user.address.street"`) y values = i18n keys. El frontend resuelve con `useTranslations()`.
- **NO traducir server-side** antes de devolver al cliente. Las keys quedan crudas; el client renderea con i18n.
- **`services/` NO importa de `modules/intl/`** — eslint-plugin-boundaries lo bloquea. Si necesitás traducir en services, devolvé la key cruda y deja que el caller traduzca.

**Patterns:**

- Server components / actions: `import { getLocale, getTranslations } from "next-intl/server"; const t = await getTranslations("auth")`
- Client components: `import { useLocale, useTranslations } from "next-intl"; const t = useTranslations("auth")`
- Formatters: `import { formatCurrency, formatDate, relativeFromNow } from "@/modules/intl"; formatCurrency(value, "USD", locale)`
- Change locale: `import { setLocale } from "@/modules/intl"` (server action — invalida cache via `revalidatePath("/", "layout")`)

**Anti-patterns:**

- ❌ Traducir server-side en validate(): rompe boundary, complica testing
- ❌ Hardcodear strings UI en componentes: usá `t("namespace.key")`
- ❌ Mount manual de `<NextIntlClientProvider>` fuera de `src/app/layout.tsx`
- ❌ Importar `next-intl` desde `src/services/*`
- ❌ Catalogos con secrets/PII/internal codes (`messages/*.json` es public)

**Turbopack HMR caveat (D-51):** next.js issue #91768 (abierta 2026-03-21) hace que solo la primera edición a `messages/*.json` triggee HMR en dev mode. Workaround: `bun dev --turbo=false` (o `next dev --webpack`) para hot-reload completo de catalogos. Production build no afectado. Cuando Next 16 / next-intl resuelvan el issue, removerse el workaround.

**Type-safety:** `src/types/intl.d.ts` augmenta `IntlMessages` con `typeof messagesEn`. `useTranslations("auth.email").t("required")` autocompleta + valida en compile time.
```

Insert at the appropriate anchor (search for "## Validación con Zod" or similar section header — append AFTER that block).

Also: regenerate `CLAUDE.md` via `node ~/.claude/get-shit-done/bin/gsd-tools.cjs generate-claude-md` so the auto-generated sections pick up the new convention if applicable. If `generate-claude-md` doesn't read AGENTS.md content directly, leave CLAUDE.md alone — the `@AGENTS.md` reference on line 1 of CLAUDE.md already pulls AGENTS.md content.</action>
    <verify>
      - grep -c '### i18n' AGENTS.md  # expect ≥ 1
      - grep -c 'Resolution order' AGENTS.md  # expect ≥ 1
      - grep -c 'matchAcceptLanguage' AGENTS.md  # expect ≥ 1
      - grep -c 'Turbopack HMR caveat' AGENTS.md  # expect ≥ 1
      - grep -c '#91768' AGENTS.md  # expect ≥ 1
      - grep -c 'bun dev --turbo=false' AGENTS.md  # expect ≥ 1
      - grep -c 'NO traducir server-side' AGENTS.md  # expect ≥ 1
      - npx tsc --noEmit  # exit 0 (markdown change, no code impact)
    </verify>
    <done>AGENTS.md has the i18n section documenting all conventions + Turbopack caveat. CLAUDE.md still references AGENTS.md.</done>
    <acceptance_criteria>
      - `AGENTS.md` has new section `### i18n (next-intl 4, cookie-based)` (or equivalent)
      - Section documents resolution order, cookie name, conventions, patterns, anti-patterns, Turbopack workaround
      - Section reference to D-51 / Turbopack HMR + workaround `bun dev --turbo=false` is present
      - Section reference to anti-pattern `services/ NO importa de modules/intl/` is present
    </acceptance_criteria>
  </task>

  <task>
    <name>Extend scripts/check-foundations.ts with Phase 3 invariants</name>
    <description>Add runtime assertions to check-foundations.ts that verify the Phase 3 wiring is correct: LOCALE_COOKIE constant exists, SUPPORTED_LOCALES has en+es, validate now returns details.fields (not params), matchAcceptLanguage parses correctly, formatters work for en+es, en/es catalogs have deep-equal keys.</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/scripts/check-foundations.ts (current state — 41 assertions after Phase 2 post-review)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (which invariants to assert)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/intl/constants/locales.ts (verify after plan 03-02 — names/shape)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/intl/helpers/accept-language.ts (verify after plan 03-03 — function name)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/intl/helpers/format-number.ts (verify after plan 03-04 — function names)
    </read_first>
    <action>Extend `scripts/check-foundations.ts` BEFORE the final `logger.info("All foundations checks passed.")` line. Add a new section:

```ts
// 14. Phase 3 — LOCALE_COOKIE constant exists in derived constants.
import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";
assert(typeof LOCALE_COOKIE === "string" && LOCALE_COOKIE.endsWith(":locale"), "Phase 3 (D-10) — LOCALE_COOKIE derivado de APP_NAME y termina en :locale");
assert(typeof LOCALE_COOKIE_MAX_AGE === "number" && LOCALE_COOKIE_MAX_AGE === 60 * 60 * 24 * 365, "Phase 3 (D-10) — LOCALE_COOKIE_MAX_AGE === 1 año en seconds");

// 15. Phase 3 — SUPPORTED_LOCALES + DEFAULT_LOCALE exposed by intl module.
import { SUPPORTED_LOCALES, DEFAULT_LOCALE } from "@/modules/intl/constants/locales";
assert(Array.isArray(SUPPORTED_LOCALES) && SUPPORTED_LOCALES.includes("en") && SUPPORTED_LOCALES.includes("es"), "Phase 3 (D-09) — SUPPORTED_LOCALES contiene en + es");
assert(DEFAULT_LOCALE === "en", "Phase 3 (D-09) — DEFAULT_LOCALE === 'en'");

// 16. Phase 3 — matchAcceptLanguage funciona sobre header standard.
import { matchAcceptLanguage } from "@/modules/intl/helpers/accept-language";
assert(matchAcceptLanguage("es-AR,es;q=0.9,en;q=0.8", SUPPORTED_LOCALES) === "es", "Phase 3 — matchAcceptLanguage('es-AR,es;q=0.9') === 'es' (prefix match)");
assert(matchAcceptLanguage("en-US,en;q=0.9", SUPPORTED_LOCALES) === "en", "Phase 3 — matchAcceptLanguage('en-US') === 'en' (prefix match)");
assert(matchAcceptLanguage("fr-FR,fr;q=0.9", SUPPORTED_LOCALES) === null, "Phase 3 — matchAcceptLanguage devuelve null cuando ningún locale matchea");
assert(matchAcceptLanguage("", SUPPORTED_LOCALES) === null, "Phase 3 — matchAcceptLanguage tolera header vacío");

// 17. Phase 3 — formatNumber + formatCurrency + formatDate work for en + es.
import { formatNumber, formatCurrency } from "@/modules/intl/helpers/format-number";
import { formatDate } from "@/modules/intl/helpers/format-date";
assert(formatNumber(1234.56, "en").includes("1,234"), "Phase 3 — formatNumber('en') usa coma como separador miles");
assert(formatNumber(1234.56, "es").includes("1.234"), "Phase 3 — formatNumber('es') usa punto como separador miles");
assert(formatCurrency(99.95, "USD", "en").includes("$"), "Phase 3 — formatCurrency('USD','en') incluye $");
const dateStr = formatDate("2026-01-15T00:00:00Z", "es");
assert(typeof dateStr === "string" && dateStr.length > 0, "Phase 3 — formatDate retorna string no-vacío para es");

// 18. Phase 3 — validate() ahora devuelve details.fields flat object (NO details.params).
import { z } from "zod";
import { validate } from "@/services/validate";
const TestBody = z.object({ email: z.email("auth.email.required"), name: z.string().min(1, "auth.name.required") });
const [validateError] = await validate(TestBody, { email: "invalid", name: "" });
assert(validateError !== null, "Phase 3 — validate retorna error sobre input inválido");
assert(typeof validateError?.details === "object", "Phase 3 (D-14) — validate details es object");
const detailsFields = (validateError?.details as { fields?: Record<string, string> })?.fields;
assert(typeof detailsFields === "object" && detailsFields !== null, "Phase 3 (D-14) — validate devuelve details.fields object");
assert(detailsFields?.email === "auth.email.required", "Phase 3 (D-14) — fields.email contiene la i18n key del zod message");
assert(detailsFields?.name === "auth.name.required", "Phase 3 (D-14) — fields.name contiene la i18n key");
assert(!("params" in (validateError?.details ?? {})), "Phase 3 (D-14) — details NO contiene .params (shape antiguo retirado)");

// 19. Phase 3 — catalogs en.json + es.json tienen IDENTICAL key structure (deep equality).
const en = (await import("../messages/en.json")).default as Record<string, unknown>;
const es = (await import("../messages/es.json")).default as Record<string, unknown>;
function flattenKeys(obj: Record<string, unknown>, prefix = ""): string[] {
    return Object.entries(obj).flatMap(([k, v]) =>
        typeof v === "object" && v !== null
            ? flattenKeys(v as Record<string, unknown>, prefix + k + ".")
            : [prefix + k],
    );
}
const enKeys = flattenKeys(en).sort();
const esKeys = flattenKeys(es).sort();
assert(JSON.stringify(enKeys) === JSON.stringify(esKeys), "Phase 3 (D-36) — messages/en.json y messages/es.json tienen IDENTICAL key shape");
assert(enKeys.includes("errors.internal"), "Phase 3 (D-38) — errors.internal está en catalog");
assert(enKeys.includes("errors.locale_invalid"), "Phase 3 (D-49) — errors.locale_invalid está en catalog");
assert(enKeys.includes("db.uri.required"), "Phase 3 — db.uri.required está en catalog");
```

Verify the script still exits 0 after additions.</action>
    <verify>
      - grep -c 'Phase 3' scripts/check-foundations.ts  # expect ≥ 1 (multiple new assertions tagged)
      - grep -c 'LOCALE_COOKIE' scripts/check-foundations.ts  # expect ≥ 1
      - grep -c 'matchAcceptLanguage' scripts/check-foundations.ts  # expect ≥ 1
      - grep -c 'details.fields\|detailsFields' scripts/check-foundations.ts  # expect ≥ 1
      - grep -c 'messages/en.json' scripts/check-foundations.ts  # expect ≥ 1
      - npx tsc --noEmit  # exit 0
      - bun run check:foundations  # exit 0 — should print ~47+ OK lines (Phase 1 25 + Phase 2 base 12 + Phase 2 post-review 4 + Phase 3 ~6-10 new)
    </verify>
    <done>scripts/check-foundations.ts validates LOCALE_COOKIE, SUPPORTED_LOCALES, matchAcceptLanguage, formatters, validate.fields shape, and catalog key equality. All assertions pass.</done>
    <acceptance_criteria>
      - `scripts/check-foundations.ts` contains new assertions for: LOCALE_COOKIE constant shape, SUPPORTED_LOCALES contains en+es, DEFAULT_LOCALE === "en", matchAcceptLanguage parses "es-AR" → "es" and tolerates malformed input, formatNumber/Currency/Date work for en+es, validate returns details.fields (not details.params), en.json and es.json have deep-equal keys, errors.internal + errors.locale_invalid + db.uri.required present in catalogs
      - `bun run check:foundations` exits 0 with assertion count increased from 41 (post-Phase-2) to ~47+
    </acceptance_criteria>
  </task>
</tasks>

<canonical_references>
- CONTEXT D-31 — LocaleSwitcher uses useLocale + setLocale + useTransition
- CONTEXT D-32 — Standalone delivery, mount real en Phase 9
- CONTEXT D-33 — NO mount automático en root layout
- CONTEXT D-39 — AGENTS.md i18n section requirements
- CONTEXT D-51 — Turbopack HMR caveat
- CONTEXT D-36, D-38, D-49 — catalog invariants
- CONTEXT D-14 — validate.fields shape (this plan asserts it exists post-refactor)
- RESEARCH § useLocale + useTransition + setLocale composition
- RESEARCH § Turbopack HMR issue #91768
- PATTERNS § Client component pattern (session-provider.tsx analog)
- PATTERNS § Smoke check extension (Phase 1/2 precedent)
- scripts/check-foundations.ts (current 41 assertions, format)
</canonical_references>

<sequence>
Tasks can run in this order:
1. LocaleSwitcher + barrel update (component is the higher-impact deliverable)
2. AGENTS.md update (documentation, no runtime impact)
3. smoke check extension (depends on plans 01-11 having completed for the imports to resolve)

After all 3 tasks:
- `bun run check:foundations` exits 0 with ~47+ assertions
- `bun run build` clean
- `npx tsc --noEmit` clean
- `bun lint` clean (only pre-existing v5→v6 boundaries warnings)
- Phase 3 is fully delivered — verifier + code reviewer can run
</sequence>
</content>
