import { Exception, ExceptionPrimitive } from "./exception";
import { serialize, Serialized } from "./serialize";

type SafeFn<T extends (...args: any) => any> = (...args: Parameters<T>) => ReturnType<T>;

type Awaited<T> = T extends Promise<infer U> ? U : T;

export type SafeResult<T> = [ExceptionPrimitive | null, Serialized<T>];

/**
 * Detecta si un error es un redirect o notFound de Next.js.
 * Estos errores deben propagarse sin capturar.
 */
function isNextNavigationError(error: unknown): boolean {
	if (error instanceof Error) {
		const digest = (error as any).digest as string | undefined;
		if (typeof digest === "string") {
			return digest.startsWith("NEXT_REDIRECT") || digest.startsWith("NEXT_NOT_FOUND");
		}
	}
	return false;
}

/**
 * Wrapper para ejecutar funciones de forma segura.
 * Captura errores y los convierte en Exception, serializa la respuesta.
 * Útil para Server Actions y Queries.
 *
 * Nota: Los redirects y notFound de Next.js se propagan automáticamente.
 *
 * @example
 * const getUsers = safe(async () => {
 *   const users = await db.users.many()
 *   return users
 * })
 *
 * const [error, users] = await getUsers()
 * if (error) handleError(error)
 */
export function safe<T extends SafeFn<T>>(fn: T) {
	return async (...args: Parameters<T>): Promise<SafeResult<Awaited<ReturnType<T>>>> => {
		try {
			const result = await fn(...args);

			return [null, serialize(result as object) as Serialized<Awaited<ReturnType<T>>>];
		} catch (error) {
			// Re-throw Next.js navigation errors (redirect, notFound)
			if (isNextNavigationError(error)) throw error;

			const exception = Exception.from(error);
			return [exception.toJSON(), null as unknown as Serialized<Awaited<ReturnType<T>>>];
		}
	};
}
