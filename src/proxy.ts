import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { CORRELATION_HEADER, CORRELATION_ID_LENGTH, SESSION_STORAGE, SESSION_EXPIRES_IN } from "@/constants";
import { NODE_ENV } from "@/constants/environments";
import { signSessionToken, verifySessionToken } from "@/modules/session/server/jwt";

/**
 * Proxy de Next.js 16 — activo desde Phase 5 (observability / ADPT-07) y
 * extendido en Phase 1 (D-04/D-10) con la renovación sliding de sesión.
 *
 * Por cada request:
 *   1. Lee `x-request-id` inbound. Si matchea `/^[\w-]{1,128}$/` (sanity)
 *      lo reusa; sino genera `nanoid(12)` URL-safe.
 *   2. Lo escribe a los request headers via `NextResponse.next({ request:
 *      { headers: requestHeaders } })`. Next 16 encodea esto como
 *      `x-middleware-override-headers` internally; downstream server
 *      actions / route handlers / RSC lo leen con `await headers()`.
 *   3. Lo escribe al response header `x-request-id: <id>` — habilita que
 *      LBs / CDNs / dev tools logueen el MISMO id que la app.
 *   4. (Phase 1, D-04/D-10) Si la cookie `SESSION_STORAGE` trae un token
 *      válido (firma + exp verificados vía `jose`, único crypto permitido
 *      acá — ver regla de imports pesados abajo), lo reemite
 *      con `exp = ahora + SESSION_EXPIRES_IN` y reescribe la cookie —
 *      sliding expiration. Esta es la ÚNICA capa que puede reescribir la
 *      cookie de sesión incondicionalmente: Next 16 prohíbe `cookies().set()`
 *      durante el render de Server Components, donde corren
 *      `authorization()`/`getSession()` (que quedan estrictamente
 *      read-only, Plan 01-02). Token ausente/inválido/expirado → la
 *      cookie se deja intacta (sin force-clear); `authorization()` la
 *      rechaza al leerla.
 *
 * NO usa `correlation.run` acá — RESEARCH §Pattern 3 + §Pitfall 1.
 * El ALS scope NO propaga proxy → server actions en Next 16 (issues
 * vercel/next.js#67305, #69298, + proxy.md línea 19: "Proxy is meant
 * to be invoked separately of your render code"). El scope se
 * re-establece en `src/services/safe.ts` leyendo el header inyectado.
 *
 * Runtime: Node.js por default. NO exportar `runtime` — Next 16 lanza
 * error (ref: node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md:215-225).
 *
 * Sin `matcher` — corre para TODAS las requests (Phase 1 D-13 carry-forward).
 *
 * Restricciones de imports: NUNCA librerías nativas pesadas (argon2,
 * bcrypt, sharp). Corre en cada request → la latencia se paga inmediato.
 * Auth real (verify password) vive en server actions, no acá. La
 * verificación/firma de la sesión acá usa EXCLUSIVAMENTE `jose` (vía
 * `session/server/jwt.ts`, pure helper sin dependencias de Next's
 * server-component cookie API).
 */

const INBOUND_REGEX = /^[\w-]{1,128}$/;

export async function proxy(request: NextRequest) {
	const inbound = request.headers.get(CORRELATION_HEADER);
	const id = inbound && INBOUND_REGEX.test(inbound) ? inbound : nanoid(CORRELATION_ID_LENGTH);

	// Clone request headers and overwrite x-request-id so downstream
	// server actions / route handlers / RSC see the SAME id via
	// `await headers()` (next/headers). Verified upstream pattern at
	// proxy.md:387-395 (Setting Headers).
	const requestHeaders = new Headers(request.headers);
	requestHeaders.set(CORRELATION_HEADER, id);

	const response = NextResponse.next({ request: { headers: requestHeaders } });
	response.headers.set(CORRELATION_HEADER, id);

	// Sliding-expiration session renewal (Phase 1, D-04/D-10). Uses
	// request.cookies (read) / response.cookies (write) — NOT the
	// server-component cookies() API, which is unavailable inside proxy (Pitfall 6).
	const sessionToken = request.cookies.get(SESSION_STORAGE)?.value;
	if (sessionToken) {
		const payload = await verifySessionToken(sessionToken);
		if (payload) {
			const renewed = await signSessionToken(payload.userId);
			response.cookies.set(SESSION_STORAGE, renewed, {
				maxAge: SESSION_EXPIRES_IN / 1000,
				httpOnly: true,
				secure: NODE_ENV === "production",
				sameSite: "lax",
				path: "/",
			});
		}
		// invalid/expired/malformed: dejar la cookie intacta — authorization() la rechaza al leerla, nunca force-clear acá.
	}

	return response;
}
