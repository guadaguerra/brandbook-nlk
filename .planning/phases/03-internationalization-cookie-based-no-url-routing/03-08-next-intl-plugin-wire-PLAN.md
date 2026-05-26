---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 08
type: execute
wave: 4
depends_on: [01, 02, 07]
files_modified:
  - next.config.ts
  - src/i18n/request.ts
autonomous: true
requirements: [I18N-01]

must_haves:
  truths:
    - "next.config.ts esta wrapped con createNextIntlPlugin apuntando a ./src/i18n/request.ts (D-26)"
    - "reactCompiler: true se preserva intacto dentro del wrap"
    - "src/i18n/request.ts es default export y consume getRequestConfig(async () => ...)"
    - "getRequestConfig invoca getLocale() del plan 03-07 (resolution chain centralizado)"
    - "messages se cargan via dynamic import string-template `../../messages/${locale}.json`"
    - "Defensive try/catch wrappea el dynamic import: si messages/<locale>.json falta, cae a DEFAULT_LOCALE (RESEARCH A2)"
    - "src/i18n/request.ts NO importa nada de @/modules/intl/client/ (server-only file)"
    - "bun build exits 0 (proves the plugin wires the request.ts correctly)"
  artifacts:
    - path: "next.config.ts"
      provides: "Next config wrapped en createNextIntlPlugin"
      contains: "createNextIntlPlugin"
    - path: "src/i18n/request.ts"
      provides: "Default export de getRequestConfig — entry point que next-intl invoca por request"
      contains: "getRequestConfig"
  key_links:
    - from: "next.config.ts"
      to: "src/i18n/request.ts"
      via: "createNextIntlPlugin path arg"
      pattern: "createNextIntlPlugin\\(\"\\./src/i18n/request\\.ts\"\\)"
    - from: "src/i18n/request.ts"
      to: "src/modules/intl/server/queries.ts"
      via: "import { getLocale }"
      pattern: "import \\{ getLocale \\} from \"@/modules/intl/server/queries\""
    - from: "src/i18n/request.ts"
      to: "messages/<locale>.json"
      via: "dynamic import (await import(`../../messages/${locale}.json`))"
      pattern: "await import\\(`\\.\\./\\.\\./messages/"
---

<objective>
Wire next-intl al build/runtime de Next 16: wrap `next.config.ts` con `createNextIntlPlugin` y crear el entry point `src/i18n/request.ts` que orquesta `getLocale()` + dynamic import del catalog correspondiente.

Purpose: Esta plan cierra el loop de I18N-01. Con `getLocale()` ya implementado (plan 03-07) y los catalogos pendientes (plan 03-11), este es el "glue" que next-intl exige por convencion. Una vez landed, `getMessages()` / `useTranslations()` / `<NextIntlClientProvider>` (plan 03-10) ya pueden leer el locale + messages por request sin tocar mas plumbing.
Output:
- `next.config.ts` con el plugin wrap (reactCompiler intacto).
- `src/i18n/request.ts` con default export de `getRequestConfig` + defensive fallback a DEFAULT_LOCALE.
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
@next.config.ts
@src/modules/intl/server/queries.ts
@src/modules/intl/constants/locales.ts

<interfaces>
RESEARCH § Example 3 verbatim (the planner-vetted next.config.ts shape):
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

RESEARCH § Example 2 verbatim (src/i18n/request.ts) — with defensive try/catch per Assumption A2:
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

Current next.config.ts state (lines 1-8):
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
};

