import mongoose, { type Model, type Schema } from "mongoose";
import { DBCollection } from "@/modules/database";

/**
 * Registra un modelo Mongoose de forma idempotente.
 *
 * Pitfall 3 (RESEARCH): en Next dev HMR, importar el archivo del model dos
 * veces dispara `OverwriteModelError`. Este helper devuelve el modelo
 * pre-existente cuando ya está registrado, evitando recompile + re-register.
 *
 * Constraint del enum: `name: DBCollection` evita typos como `"user"` vs
 * `"users"` — son compile errors. Aprende de cómo `ExceptionCode` constrains
 * el ctor de `Exception` (FOUND-01).
 *
 * Usage:
 *   export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);
 */
export function defineModel<T>(name: DBCollection, schema: Schema<T>): Model<T> {
	return (mongoose.models[name] as Model<T> | undefined) ?? mongoose.model<T>(name, schema);
}
