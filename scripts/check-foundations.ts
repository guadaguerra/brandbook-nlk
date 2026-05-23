/**
 * Smoke check de las primitives foundations (FOUND-01).
 *
 * Corre con: `bun run check:foundations`
 *
 * Verifica que ExceptionCode y DBCollection emiten en runtime y que
 * Exception.isException / Exception.from funcionan sobre objetos serializados —
 * regression del bug `declare enum` que vivía en src/types/global.d.ts pre-Phase-1
 * (ver .planning/research/PITFALLS.md Pitfall 1).
 *
 * Phase 10 (Testing) migrará estos asserts a Vitest formal. Mientras tanto,
 * este script puede engancharse a Husky pre-commit (Phase 11 / DEVX) o correrse
 * manualmente al revisar cambios sobre `src/services/exception.ts`.
 *
 * Exit codes:
 *   0 — todas las invariantes pasaron.
 *   1 — al menos una invariante falló (la primera falla aborta el script).
 */
import { DBCollection } from "@/modules/database";
import { Exception, ExceptionCode } from "@/services/exception";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { serialize } from "@/services/serialize";

const logger = new Logger("scripts/check-foundations");

function assert(condition: unknown, message: string): asserts condition {
	if (!condition) {
		logger.error(`FAIL: ${message}`);
		process.exit(1);
	}
	logger.info(`OK:   ${message}`);
}

// 1. ExceptionCode emite en runtime (FOUND-01 — bug del `declare enum`).
assert(typeof ExceptionCode === "object", "ExceptionCode existe en runtime (no es undefined)");
assert(ExceptionCode.USER_NOT_FOUND === "USER_NOT_FOUND", "ExceptionCode.USER_NOT_FOUND emite en runtime con el valor correcto");

// 2. DBCollection emite en runtime (FOUND-01 — mismo bug, mismo fix).
assert(typeof DBCollection === "object", "DBCollection existe en runtime (no es undefined)");
assert(DBCollection.USERS === "users", "DBCollection.USERS emite en runtime con el valor correcto");

// 3. Exception.isException reconoce ExceptionPrimitive serializado.
assert(Exception.isException({ code: "USER_NOT_FOUND" }), "Exception.isException reconoce un primitive con `code` válido");
assert(!Exception.isException({ code: "NOT_A_REAL_CODE" }), "Exception.isException rechaza un primitive con `code` desconocido");
assert(!Exception.isException(null), "Exception.isException rechaza null");
assert(!Exception.isException("string"), "Exception.isException rechaza un string crudo");

// 3.b BR-01 — prototype pollution: propiedades heredadas de Object.prototype NO son ExceptionCodes.
assert(!Exception.isException({ code: "toString" }), "Exception.isException rechaza `toString` (Object.prototype)");
assert(!Exception.isException({ code: "hasOwnProperty" }), "Exception.isException rechaza `hasOwnProperty` (Object.prototype)");
assert(!Exception.isException({ code: "__proto__" }), "Exception.isException rechaza `__proto__`");

// 4. Exception.from reconstruye con el code preservado.
const restored = Exception.from({ code: "USER_NOT_FOUND", status: 404 });
assert(restored instanceof Exception, "Exception.from devuelve una instancia de Exception sobre primitive válido");
assert(restored.code === "USER_NOT_FOUND", "Exception.from preserva el `code` original");
assert(restored.status === 404, "Exception.from preserva el `status` original");

// 4.b BR-02 — `status` no-numérico se rechaza y cae al default 500.
const stringStatus = Exception.from({ code: "USER_NOT_FOUND", status: "404" as unknown as number });
assert(stringStatus.status === 500, "Exception.from descarta `status` no-numérico y usa default 500");
assert(typeof stringStatus.status === "number", "Exception.from garantiza `status` typeof number");

// 5. Bonus: validar que los 9 nuevos códigos de FOUND-02 existen en runtime.
const newCodes = [
	"INVALID_CREDENTIALS",
	"EMAIL_NOT_VERIFIED",
	"USER_ALREADY_EXISTS",
	"INVALID_RESET_TOKEN",
	"EXPIRED_RESET_TOKEN",
	"WEAK_PASSWORD",
	"TOKEN_INVALID",
	"RATE_LIMITED",
	"EMAIL_TAKEN",
] as const;
for (const code of newCodes) {
	assert(ExceptionCode[code] === code, `FOUND-02 — ExceptionCode.${code} declarado en runtime`);
}

// 6. Phase 2 (plan 02-03) — DB_URI_REQUIRED emite en runtime.
assert(ExceptionCode.DB_URI_REQUIRED === "DB_URI_REQUIRED", "Phase 2 (D-25) — ExceptionCode.DB_URI_REQUIRED declarado en runtime");

// 7. Phase 2 (plan 02-07) — serialize stringifica ObjectId via duck-type.
const fakeObjectId = { toHexString: () => "abc123", toString: () => "abc123" };
const serializedObjectId = serialize({ id: fakeObjectId, name: "test" });
assert(
	(serializedObjectId as { id: unknown }).id === "abc123",
	"Phase 2 (DB-03) — serialize() detecta ObjectId via toHexString() y devuelve el string",
);

