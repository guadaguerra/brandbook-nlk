# Phase 2: Database (Mongoose) - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-05-11
**Phase:** 2-Database (Mongoose)
**Areas discussed:** ID shape, db registry + session migration, Mock seed strategy, Folder structure, Populates pattern, Local dev story, Error masking policy

---

## Gray Area Selection

| Area | Selected for Discussion |
|------|-------------------------|
| ID shape & CommonID refactor | ✓ |
| db registry shape + session migration | ✓ |
| Schema convention (location + typing style) | ✓ (expanded to full folder structure) |
| Local dev story | ✓ |
| Populates pattern detail | ✓ (user-added new scope) |
| Error masking policy | ✓ (user-added follow-up after initial draft) |

---

## ID shape

| Option | Description | Selected |
|--------|-------------|----------|
| A. Solo `_id` (stringified) | Mongoose default puro. `_id: ObjectId` server, `id: string` client. | |
| B. `_id` interno + `uid` público | Mongoose `_id` para joins, `uid` (nanoid) público en URLs/APIs, `_id` nunca cliente. | |
| C. Conservar `id: number` + `uid` | Custom autoincrement plugin para mantener types existentes. | |
| **Hybrid (B + numeric `id`)** | `_id: ObjectId` (interno) + `uid: string` (público) + `id: number` (autoincrement admin-friendly) | ✓ |

**User's choice:** Hybrid — los tres identificadores conviven.
**Notes:** El owner quiere `id: number` específicamente para uso administrativo conversacional ("user #42"). No es Mongoose idiom típico — es decisión deliberada. Se implementa con counter collection custom (sin lib externa como `mongoose-sequence` que está desmantenida).

---

## db registry + session migration

| Option | Description | Selected |
|--------|-------------|----------|
| A. Phase 2 reescribe session callers | Phase 2 migra los 4 sitios a Mongoose async. Build verde al final. | ✓ |
| B. Compat wrapper | `db.Users` expone `.find()/.some()/.push()` que llaman Mongoose por debajo. | |
| C. Dejar session roto hasta Phase 8 | tsc rojo durante varias phases. | |

**User's choice:** A.
**Notes:** Phase 8 reescribe el verdadero auth (argon2id + JWT), pero Phase 2 garantiza que el build queda verde como invariante del template.

### Mock seed sub-question

| Option | Description | Selected |
|--------|-------------|----------|
| Seed script en dev | `scripts/seed.ts` idempotente con joe.doe@ + jane.doe@ | ✓ |
| Drop completamente | Sin seed, dev arranca con DB vacía | |
| Fixture en tests | Solo Playwright fixtures, dev sin seed | |

**User's choice:** Seed script. Pattern reutilizable para futuros models.

---

## Folder structure (hybrid)

| Option | Description | Selected |
|--------|-------------|----------|
| Per-collection completo | Cada modelo tiene populates/helpers/plugins/constants/interfaces local | |
| Module-wide auxiliares | Solo `model.ts` + `types.ts` por modelo, todo lo demás compartido | |
| **Híbrido** | `populates/` per-collection; `helpers/plugins/constants/interfaces/` module-wide | ✓ |
| Otra cosa | — | |

**User's choice:** Híbrido.
**Notes:** `populates/` es naturalmente per-modelo (un populate `withUser` no tiene sentido fuera del modelo User). Los demás folders son transversales — un plugin de autoincrement no es del User, es del database.

### Schema split sub-question

| Option | Description | Selected |
|--------|-------------|----------|
| Combinado `model.ts` | Schema + plugins + compile en un archivo | ✓ |
| Separado `schema.ts` + `model.ts` | Schema y compile en archivos distintos | |

**User's choice:** Combinado. Less file hopping; split queda como opción cuando un modelo crezca >200 LOC.

---

## Populates pattern detail

| Option | Description | Selected |
|--------|-------------|----------|
| Lock como propuesto | XOR variant/select, WithX<Path,T>, variants en types.ts, helper en populates/with-X.ts, base `basic` + `full` | ✓ |
| Más variants base | Sumar `minimal`, `withAvatar`, etc. | |
| Ajustar API | El XOR / forma de pasar select / nombre `withUser` no me convence | |
| Variants como constants | `VARIANT_SELECTS` module-wide en `constants/` | |

