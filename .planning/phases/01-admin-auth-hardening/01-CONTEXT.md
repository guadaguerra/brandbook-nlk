# Phase 1: Admin Auth Hardening - Context

**Gathered:** 2026-07-21
**Status:** Ready for planning

<domain>
## Phase Boundary

Reemplazar la auth *stubbeada* del template por auth real de admin. Hoy:
`authorization()`/`getSession()` hacen `return null`, `signIn` compara `user.password !== password` en **texto plano**, y el "token" es un `crypto.randomUUID()` descartable que nunca se escribe en cookie.

Esta fase entrega:
- Hashing de password con **argon2** (seed y verificación en `signIn`).
- Token de sesión firmado con **jose**, con expiración, escrito en la cookie `SESSION_STORAGE`.
- `authorization()`/`getSession()` reales: leen la cookie, verifican firma + expiración, hidratan el usuario.
- Gate de mutaciones vía `authorization()` (sesión válida → autorizado; sin sesión → 401/403).
- Página `/login` funcional + placeholder `/admin` protegido (flujo end-to-end demostrable).
- Cuentas admin **solo por seed** (sin registro público).

**Fuera de esta fase:** el panel admin real y su CRUD (Phase 5); storage real (Phase 4); recuperación de password por email (requiere `EMAIL_DRIVER`, fase posterior).

</domain>

<decisions>
## Implementation Decisions

### Superficie de login (área discutida)
- **D-01:** Phase 1 SÍ entrega UI de login, no solo backend. Alcance: una ruta `/login` con `<Form>` real (usando `@/modules/forms` + primitives `Input`) que llama a `signIn` y setea la cookie firmada, **más** un placeholder `/admin` protegido por el gate. El flujo completo queda verificable en navegador: login → cookie → refresh (sigue logueado) → `/admin` accesible; y unauth → redirect a `/login`. El panel real de Phase 5 reutiliza este `/login`.

### Destino de las actions stub del template (área discutida)
- **D-02:** **Borrar `signUp`** por completo (+ su validator `SignUpBody`, el método `signUp` del store `session/store/session.ts`, y usos en tipos). AUTH-05 prohíbe registro público.
- **D-03:** **Diferir `forgotPassword`/`resetPassword`**: se mantienen como stubs marcados con TODO apuntando a la fase de `EMAIL_DRIVER` (recuperación de password de admin vía email más adelante). No se implementan en Phase 1.

### Sesión: vigencia y sign-out (área discutida)
- **D-04:** **Expiración deslizante (sliding).** Cada request válido reemite el token con `exp = ahora + SESSION_EXPIRES_IN` (7d actual) y reescribe la cookie, de modo que un admin activo nunca se desloguea; tras 7d de inactividad, expira. (Reemplaza la semántica de expiración fija absoluta.)
- **D-05:** **Sign-out stateless.** `signOut` solo borra la cookie. Sin colección `sessions`, sin lookup en DB por request. `authorization()` valida únicamente firma jose + expiración. Riesgo aceptado para v1 (pocos admins internos, superficie chica): un token robado vive hasta expirar. Compatible con D-04 (sliding se logra reemitiendo el token, no con estado server-side).

### Modelo de rol y provisioning (área discutida)
- **D-06:** **Sin campo `role` en `DBUser`.** Toda cuenta con login = admin; el público jamás se autentica. No existe el caso "logueado pero no-admin".
- **D-07:** **Sin `requireAdmin()` separado.** El gate de toda mutación es `authorization()` (patrón ya documentado en `AGENTS.md`): si no hay sesión válida → `Exception("UNAUTHORIZED", 401)`. Autenticado ⟺ autorizado a mutar.
- **D-08:** **Provisioning solo por seed** en v1. No hay alta de admin in-app en esta fase; crear admins desde el panel se evalúa en Phase 5 si se necesita.
- **D-09:** **Desviación consciente de AUTH-01/AUTH-06 (letra, no intención).** Los requisitos nombran `DBUser.role` y `requireAdmin()`; decidimos NO implementarlos porque el sistema tiene un solo tipo de cuenta (admin). La *intención* (solo un admin autenticado modifica; no-admin/anon recibe 401/403) se cumple vía D-06/D-07. El planner NO debe reintroducir `role`/`requireAdmin()` "para cumplir el texto".

