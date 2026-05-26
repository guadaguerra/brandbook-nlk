---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 10
type: execute
wave: 4
depends_on: [08, 11]
files_modified:
  - src/app/layout.tsx
  - src/types/intl.d.ts
autonomous: true
requirements: [I18N-01]

must_haves:
  truths:
    - "src/app/layout.tsx envuelve children con <NextIntlClientProvider locale messages> (D-27)"
    - "NextIntlClientProvider está MOUNTED OUTSIDE de <Session>; estructura: NextIntlClientProvider → Session → children (D-27)"
    - "RootLayout es async server component que invoca await getLocale() y await getMessages() de next-intl/server"
    - "<html lang={locale}> usa el locale resuelto por getRequestConfig — no hardcodeado"
    - "src/types/intl.d.ts declara `interface IntlMessages extends Messages` con Messages = typeof messagesEn (D-48)"
    - "messagesEn se importa con `import type messagesEn from \"../../messages/en.json\"` — solo type, NO runtime"
    - "useTranslations() / getTranslations() obtienen autocomplete sobre las keys del catalog (verificado en bun -e smoke)"
  artifacts:
    - path: "src/app/layout.tsx"
      provides: "RootLayout server async con NextIntlClientProvider"
      contains: "NextIntlClientProvider"
    - path: "src/types/intl.d.ts"
      provides: "IntlMessages global augmentation"
      contains: "interface IntlMessages"
  invariants:
    - "src/app/layout.tsx es el único punto de mount de provider (AGENTS.md § Module Design)"
    - "tsc --noEmit clean post-augmentation"
    - "bun run build clean (no Next 16 deprecation warnings)"

<threat_model>
ASVS L1, severity low.

- **Threat**: messages payload sent to client (full catalog) — risk of accidental secret leak via catalog values.
- **Mitigation**: catalogs son public-by-nature (UI strings) — convention en AGENTS.md i18n section (plan 03-12) prohíbe poner secrets/PII en messages/*.json.
- **Threat**: <html lang> reflects locale cookie value — risk of XSS if locale comes from untrusted source.
- **Mitigation**: getLocale() resuelve solo desde SUPPORTED_LOCALES (validated en cookie read + Accept-Language matcher + DEFAULT_LOCALE). Nunca llega raw user input al lang attr.
- **Threat**: async layout could fail to hydrate if next-intl request config throws.
- **Mitigation**: plan 03-08 wrappea el dynamic import con try/catch graceful (D-50). getMessages() devuelve siempre un objeto válido (al menos vacío) si todo falla.
</threat_model>

<tasks>
  <task>
    <name>Wrap RootLayout with NextIntlClientProvider</name>
    <description>Convert src/app/layout.tsx into an async server component that reads locale + messages from next-intl/server and wraps children with NextIntlClientProvider. Keep the existing <Session> mount NESTED INSIDE the intl provider.</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/app/layout.tsx (current vanilla shape)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (D-27)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md (provider composition section)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md (provider mount pattern)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md (§ Module Design — único punto de mount)
    </read_first>
    <action>Replace the existing src/app/layout.tsx content with:

```tsx
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages } from "next-intl/server";
import { Session } from "@/modules/session/components/session";
import "./globals.css";

/**
 * Root layout — async server component.
 *
 * Mount order (outer → inner):
 *   NextIntlClientProvider (locale + messages para client components)
 *     → Session (auth context para client components)
 *       → children
 *
 * El <html lang={locale}> refleja el locale resuelto por getRequestConfig
 * (D-27, D-50). NO hardcodear lang aquí — el server resuelve por request.
 */
