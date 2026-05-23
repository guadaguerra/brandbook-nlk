import type { Schema, Query } from "mongoose";

/**
 * Plugin Mongoose que enforza el filter `deletedAt: null` por default en TODAS las
 * queries de lectura del modelo (find / findOne / findOneAndUpdate / countDocuments).
 *
 * Opt-out por query: `Model.find().setOptions({ includeSoftDeleted: true })`.
 * Útil para vistas de admin o herramientas de auditoría que necesitan ver
 * documentos eliminados.
 *
 * Diseño:
 *   - El campo `deletedAt: Date | null` ya vive en `DBCommonMetadata`
 *     (plan 02-04). Este plugin SOLO inyecta el filter; no agrega el campo.
 *   - El soft-delete real (setear `deletedAt = new Date()`) lo hace el
 *     consumer business-logic — no exponemos un método `Model.softRemove()`
 *     porque cada feature decide su flujo (CONTEXT D-33 + RESEARCH § Don't Hand-Roll).
 *
 * Limitaciones conocidas:
 *   - NO cubre `aggregate` ni `bulkWrite` (Mongoose no expone hooks por default;
 *     v1 lo acepta — consumer business-logic invoca `.find()` para reads).
 *   - El cast `this as Query<unknown, unknown>` es necesario porque la firma
 *     del callback de `pre()` no se infiere de la lista de hook names.
 *
 * Usage:
 *   userSchema.plugin(softDelete);
 */
export function softDelete<T>(schema: Schema<T>): void {
	const hooks = ["find", "findOne", "findOneAndUpdate", "countDocuments"] as const;
	for (const hook of hooks) {
		schema.pre(hook, function (this: Query<unknown, unknown>, next) {
			if (this.getOptions().includeSoftDeleted) {
				next();
				return;
			}
			this.where({ deletedAt: null });
			next();
		});
	}
}
