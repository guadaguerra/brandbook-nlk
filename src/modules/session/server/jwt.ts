import { SignJWT, jwtVerify, errors } from "jose";
import { SESSION_EXPIRES_IN } from "@/constants";
import { SESSION_SECRET } from "@/constants/environments";
import { Exception } from "@/services/exception";
import { AuthPayload } from "../types/auth";

/**
 * Fail-loud en punto de uso — mismo patrón que `DB_URI_REQUIRED` en `database/connect.ts`.
 * `environments.ts` se mantiene como bare read-through; el throw vive acá, no ahí.
 */
function getSecretKey(): Uint8Array {
	if (!SESSION_SECRET) throw new Exception("SESSION_SECRET_REQUIRED", 500, { message: "auth.session_secret_required" });
	return new TextEncoder().encode(SESSION_SECRET);
}

/**
 * Pura, sin `"use server"` ni imports de Next's `cookies()` API — importable desde
 * `session/server/actions.ts` (que usa esa API) Y desde `src/proxy.ts` (que usa
 * `request.cookies`/`response.cookies` para la renovación sliding, D-10), sin duplicar
 * lógica de firma entre ambos call sites.
 */
export async function signSessionToken(userId: string): Promise<string> {
	return new SignJWT({ type: "auth" satisfies AuthPayload["type"] })
		.setProtectedHeader({ alg: "HS256" })
		.setSubject(userId)
		.setIssuedAt()
		.setExpirationTime(Math.floor((Date.now() + SESSION_EXPIRES_IN) / 1000))
		.sign(getSecretKey());
}

/** Nunca throwea en token inválido/expirado — una sesión inválida es "no autenticado", no un error de sistema. */
export async function verifySessionToken(token: string): Promise<AuthPayload | null> {
	try {
		const { payload } = await jwtVerify(token, getSecretKey(), { algorithms: ["HS256"] });
		if (payload.type !== "auth" || typeof payload.sub !== "string") return null;
		return { type: "auth", userId: payload.sub };
	} catch (error) {
		// Cualquier JOSEError (firma inválida, exp vencido, shape compact JWS roto — ej. un
		// string "garbage" sin 3 segmentos dispara JWSInvalid, no listado en el research original
		// pero mismo significado semántico: "no autenticado") se trata como token inválido.
		if (error instanceof errors.JOSEError) return null;
		throw error; // genuinamente inesperado — el caller (dentro de safe()) lo maneja
	}
}
