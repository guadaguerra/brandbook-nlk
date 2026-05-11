import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Proxy de Next.js 16 (rename del archivo deprecado de Next ≤15).
 *
 * Hoy es un pass-through. Las fases siguientes le agregan lógica:
 *   - Phase 3 (i18n): negociación de locale via cookie + `Accept-Language`.
 *   - Phase 5 (observability): wrapper de correlation-id con `AsyncLocalStorage`.
 *
 * Runtime: Node.js por default. NO exportar `runtime` — Next 16 lanza error si lo declarás
 * (ref: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225).
 *
 * Sin `matcher` por ahora — corre para TODAS las requests.
 *
 * Restricciones de imports: NUNCA importar librerías nativas pesadas (password-hashing,
 * image-processing, etc.) — el proxy se ejecuta en cada request y pagás la latencia
 * inmediatamente. Auth real (verify password) vive en server actions, no acá.
 */
export function proxy(_request: NextRequest) {
	return NextResponse.next();
}