**User's choice:** Lock como propuesto.
**Notes:** Patrón es decisión deliberada del owner para typed-populates sin lib externa. Cada modelo aporta su `with{Model}` + `With{Model}<...>` + variants. XOR estricto (`variant` XOR `select`) enforce vía TypeScript discriminated union.

---

## Local dev story

| Option | Description | Selected |
|--------|-------------|----------|
| A. Atlas free tier | Cada dev crea M0, vendor lock-in suave | |
| **B. Docker compose con replica set** | `docker-compose.yml` con `mongo:7 --replSet rs0`. Sin vendor lock-in, transactions ok | ✓ |
| C. Single-node + documentar limitación | Sin docker-compose, sin transactions | |
| B + D híbrido (testing memory-server) | Compose para dev + memory-server para tests | |

**User's choice:** B.
**Notes:** Alineado con PROJECT.md "vendor lock-in: minimizar". Atlas queda como alternativa documentada para devs sin Docker. Phase 10 (testing) decidirá si usa memory-server o se conecta al compose.

---

## Error masking policy (user-added follow-up)

After CONTEXT.md initial draft, user raised a security concern: should `DB_URI_REQUIRED` (and similar internal-server codes) be masked as `INTERNAL_SERVER_ERROR` at the client boundary, to avoid leaking implementation details? The discussion expanded to a general policy.

| Option | Description | Selected |
|--------|-------------|----------|
| A. Heurística `status >= 500` en safe() | Cualquier 5XX se enmascara como INTERNAL_SERVER_ERROR. | |
| B. Set explícito INTERNAL_CODES | Mantener `Set<ExceptionCode>` con codes a enmascarar. | |
| C. Convention manual | Cada thrower decide. | |
| **A + B combinado (heurística + prefijos + set)** | `status >= 500` ⇒ enmascara; `code.startsWith("DB_"\|"INFRA_"\|"STRIPE_")` ⇒ enmascara; `SENSITIVE_CODES` set ⇒ enmascara | ✓ |

**User's choice:** A + B + prefijos (defensa-en-profundidad triple).
**Notes:** El usuario explícitamente quiso pattern-prefix matching (`DB_*`, `INFRA_*`, `STRIPE_*`) — más declarativo que set plano. Política se implementa inline en `safe.ts` (D-38..D-42 en CONTEXT). Acceptance criteria sumadas. `scripts/check-foundations.ts` se extiende con tests del masking.

---

## Claude's Discretion

- **Autoincrement plugin implementation**: counter collection custom, NO lib externa (`mongoose-sequence` desmantenida).
- **`nanoid` size**: 12 chars (balance entropy/URL friendliness para v1; subible después).
- **`bufferCommands: false`** en `connect()`.
- **`.lean()` default** para reads (evita Document hydration leak).
- **`serialize.ts` extensions**: ObjectId via duck-typing (`toHexString`), WeakSet cycle-guard.
- **`DB_URI_REQUIRED`** se suma al `ExceptionCode` enum dentro de Phase 2.
- **i18n key** `db.uri.required` queda anotada para Phase 3 (sin acción en Phase 2).
- **Soft delete plugin**: recomendado pero opcional para v1; planner decide.
- **Commit ordering**: 11 commits atómicos propuestos en CONTEXT.md D-37 (planner puede ajustar).

## Deferred Ideas

- **Argon2id password hashing** — Phase 8 (Auth). Seed sigue con `"12345"` plaintext + comentario inline.
- **`authorization()` real** — Phase 8.
- **Migration tooling** (rollback, change streams) — diferido a v2.
- **TypeScript schema-strict build-time validation** — diferido.
- **Index strategy más allá de `unique` en email** — phase futura.
- **`mongodb-memory-server`** — Phase 10.
- **Mongoose v9 evaluation** — v2 (released Nov 2025 con breaking changes).
- **`SENSITIVE_CODES` set populated** — empieza vacío, se sumarán codes específicos cuando aparezcan edge cases (ej. un `RATE_LIMITED` con status 429 que querés enmascarar igual porque el detalle del rate-limit interno es sensible).
