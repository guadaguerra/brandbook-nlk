import mongoose, { type Mongoose } from "mongoose";
import { MONGODB_URI } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { Logger } from "@/services/logger";

const logger = new Logger("database/connect");

/**
 * Cache global de la connection-promise.
 *
 * En Next dev HMR (Pitfall 3 — `OverwriteModelError`) el módulo se re-importa
 * cada vez que un archivo cambia; usar `globalThis` evita re-conectar y
 * registrar el modelo dos veces. En serverless (Pitfall 4 — connection storms)
 * cada Lambda warm reusa la misma connection en vez de abrir un pool nuevo
 * por invocación.
 *
 * Type-safety: `globalThis as unknown as { __mongoose? }` — D-21 invariant
 * (NUNCA `as any`). El cast en dos pasos satisface `strict: true`.
 */
type MongooseCache = { conn: Mongoose | null; promise: Promise<Mongoose> | null };

const globalForMongoose = globalThis as unknown as { __mongoose?: MongooseCache };
const cached: MongooseCache = (globalForMongoose.__mongoose ??= { conn: null, promise: null });

/**
 * Establece (o devuelve la cached) connection a MongoDB via Mongoose.
 *
 * Llamar como `await connect()` al principio de cada server action/query que
 * toque el `db` registry. La idempotencia de Mongoose + el cache global
 * hacen que el costo después de la primera invocación sea efectivamente cero
 * (un `if (cached.conn) return cached.conn` que no awaita nada nuevo).
 *
 * Throws `Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" })`
 * cuando `MONGODB_URI` no está en el environment. El error queda enmascarado
 * por `safe.ts` (prefijo `DB_` → `SENSITIVE_PREFIXES`, plan 02-08) antes de
 * cruzar al cliente — internamente el Logger captura el original.
 *
 * Pitfall C (RESEARCH): NUNCA mover este `await connect()` a top-level await
 * en `database/index.ts`. En Next 16 + Bun congelaría el route segment hasta
 * que Mongo responda (5s) o timeout (30s default → 5s con `serverSelectionTimeoutMS`).
 */
export async function connect(): Promise<Mongoose> {
	if (cached.conn) return cached.conn;

	if (!cached.promise) {
		if (!MONGODB_URI) {
			throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
		}

		logger.info("opening mongoose connection");
		cached.promise = mongoose.connect(MONGODB_URI, {
			bufferCommands: false,
			serverSelectionTimeoutMS: 5_000,
			maxPoolSize: 10,
		});
	}

	cached.conn = await cached.promise;
	return cached.conn;
}