export default nextConfig;
```

Convention exception — DEFAULT EXPORT permitted: `src/i18n/request.ts` is a Next/next-intl file convention (plugin contract), equivalent to `src/app/layout.tsx` / `src/app/page.tsx`. The "named exports only" rule does NOT apply (PATTERNS.md § `src/i18n/request.ts`).
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Wrap next.config.ts con createNextIntlPlugin</name>
  <files>next.config.ts</files>
  <read_first>
    - next.config.ts (current shape)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-26 (plugin wrap pattern)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Example 3 (verified verbatim shape)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `next.config.ts` (MODIFY)
  </read_first>
  <action>
    Reescribir `next.config.ts` segun RESEARCH Example 3. Invariantes concretas:

    1. **Mantener** `import type { NextConfig } from "next";` (tipado existente preservado).
    2. **Agregar** `import createNextIntlPlugin from "next-intl/plugin";` (default import — el plugin de next-intl es default-exported per docs verified en RESEARCH A.K.A "next-intl docs /usage/plugin").
    3. **Declarar** `const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");` — el argumento es path RELATIVO desde la raiz del repo al request file (NO usar alias `@/i18n/request.ts` — el plugin ejecuta antes que tsconfig path resolution kick-in; verbatim coincide con RESEARCH Example 3 y docs de next-intl).
    4. **Preservar** `const nextConfig: NextConfig = { reactCompiler: true };` — el config object se mantiene como variable nombrada (NO inline en el wrap — facilita lectura). Quitar el comment `/* config options here */` (basura del template inicial).
    5. **Reemplazar** la ultima linea `export default nextConfig;` por `export default withNextIntl(nextConfig);` — plugin OUTER, config INNER (RESEARCH verified: `createNextIntlPlugin` returns `(config: NextConfig) => NextConfig`).

    Conventions:
    - Tabs / 4-wide (la config existente usa 2-space porque create-next-app lo genera asi; PATTERNS.md no exige tab-rewrite — preservar el indent original del archivo para minimizar diff. Si Prettier complains durante `bun lint`, reformatear a 4-tab solo en las lineas tocadas).
    - Semicolons sin cambios.
    - Named imports + default import combinados en lines separadas.

    Anti-patterns to avoid:
    - NO usar `next-intl/plugin/index.js` ni paths intra-package (el plugin es `next-intl/plugin` directo).
    - NO pasar el path con alias `@/...` (no resolveable a build-time del plugin).
    - NO eliminar `reactCompiler: true` (Phase 0 lock; verificado en CONTEXT canonical_refs).
    - NO agregar otras opciones inventadas (i18n options del Next legacy NO se usan en App Router + next-intl — verified RESEARCH § State of the Art).
  </action>
  <verify>
    <automated>grep -q 'import createNextIntlPlugin from "next-intl/plugin"' next.config.ts &amp;&amp; grep -q 'createNextIntlPlugin("\./src/i18n/request\.ts")' next.config.ts &amp;&amp; grep -q 'export default withNextIntl(nextConfig)' next.config.ts &amp;&amp; grep -q 'reactCompiler: true' next.config.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `grep -c 'createNextIntlPlugin' next.config.ts` returns 2 (1 import + 1 invocation)
    - `grep -c '"\./src/i18n/request\.ts"' next.config.ts` returns 1 (path arg verbatim)
    - `grep -c 'reactCompiler: true' next.config.ts` returns 1 (Phase 0 lock preserved)
    - `grep -c '^export default withNextIntl(nextConfig);$' next.config.ts` returns 1 (correct wrap order)
    - `grep -c 'i18n:' next.config.ts` returns 0 (NO Next legacy i18n config object)
    - `grep -v '^[[:space:]]*//\|^[[:space:]]*\*\|^[[:space:]]*/\*' next.config.ts | grep -c 'config options here' ` returns 0 (template comment removed)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    next.config.ts importa el plugin, envuelve el config object preservando `reactCompiler: true`, y exporta el resultado del wrap. tsc + lint clean.
  </done>
</task>

