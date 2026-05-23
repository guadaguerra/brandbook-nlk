import mongoose from "mongoose";
import { connect } from "@/modules/database/connect";
import { db } from "@/modules/database";
import { Logger } from "@/services/logger";

const logger = new Logger("scripts/seed");

/**
 * Seed idempotente para los 2 mock users del template.
 *
 * Uso: `bun run seed` (después de `docker compose up -d mongo && docker compose wait mongo`).
 *
 * Decisiones (CONTEXT D-08..D-12 + RESEARCH § Pattern 9 + Pitfalls B/E):
 *   - Idempotencia: `exists({ email })` antes de `create()` — re-ejecutar no duplica.
 *   - `Model.create()` por user — es el ÚNICO path que dispara los hooks
 *     `pre("save")` de Mongoose. Las APIs batch (bulk-write / insert-many) saltean
 *     hooks por default, lo que dejaría `uid`/`id` sin generar (Pitfall E del
 *     research). create() corre la cadena completa: pre("validate") asigna uid,
 *     plugin autoIncrement asigna id, timestamps:true setea createdAt/updatedAt.
 *   - `syncIndexes()` arriba (Pitfall B): garantiza el unique `email_1` antes de los
 *     inserts. Sin esto, dos creates en paralelo en una colección "fresca" podrían
 *     race y ambos succeed.
 *   - Passwords PLAIN TEXT ("12345") — Phase 8 introduce argon2id (@node-rs/argon2).
 *     NO tocar este seed cuando Phase 8 aterrice — Phase 8 reescribe los passwords
 *     existentes con un sub-script de re-hash. Documentado en CONTEXT D-11.
 *   - Cleanup explícito: `mongoose.disconnect()` + `process.exit(0|1)` porque
 *     Bun's event loop no termina solo con la connection abierta.
 *
 * Trayendo el seed a CI o pre-commit: NO. D-12 explícito — el dev lo invoca a mano
 * cuando quiere data. Husky setup en Phase 11 NO lo enchufa.
 */
async function main(): Promise<void> {
	await connect();
	await db.Users.syncIndexes();

	const users = [
		{ email: "joe.doe@example.com", name: "Joe Doe", password: "12345" },
		{ email: "jane.doe@example.com", name: "Jane Doe", password: "12345" },
	];

	let inserted = 0;
	for (const user of users) {
		const exists = await db.Users.exists({ email: user.email });
		if (exists) continue;
		await db.Users.create(user);
		inserted += 1;
	}

	logger.info(`seed complete: ${inserted} inserted, ${users.length - inserted} already existed`);
}

main()
	.then(() => mongoose.disconnect())
	.then(() => process.exit(0))
	.catch((error) => {
		logger.error("seed failed", error);
		return mongoose.disconnect().finally(() => process.exit(1));
	});
