# Phase 1: Admin Auth Hardening - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-07-21
**Phase:** 1-Admin Auth Hardening
**Areas discussed:** Login surface scope, Fate of signUp/forgot/reset, Session lifetime & sign-out, Role shape & provisioning

---

## Login surface scope

| Option | Description | Selected |
|--------|-------------|----------|
| Minimal /login page | Ruta `/login` con form real que llama a `signIn` y setea cookie; verificable en navegador | |
| Backend-only | Solo machinery server-side, verificado por seed + script; login UI a Phase 5 | |
| Login page + protected placeholder | `/login` + placeholder `/admin` gateado; flujo unauth→redirect demostrable end-to-end | ✓ |

**User's choice:** Login page + protected placeholder
**Notes:** Se quiere el round-trip completo demostrable en navegador esta fase; el `/login` lo reutiliza el panel de Phase 5.

---

## Fate of signUp / forgotPassword / resetPassword

| Option | Description | Selected |
|--------|-------------|----------|
| Borrar las tres | Eliminar signUp/forgot/reset + validators + store methods | |
| Borrar signUp, diferir reset | Eliminar signUp; mantener forgot/reset como stubs para la fase de EMAIL_DRIVER | ✓ |
| Repurposear signUp | Convertir signUp en createAdmin gateado (admin-crea-admin) | |

**User's choice:** Borrar signUp, diferir reset
**Notes:** No hay registro público (AUTH-05). Reset de password necesita EMAIL_DRIVER (fase posterior) → se deja stub marcado.

---

## Session lifetime & sign-out

### Vigencia

| Option | Description | Selected |
|--------|-------------|----------|
| Fija 7 días | Expiración absoluta 7d, sin remember-me | |
| Sliding (se renueva) | Cada request válido reemite el token +7d; inactivo 7d expira | ✓ |
| Remember-me opcional | Checkbox: off 1d / on 30d | |

**User's choice:** Sliding (se renueva)

### Sign-out / revocación

| Option | Description | Selected |
|--------|-------------|----------|
| Stateless (borrar cookie) | signOut limpia la cookie; sin colección sessions; token robado vive hasta exp | ✓ |
| Sesiones revocables en DB | Colección sessions + lookup por request; revocación inmediata | |

**User's choice:** Stateless (borrar cookie)
**Notes:** Riesgo aceptado para v1 (pocos admins). Sliding se implementa reemitiendo el token, no con estado server-side.

---

## Role shape & provisioning

| Option | Description | Selected |
|--------|-------------|----------|
| Enum role ('admin'\|'user') | Campo role default 'user'; requireAdmin chequea role==='admin' | |
| Boolean isAdmin | Flag booleano | |
| **Vía minimalista (free-text)** | Sin campo role, sin requireAdmin(); autenticado = admin; gate = authorization() | ✓ |

**User's choice:** (free-text) *"yo solo necesito que tengan usuario los administradores, el brandbook es público, solo el admin puede modificar"* → luego: *"Vamos por la vía minimalista, sin role ni requireAdmin()"*
**Notes:** Un solo tipo de cuenta. Se desvía de la letra de AUTH-01/AUTH-06 pero cumple su intención. Provisioning: solo seed en v1 (alta in-app de admin diferida a Phase 5).

---

## Claude's Discretion

- Parámetros argon2 (argon2id, costs).
- Algoritmo jose + claims del payload.
- Flags de la cookie de sesión (molde de la cookie de `theme`).
- `SESSION_SECRET` load-bearing en `constants/environments.ts` (default vs throw).
- Instalación de `jose`/`argon2`; argon2 prohibido en `src/proxy.ts`.
- Forma del seed de admin.

## Deferred Ideas

- Recuperación de password por email → fase de EMAIL_DRIVER.
- Alta de admin desde el panel (admin-crea-admin) → Phase 5.
- Sesiones revocables server-side → si crece la base de admins.
- Campo `role` / múltiples roles → YAGNI hoy.
