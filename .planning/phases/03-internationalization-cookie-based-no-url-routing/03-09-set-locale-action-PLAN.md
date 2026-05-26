---
phase: 03-internationalization-cookie-based-no-url-routing
plan: 09
type: execute
wave: 4
depends_on: [02, 06, 07]
files_modified:
  - src/modules/intl/server/validator.ts
  - src/modules/intl/server/actions.ts
autonomous: true
requirements: [I18N-02, I18N-05]

must_haves:
  truths:
    - "SetLocaleBody = z.object({ locale: z.enum(SUPPORTED_LOCALES, { message: \"errors.locale_invalid\" }) })"
    - "SetLocaleBody type es inferido via z.input<typeof SetLocaleBody> (mismo nombre schema + type)"
    - "setLocale es safe-wrapped, exportado de actions.ts, sigue safe+validate+Logger+Exception scaffold"
    - "setLocale escribe cookie LOCALE_COOKIE con maxAge=LOCALE_COOKIE_MAX_AGE, httpOnly:false, sameSite:lax, path:/"
    - "setLocale invoca authorization() AFTER cookie write y syncea user.locale via db.Users.findOneAndUpdate si hay sesion"
    - "setLocale invoca revalidatePath(\"/\", \"layout\") AFTER cookie + opcional sync (D-45)"
    - "setLocale NO tiene auth gate previo a validate — el switcher debe funcionar anonymous (D-30)"
    - "Validator usa key i18n bajo namespace `errors` (errors.locale_invalid), NO bajo `intl` (D-49)"
  artifacts:
    - path: "src/modules/intl/server/validator.ts"
      provides: "SetLocaleBody schema + type"
      exports: ["SetLocaleBody"]
    - path: "src/modules/intl/server/actions.ts"
      provides: "setLocale server action wrapped in safe()"
      exports: ["setLocale"]
  key_links:
    - from: "src/modules/intl/server/actions.ts"
      to: "next/headers"
      via: "await cookies()"
      pattern: "import \\{ cookies \\} from \"next/headers\""
    - from: "src/modules/intl/server/actions.ts"
      to: "next/cache"
      via: "revalidatePath"
      pattern: "import \\{ revalidatePath \\} from \"next/cache\""
    - from: "src/modules/intl/server/actions.ts"
      to: "src/modules/database/index.ts"
      via: "db.Users.findOneAndUpdate"
      pattern: "db\\.Users\\.findOneAndUpdate"
    - from: "src/modules/intl/server/actions.ts"
      to: "src/modules/session/server/queries.ts"
      via: "authorization()"
      pattern: "import \\{ authorization \\} from \"@/modules/session/server/queries\""
---

<objective>
Crear el server action `setLocale` (con su validator companion) que escribe el cookie de locale, opcionalmente syncea `user.locale` en DB cuando hay sesion activa, y revalida el root layout para forzar re-render del messages catalog.

Purpose: Cumple I18N-05 ("setLocale action permite cambio de idioma persistente"). Es el unico mutation surface del modulo intl — el LocaleSwitcher (plan 03-12) lo consume. La invocacion de `revalidatePath("/", "layout")` (CONTEXT D-45) es lo que garantiza que el `<NextIntlClientProvider>` montado en plan 03-10 reciba el catalog del nuevo locale en el proximo render sin que el cliente haga `router.refresh()`.
Output:
- `src/modules/intl/server/validator.ts` con `SetLocaleBody` (schema + type same-name).
- `src/modules/intl/server/actions.ts` con `setLocale` siguiendo `safe + validate + Logger + Exception` scaffold.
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
@src/modules/session/server/actions.ts
@src/modules/session/server/queries.ts
@src/modules/session/server/validator.ts
@src/modules/intl/constants/locales.ts
@src/services/safe.ts
@src/services/validate.ts
@src/services/exception.ts
@src/services/logger.ts
@src/constants/index.ts
@src/modules/database/index.ts

<interfaces>
RESEARCH § Pattern 6 verbatim shapes — validator first, action second.

**Validator** (CONTEXT D-34 + D-49 resolved, zod 4 enum API):
```ts
// src/modules/intl/server/validator.ts
import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
    locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
```

> NOTE on D-49 override: PATTERNS.md y RESEARCH § Pattern 6 muestran `"intl.locale.invalid"` como ejemplo. CONTEXT D-49 LOCKEA la decision final: usar `"errors.locale_invalid"` bajo namespace `errors` (NO crear namespace `intl` separado). Esta plan honra D-49 — no `intl.*` namespace.

