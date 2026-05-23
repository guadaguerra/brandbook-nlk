import mongoose, { type Schema, type SchemaDefinition, type SchemaDefinitionType } from "mongoose";

/**
 * Documento de la colección `counters`. Una sola colección compartida para
 * todos los autoincrements del proyecto; el `_id` es el nombre de la
 * colección que crea el id (`"users"`, futuro `"tasks"`, etc.).
 */
type CounterDoc = { _id: string; seq: number };

/**
 * Schema interno para `counters`.
 *
 * - `_id: string` (no ObjectId) → el _id ES el collectionName, lookup directo.
 * - `_id: false` en options NO aplica acá — usamos un `_id` custom, no la
 *   pluma default. La forma `{ _id: { type: String, required: true } }` lo expresa.
 * - `versionKey: false` → no `__v`; el counter es transaccional, no necesita versionKey.
 */
const counterSchema = new mongoose.Schema<CounterDoc>(
	{
		_id: { type: String, required: true },
		seq: { type: Number, default: 0 },
	},
	{ _id: false, versionKey: false },
);

/**
 * Registro idempotente del modelo `Counter` (mirror de `defineModel` para mantener
 * el archivo autocontenido — el plugin se importa desde múltiples model files y
 * Next dev HMR re-evalúa). NO se exporta — es privado del plugin.
 */
const Counter =
	(mongoose.models.counters as mongoose.Model<CounterDoc> | undefined) ??
	mongoose.model<CounterDoc>("counters", counterSchema);

/**
 * Plugin Mongoose que agrega un campo `id: number` autoincremental a un schema.
 *
 * Race-conditions: `findOneAndUpdate({ _id }, { $inc: { seq: 1 } }, { upsert, new })`
 * es atómica a nivel documento — MongoDB serializa writes al mismo `_id` en el
 * primary del replica set. Dos `save()` concurrentes obtienen `seq` distintos
 * sin transacción explícita.
 *
 * LIMITACIÓN (RESEARCH § Pitfall E): `bulkWrite` / `insertMany` SALTEAN los hooks
 * `pre("save")` por default. Si un futuro phase usa bulkWrite, debe asignar
 * `id` a mano o llamar `Model.create()` por documento. Es la razón por la que
 * el seed (plan 02-11) usa `Model.create()` y no `bulkWrite`.
 *
 * Hotspot a escala: el doc `{ _id: collectionName }` se vuelve un write-hotspot
 * con > 1000 inserts/sec. Para el template (hobby/SMB) es irrelevante; consumers
 * de alta concurrencia tienen que medir y, si hace falta, romper la colección
 * en counters por shard.
 *
 * Usage:
 *   schema.plugin(autoIncrement, { collectionName: DBCollection.USERS });
 */
export function autoIncrement<T>(
	schema: Schema<T>,
	options: { collectionName: string },
): void {
	// Mongoose 8 `schema.add` exige que el literal satisfaga `SchemaDefinition<T>`;
	// el plugin agrega un campo (`id`) que no vive en el `T` original. El cast vía
	// `unknown` (PATTERNS Pattern 1 — mismo idiom que `defineModel.ts`) mantiene
	// audit-safety sin recurrir a `any`.
	schema.add({ id: { type: Number, unique: true, index: true } } as unknown as SchemaDefinition<SchemaDefinitionType<T>, T>);

	schema.pre("save", async function (next) {
		// Solo asigna en creación; updates conservan el `id` existente.
		if (!this.isNew || typeof (this as unknown as { id?: number }).id === "number") {
			return next();
		}

		const counter = await Counter.findOneAndUpdate(
			{ _id: options.collectionName },
			{ $inc: { seq: 1 } },
			{ upsert: true, new: true },
		);

		(this as unknown as { id: number }).id = counter.seq;
		next();
	});
}
