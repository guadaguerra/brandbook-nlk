import { Schema } from "mongoose";
import { nanoid } from "nanoid";
import { NANOID_SIZE } from "@/modules/database/constants";
import { defineModel } from "@/modules/database/helpers";
import { autoIncrement } from "@/modules/database/plugins/auto-increment";
import { softDelete } from "@/modules/database/plugins/soft-delete";
import { SUPPORTED_LOCALES } from "@/modules/intl/constants/locales";
import { THEME_MODES } from "@/modules/theme/constants/themes";
import { DBCollection } from "../collection";
import type { DBUser } from "./types";

/**
 * Schema Mongoose para la colección `users`.
 *
 * Decisiones (CONTEXT D-15, D-32, plan 02-08):
 *   - `Schema<DBUser>` explicit (D-15) — NO `InferSchemaType`. El tipo `DBUser`
 *     es source of truth; la schema lo respeta. Audit-by-inspection wins.
 *   - `uid` se genera en `pre("validate")` cuando falta — el plugin nunca lo sobreescribe.
 *   - `id: number` lo agrega el plugin `autoIncrement` (no se declara acá).
 *   - `email` unique + lowercase + trim — el unique enforce + lowercase prevent
 *     enumeration via case variance (security: prevents `JOE@Example.com` vs
 *     `joe@example.com` both succeeding).
 *   - Plugin order: `autoIncrement` → `softDelete` → built-in `timestamps`.
 *     Order is fixed (D-32); changing it cambia semantics (autoIncrement adds `id`
 *     que softDelete debería poder leer indirectamente; ambos antes de los timestamps
 *     que solo agregan createdAt/updatedAt).
 *   - `toJSON.transform` strippea `_id`, `__v`, `password` — defense-in-depth con
 *     `serialize.ts` (Pitfall D — two-layer defense).
 *   - `collection: DBCollection.USERS` explicit (D-21) — evita ambigüedad con
 *     la pluralization default de Mongoose.
 */
const userSchema = new Schema<DBUser>(
	{
		uid: { type: String, required: true, unique: true, index: true },
		// `id: number` lo agrega el plugin `autoIncrement` — NO se declara acá.
		name: { type: String, required: true, trim: true },
		email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
		password: { type: String, required: true },
		avatar: { type: String, default: null },
		isEnabled: { type: Boolean, default: true },
		deletedAt: { type: Date, default: null },
		preferences: {
			type: {
				locale: { type: String, enum: SUPPORTED_LOCALES, default: null },
				theme: { type: String, enum: THEME_MODES, default: null },
			},
			default: () => ({}),
			_id: false,
		},
	},
	{
		timestamps: true,
		versionKey: "__v",
		collection: DBCollection.USERS,
		toJSON: {
			transform: (_doc, ret) => {
				delete (ret as Record<string, unknown>)._id;
				delete (ret as Record<string, unknown>).__v;
				delete (ret as Record<string, unknown>).password;
				return ret;
			},
		},
	},
);

/**
 * Hook pre-validate: asigna `uid` con `nanoid(NANOID_SIZE)` cuando falta.
 *
 * Por qué `pre("validate")` y NO `default: () => nanoid(NANOID_SIZE)` en el schema:
 *   - El `default` corre en construcción (`new Model()`); el `pre("validate")` corre
 *     en `validate()`/`save()`. Para un uid ambos son equivalentes.
 *   - El hook keeps el schema literal limpio — el factory en `default` requiere
 *     typing extra que no aporta intent (CONTEXT D-32).
 */
userSchema.pre("validate", function (next) {
	if (!this.uid) this.uid = nanoid(NANOID_SIZE);
	next();
});

userSchema.plugin(autoIncrement, { collectionName: DBCollection.USERS });
userSchema.plugin(softDelete);

export const UserModel = defineModel<DBUser>(DBCollection.USERS, userSchema);
