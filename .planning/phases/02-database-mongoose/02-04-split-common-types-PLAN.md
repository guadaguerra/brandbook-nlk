---
phase: 02-database-mongoose
plan: 04
type: execute
wave: 1
depends_on: []
files_modified:
  - src/modules/database/types/common.ts
autonomous: true
requirements: [DB-04, DB-05]
tags: [types, db-common-id, common-id, server-vs-client, db-common-metadata]

must_haves:
  truths:
    - "`DBCommonID = { _id: Types.ObjectId; uid: string; id: number }` is exported — server-side only, includes Mongo ObjectId"
    - "`CommonID = Pick<DBCommonID, \"uid\" | \"id\">` is exported — client-facing, never has `_id`"
    - "`DBCommonMetadata.updatedAt` is `Date` (NOT `Date | null`) because `timestamps: true` always sets it (Pitfall A from RESEARCH)"
    - "`DBCommonEnable` exists with `isEnabled: boolean` (renamed from `CommonEnable` for DB-prefix consistency)"
    - "Current `CommonMetadata` and `CommonEnable` are removed — type safety forces every consumer to migrate intentionally"
  artifacts:
    - path: src/modules/database/types/common.ts
      provides: "DBCommonID + CommonID split; DBCommonMetadata with non-null updatedAt; DBCommonEnable"
      contains: ["DBCommonID", "CommonID = Pick<DBCommonID", "DBCommonMetadata", "DBCommonEnable", "Types.ObjectId"]
  key_links:
    - from: src/modules/database/types/common.ts
      to: src/modules/database/users/types.ts
      via: "plan 02-07's DBUser intersection uses DBCommonID & DBCommonMetadata & DBCommonEnable"
      pattern: "type DBUser = DBCommonID & DBCommonMetadata & DBCommonEnable & {...}"
    - from: src/modules/database/types/common.ts
      to: src/modules/session/server/actions.ts
      via: "old `id: db.Users.length + 1` and `uid: ...toString()` literals get dropped — autoIncrement + nanoid plugins provide them (plan 02-09 owns the migration)"
      pattern: "DBUser shape removes the responsibility of producing _id/uid/id from session/actions.ts"
---

<objective>
Refactor `src/modules/database/types/common.ts` from the current trio (`CommonID`, `CommonMetadata`, `CommonEnable`) into the **DB-prefixed** + **client-facing** split that the rest of Phase 2 depends on:

- `DBCommonID` — server-side ID shape (`_id` + `uid` + `id`).
- `CommonID` — client-facing ID shape (`uid` + `id`, no `_id`).
- `DBCommonMetadata` — `createdAt: Date` + `updatedAt: Date` (non-null per Pitfall A) + `deletedAt: Date | null`.
- `DBCommonEnable` — `isEnabled: boolean`.

This is a **breaking type-refactor**: the old type names (`CommonMetadata`, `CommonEnable`) no longer exist. The only current consumer is `src/modules/database/types/user.ts` (mock, doomed — plan 02-07 deletes it). Because plan 02-07 deletes the consumer and replaces it with `src/modules/database/users/types.ts`, this plan's diff is self-contained and won't break compile state — but it does require Wave 3 (plan 02-07) to land for the broader build to stay green.

**Wave coordination:** This plan lands in Wave 1 alongside three other plans (deps+scaffold, docker+env, exception code). Between Waves 1 and 3 the project does NOT build cleanly because `src/modules/database/types/user.ts` still references the OLD names. This is acceptable inside a phase — plan 02-07 wave-3 atomically swaps the old file for the new one AND brings everything green. The Phase-end invariant (D-06: `tsc/build/check:foundations/lint` all green) is enforced at phase close, NOT after every plan.

To avoid forcing every wave-1 plan to keep the compile green individually, we work around the temporary breakage by ALSO keeping a **legacy alias re-export** for the lifetime of Wave 1 and Wave 2: `export type CommonMetadata = DBCommonMetadata` and `export type CommonEnable = DBCommonEnable`. Plan 02-07 (wave 3) removes the legacy aliases when it deletes `types/user.ts` and migrates `users/types.ts` to the new names. This keeps the inter-wave green state.

Purpose: Establish the foundational types that plan 02-07's `DBUser` intersection composes from. The `Types.ObjectId` import lives in `types/common.ts` (the only place in `database/` that needs it) — `src/services/serialize.ts` does NOT import it (eslint-plugin-boundaries blocks `services → modules`, see plan 02-08).

Output: A refactored `types/common.ts` with the four new types + legacy aliases.