### Renovación sliding y superficie del token (resueltas post-research)
- **D-10:** **La renovación sliding vive en `src/proxy.ts`, no en `authorization()`.** Next 16 prohíbe `cookies().set()` durante el render de Server Components, y `authorization()`/`getSession()` corren ahí en cada carga. Por eso el proxy (que ya corre en cada request) reescribe la cookie de sesión con `exp = ahora + SESSION_EXPIRES_IN` verificando la firma **solo con `jose`** (NUNCA argon2 en el proxy — regla AGENTS.md), y `authorization()`/`getSession()` quedan estrictamente **read-only**. Consecuencia: Phase 1 **SÍ toca `src/proxy.ts`** (aunque no estaba en la lista original de "Código a modificar"). Esto cumple la letra de D-04 ("cada request válido reemite el token"), incluyendo navegación/GET.
- **D-11:** **Quitar el JWT crudo del estado cliente.** Hoy `SessionState`/`Auth` + `<SessionProvider token={...}>` filtran el raw JWT al store de Zustand sin que nada lo consuma. Phase 1 lo elimina: el cliente solo ve `Auth.user` serializado (sin password). Reduce superficie de robo de token vía XSS. Requiere ajustar `session/types/auth.ts`, el store `session/store/session.ts` y `session/components/session-provider.tsx`.

### Rate-limiting / anti-brute-force (resuelta post-plan-check)
- **D-12:** **Sin rate-limiting en `/login` en v1 — diferido formalmente.** Protección anti-brute-force es un baseline ASVS L1 (V2.2.1), pero se difiere con la misma lógica minimalista de D-05/D-08: login **seed-only**, pocos admins internos, superficie chica, y **argon2 ya hace lento cada intento** (mitigación implícita). El `ExceptionCode` `RATE_LIMITED` queda **reservado** para cuando se implemente. El threat model de la ruta `/login` (T-04-04) debe referenciar **D-12 como deferral aprobado por el dueño**, no un `accept` decidido dentro de la tabla. Se implementa cuando crezca la base de admins o suban los requisitos de seguridad.

### Claude's Discretion (decisiones técnicas delegadas)
- Parámetros de argon2 (variante argon2id, memory/time/parallelism cost).
- Algoritmo jose (ej. HS256 con `SESSION_SECRET`, o EdDSA) y claims del payload (`type: "auth"`, `userId`/`uid`, `exp`, `iat`).
- Flags de la cookie de sesión (`httpOnly: true`, `sameSite: "lax"`, `secure` en prod, `path: "/"`) — replicar el rigor de la cookie de `theme`.
- Cómo se vuelve load-bearing `SESSION_SECRET` en `constants/environments.ts` (default vs throw en ausencia).
- Instalación de `jose` y `argon2` como deps (no están hoy); `argon2` NUNCA se importa en `src/proxy.ts` (regla AGENTS.md — nativos pesados prohibidos en el proxy).
- Forma del seed de admin (script bajo `scripts/`, patrón del seed de users).

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Convenciones inviolables del template
- `AGENTS.md` — esqueleto obligatorio `safe() + Exception + Logger + validate`; sección `src/proxy.ts` (Next 16, prohíbe argon2/bcrypt/sharp en el proxy); reglas de `Exception`/`ExceptionCode`; env solo vía `@/constants`.
- `src/modules/AGENTS.md` — estructura obligatoria de módulos, patrón auth gate, comunicación entre módulos.
- `CLAUDE.md` — constraints del proyecto (stack congelado, seguridad de mutaciones, storage).