**Action** (CONTEXT D-30 + D-45 + RESEARCH § Pattern 6 verbatim):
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

Canonical analog — `src/modules/session/server/actions.ts:14-31` (`signIn` skeleton): the `safe()` + `try` + `validate` + business logic + `catch (Exception.isException ? throw : log + wrap)` scaffold is identical structure. Phase 3 swap follows PATTERNS.md § `src/modules/intl/server/actions.ts`.

Analog — `src/modules/session/server/validator.ts` (`SignInBody` shape): schema + type same-name, type via `z.input<typeof Schema>`, messages = i18n keys.

NOTE on auth gate INVERSION: in `signIn` analog there's NO auth gate (signIn IS the auth). In `setLocale` the gate is INVERTED — we DON'T require auth, but we OPPORTUNISTICALLY sync if a session exists. This is the CONTEXT D-30 step 3 invariant ("Si hay session activa..."): the auth check happens AFTER cookie write, not before validate.
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Crear src/modules/intl/server/validator.ts con SetLocaleBody</name>
  <files>src/modules/intl/server/validator.ts</files>
  <read_first>
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-34 (validator shape), § D-49 (errors.locale_invalid namespace decision — overrides earlier draft examples)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pattern 6 (validator block — zod 4 enum API caveat), § Anti-Patterns ("DON'T translate keys server-side")
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/server/validator.ts`
    - src/modules/session/server/validator.ts (canonical schema + type same-name precedent)
    - src/modules/intl/constants/locales.ts (consumed for SUPPORTED_LOCALES)
  </read_first>
  <action>
    Crear el archivo `src/modules/intl/server/validator.ts` siguiendo el shape locked por D-34 + D-49. Invariantes:

    1. **No `"use server";` directive** — los validators no son server actions, solo definen schemas. Verificable: el analog `src/modules/session/server/validator.ts` NO empieza con `"use server"`.

    2. **Imports** (2 lineas, blank line entre import group y schema):
       - `import { z } from "zod";` — named import (zod 4 standard).
       - `import { SUPPORTED_LOCALES } from "../constants/locales";` — relative import dentro del modulo.

    3. **Schema declaration**:
       ```ts
       export const SetLocaleBody = z.object({
           locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
       });
       ```
       - Zod 4 caveat (RESEARCH § Pattern 6 + § State of the Art): la sintaxis vieja `z.enum(values, "errorMessage")` esta GONE. Usar OBJECT con `{ message: "..." }`.
       - `SUPPORTED_LOCALES` es `readonly ["en", "es"]` — z.enum acepta `readonly tuple` o `string[]`; el cast es implicito. Si TS se queja por strict mode, agregar `[...SUPPORTED_LOCALES]` spread, pero verificar primero sin spread (zod 4 lo deberia aceptar — verified contra `node_modules/zod/dist/...` al implementar).
       - **Mensaje i18n key**: `"errors.locale_invalid"` — bajo namespace `errors` per CONTEXT D-49 (NO crear `intl.*` namespace; locale_invalid es semanticamente un validation error). Esta key se sumara al catalog en plan 03-11.

    4. **Type export** (mismo nombre que el schema, `z.input` no `z.infer`):
       ```ts
       export type SetLocaleBody = z.input<typeof SetLocaleBody>;
       ```
       - **`z.input` no `z.infer`** — convencion del template (PATTERNS.md § Schema typing pattern, mirror de `SignInBody`/`SignUpBody`). Razon: el consumer envia pre-parse shape; output puede tener defaults/transforms aplicados (irrelevant aca pero la convencion es consistente).

    5. **Cero exports adicionales** — solo `SetLocaleBody` (const + type). El validator es minimalista.

    6. **Cero JSDoc** — el nombre + el schema declarativo ya transmiten intent (CONVENTIONS.md minimalism rule). Si owner futuro pide doc, agregar entonces.

    Final shape (literal — copy this verbatim):
    ```ts
    import { z } from "zod";
    import { SUPPORTED_LOCALES } from "../constants/locales";

    export const SetLocaleBody = z.object({
        locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
    });
    export type SetLocaleBody = z.input<typeof SetLocaleBody>;
    ```

    Conventions: tabs/4-wide, semicolons, double quotes, named exports only.
  </action>
  <verify>
    <automated>test -f src/modules/intl/server/validator.ts &amp;&amp; grep -q 'import { z } from "zod"' src/modules/intl/server/validator.ts &amp;&amp; grep -q 'import { SUPPORTED_LOCALES } from "../constants/locales"' src/modules/intl/server/validator.ts &amp;&amp; grep -q 'export const SetLocaleBody = z\.object' src/modules/intl/server/validator.ts &amp;&amp; grep -q 'z\.enum(SUPPORTED_LOCALES, { message: "errors\.locale_invalid" })' src/modules/intl/server/validator.ts &amp;&amp; grep -q 'export type SetLocaleBody = z\.input<typeof SetLocaleBody>' src/modules/intl/server/validator.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `test -f src/modules/intl/server/validator.ts` exits 0
    - `grep -c '^"use server";' src/modules/intl/server/validator.ts` returns 0 (validators are NOT server actions)
    - `grep -c '^export ' src/modules/intl/server/validator.ts` returns 2 (const + type — same name)
    - `grep -c 'z\.input<typeof SetLocaleBody>' src/modules/intl/server/validator.ts` returns 1 (NOT z.infer)
    - `grep -c '"errors\.locale_invalid"' src/modules/intl/server/validator.ts` returns 1 (D-49 namespace decision honored — NOT `"intl.locale.invalid"`)
    - `grep -c '"intl\.' src/modules/intl/server/validator.ts` returns 0 (NO `intl.*` keys — D-49)
    - `grep -c 'SUPPORTED_LOCALES' src/modules/intl/server/validator.ts` returns 2 (1 import + 1 z.enum arg)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0
  </acceptance_criteria>
  <done>
    `SetLocaleBody` schema + type existen, usan key i18n bajo `errors.*`, siguen la convencion same-name + `z.input`. tsc + lint clean.
  </done>
</task>

<task type="auto">
  <name>Task 2: Crear src/modules/intl/server/actions.ts con setLocale</name>
  <files>src/modules/intl/server/actions.ts</files>
  <read_first>
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-CONTEXT.md § D-30 (setLocale 4-step flow), § D-45 (revalidatePath strategy), § D-22 (intl es infra puro — solo puede importar services/, constants/, otros infra/)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-RESEARCH.md § Pattern 6 (verbatim action body), § Pitfall 2 (revalidatePath rationale), § Pitfall 5 (cookies().set solo en Server Actions), § Pitfall 6 (httpOnly: false security review — accepted for UI non-secret), § Pitfall 7 (secure flag auto-inference)
    - .planning/phases/03-internationalization-cookie-based-no-url-routing/03-PATTERNS.md § `src/modules/intl/server/actions.ts` (analog mapping: session/actions.ts signIn → intl/actions.ts setLocale)
    - src/modules/session/server/actions.ts (canonical scaffold — signIn lines 14-31)
    - src/modules/session/server/queries.ts (provides `authorization` import)
    - src/modules/intl/server/validator.ts (Task 1 result — provides SetLocaleBody)
    - src/constants/index.ts (provides LOCALE_COOKIE + LOCALE_COOKIE_MAX_AGE — Plan 03-01)
    - src/modules/database/index.ts (provides `db.Users.findOneAndUpdate` — Phase 2)
  </read_first>
  <action>
    Crear el archivo `src/modules/intl/server/actions.ts` copiando verbatim de RESEARCH § Pattern 6. Invariantes:

    1. **First line MUST be `"use server";`** — directive obligatorio para todo file en `server/` que exporte actions (src/modules/AGENTS.md). Verificable contra el analog `src/modules/session/server/actions.ts:1`.

    2. **Imports** (11 lines, agrupadas: framework + constants + infra + services + relative):
       - `import { cookies } from "next/headers";` — Next 16 async API.
       - `import { revalidatePath } from "next/cache";` — para D-45 invalidacion de layout.
       - `import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants";` — Plan 03-01.
       - `import { db } from "@/modules/database";` — opportunistic sync.
       - `import { authorization } from "@/modules/session/server/queries";` — cross-infra (session → intl es prohibido; intl → session es permitido per src/modules/AGENTS.md).
       - `import { Exception } from "@/services/exception";` — catch fallback.
       - `import { Logger } from "@/services/logger";` — file-level logger.
       - `import { safe } from "@/services/safe";` — wrapping del action.
       - `import { validate } from "@/services/validate";` — input check.
       - `import { SetLocaleBody } from "./validator";` — relative (Task 1).

       Order: framework first (next/*), luego project constants/modules (@/...), luego relative (./...). Mirror del analog signIn imports (PATTERNS.md analog block).

    3. **Logger declaration**:
       ```ts
       const logger = new Logger("intl/actions");
       ```
       (Phase 1 D-3 pattern + CONTEXT D-24.)

    4. **The single export `setLocale`** wrapped en `safe(async (body: SetLocaleBody) => { ... })`. Body sigue el contract de 4 pasos verbatim de CONTEXT D-30 + D-45:

       **Step 1 — Validate** (NO auth gate primero; anonymous users tambien cambian locale):
       ```ts
       const [error, data] = await validate(SetLocaleBody, body);
       if (error) throw error;
       ```

       **Step 2 — Write cookie**:
       ```ts
       const cookieStore = await cookies();
       cookieStore.set(LOCALE_COOKIE, data.locale, {
           maxAge: LOCALE_COOKIE_MAX_AGE,
           httpOnly: false,              // UI no-secret (D-30 + RESEARCH Pitfall 6)
           sameSite: "lax",
           path: "/",
       });
       ```
       - `httpOnly: false` es **intencional** — el cookie es UI preference, no token de auth. RESEARCH Pitfall 6 documenta la decision.
       - **NO** setear `secure: true|false` explicito — Next 16 lo auto-detecta del protocolo (RESEARCH Pitfall 7).
       - `maxAge` en seconds (Next 16 contract — verbatim plan 03-01 D-10 comment "en seconds").

       **Step 3 — Opportunistic sync** (auth gate INVERTED):
       ```ts
       const [authError, auth] = await authorization();
       if (!authError && auth) {
           await db.Users.findOneAndUpdate({ uid: auth.user.uid }, { locale: data.locale });
       }
       ```
       - Importante: NO `throw` si `authError` o `!auth` — anonymous user case es VALIDO, simplemente skipea el sync.
       - Phase 3 mock de `authorization()` (Plan 03-07) siempre retorna `[null, null]` → el branch NUNCA entra. Phase 8 lo activara real.

       **Step 4 — Revalidate layout** (D-45):
       ```ts
       revalidatePath("/", "layout");
       ```
       - El segundo arg `"layout"` es CRITICAL — sin el, solo la page revalida y el `<html lang>` + `<NextIntlClientProvider>` (montados en root layout, plan 03-10) quedan stale. RESEARCH Pitfall 2 lo documenta.

       **Return**:
       ```ts
       return { locale: data.locale };
       ```

    5. **Catch block invariant** (verbatim analog signIn catch block — PATTERNS.md):
       ```ts
       } catch (error) {
           if (Exception.isException(error)) throw error;
           logger.error("unexpected error in set locale", error);
           throw new Exception();
       }
       ```
       - Re-throw si es Exception conocida (validation, etc).
       - Sino: log + wrap en `new Exception()` generica (defaults a `INTERNAL_SERVER_ERROR`/500 → `safe()` la enmascara como `errors.internal`).

    Final shape literal (RESEARCH § Pattern 6 verbatim — copy):
    ```ts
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
            const [error, data] = await validate(SetLocaleBody, body);
            if (error) throw error;

            const cookieStore = await cookies();
            cookieStore.set(LOCALE_COOKIE, data.locale, {
                maxAge: LOCALE_COOKIE_MAX_AGE,
                httpOnly: false,
                sameSite: "lax",
                path: "/",
            });

            const [authError, auth] = await authorization();
            if (!authError && auth) {
                await db.Users.findOneAndUpdate({ uid: auth.user.uid }, { locale: data.locale });
            }

            revalidatePath("/", "layout");

            return { locale: data.locale };
        } catch (error) {
            if (Exception.isException(error)) throw error;
            logger.error("unexpected error in set locale", error);
            throw new Exception();
        }
    });
    ```

    Conventions: tabs/4-wide, semicolons, double quotes, named exports only.
  </action>
  <verify>
    <automated>test -f src/modules/intl/server/actions.ts &amp;&amp; head -1 src/modules/intl/server/actions.ts | grep -q '^"use server";$' &amp;&amp; grep -q 'import { cookies } from "next/headers"' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'import { revalidatePath } from "next/cache"' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'import { LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE } from "@/constants"' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'import { authorization } from "@/modules/session/server/queries"' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'new Logger("intl/actions")' src/modules/intl/server/actions.ts &amp;&amp; grep -q '^export const setLocale = safe(async' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'cookieStore\.set(LOCALE_COOKIE' src/modules/intl/server/actions.ts &amp;&amp; grep -q 'revalidatePath("/", "layout")' src/modules/intl/server/actions.ts &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - `head -1 src/modules/intl/server/actions.ts | grep -c '^"use server";$'` returns 1 (mandatory directive)
    - `grep -c '^import ' src/modules/intl/server/actions.ts` returns 10 (exact count of import lines)
    - `grep -c '^export ' src/modules/intl/server/actions.ts` returns 1 (single export: setLocale)
    - `grep -c '^export const setLocale = safe(async' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'await validate(SetLocaleBody' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'await cookies()' src/modules/intl/server/actions.ts` returns 1 (Next 16 async)
    - `grep -c 'cookieStore\.set(LOCALE_COOKIE,' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'maxAge: LOCALE_COOKIE_MAX_AGE' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'httpOnly: false' src/modules/intl/server/actions.ts` returns 1 (D-30 intentional)
    - `grep -c 'sameSite: "lax"' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'await authorization()' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'db\.Users\.findOneAndUpdate' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'revalidatePath("/", "layout")' src/modules/intl/server/actions.ts` returns 1 (D-45)
    - `grep -c 'Exception\.isException(error)' src/modules/intl/server/actions.ts` returns 1 (catch invariant)
    - `grep -c 'logger\.error("unexpected error in set locale"' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'throw new Exception()' src/modules/intl/server/actions.ts` returns 1
    - `grep -c 'secure:' src/modules/intl/server/actions.ts` returns 0 (NO explicit secure — Next auto-detects per Pitfall 7)
    - `npx tsc --noEmit` exits 0
    - `bun lint` exits 0 (intl es infra; puede importar de @/modules/session/server/queries y @/modules/database — ambos infra; cross-infra permitido por boundaries config)
  </acceptance_criteria>
  <done>
    `setLocale` exportado de actions.ts, sigue verbatim el 4-step contract de D-30+D-45, usa safe/validate/Logger/Exception scaffold, cookie config respeta D-30 (httpOnly:false intencional). tsc + lint clean.
  </done>
</task>

<task type="auto">
  <name>Task 3: Verify module-level eval + setLocale type signature</name>
  <files>(verification only — no edits)</files>
  <read_first>
    - src/modules/intl/server/actions.ts (Task 2 result)
    - src/modules/intl/server/validator.ts (Task 1 result)
  </read_first>
  <action>
    Server actions con `cookies()`/`revalidatePath()` requieren contexto de request — NO se pueden invocar desde un script bun plain (throw "cookies() was called outside a request scope" o "revalidatePath outside Next runtime"). Asi que el smoke es side-bound:

    1. Verificar import-side (proves module evaluates clean):
       ```bash
       bun -e "
       import { setLocale } from '@/modules/intl/server/actions';
       import { SetLocaleBody } from '@/modules/intl/server/validator';
       if (typeof setLocale !== 'function') process.exit(1);
       // SetLocaleBody es zod schema — debe tener .parse method
       if (typeof (SetLocaleBody as any).parse !== 'function') process.exit(1);
       // Verificar que rechaza unsupported locale (test del z.enum)
       const result = (SetLocaleBody as any).safeParse({ locale: 'zz' });
       if (result.success) process.exit(1);
       console.log('actions module + validator OK');
       "
       ```

    2. Type-check via tsc — proves `await setLocale({ locale: 'en' })` typeck en consumers:
       ```bash
       npx tsc --noEmit
       ```

    Expected: ambos exits 0. La integracion runtime completa (cookie escrita + revalidatePath fired + opportunistic sync) se verifica indirectamente en Plan 03-12 cuando LocaleSwitcher invoca esto via boton clickeado en dev, y formalmente cuando Phase 10 (Testing) lo cubra con Vitest.
  </action>
  <verify>
    <automated>bun -e "import { setLocale } from '@/modules/intl/server/actions'; import { SetLocaleBody } from '@/modules/intl/server/validator'; if (typeof setLocale !== 'function') process.exit(1); const sb = SetLocaleBody as any; if (typeof sb.parse !== 'function') process.exit(1); const r = sb.safeParse({ locale: 'zz' }); if (r.success) process.exit(1); console.log('OK')" &amp;&amp; npx tsc --noEmit</automated>
  </verify>
  <acceptance_criteria>
    - Module loads — `setLocale` es funcion (safe wrapper devuelve funcion)
    - `SetLocaleBody` es zod schema con `.parse` / `.safeParse`
    - `SetLocaleBody.safeParse({ locale: 'zz' }).success === false` (rejecta unsupported)
    - tsc --noEmit exits 0
    - Bun smoke exits 0 with `OK`
  </acceptance_criteria>
  <done>
    Modulo evalua, validator rejecta inputs invalidos, setLocale exporta como funcion. Integracion con cookie/revalidate se valida cuando LocaleSwitcher la dispara en dev (plan 03-12).
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| HTTP client → setLocale | body es untrusted (cualquiera puede invocar el action) |
| setLocale → cookies() | escribe state que afecta render subsiguiente |
| setLocale → db.Users | opportunistic write a DB cuando hay session |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-03-09-01 | T (Tampering) | Attacker invoca setLocale con `locale: "../etc/passwd"` o cualquier valor malicioso | mitigate | `SetLocaleBody` valida via `z.enum(SUPPORTED_LOCALES)` antes de tocar cookie. Unsupported value → `INVALID_REQUEST_BODY` 400 con `details.fields.locale = "errors.locale_invalid"`. Cookie nunca recibe valor invalido. |
| T-03-09-02 | I (Info disclosure) | Cookie con `httpOnly: false` es leible por JS cliente | accept | INTENTIONAL (D-30): el locale es UI preference, NO secret. No hay escalacion de privilege via locale read. RESEARCH Pitfall 6 documenta la decision con security review approval. Si en el futuro el cookie llevara info sensible, flip a true. |
| T-03-09-03 | T (Tampering) | XSS injects cookie con locale arbitrario via document.cookie | mitigate | El cookie write client-side bypassea SetLocaleBody validation, pero `getRequestLocale` (plan 03-07) re-valida el cookie value contra SUPPORTED_LOCALES en server (D-08) — valores fuera del set se IGNORAN. Worst case: layout mal traducido para ese user. NO escalation. |
| T-03-09-04 | S (Spoofing) | CSRF: attacker site forza POST setLocale al user authenticado | accept | Next 16 server actions tienen Origin/Host CSRF protection built-in (verified Next docs). El sync de user.locale solo aplica a session activa del propio user — un attacker no puede cambiar el locale de OTRO user. Worst case: attacker cambia el SU PROPIO locale, lo cual es trivial via UI. |
| T-03-09-05 | D (DoS) | Massive setLocale invocations spam DB writes | accept | Mitigado naturally por: (a) cookie write es local, no DB; (b) DB sync solo ocurre con session activa; (c) Phase 8 incluira rate limit en auth surface. Phase 3 no agrega rate limit propio. |
| T-03-09-06 | E (EoP) | `revalidatePath("/", "layout")` permite que cualquier user invalide caches del root layout | accept | revalidatePath() afecta SU PROPIA respuesta cacheada del request actual — no purga la cache de OTROS users (Next per-user cache isolation). Cost = re-render del proximo request del mismo user. Aceptable. |
</threat_model>

<verification>
- Todos los grep gates en Task 1 + Task 2 pasan
- Task 3 bun smoke exits 0 con `OK`
- `npx tsc --noEmit` exits 0
- `bun lint` exits 0
- Cross-infra import `intl/server/actions.ts → session/server/queries.ts` pasa eslint-plugin-boundaries (ambos infra)
- Cross-infra import `intl/server/actions.ts → database` pasa eslint-plugin-boundaries
- Auth gate INVERSION (validate first, auth check después de cookie write) verificable visual: `grep -B 5 'await authorization' src/modules/intl/server/actions.ts` muestra `cookieStore.set(...)` arriba
</verification>

<success_criteria>
- `setLocale({ locale: "en" })` desde un consumer typeck clean (signature `Promise<SafeResult<{ locale: SupportedLocale }>>`)
- `SetLocaleBody.safeParse({ locale: "zz" }).success === false` (rejecta unsupported)
- `SetLocaleBody.safeParse({ locale: "en" }).success === true`
- Cookie es escrita con shape exacta (verificable post-Plan 03-12 cuando LocaleSwitcher dispara el action en dev)
- I18N-05 cumplido — el contrato de "setLocale persistente" existe end-to-end (cookie + opportunistic DB sync + revalidate)
</success_criteria>

<output>
After completion, create `.planning/phases/03-internationalization-cookie-based-no-url-routing/03-09-SUMMARY.md` documenting: (1) shape final de SetLocaleBody (validador + type), (2) shape final del action setLocale con los 4 pasos D-30+D-45, (3) confirmacion de auth-gate INVERSION rationale (no gate; opportunistic sync), (4) confirmacion del namespace decision: `errors.locale_invalid` (D-49) NO `intl.locale.invalid`, (5) cookie options completas + WHY `httpOnly: false`.
</output>
</content>
</invoke>