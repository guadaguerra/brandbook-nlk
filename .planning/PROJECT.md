# template-next-wolfden

## What This Is

Scaffold base de Next.js 16 que sirve de plantilla para todos los proyectos futuros. Es un código opinado y estricto — el dueño escribe la base y deja convenciones explícitas para que cualquier IA o desarrollador que extienda la plantilla replique exactamente sus decisiones. Esto permite auditar nuevo código con eficiencia: si todo se ve igual a lo que él haría, sabe que se hizo bien.

## Core Value

**Convenciones tan claras y replicables que cualquier IA escribe código indistinguible del que escribiría el dueño.** Si esa promesa falla, la plantilla pierde su valor — porque la auditoría rápida deja de ser posible.

## Requirements

### Validated

<!-- Lo que ya está en el codebase y se considera fundamentado -->

- ✓ Stack base: Next 16.2.6 (App Router, React Compiler), React 19.2.4, TypeScript strict, Tailwind 4 vía `@tailwindcss/postcss`, Bun como package manager — _existente_
- ✓ Convenciones de estilo (`.prettierrc`: tabs ancho 4, printWidth 180, semicolons, double quotes JSX) y ESLint 9 — _existente_
- ✓ Primitivas server-side (`src/services/`): `Exception`, `Logger`, `safe`, `serialize`, `validate` — _existente_
- ✓ Patrón obligatorio de server actions: `safe()` wrapper → auth gate vía `authorization()` → `validate(Schema, body)` → lógica → catch con re-throw de `Exception` o wrap genérico — _existente_
- ✓ Estructura modular bajo `src/modules/` con división infra (database, session) vs dominio, documentada en `src/modules/AGENTS.md` — _existente_
- ✓ Módulo `database` mock en memoria con `DBCollection` enum como punto de extensión — _existente_
- ✓ Módulo `session` con shape de `authorization()` y constantes (`SESSION_STORAGE`, `SESSION_EXPIRES_IN`) — _existente, mock_
- ✓ Acceso a `process.env` centralizado en `src/constants/enviroments.ts` — _existente_
- ✓ Zustand 5 + Zod 4 como librerías de estado y validación con patrón per-module (no global store) — _existente_
- ✓ Mensajes Zod como claves i18n (no strings finales) — _convención existente_
- ✓ Path alias `@/*` → `./src/*` — _existente_

### Active

<!-- Lo que se va a construir en v1 para que la plantilla esté lista para usarse -->

**Infraestructura — reemplazo de mocks por implementaciones reales**

- [ ] Módulo `database` real con **MongoDB + Mongoose**, conservando `DBCollection` y el contrato actual (consumidores no se enteran del cambio)
- [ ] Módulo `session` con **auth custom** (cookie de sesión + hashing argon2/bcrypt), sign-in/sign-up/sign-out/forgot-password/reset-password/verify-email — sin libs tipo NextAuth
- [ ] i18n con **next-intl** integrado al patrón existente (claves zod resueltas server + client, locale routing)

**UI primitives v1** (`src/components/`)

- [ ] `Button` y `Link` con variantes `solid` / `outline` / `soft` / `text` (+ N más TBD) y paleta de colores semánticos (definida más adelante)
- [ ] Form fields: `Input`, `Textarea`, `Select`, `Checkbox`, `Radio` — compatibles con el sistema de forms del template y con estado de error i18n
- [ ] Overlays: `Modal`, `Dialog`, `Sheet`, `Popover` (decisión Radix-headless vs propio se toma en su fase)
- [ ] Toast / notification system: hook `useToast` + provider montado en root layout — crítico para devolver errores i18n al usuario
- [ ] `Card`
- [ ] `Table`

**Sistema de forms propio**

- [ ] Hook/abstracción de forms basada en **Zustand + Zod** (coherente con el patrón per-module), integra con server actions y con campos primitives

**Theming**

- [ ] Sistema de tokens en **CSS vars** consumidos por Tailwind 4, con dark mode (prefers-color-scheme + override manual)

