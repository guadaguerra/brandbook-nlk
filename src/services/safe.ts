import { unstable_rethrow } from "next/navigation";
import { Exception, ExceptionPrimitive } from "./exception";
import { serialize, Serialized } from "./serialize";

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
 * @example
 * const getUsers = safe(async () => {
 *   const users = await db.users.many();
 *   return users;
 * });
 *
 * const [error, users] = await getUsers();
 * if (error) handleError(error);
 */
export function safe<T extends SafeFn<T>>(fn: T) {
	return async (...args: Parameters<T>): Promise<SafeResult<AwaitedResult<ReturnType<T>>>> => {
		try {
			const result = await fn(...args);

			return [null, serialize(result as object) as Serialized<AwaitedResult<ReturnType<T>>>];
		} catch (error) {
			// Re-throw Next.js navigation y dynamic-render signals.
			// `unstable_rethrow` throws si el error es un signal de Next; si no, devuelve void.
			unstable_rethrow(error);

			const exception = Exception.from(error);
			return [exception.toJSON(), null as unknown as Serialized<AwaitedResult<ReturnType<T>>>];
		}
	};
}
