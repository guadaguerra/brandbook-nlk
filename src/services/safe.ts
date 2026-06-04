import { unstable_rethrow } from "next/navigation";
import { headers } from "next/headers";
import { CORRELATION_HEADER } from "@/constants";
import { Exception, ExceptionCode, ExceptionPrimitive } from "./exception";
import { correlation } from "./correlation";
import { Logger } from "./logger";
import { serialize, Serialized } from "./serialize";

const logger = new Logger("services/safe");

/**
 * Política de error masking (CONTEXT D-38..D-42).
 *
 * Defense-in-depth: errores que indican fault del server NUNCA deben leakear
 * su code/details al cliente. Tres heurísticas activan masking:
 *   1. `exception.status >= 500` — todo internal-server-error genérico.
 *   2. `exception.code` empieza con uno de los `SENSITIVE_PREFIXES` —
 *      familias de errores backend (DB, infra, vendors).
 *   3. `exception.code ∈ SENSITIVE_CODES` — override explícito para edge cases
 *      que no caen en (1) ni (2). Vacío en v1; se suma a futuro si aparecen.
 *
 * Si aplica masking: el `Logger` captura `{ code, status, details }` original
 * (audit trail) y el cliente recibe `Exception("INTERNAL_SERVER_ERROR", 500,
 * { message: "errors.internal" })`. La key `errors.internal` queda anotada
 * para que Phase 3 (i18n) la traduzca.
 */
const SENSITIVE_PREFIXES = ["DB_", "INFRA_", "STRIPE_", "S3_", "EMAIL_DRIVER_", "UPLOAD_DRIVER_"] as const;

const SENSITIVE_CODES = new Set<ExceptionCode>([
	// Edge cases que escapan a status/prefix. Vacío en v1; sumar a futuro si aparecen.
]);

function isSensitive(exception: Exception): boolean {
	if (exception.status >= 500) return true;
	if (SENSITIVE_CODES.has(exception.code as ExceptionCode)) return true;
	return SENSITIVE_PREFIXES.some((prefix) => String(exception.code).startsWith(prefix));
}

/**
 * Política de reporting (CONTEXT D-28).
 *
 * shouldReport() es INDEPENDIENTE de isSensitive():
 *   - todo lo sensible se reporta (sensitive ⊆ report)
 *   - además todo lo que termina en `_FAILED` (business-failure user-visible
 *     que el dueño igual quiere alertar a Sentry/Axiom: EMAIL_SEND_FAILED,
 *     UPLOAD_FAILED, futuro STRIPE_PAYMENT_FAILED, etc.)
 *
 * El dispatch va ANTES del masking — el handler recibe el code REAL
 * (EMAIL_SEND_FAILED, EMAIL_DRIVER_NOT_REGISTERED, etc.), no el masked
 * INTERNAL_SERVER_ERROR. Crítico para que un agrupamiento de errores en
 * Sentry/Axiom funcione por code.
 */
function shouldReport(exception: Exception): boolean {
	if (isSensitive(exception)) return true;
	return String(exception.code).endsWith("_FAILED");
}

type SafeFn<T extends (...args: never[]) => unknown> = (...args: Parameters<T>) => ReturnType<T>;

type AwaitedResult<T> = T extends Promise<infer U> ? U : T;

export type SafeResult<T> = [ExceptionPrimitive | null, Serialized<T>];