**Páginas y layouts de referencia** (`src/app/`)

- [ ] Auth pages completas: `/sign-in`, `/sign-up`, `/forgot-password`, `/reset-password`, `/verify-email`
- [ ] Layout público (landing) con header/footer
- [ ] Layout autenticado (dashboard) con sidebar/topbar + auth gate
- [ ] Plantillas `error.tsx` / `loading.tsx` / `not-found.tsx` consistentes
- [ ] Sección `/settings` (profile + cambio de password + idioma) como ejemplo de CRUD completo (form + action + i18n + toast)

**Adapters para servicios externos** (interfaces estables + mock por defecto; cada proyecto enchufa)

- [ ] `EmailService` adapter (interfaz para envío transaccional, mock que loguea en consola en dev)
- [ ] `UploadService` adapter (interfaz para subida de archivos, mock que devuelve URL local en dev)
- [ ] Mejora del `Logger` y `Exception` existentes con hook para transport remoto / error tracker pluggable (sin atarse a Sentry/Axiom)

**Testing**

- [ ] Setup de **Vitest** (unit/integration) con ejemplos sobre `safe()`, validators y services
- [ ] Setup de **Playwright** (E2E) con un test del flujo de sign-in como referencia

**DevX**

- [ ] **Husky + lint-staged** con pre-commit que corre `eslint --fix` y `prettier` sobre archivos staged
- [ ] **commitlint + conventional commits** (feat/fix/chore/docs/refactor/test)
- [ ] `.vscode/settings.json` + `extensions.json` con format-on-save, eslint, y recomendaciones

### Out of Scope

<!-- Decisiones explícitas de lo que NO entra en v1 -->

- **GitHub Actions / CI** — Diferido. La plantilla no impone CI; cada proyecto define su pipeline.
- **Background jobs / scheduled tasks** (Inngest, Trigger.dev, QStash, etc.) — Diferido a v2 o al proyecto que primero los necesite.
- **Email service concreto** (Resend, Nodemailer, Mailgun, etc.) — Adapter pattern en v1; el proyecto consumidor elige la implementación.
- **Upload service concreto** (UploadThing, S3, Vercel Blob, etc.) — Adapter pattern en v1; el proyecto consumidor elige.
- **Error tracker concreto** (Sentry, Axiom, PostHog, etc.) — Hook en el `Logger`/`Exception` actuales; ningún SDK queda atado a la plantilla.
- **shadcn/ui u otra librería de UI externa** — Solo primitives propios para mantener control y consistencia con las convenciones.
- **react-hook-form u otra lib de forms** — Forms propios basados en Zustand para coherencia con el resto del estado cliente.
- **NextAuth / Better-Auth / Lucia** — Auth custom para evitar vendor lock-in y mantener el patrón `authorization()` actual.
- **GraphQL / tRPC** — Server actions de Next con el wrapper `safe()` cubren el caso.

## Context

**Naturaleza del proyecto.** No es un producto sino un **scaffold reutilizable**. El éxito se mide por cuán rápido un proyecto nuevo puede arrancar desde acá y por cuán uniforme se mantiene el código a medida que distintas IAs lo extienden. La auditabilidad por inspección visual es la métrica clave.

**Estado actual del código.** Brownfield mínimo: el `src/services/` y los módulos `database` (mock) + `session` (mock, con `authorization()` devolviendo `null`) ya existen. `src/components/` y `src/hooks/` están vacíos esperando ser llenados. Convenciones detalladas en `AGENTS.md` y `src/modules/AGENTS.md`. Mapeo completo del codebase en `.planning/codebase/` (7 documentos generados el 2026-05-10).

**Hallazgos del mapeo a tener presentes.**

- `CONCERNS.md` registra un bug real en `src/services/exception.ts`: `Exception.from` / `Exception.isException` dependen de `declare enum` que no emite código en runtime. Hay que corregirlo cuando se reemplace el mock por implementaciones reales.
- Passwords en el mock de session se guardan en texto plano. Es esperado (template gap), pero la transición a auth real debe partir de argon2/bcrypt desde el día uno.
- No hay tests configurados. La fase de testing tiene que dejar Vitest + Playwright corriendo de cero.

