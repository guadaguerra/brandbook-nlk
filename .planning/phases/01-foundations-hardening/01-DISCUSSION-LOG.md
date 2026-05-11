# Phase 1: Foundations & Hardening - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-10
**Phase:** 1-Foundations & Hardening
**Areas discussed:** ExceptionCode shape, DBCollection treatment, safe.ts redirect detection

---

## Gray Area Selection

| Area | Selected for Discussion |
|------|-------------------------|
| ExceptionCode shape | ✓ |
| DBCollection treatment | ✓ |
| safe.ts redirect detection | ✓ |
| eslint-boundaries config granularity | (Claude's discretion) |

---

## ExceptionCode shape

| Option | Description | Selected |
|--------|-------------|----------|
| const object + literal type | Idiom moderno: `const ExceptionCode = { X: 'X' } as const`. Tree-shake, sin sorpresas, misma ergonomía que enum. | |
| TS enum real | `export enum ExceptionCode { X = 'X' }`. Clásico, funciona idéntico para call sites actuales. | ✓ |
| Union type + Set runtime | Más minimal pero requiere refactor de `Exception.from/isException`. | |

**User's choice:** TS enum real.
**Notes:** Decisión pro-clásico. Preserva la sintaxis `ExceptionCode.X` que ya usa el código existente. El planner adopta `export enum` sin más debate.

---

## ExceptionCode location (follow-up)

| Option | Description | Selected |
|--------|-------------|----------|
| src/services/exception.ts + import explícito | Co-located con la clase Exception; cada consumidor importa. Convención "ambient enums" se retira. | ✓ |
| src/types/exception-code.ts + import explícito | Archivo dedicado en types/ pero como .ts. Más separación type/runtime. | |
| Dual: tipo en global.d.ts + runtime via globalThis | Mantiene 'sin import' pero introduce side-effect hacky. | |

**User's choice:** src/services/exception.ts + import explícito.
**Notes:** El dueño aceptó retirar la convención "global ambient enums" de AGENTS.md. Trade-off: cada server action necesita una línea de import más. Beneficio: zero magia, idiom estándar TS.

---

## DBCollection treatment

| Option | Description | Selected |
|--------|-------------|----------|
| Arreglar ambos en Phase 1 | Mismo bug, mismo fix, misma convención. Phase 2 arranca con DBCollection ya listo. | ✓ |
| Solo ExceptionCode en Phase 1, DBCollection en Phase 2 | Phase 1 más acotado a FOUND-01 literal. | |

**User's choice:** Arreglar ambos en Phase 1.
**Notes:** Verificado por Claude: `DBCollection` está declarado pero **no se usa** en el codebase. El bug es latente. El dueño prefiere consistencia ahora — Phase 1 lo fixea con el mismo patrón (enum real, co-located con `db` registry en `src/modules/database/`).

---

## safe.ts redirect/notFound detection

| Option | Description | Selected |
|--------|-------------|----------|
| Vendor + type guard limpio | Mantener un check propio sobre `digest.startsWith(...)` con tipos limpios. Cero dependencia de paths internos. | |
| isRedirectError / isNotFoundError de Next (path interno) | Importar los helpers oficiales de `next/dist/...`. | ✓ |
| Híbrido (try Next helper, fallback vendor) | Más código, más mantenimiento. | |

**User's choice:** isRedirectError / isNotFoundError de Next (path interno).
**Notes:** El dueño priorizó "usar lo que Next mismo usa" sobre la deuda de monitoreo (Next puede refactorear el path entre minor versions). Mitigación capturada en CONTEXT.md D-10/D-11: documentar el riesgo inline en `safe.ts` y verificar disponibilidad de los símbolos en Next 16.2.6 durante research-phase antes de planear. Si no están disponibles bajo un path estable, fallback a vendor con tipos limpios.

---

## Claude's Discretion

- **eslint-plugin-boundaries config granularity**: el usuario eligió no discutirlo. Claude define una config basada en categorías declaradas (`infra` vs `domain` vs `services` vs `app` vs `constants` vs `types`) con reglas explícitas — detalle en CONTEXT.md D-18/D-19/D-20.
- **Codemod scope (FOUND-05)**: correr `next-async-request-api` + `upgrade`, commits separados, sweep manual post-codemod (D-15/D-16/D-17).
- **proxy.ts inicial (FOUND-04)**: solo `export const runtime = "nodejs";` + JSDoc indicando que Phase 3 y Phase 5 la extienden. Sin lógica activa (D-13).
- **Test guardrail para FOUND-01**: smoke check script portable (`bun run scripts/check-foundations.ts`), no Vitest todavía (D-22/D-23).
- **Logger `supportColors` rename**: fuera de scope — diferido.
- **Orden de commits dentro de Phase 1**: el planner propone una secuencia revisable; preferencia del dueño es atomic commits sobre mega-commit.

## Deferred Ideas

- **Logger `supportColors` flag rename/invert** — Mejora cosmética, sin bug, diferido a v2.
- **Tests formales (Vitest)** — Phase 10.
- **Husky pre-commit corriendo smoke check** — Phase 11 (DevX).
- **CI workflow validando async access** — Diferido a v2 (sin GitHub Actions en v1).
- **`serialize.ts` types tightening** — Concern Low; Phase 1 solo toca `safe.ts`.
