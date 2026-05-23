import { UserModel } from "./users/model";

/**
 * `DBCollection` se re-exporta desde `./collection` (un archivo leaf sin imports
 * cruzados) para evitar el ciclo de carga `index.ts` → `users/model.ts` →
 * `@/modules/database` que dejaba `DBCollection` undefined en module-eval time
 * (Bun ESM evaluation; manifestado en `scripts/check-foundations.ts`).
 *
 * El re-export preserva la API pública: `import { DBCollection } from "@/modules/database"`
 * sigue funcionando. Los models internos importan vía `./collection` o `../collection`
 * para evitar el ciclo.
 */
export { DBCollection } from "./collection";

/**
 * Registry centralizado de modelos. Plan 02-08 swap del mock array a Mongoose Model.
 * El contrato `db.Users` se preserva — solo el tipo subyacente cambia de `DBUser[]`
 * (sync) a `Model<DBUser>` (async). Consumers (session/actions.ts) se ajustan en plan 02-09.
 */
export const db = {
	Users: UserModel,
};
