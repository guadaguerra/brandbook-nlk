import type { SupportedLocale } from "@/modules/intl/constants/locales";
import type { DBCommonEnable, DBCommonID, DBCommonMetadata } from "../types/common";

export type DBUser = DBCommonID &
	DBCommonMetadata &
	DBCommonEnable & {
		/** Nombre del usuario */
		name: string;
		/** Email del usuario (unique, lowercase, trim — enforzados por el schema). */
		email: string;
		/** Password hasheada. v1 plaintext ("12345"); Phase 8 introduce argon2id. */
		password: string;
		/** URL de la imagen de perfil; `null` por default hasta que el user suba avatar. */
		avatar: string | null;
		/** Preferencia de locale del usuario. `null`/`undefined` = no configurado, cae al cookie/Accept-Language. */
		locale?: SupportedLocale;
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