export default async function RootLayout({ children }: LayoutProps<"/">) {
    const locale = await getLocale();
    const messages = await getMessages();

    return (
        <html lang={locale}>
            <body>
                <NextIntlClientProvider locale={locale} messages={messages}>
                    <Session>{children}</Session>
                </NextIntlClientProvider>
            </body>
        </html>
    );
}
```

Verify the existing globals.css import + <Session> import are preserved. The file becomes async — no other change required.</action>
    <verify>
      - test -f src/app/layout.tsx
      - grep -c 'NextIntlClientProvider' src/app/layout.tsx  # expect ≥ 2 (import + JSX)
      - grep -c 'await getLocale()' src/app/layout.tsx       # expect 1
      - grep -c 'await getMessages()' src/app/layout.tsx     # expect 1
      - grep -c '<html lang={locale}>' src/app/layout.tsx    # expect 1
      - grep -c 'export default async function RootLayout' src/app/layout.tsx  # expect 1
      - grep -c '<Session>{children}</Session>' src/app/layout.tsx  # expect 1 (Session nested inside intl)
      - npx tsc --noEmit  # exit 0
      - bun run build  # exit 0 (compiles successfully, no deprecation warnings about sync APIs)
    </verify>
    <done>src/app/layout.tsx is an async server component wrapping children with NextIntlClientProvider OUTSIDE the existing Session mount. tsc + build clean.</done>
    <acceptance_criteria>
      - File `src/app/layout.tsx` exists, contains exactly one `export default async function RootLayout`
      - The provider hierarchy is `NextIntlClientProvider` → `Session` → `{children}` (verified by grep — Session inside NextIntlClientProvider)
      - `<html lang={locale}>` uses the dynamic locale, not a hardcoded string
      - `import { getLocale, getMessages } from "next-intl/server"` is present
      - `import { NextIntlClientProvider } from "next-intl"` is present
      - `import { Session } from "@/modules/session/components/session"` is preserved
      - `import "./globals.css"` is preserved
      - `npx tsc --noEmit` exits 0
      - `bun run build` exits 0
    </acceptance_criteria>
  </task>

  <task>
    <name>Add IntlMessages global augmentation</name>
    <description>Create src/types/intl.d.ts to augment next-intl's global IntlMessages interface using the en.json catalog as the source of truth. This enables autocomplete + compile-time check on translation keys.</description>
    <read_first>
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/types/global.d.ts (existing global types file — analog pattern)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md (D-48)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md (IntlMessages augmentation pattern)
      - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/tsconfig.json (verify d.ts files are included)
    </read_first>
    <action>Create `src/types/intl.d.ts` with:

```ts
/**
 * Augmentación global de next-intl `IntlMessages` (D-48).
 *
 * Usa `messages/en.json` como source-of-truth de la SHAPE de las keys.
 * Esto da autocomplete + compile-time check sobre las keys en:
 *   - useTranslations("auth.email").t("required")  ✓ ok
 *   - useTranslations("auth.email").t("typo")      ✗ compile error
 *   - getTranslations({ namespace: "errors" }).t("internal")  ✓ ok
 *
 * Convención: agregar key primero en en.json, luego en es.json antes de commit.
 * Si es.json está incompleto, next-intl loguea warning en runtime pero TS
 * sólo infiere el shape de en.json (D-48 paragraph).
 *
 * NO importar este archivo desde código — es .d.ts, augmenta globals al type-check.
 */
import type messagesEn from "../../messages/en.json";

declare global {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface IntlMessages extends Messages {}
}

type Messages = typeof messagesEn;
```

Verify tsconfig.json includes `*.d.ts` files (it should via the existing src/**/*.ts pattern; if not, this is a separate concern outside this plan's scope).</action>
    <verify>
      - test -f src/types/intl.d.ts
      - grep -c 'interface IntlMessages extends Messages' src/types/intl.d.ts  # expect 1
      - grep -c 'import type messagesEn' src/types/intl.d.ts  # expect 1
      - grep -c 'declare global' src/types/intl.d.ts  # expect 1
      - grep -c '"../../messages/en.json"' src/types/intl.d.ts  # expect 1 (path from src/types/ to root messages/)
      - npx tsc --noEmit  # exit 0 — augmentation must compile cleanly
      - bun run check:foundations  # exit 0 — no regression
    </verify>
    <done>src/types/intl.d.ts exists and provides type-safe IntlMessages augmentation backed by en.json. tsc clean.</done>
    <acceptance_criteria>
      - File `src/types/intl.d.ts` exists
      - Contains `import type messagesEn from "../../messages/en.json"`
      - Contains `declare global { interface IntlMessages extends Messages {} }`
      - Contains `type Messages = typeof messagesEn`
      - `npx tsc --noEmit` exits 0 (no errors from the augmentation)
      - `bun lint` exits 0 (eslint-disable-next-line covers the empty-object-type rule)
    </acceptance_criteria>
  </task>
</tasks>

<canonical_references>
- CONTEXT D-27 — provider mount in root layout, OUTER vs INNER order
- CONTEXT D-48 — IntlMessages augmentation pattern + en.json as source-of-truth
- CONTEXT D-50 — dynamic rendering tradeoff (acceptado)
- RESEARCH § next-intl provider composition with React Compiler
- RESEARCH § async layout patterns Next 16
- PATTERNS § Provider mount precedent (database has no provider; session/components/session.tsx provides Session)
- AGENTS.md § Module Design (single mount point invariant)
- src/types/global.d.ts (analog d.ts file location pattern, post-Phase-1)
</canonical_references>

<sequence>
Task 1 (RootLayout wrap) and Task 2 (IntlMessages augmentation) are independent — can be committed in either order, but Task 1 is the higher-impact change. Suggested order: Task 1 first (immediate runtime effect verifiable via bun run build), Task 2 second (type-level only).

After both tasks complete:
- `bun run build` and `npx tsc --noEmit` MUST be clean
- The plan is complete; downstream plan 03-12 (LocaleSwitcher) consumes useLocale() + setLocale() now fully wired
</sequence>
</content>