/**
 * Wrapper para ejecutar funciones de forma segura.
 * Captura errores y los convierte en Exception, serializa la respuesta.
 * Útil para Server Actions y Queries.
 *
 * Nota: los redirects (`redirect()`), `notFound()`, `forbidden()` y `unauthorized()` de Next.js
 * se propagan automáticamente — `unstable_rethrow` los re-lanza si detecta un signal de navegación
 * o de dynamic-render bailout, y devuelve `void` en cualquier otro caso.
 *
 * Override de D-09 (CONTEXT.md):
 *   D-09 originalmente propuso `isRedirectError` / `isNotFoundError` desde `next/dist/...` (path interno).
 *   El planner cambió a `unstable_rethrow` (API pública desde `next/navigation`) por dos razones:
 *     1. Es API pública (subpath documentado), no interna — menos riesgo de break en upgrades.
 *     2. Cubre además `forbidden()` / `unauthorized()` (Next 16 emite digest "NEXT_HTTP_ERROR_FALLBACK"
 *        para los tres helpers HTTP-fallback — `NEXT_NOT_FOUND` ya NO existe).
 *   Si Next refactorea `unstable_rethrow` en una minor (es estable pero el `unstable_` prefix avisa),
 *   vendoreamos un check tipado equivalente acá. El comentario sirve de marcador.
 *
 * Phase 5 — ALS bridge (RESEARCH §Pattern 3, supersedes CONTEXT D-33):
 *   proxy.ts inyecta `x-request-id` en los request headers. Acá lo leemos con `await headers()`
 *   y wrappeamos la work fn en `correlation.run()` para que Logger.emit() y Exception constructor
 *   vean el id automáticamente. El ALS bridge + el hook de reporting son auto-inyectados —
 *   el caller no toca nada.
 *
 * @example
 * const getUsers = safe(async () => {
 *   const users = await db.users.many();
 *   return users;
 * });
 *
 * const [error, users] = await getUsers();
 * if (error) handleError(error);
 *
 * Política de masking: errores con `status >= 500`, code prefijado con
 * `DB_`/`INFRA_`/`STRIPE_`/`S3_`/`EMAIL_DRIVER_`/`UPLOAD_DRIVER_`, o en
 * `SENSITIVE_CODES`, se enmascaran como `INTERNAL_SERVER_ERROR` ante el
 * cliente. El `Logger` captura el original (CONTEXT D-38..D-42).
 */
export function safe<T extends SafeFn<T>>(fn: T) {
	return async (...args: Parameters<T>): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
		// Phase 5 — ALS bridge (RESEARCH §Pattern 3, supersedes CONTEXT D-33).
		// proxy.ts inyecta `x-request-id` en los request headers via
		// NextResponse.next({ request: { headers } }). Acá lo leemos con
		// `await headers()` (FOUND-05) y wrappeamos la work fn en
		// correlation.run() para que Logger.emit() y Exception constructor
		// vean el id automáticamente. Outside Next request scope
		// (scripts, build), `headers()` tira — caemos a "no scope" gracefully.
		let correlationId: string | undefined;
		try {
			const requestHeaders = await headers();
			correlationId = requestHeaders.get(CORRELATION_HEADER) ?? undefined;
		} catch {
			correlationId = undefined;
		}

		const work = async (): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
			try {
				const result = await fn(...args);
				return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
			} catch (error) {
				// 1. Propaga signals de Next (redirect/notFound/forbidden/unauthorized/bailout).
				//    DEBE ir antes que cualquier otra lógica (Pitfall G — RESEARCH § Pattern 8).
				unstable_rethrow(error);

				// 2. Normaliza a Exception.
				const exception = Exception.from(error);

				// 3. Phase 5 (D-29) — REPORTING ANTES DE MASKING.
				//    El handler recibe el code REAL para que Sentry/Axiom agrupen
				//    correctamente (EMAIL_SEND_FAILED, EMAIL_DRIVER_NOT_REGISTERED, etc.).
				//    Si invirtiéramos el orden, los handlers verían siempre
				//    INTERNAL_SERVER_ERROR y perderíamos toda granularidad de alerting.
				if (shouldReport(exception)) {
					Exception.dispatchReport(exception.toJSON(), {
						correlationId: correlation.get(),
						source: "safe-catch",
						capturedAt: new Date(),
					});
				}

				// 4. Masking (D-38..D-42): si el error es sensible, el cliente recibe
				//    genérico `INTERNAL_SERVER_ERROR/500` y el Logger guarda el original.
				if (isSensitive(exception)) {
					logger.error("masked internal error", {
						code: exception.code,
						status: exception.status,
						details: exception.details,
					});
					return [
						new Exception("INTERNAL_SERVER_ERROR", 500, { message: "errors.internal" }).toJSON(),
						null as unknown as Serialized<AwaitedResult<ReturnType<T>>>,
					];
				}

				// 5. Errores de cliente (4xx no-sensible) pasan transparentes.
				return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
			}
		};

		return correlationId ? correlation.run(correlationId, work) : work();
	};
}