<task type="auto">
  <name>Task 2: Crear src/i18n/request.ts con getRequestConfig + defensive fallback</name>
  <files>src/i18n/request.ts</files>
  <read_first>
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-25 (getRequestConfig shape locked)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Example 2 (verbatim implementation con try/catch), § Assumption A2 (defensive try/catch rationale), § Pitfall 1 (cookie-mode → dynamic rendering, accepted), § Pitfall 5 (cookies().set forbidden in getRequestConfig — solo READ)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/i18n/request.ts`
    - src/modules/intl/server/queries.ts (Plan 03-07 result — provides getLocale)
    - src/modules/intl/constants/locales.ts (Plan 03-02 result — provides DEFAULT_LOCALE)
  </read_first>
  <action>
    Crear el archivo `src/i18n/request.ts` copiando verbatim de RESEARCH § Example 2. Invariantes:

    1. **Directorio nuevo `src/i18n/`** — primer file en este path. Mkdir implicito al escribir el archivo. NO crear barrel `src/i18n/index.ts` (next-intl convention solo requiere `request.ts`; no hay otro file en este folder).

    2. **NO** prepend `"use server";` directive. `getRequestConfig` corre en server-context por definicion (next-intl runtime), pero NO es un Server Action — el directive `"use server"` aplica solo a actions. Verificable contra `node_modules/next-intl/dist/types/...` o RESEARCH Example 2 (zero `"use server"`).

    3. **Imports** (3 lineas, sin blank lines entre):
       - `import { getRequestConfig } from "next-intl/server";` — subpath `/server` (NO `next-intl` raiz — el raiz tiene los client hooks).
       - `import { getLocale } from "@/modules/intl/server/queries";` — alias-based import (plan 03-07 deja este export listo).
       - `import { DEFAULT_LOCALE } from "@/modules/intl/constants/locales";` — usado en el catch fallback.

    4. **Default export** — `export default getRequestConfig(async () => { ... });`. Esta es la EXCEPCION a la regla "named exports only" (PATTERNS.md § `src/i18n/request.ts` lo documenta: equivale a `app/page.tsx`/`app/layout.tsx` que tambien usan default).

    5. **Body verbatim** RESEARCH Example 2:
       - `const locale = await getLocale();` — primer line del callback.
       - **`try` block** retorna `{ locale, messages: (await import(`../../messages/${locale}.json`)).default }`. Notar: `.default` al final porque `import()` devuelve el module namespace + JSON modules en Next exponen el JSON en `default`.
       - **`catch` block** (sin var: `catch { ... }`, ES2019+ optional catch binding) retorna `{ locale: DEFAULT_LOCALE, messages: (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default }`. Defensive — si el archivo `messages/<locale>.json` no existe (locale soportado pero file faltante), cae a DEFAULT_LOCALE.

    6. **Path del dynamic import: `../../messages/${locale}.json`** — relativo desde `src/i18n/request.ts`. NO usar `@/messages/...` (Turbopack issue #61279 documentado en RESEARCH Pattern 5: path aliases en dynamic imports rompen el resolver de Turbopack en algunas versiones; relative path es safe). Verificable: `src/i18n/request.ts` → `..` (= `src/`) → `..` (= repo root) → `messages/<locale>.json` ✓.

    7. **Cero side effects fuera del callback** — no top-level `console.log`, no `connect()`, no `cookies()` (estos se llamarian DOS veces por request si entrara aca; getLocale ya los llama via plan 03-07).

    8. **No try/catch en la lectura del locale** — `getLocale()` retorna SupportedLocale non-nullable (plan 03-07 RESEARCH A7); no necesita defensive wrapping en este caller. El try/catch envuelve SOLO el dynamic import (el unico failure mode posible aca).

    Final shape literal — usar exactamente esta secuencia (verbatim RESEARCH Example 2 + JSDoc en espanol al top):

    ```ts
    /**
     * Entry point que next-intl invoca por request. Lee el locale resuelto
     * (chain getUserLocale -> cookie -> Accept-Language -> DEFAULT_LOCALE,
     * orquestado en src/modules/intl/server/queries.ts) y carga el catalog
     * correspondiente desde messages/<locale>.json.
     *
     * Defensa: si messages/<locale>.json falta (locale en SUPPORTED_LOCALES pero
     * catalog no shipped), degradamos a DEFAULT_LOCALE en lugar de crashear.
     *
     * NOTE (CONTEXT D-50): cookie-mode obliga a dynamic rendering por route.
     * `force-static` no es compatible con esta config — documentado en AGENTS.md.
     */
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
            return {
                locale: DEFAULT_LOCALE,
                messages: (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default,
            };
        }
    });
    ```

    Conventions: tabs/4-wide, semicolons, double quotes, 180-col.
  </action>
  <verify>
    <automated>test -f src/i18n/request.ts &amp;&amp; grep -q 'import { getRequestConfig } from "next-intl/server"' src/i18n/request.ts &amp;&amp; grep -q 'import { getLocale } from "@/modules/intl/server/queries"' src/i18n/request.ts &amp;&amp; grep -q 'import { DEFAULT_LOCALE } from "@/modules/intl/constants/locales"' src/i18n/request.ts &amp;&amp; grep -q '^export default getRequestConfig' src/i18n/request.ts &amp;&amp; grep -q 'const locale = await getLocale' src/i18n/request.ts &amp;&amp; grep -cq 'messages/\${' src/i18n/request.ts ; grep -c 'await import(\`\.\./\.\./messages/' src/i18n/request.ts | grep -q '^2$' &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `test -d src/i18n` exits 0
    - `test -f src/i18n/request.ts` exits 0
    - `grep -c '^import ' src/i18n/request.ts` returns 3 (exactly three imports)
    - `grep -c '^export default getRequestConfig' src/i18n/request.ts` returns 1 (NOT `export const`)
    - `grep -c 'await getLocale()' src/i18n/request.ts` returns 1 (single invocation of the orchestrator)
    - `grep -c 'await import(`\.\./\.\./messages/' src/i18n/request.ts` returns 2 (one in try, one in catch fallback)
    - `grep -c '\.default,' src/i18n/request.ts` returns 2 (both dynamic imports unwrap `.default`)
    - `grep -c 'DEFAULT_LOCALE' src/i18n/request.ts` returns 3 (1 import + 2 catch-branch references)
    - `grep -c '"use server"' src/i18n/request.ts` returns 0 (NOT a server action)
    - `grep -c '@/messages' src/i18n/request.ts` returns 0 (NO alias-based dynamic import — Turbopack issue avoided)
    - `grep -c 'cookies()\|headers()' src/i18n/request.ts` returns 0 (delegated to getLocale)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0 (no boundary violation: `src/i18n/` no esta bajo `src/modules/*` ni `src/services/*` — esta en el "everything else" bucket; verificar contra eslint.config.mjs si dispara warning, en cuyo caso queda como follow-up note pero no bloquea Phase 3)
  </acceptance_criteria>
  <done>
    `src/i18n/request.ts` existe, default-exporta `getRequestConfig`, invoca `getLocale()`, dynamic-importa el catalog del locale activo con fallback defensivo a DEFAULT_LOCALE. tsc + lint clean.
  </done>
</task>

<task type="auto">
  <name>Task 3: Smoke check — bun build evalua el plugin chain sin error</name>
  <files>(verification only — no edits)</files>
  <read_first>
    - next.config.ts (Task 1 result)
    - src/i18n/request.ts (Task 2 result)
  </read_first>
  <action>
    El test integral de esta plan es `bun build`: el plugin debe procesar `next.config.ts`, descubrir `src/i18n/request.ts`, y compilar el entry sin error. Como los catalogos `messages/en.json` + `messages/es.json` NO existen aun (Plan 03-11 los crea), el dynamic import fallaria en runtime — pero la build estatica del entry NO los necesita (resuelven a runtime).

    **CRITICAL**: si Plan 03-11 todavia no corrio cuando esta plan se ejecuta, `bun build` PUEDE fallar al intentar pre-render una pagina que invoque `getMessages()` (porque getRequestConfig dispararia el dynamic import y rebotaria a DEFAULT_LOCALE → tambien faltante). En ese caso aceptamos que esta plan deja la build broken hasta plan 03-11 — el orchestrator de Wave 5 garantiza el orden.

    Comando: `bun build` (full build) — debe exit 0 SI plans 03-10 + 03-11 ya corrieron. Si esta plan se ejecuta antes que 03-11, smoke check se limita a:
    ```bash
    npx tsc --noEmit
    ```
    Esto al menos prueba que los types resuelven (createNextIntlPlugin signature, getRequestConfig contract, getLocale import path).

    Verificar manualmente:
    1. `cat next.config.ts` — confirmar wrap correcto.
    2. `cat src/i18n/request.ts` — confirmar default export + 3 imports + try/catch.
    3. `ls src/i18n/` — confirmar solo el `request.ts` (no se crearon barrels ni placeholder files de mas).
  </action>
  <verify>
    <automated>npx tsc --noEmit &amp;&amp; ls src/i18n/ | grep -c '^request\.ts$' | grep -q '^1$'</automated>
  </verify>
  <acceptance_criteria>
    - `npx tsc --noEmit` exits 0 (types resuelven incluso si messages/ aun no existe)
    - `ls src/i18n/` retorna exactamente 1 file: `request.ts` (no barrels, no placeholders)
    - Cuando Plan 03-11 + 03-10 hayan corrido (verificable post-Wave 5), `bun build` exits 0 — esta verificacion completa se difiere al verifier de Phase 3
  </acceptance_criteria>
  <done>
    Types resuelven, no archivos parasitos en `src/i18n/`. La integracion runtime queda asentada cuando Wave 5 completa.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| build-time plugin → runtime | `createNextIntlPlugin` injecta codigo en el bundle a build-time |
| dynamic import → filesystem | `await import(\`../../messages/${locale}.json\`)` lee del filesystem en runtime |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-08-01 | T (Tampering) | Dynamic import string template puede ser usado para arbitrary file inclusion si `locale` no esta validado | mitigate | `getLocale()` (plan 03-07) garantiza que el valor retornado es un `SupportedLocale` literal union (`"en"` o `"es"`) — nunca user-input crudo. El path siempre resuelve a `messages/<en|es>.json`. El cookie-source value es validado contra `SUPPORTED_LOCALES` en `getRequestLocale` antes de devolverse (D-08). |
| T-03-08-02 | I (Info disclosure) | Missing message file expuesto a logs server | accept | Catch branch swallow silencioso — solo se loggearia si el orchestrator agrega logging. Defensive fallback ya degrada a DEFAULT_LOCALE; no se filtra path/contenido al cliente. |
| T-03-08-03 | D (DoS) | Cada request invoca `cookies()` + `headers()` + dynamic import → dynamic rendering por route (CONTEXT D-50) | accept | Cost aceptado y documentado en AGENTS.md update (plan 03-12). next-intl 4 cachea internamente el catalog parse por request via `cache()` (RESEARCH § Pitfall 1). Si pages estaticas se necesitan en el futuro, opt-out caso-por-caso documentado en CONTEXT D-50. |
| T-03-08-04 | E (EoP) | Plugin de next-intl injecta codigo arbitrary en build | accept | Supply-chain risk — pin `^4.11.1` verificado contra npm en research date (2026-05-25). Re-evaluacion en next bump de minor. |
</threat_model>

<verification>
- All grep gates in Task 1 + Task 2 acceptance pass
- `npx tsc --noEmit` exits 0
- `bun lint` exits 0
- Manual check: `cat next.config.ts` y `cat src/i18n/request.ts` muestran las shapes verbatim de RESEARCH § Examples 2 + 3
- `ls src/i18n/` retorna `request.ts` y nada mas
- Cuando Wave 5 cierra (plan 03-11 catalogs ya seeded), `bun build` exits 0 — Phase 3 verifier hace la regression
</verification>

<success_criteria>
- next.config.ts envuelve el config con `createNextIntlPlugin("./src/i18n/request.ts")` preservando `reactCompiler: true`
- src/i18n/request.ts default-exporta `getRequestConfig`, invoca `getLocale()`, carga el catalog via dynamic import con fallback defensivo a DEFAULT_LOCALE
- Cero violacion de la regla "named exports only" (este archivo es excepcion documentada por convencion next-intl)
- I18N-01 (next-intl integration) operacional end-to-end una vez Plan 03-10 monta el provider y Plan 03-11 seed-ea los catalogs
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-08-SUMMARY.md` documenting: (1) verbatim shapes commited en `next.config.ts` y `src/i18n/request.ts`, (2) por que se usa relative path (NOT `@/...`) en el plugin arg, (3) confirmacion de que `getMessages()` ya puede invocarse desde RSC despues de que Plan 03-10 y 03-11 hayan corrido, (4) `bun build` status (exit code) registrado para el orchestrator del Phase 3 verifier.
</output>
</content>
</invoke>