**Origen de las convenciones.** El dueño es quien fijó cada elección en `AGENTS.md` y la justifica con un criterio único: que toda contribución (humana o IA) sea indistinguible de cómo lo haría él. Esto se refleja en decisiones como "todo error es `Exception`, nunca `Error` crudo", "mensajes zod son claves i18n", "no hay store global", "todo proviene de `@/modules/database`".

## Constraints

- **Stack**: Next.js 16.2.6, React 19.2.4, TypeScript strict, Tailwind 4, Bun. Versiones congeladas en este v1 — verificar APIs nuevas contra `node_modules/next/dist/docs/` antes de asumir un patrón "típico de Next".
- **Convenciones**: `AGENTS.md` y `src/modules/AGENTS.md` son inviolables. Toda nueva feature respeta el patrón `safe()` + `Exception` + `Logger` + `validate` y la estructura per-module.
- **Naming**: nombres de archivos y carpetas en **kebab-case** (ej: `use-query.ts`, `sign-in-form.tsx`). Identifiers/funciones siguen camelCase. Archivos de una sola palabra (`actions.ts`, `validator.ts`) permanecen igual.
- **Estado cliente**: Zustand per-module con `createStore` + Context. No global store, no Redux, no Jotai.
- **Validación**: Zod 4 con mensajes = claves i18n, schema y tipo comparten nombre (`z.input<typeof X>`).
- **Errores**: Solo `Exception` (no `Error` crudo). Códigos viven en `ExceptionCode` (`src/types/global.d.ts`) y deben sumarse ahí **antes** de usarse.
- **Acceso a env**: únicamente vía `src/constants/enviroments.ts`. Cualquier `process.env.X` en otro archivo es violación.
- **Acceso a datos**: únicamente vía `@/modules/database`. Cualquier conexión instanciada en otro lugar es violación.
- **Vendor lock-in**: minimizar. Si una decisión amarra la plantilla a un servicio externo, debe ir detrás de un adapter pattern.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Stack completo opinado (batteries included) vs scaffold mínimo | Los proyectos futuros heredan más cosas listas. Reduce trabajo repetido y deriva. | — Pending |
| MongoDB + Mongoose como DB real | `DBCollection` y el patrón `_id`/`__v` del serializer ya encajan con Mongo. Sin migración de modelo mental. | — Pending |
| Auth custom (cookie + argon2/bcrypt) en vez de NextAuth/Better-Auth/Lucia | Cero vendor lock-in; mantiene el contrato actual de `authorization()` que ya es público en los módulos. | — Pending |
| next-intl para i18n | Estándar de facto en App Router con server + client components y locale routing. Resuelve las claves zod sin lib custom. | — Pending |
| Forms propios con Zustand (no react-hook-form) | Coherencia con el patrón per-module del template y con el resto del estado cliente. | — Pending |
| UI primitives propios (no shadcn / Radix-puro / etc.) | Control total sobre convenciones, naming y variantes. Auditabilidad por inspección. | — Pending |
| Adapter pattern para email/uploads/error-tracking | El usuario eligió no atar la plantilla a vendors específicos. Cada proyecto enchufa lo suyo. | — Pending |
| Kebab-case para nombres de archivos/carpetas | Consistente con ecosistema Next/React y con los archivos single-word ya existentes. | — Pending |
| Sin background jobs en v1 | Necesidad incierta; se agrega cuando aparezca el primer proyecto que los requiera. | — Pending |
| Sin GitHub Actions CI en v1 | La plantilla no impone pipeline; cada proyecto consumidor decide. | — Pending |
| Vitest + Playwright como stack de testing | Vitest cubre unit/integration con velocidad; Playwright cubre E2E. Setup completo desde v1. | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-05-10 after initialization*
