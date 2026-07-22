import type { SupportedLocale } from "@/modules/intl/constants/locales";
import type { ThemeMode } from "@/modules/theme/constants/themes";
import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../types/common";

/**
 * Subdoc Mongo-idiomatic con las preferencias del usuario.
 *
 * Vive como subdoc (no flat fields) para que `setLocale` y `setTheme` puedan escribir
 * fields independientes con dot-notation atomic operators (`"preferences.locale"`,
 * `"preferences.theme"`) sin clobberear el sibling. Inner fields son `null`/`undefined`
 * cuando el usuario no eligió preferencia — caemos al cookie/system fallback.
 */
export type DBUserPreferences = {
	/** Preferencia de locale del usuario. `null`/`undefined` = no configurado, cae al cookie/Accept-Language. */
	locale?: SupportedLocale;
	/** Preferencia de theme del usuario. `null`/`undefined` = no configurado, cae al cookie/system. */
	theme?: ThemeMode;
};

export type DBUser = DBCommonID &
	DBCommonMetadata &
	DBCommonEnable & {
		/** Nombre del usuario */
		name: string;
		/** Email del usuario (unique, lowercase, trim — enforzados por el schema). */
		email: string;
		/** Password hasheada con Argon2id (`@node-rs/argon2`, Phase 1 — ver `session/server/password.ts`). */
		password: string;
		/** URL de la imagen de perfil; `null` por default hasta que el user suba avatar. */
		avatar: string | null;
		/** Preferencias del usuario (subdoc Mongo-idiomatic). */
		preferences?: DBUserPreferences;
	};

/** Client-facing User — sin `_id` ni `password`. Lo que ven los consumidores fuera de `database/`. */
export type User = Omit<DBUser, "_id" | "password">;

/**
 * Variant para populates ligeros (`withUser({ variant: "basic" })`).
 * Default del helper `withUser` y del type `WithUser<Path>`.
 * Mantener este conjunto en sync con `VARIANT_SELECTS.basic` en `populates/with-user.ts`.
 */
export type BasicUser = Pick<User, "uid" | "id" | "name" | "avatar">;

/** Variant para populates completos (`withUser({ variant: "full" })`). Igual a `User`. */
export type FullUser = User;