// 8. Phase 2 (plan 02-07) — serialize tolera ciclos sin stack overflow (WeakSet cycle-guard).
const cyclic: { name: string; self?: unknown } = { name: "cycle" };
cyclic.self = cyclic;
let cycleHandled = false;
try {
	serialize(cyclic);
	cycleHandled = true;
} catch {
	cycleHandled = false;
}
assert(cycleHandled, "Phase 2 (DB-03) — serialize() tolera referencias cíclicas (WeakSet)");

// 9. Phase 2 (plan 02-07) — safe() enmascara errores sensibles (status >= 500 + prefijo DB_).
const maskedDb = await safe(async (): Promise<never> => {
	throw new Exception("DB_URI_REQUIRED", 500, { message: "db.uri.required" });
})();
assert(maskedDb[0] !== null, "Phase 2 (D-42) — safe() devolvió error envelope cuando se lanzó DB_URI_REQUIRED");
assert(maskedDb[0]?.code === "INTERNAL_SERVER_ERROR", "Phase 2 (D-42) — safe() enmascara DB_URI_REQUIRED → INTERNAL_SERVER_ERROR");
assert(maskedDb[0]?.status === 500, "Phase 2 (D-42) — masked error status === 500");
assert(
	typeof maskedDb[0]?.details === "object" && (maskedDb[0]?.details as { message?: string })?.message === "errors.internal",
	"Phase 2 (D-42) — masked error details.message === \"errors.internal\" (Phase 3 traducirá)",
);
assert(maskedDb[1] === null, "Phase 2 (D-42) — masked envelope's data slot is null");

// 10. Phase 2 (plan 02-07) — safe() deja pasar 4xx no-sensibles transparentes (INVALID_CREDENTIALS).
const passInvalidCreds = await safe(async (): Promise<never> => {
	throw new Exception("INVALID_CREDENTIALS", 401, { message: "auth.invalid_credentials" });
})();
assert(passInvalidCreds[0]?.code === "INVALID_CREDENTIALS", "Phase 2 (D-42) — safe() deja pasar INVALID_CREDENTIALS sin enmascarar");
assert(passInvalidCreds[0]?.status === 401, "Phase 2 (D-42) — INVALID_CREDENTIALS status preservado === 401");

// 11. Phase 2 (plan 02-07) — safe() deja pasar USER_NOT_FOUND (404, no-sensitive prefix).
const passUserNotFound = await safe(async (): Promise<never> => {
	throw new Exception("USER_NOT_FOUND", 404, { message: "user.not_found" });
})();
assert(passUserNotFound[0]?.code === "USER_NOT_FOUND", "Phase 2 (D-42) — safe() deja pasar USER_NOT_FOUND sin enmascarar");
assert(passUserNotFound[0]?.status === 404, "Phase 2 (D-42) — USER_NOT_FOUND status preservado === 404");

// 12. Phase 2 post-review (CR-02) — serialize cycle-guard libera refs en unwind,
// shared references (caso típico de populate) se preservan correctamente.
const sharedRef = { name: "shared" };
const sharedSerialized = serialize({ author: sharedRef, lastEditor: sharedRef });
assert(
	(sharedSerialized as { author: { name: string } | null; lastEditor: { name: string } | null }).author?.name === "shared",
	"Phase 2 post-review (CR-02) — serialize preserva shared ref en primer sibling",
);
assert(
	(sharedSerialized as { author: { name: string } | null; lastEditor: { name: string } | null }).lastEditor?.name === "shared",
	"Phase 2 post-review (CR-02) — serialize preserva shared ref en segundo sibling (no false positive cycle)",
);

// 13. Phase 2 post-review (CR-01) — Mongoose-like Document.toJSON() invoke strippea password.
// Simula el contrato del Document devuelto por Model.create + el schema toJSON transform.
// Mongoose Documents NO son plain objects (tienen Document.prototype), así que el branch
// `!isPlainObject && toString` los procesa via toString() → leakea TODOS los campos.
// El template requiere `.toJSON()` explícito en signUp (commit 611251e) para producir POJO seguro.
class FakeMongooseDocument {
	_id = "abc123";
	password = "plaintext-secret";
	name = "test";
	email = "test@example.com";
	toJSON() {
		return { uid: "u1", id: 1, name: "test", email: "test@example.com" };
	}
	toString() {
		return `{ _id: 'abc123', password: 'plaintext-secret', name: 'test' }`;
	}
}
const fakeDoc = new FakeMongooseDocument();
const safeView = serialize(fakeDoc.toJSON());
assert(
	!("password" in (safeView as object)),
	"Phase 2 post-review (CR-01) — Document.toJSON() applied antes de serialize() omite password",
);
// Documenta la unsafe path: si alguien serializa el Document raw, serialize cae al branch
// `!isPlainObject && toString` y devuelve el toString() que leakea. El contrato del template:
// SIEMPRE invocar .toJSON() en Mongoose Documents antes de devolverlos.
const unsafeView = serialize(fakeDoc) as unknown as string;
assert(
	typeof unsafeView === "string" && unsafeView.includes("password"),
	"Phase 2 post-review (CR-01) — serialize(Document raw) leakea via toString (contract: usar .toJSON())",
);

logger.info("All foundations checks passed.");
process.exit(0);
