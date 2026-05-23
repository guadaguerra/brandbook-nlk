import type { PopulateOptions } from "mongoose";
import { DBCollection } from "@/modules/database";
import type { BasicUser, FullUser } from "../types";

type UserVariant = "basic" | "full";

/**
 * Opciones del helper `withUser`. XOR estricto entre `variant` y `select`:
 *   - `variant`: usa una proyección predefinida (`basic` | `full`). Default convention.
 *   - `select`: proyección ad-hoc (Record<key, 0 | 1>). Para casos especiales.
 *
 * El XOR se enforza via discriminated union — TypeScript rechaza pasar ambos
 * o ninguno (CONTEXT D-20).
 */
type WithUserOptions =
	| { path: string; variant: UserVariant; select?: never }
	| { path: string; variant?: never; select: Record<string, 0 | 1> };

/**
 * Proyecciones predefinidas para populates de User.
 *
 * Convención (CONTEXT D-19): `VARIANT_SELECTS` vive INLINE en el archivo del helper,
 * NO en `constants/` module-wide. Los selects son específicos del modelo, no transversales.
 *
 * `basic` debe estar en sync con `BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">`.
 */
const VARIANT_SELECTS: Record<UserVariant, Record<string, 0 | 1>> = {
	basic: { uid: 1, id: 1, name: 1, avatar: 1 },
	full: { password: 0 },
};

/**
 * Helper para `populate` de un campo que referencia User.
 *
 * Convención inviolable (CONTEXT D-17): cada colección aporta `with{Model}(opts)` +
 * `With{Model}<Path, T>` type + `VARIANT_SELECTS` local. Esto es el "User"
 * implementation — el patrón a copiar para futuros modelos.
 *
 * `model: DBCollection.USERS` referencia el enum (NO el literal `"users"`) — D-21.
 *
 * @example
 *   const post = await Post.findById(id)
 *     .populate<WithUser<"author">>(withUser({ path: "author", variant: "basic" }))
 *     .lean<DBPost & WithUser<"author">>();
 */
export function withUser(opts: WithUserOptions): PopulateOptions {
	return {
		path: opts.path,
		model: DBCollection.USERS,
		select: opts.variant ? VARIANT_SELECTS[opts.variant] : opts.select,
	};
}

/**
 * Type helper para describir el resultado de un populate de User.
 *
 * Default `T = BasicUser` (la convención: si no pasás T, asumimos populate liviano).
 * Pasar `FullUser` cuando se usó `variant: "full"`.
 *
 * @example
 *   type PostWithAuthor = DBPost & WithUser<"author">;              // BasicUser default
 *   type PostWithAuthorFull = DBPost & WithUser<"author", FullUser>; // FullUser explicit
 */
export type WithUser<Path extends string, T = BasicUser> = { [K in Path]: T };

// Suppress unused warning for FullUser — it's part of the public surface (consumers import it as the T param).
// ESLint's no-unused-vars rule respects underscore prefix; FullUser is intentional API surface.
// Re-export to keep the import non-dead-code:
export type { FullUser };