Out of scope:
- Creating `users/types.ts` (plan 02-07).
- Updating `src/modules/session/server/actions.ts` import path (`DBUser` moves from `database/types/user` to `database/users/types` — plan 02-09 owns).
- Deleting `database/types/user.ts` (plan 02-07).
</objective>

<execution_context>
@$HOME/.claude/get-shit-done/workflows/execute-plan.md
@$HOME/.claude/get-shit-done/templates/summary.md
</execution_context>

<context>
@.planning/PROJECT.md
@.planning/STATE.md
@.planning/phases/02-database-mongoose/02-CONTEXT.md
@.planning/phases/02-database-mongoose/02-RESEARCH.md
@.planning/phases/02-database-mongoose/02-PATTERNS.md
@AGENTS.md
@src/modules/database/types/common.ts
@src/modules/database/types/user.ts

<interfaces>
<!-- Current src/modules/database/types/common.ts (verbatim): -->
<!--
export type CommonID = {
    /** ID autoincremental autogenerado por la base de datos  */
    id: number
    /** UID autogenerado por la base de datos */
    uid: string;
}

export type CommonMetadata = {
    /** Fecha de creación */
    createdAt: Date;
    /** Fecha de última actualización */
    updatedAt: Date | null;
    /** Fecha de eliminación */
    deletedAt: Date | null;
}

export type CommonEnable = {
    /** Estado de habilitación */
    isEnabled: boolean;
}
-->

<!-- Pitfall A (RESEARCH § Pattern 5 gotchas): -->
<!-- Mongoose `timestamps: true` ALWAYS sets createdAt + updatedAt — never null. -->
<!-- The current `updatedAt: Date | null` lies to consumers. Fix: `updatedAt: Date`. -->

<!-- Mongoose's `Types.ObjectId` is exported as both a class and a namespace from "mongoose". -->
<!-- The TYPE-only import `import type { Types } from "mongoose"` does NOT pull in the runtime — -->
<!-- it's a compile-time symbol. The `database/` module is allowed to import mongoose (it IS the data access layer). -->
</interfaces>
</context>

<tasks>