### Código a modificar (estado stubbeado actual)
- `src/modules/session/server/queries.ts` — `authorization()`/`getSession()` que hoy `return null`.
- `src/modules/session/server/actions.ts` — `signIn` (compara password en plano), `signUp`/`forgot`/`reset` stubs, `signOut` vacío.
- `src/modules/session/server/validator.ts` — `SignInBody`, `SignUpBody` (a borrar), etc.
- `src/modules/session/store/session.ts` — método `signUp` a borrar; store de sesión cliente.
- `src/modules/session/types/auth.ts` — `Auth`, `AuthPayload`.
- `src/modules/database/users/model.ts` + `src/modules/database/users/types.ts` — schema/tipo `DBUser` (password "v1 plaintext" a migrar a hash; NO se agrega `role` — ver D-06).
- `src/constants/environments.ts` — `SESSION_SECRET` (stub) que esta fase vuelve load-bearing.
- `src/constants/index.ts` — `SESSION_STORAGE`, `SESSION_EXPIRES_IN`.

### Referencia externa
- `node_modules/next/dist/docs/` — verificar APIs de Next 16 (cookies, redirect, route handlers) antes de asumir patrones.
- Mapas del codebase: `.planning/codebase/ARCHITECTURE.md`, `.planning/codebase/CONVENTIONS.md`, `.planning/codebase/CONCERNS.md`.

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `@/modules/forms` (`<Form>`, `NativeInput`/`Input`) + primitives `@/components/*`: la página `/login` se arma con el motor de forms Zod-native existente (`SignInBody` como schema del store).
- Patrón de cookie de `src/modules/theme/` (lectura server-side vía `cookies()`, flags `httpOnly`/`sameSite`/`secure`): molde directo para la cookie de sesión.
- Seed de users existente (patrón `scripts/*.ts` corrido con `bun run`): molde para el seed de admin con password hasheada.
- `serialize.ts` + `toJSON.transform` del `userSchema` ya strippean `password`/`_id`/`__v` (defensa en dos capas) — mantener al devolver `Auth.user`.

### Established Patterns
- Toda server action/query envuelta en `safe()` → tupla `[error, data]`; errores como `Exception` con `code` en `ExceptionCode` y `message` = clave i18n.
- El gate documentado en `AGENTS.md` es `authorization()` primero, luego `validate()`. D-07 lo adopta tal cual (sin `requireAdmin()`).
- `WRONG_CREDENTIALS`/`UNAUTHORIZED`/`USER_EXISTS` ya se usan; agregar códigos nuevos a `ExceptionCode` ANTES de usarlos.

### Integration Points
- `src/proxy.ts`: corre en cada request (hoy solo correlation-id). Verificar password / argon2 NUNCA vive acá; auth real en server actions. Si se necesita chequear firma jose en el proxy para proteger rutas, usar solo `jose` (permitido), no argon2.
- Cookie `SESSION_STORAGE` (`${APP_NAME}:auth:token`) es el puente entre `signIn` (write), `authorization()` (read) y `signOut` (delete).

</code_context>

<specifics>
## Specific Ideas

- Frase textual del dueño que ancla el modelo de auth: *"yo solo necesito que tengan usuario los administradores, el brandbook es público, solo el admin puede modificar."* → un solo tipo de cuenta, gate = autenticación (D-06/D-07).
- Vía minimalista explícitamente elegida sobre la extensible: sin `role`, sin `requireAdmin()`.

</specifics>

<deferred>
## Deferred Ideas

- **Recuperación de password por email** (`forgotPassword`/`resetPassword`) → fase de `EMAIL_DRIVER` (posterior). Se dejan stubs marcados (D-03).
- **Alta de admin desde el panel** (admin-crea-admin) → evaluar en Phase 5 (Admin Write Path). v1 es seed-only (D-08).
- **Sesiones revocables server-side** (colección `sessions`, "cerrar todas las sesiones", revocación inmediata) → solo si crece la base de admins o los requisitos de seguridad; v1 es stateless (D-05).
- **Campo `role` / múltiples roles** → si algún día hay cuentas no-admin (ej. editor de una sola marca). Hoy YAGNI (D-06).
- **Rate-limiting / anti-brute-force en `/login`** → cuando crezca la base de admins o suban los requisitos; `RATE_LIMITED` queda reservado. v1 es seed-only + argon2 lento (D-12).

</deferred>

---

*Phase: 1-Admin Auth Hardening*
*Context gathered: 2026-07-21*
