/**
 * Reservado para declaraciones ambient (`declare global { ... }`, `declare module "..." { ... }`).
 *
 * Los enums `ExceptionCode` y `DBCollection` ya NO viven acá — fueron movidos a:
 *   - `ExceptionCode` → `src/services/exception.ts` (co-located con la clase Exception)
 *   - `DBCollection`  → `src/modules/database/index.ts` (co-located con el registry `db`)
 *
 * Razón: las declaraciones ambient de enums no emiten valores en runtime;
 * los lookups por bracket fallan silenciosamente (ver .planning/research/PITFALLS.md Pitfall 1).
 */

export {};
