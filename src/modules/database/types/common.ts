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