<task type="auto">
  <name>Task 1: Rewrite `src/modules/database/types/common.ts` with the DB-prefixed split + legacy aliases</name>
  <files>src/modules/database/types/common.ts</files>
  <read_first>
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/common.ts — current contents (verbatim)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/user.ts — current DBUser, references the OLD names; do NOT edit it here (plan 02-07 deletes it)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-CONTEXT.md D-01..D-03 — ID shape (`_id` + `uid` + `id`) and type split decisions
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-PATTERNS.md § `src/modules/database/types/common.ts (modified — split)` — exact target shape with JSDoc preserved
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/phases/02-database-mongoose/02-RESEARCH.md § Pattern 5 gotcha 2 + § Pitfall A — Mongoose `timestamps: true` semantics (updatedAt non-null)
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/AGENTS.md § Estilo de código — tabs width 4, double quotes inside Spanish JSDoc OK, semicolons required, JSDoc en español
    - /Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/.planning/codebase/CONVENTIONS.md § Types — DB-prefixed types live in `src/modules/database/types/`
  </read_first>
  <action>
    Replace the entire contents of `/Users/nazareno.ciancaglinigmail.com/Desktop/Proyectos/template-next-wolfden/src/modules/database/types/common.ts` with the new shape. The file should end up EXACTLY as:

    ```ts
    import type { Types } from "mongoose";

    /**
     * Server-side ID shape — incluye `_id` ObjectId. NUNCA sale al cliente
     * (lo strippea el `toJSON` transform del schema y el `serialize()` service).
     */
    export type DBCommonID = {
    	/** Mongoose ObjectId — uso interno (joins, performance). */
    	_id: Types.ObjectId;
    	/** UID público URL-safe generado por `nanoid()` (plan 02-06/02-07). */
    	uid: string;
    	/** ID autoincremental admin-friendly (plugin `auto-increment`, plan 02-06). */
    	id: number;
    };

    /** Client-facing ID shape — sin `_id`. Lo que ven los consumidores fuera de `database/`. */
    export type CommonID = Pick<DBCommonID, "uid" | "id">;

    /**
     * Metadata común: timestamps (siempre no-null por `timestamps: true`) +
     * soft-delete sentinel (`null` = activo).
     */
    export type DBCommonMetadata = {
    	/** Fecha de creación — Mongoose `timestamps: true` siempre la setea. */
    	createdAt: Date;
    	/** Fecha de última actualización — Mongoose `timestamps: true` siempre la setea (Pitfall A). */
    	updatedAt: Date;
    	/** Fecha de eliminación (soft-delete sentinel — `null` = activo). */
    	deletedAt: Date | null;
    };

    /** Flag de habilitación común a toda entidad de dominio. */
    export type DBCommonEnable = {
    	/** Estado de habilitación. */
    	isEnabled: boolean;
    };

    /**
     * Aliases legacy para sobrevivir el período Wave 1 → Wave 3:
     *   - `CommonMetadata`/`CommonEnable` siguen siendo referenciados por
     *     `src/modules/database/types/user.ts` (mock, será eliminado por plan 02-07).
     *   - Plan 02-07 borra `types/user.ts` y migra a `users/types.ts` con los nombres
     *     DB-prefixed reales. En ese momento estos aliases se pueden eliminar.
     *
     * NO usar en código nuevo: usar las versiones DB-prefixed directamente.
     */
    export type CommonMetadata = DBCommonMetadata;
    export type CommonEnable = DBCommonEnable;
    ```

    Implementation notes:

    1. **`import type { Types } from "mongoose"`** — type-only import. `Types.ObjectId` is what BSON's `ObjectId` is in Mongoose's typings. The `database/` module is the only place outside scripts/seed where `mongoose` may be imported (eslint-plugin-boundaries config — `database/**` is `infra`, allowed). This is a type-only import (`import type`), so it does not affect the runtime bundle in any way.

    2. **`Pick<DBCommonID, "uid" | "id">`** — the canonical client-facing derivation. Whenever a consumer outside `database/` needs `_id`, it's a bug.

    3. **`updatedAt: Date` NOT `Date | null`** — RESEARCH § Pattern 5 gotcha 2 + Pitfall A. Mongoose `timestamps: true` sets the value at every save. The old `Date | null` shape lied to consumers. The change is intentional and irreversible — there is no scenario in v1 where `updatedAt` is null because we never insert without going through Mongoose.

    4. **`DBCommonEnable` (not `CommonEnable`)** — renamed to make ALL DB-shape types DB-prefixed. Symmetry with `DBCommonID` and `DBCommonMetadata`. The `CommonEnable` legacy alias keeps `types/user.ts` building until plan 02-07 deletes it.

    5. **Trailing `CommonID` is NEW** — the OLD `CommonID` (which equaled today's `{ id; uid }`) is now mathematically equivalent to `Pick<DBCommonID, "uid" | "id">`. Nothing breaks if a consumer was using it without `_id`. The OLD `types/user.ts` uses `CommonID & CommonMetadata & CommonEnable & {...}`; under the new shape, `CommonID` resolves to `{ uid: string; id: number }` (no `_id`) — that's still backwards-compatible with the mock's actual `DBUser` shape because the mock's `DBUser` never declared `_id`. Plan 02-07 introduces `_id` via `DBCommonID` when the real schema lands. Until then: legacy aliases keep the file green.

    6. **JSDoc en español** — preserved and extended per the existing pattern in this file. JSDoc on every member, en español, citing the plugin or behavior that fills the field. CONVENTIONS.md says "Skip JSDoc when the type or name already conveys the meaning"; here we have non-obvious semantics (which plugin populates `id`, why `_id` is server-only, why `updatedAt` can't be null), so JSDoc earns its keep.

    7. **No barrel** — `src/modules/database/types/` is consumed directly by relative paths (e.g. `import type { DBUser } from "@/modules/database/users/types"` will use `../types/common` internally). A `types/index.ts` barrel is unnecessary in v1 and could mask boundary violations.

    8. **Indentation: tabs**, 4-wide. Compare against the current file — same shape. Prettier on save will keep it consistent.

    Do NOT:
    - Touch `src/modules/database/types/user.ts` — plan 02-07 deletes it.
    - Touch any consumer of `CommonID`/`CommonMetadata`/`CommonEnable` — the legacy aliases handle them.
    - Add a `DBObjectId` brand type or wrap `Types.ObjectId` further — overscope.
    - Use `type` vs `interface` inconsistently — every export here is `type` (matches the existing file).
    - Remove the legacy aliases — they're load-bearing until Wave 3.
  </action>
  <verify>
    <automated>
      grep -c '^import type { Types } from "mongoose";$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type DBCommonID = {$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c 'export type CommonID = Pick<DBCommonID, "uid" | "id">;' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type DBCommonMetadata = {$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type DBCommonEnable = {$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type CommonMetadata = DBCommonMetadata;$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -c '^export type CommonEnable = DBCommonEnable;$' src/modules/database/types/common.ts | grep -qx 1 &&
      grep -v '^[[:space:]]*\(\*\|//\|/\*\)' src/modules/database/types/common.ts | grep -c 'updatedAt: Date | null' | grep -qx 0 &&
      grep -v '^[[:space:]]*\(\*\|//\|/\*\)' src/modules/database/types/common.ts | grep -cE 'updatedAt: Date;' | grep -qx 1 &&
      npx tsc --noEmit
    </automated>
  </verify>
  <acceptance_criteria>
    - File starts with `import type { Types } from "mongoose";` — type-only import (no runtime side-effect).
    - All four new types are exported: `DBCommonID`, `CommonID`, `DBCommonMetadata`, `DBCommonEnable`.
    - `CommonID` is exported as `Pick<DBCommonID, "uid" | "id">` (one-liner).
    - Both legacy aliases exist: `export type CommonMetadata = DBCommonMetadata;` and `export type CommonEnable = DBCommonEnable;`.
    - In type-code lines (excluding comments), no occurrence of `updatedAt: Date | null` remains — only `updatedAt: Date;`. The `grep -v '^[[:space:]]*\(\*\|//\|/\*\)'` strip filters out doc/inline-comment lines before counting, because comment prose (e.g. "siempre no-null") is allowed.
    - `npx tsc --noEmit` exits 0 — TypeScript resolves `Types.ObjectId` from mongoose typings (mongoose is installed by plan 02-01 in same wave; if 02-01 hasn't landed yet, this fails — wave-1 inter-plan dependency is documented and the executor handles by completing 02-01 first in the wave).
    - `bun lint` exits 0 — eslint-plugin-boundaries allows `database/types → mongoose` since `database` is in the `infra` bucket and mongoose is a third-party package not matched by the bucket rules.
    - `bun run check:foundations` exits 0 — DBCollection still emits, ExceptionCode still emits, nothing in the smoke check touches `types/common.ts`.
  </acceptance_criteria>
  <done>
    `types/common.ts` exports the four new DB-prefixed types + two legacy aliases; `Types.ObjectId` is type-only-imported from mongoose; `updatedAt` is non-null; `tsc/lint/check:foundations` all exit 0.
  </done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
|----------|-------------|
| Server-side types ↔ client-side types | `DBCommonID` includes `_id` (must not leak); `CommonID` is the safe client projection. The split IS the boundary. |

## STRIDE Threat Register

| Threat ID | Category | Component | Disposition | Mitigation Plan |
|-----------|----------|-----------|-------------|-----------------|
| T-02-04-01 | Information Disclosure | `_id: Types.ObjectId` leaking to client | mitigate | The `CommonID = Pick<DBCommonID, "uid" \| "id">` enforces structural omission at the type level. Runtime stripping happens in plan 02-07's schema `toJSON` AND plan 02-08's `serialize.ts` upgrade (defense-in-depth — three layers: type, ORM, service). |
| T-02-04-02 | Tampering | Future developer adds `_id: string` to `CommonID` thinking it's harmless | mitigate | `CommonID = Pick<DBCommonID, "uid" \| "id">` — `Pick` is a closed constraint. Adding `_id` requires changing the explicit picked keys, which becomes a flagged code-review event. |
| T-02-04-03 | Repudiation | Audit can't tell where `updatedAt` is supposed to come from | mitigate | JSDoc explicitly cites `Mongoose timestamps: true` for both `createdAt` and `updatedAt`. Comment refers to Pitfall A for the non-null guarantee. |
| T-02-04-04 | DoS | Type-only `import type { Types } from "mongoose"` accidentally pulling runtime mongoose into the client bundle | accept | `import type` is erased by TS/SWC — verified by Next 16 build pipeline. The `import type` form is the same pattern used by `src/services/safe.ts` (`import { unstable_rethrow } from "next/navigation"`, but `serialize.ts` does NOT import mongoose, etc.). |

Net new attack surface: zero. Types do not exist at runtime.
</threat_model>

<verification>
- All grep gates above pass.
- `npx tsc --noEmit` exits 0.
- `bun lint` exits 0.
- `bun run check:foundations` exits 0.
- `bun run build` exits 0 (no runtime impact from type-only changes).
</verification>

<success_criteria>
- `DBCommonID` / `CommonID` / `DBCommonMetadata` / `DBCommonEnable` exported with correct shapes.
- `updatedAt` is non-null (Pitfall A fix).
- Legacy aliases (`CommonMetadata`, `CommonEnable`) remain for inter-wave compile-clean state — plan 02-07 removes them when it deletes `types/user.ts`.
- `tsc/lint/check:foundations/build` all exit 0.
</success_criteria>

<output>
After completion, create `.planning/phases/02-database-mongoose/02-04-split-common-types-SUMMARY.md` capturing:
- The four new types and their exact shapes (one-line each).
- The legacy aliases and the plan number that will remove them (02-07).
- Confirmation that `tsc/lint/check:foundations/build` all exit 0.
- Pitfall A documented (updatedAt non-null) — for future model authors.
</output>
