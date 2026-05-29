"use server";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { matchAcceptLanguage } from "../helpers/accept-language";

const logger = new Logger("intl/queries");

/**
 * Lee `user.preferences.locale` desde la session si existe. Phase 3 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db.
 */
export const getUserLocale = safe(async (): Promise<SupportedLocale | null> => {
	// TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.preferences?.locale) return auth.user.preferences.locale;
	return null;
});

/**
 * Lee el locale del cookie LOCALE_COOKIE. Si el valor no está en SUPPORTED_LOCALES,
 * cae al matcher de Accept-Language (CONTEXT D-08: cookies con valor unsupported se ignoran,
 * NO se auto-borran — cookies().delete está prohibido en queries).
 */
export const getRequestLocale = safe(async (): Promise<SupportedLocale | null> => {
	const cookieStore = await cookies();
	const rawValue = cookieStore.get(LOCALE_COOKIE)?.value;
	// WR-05 fix: normalizamos a lowercase. SUPPORTED_LOCALES son todos lowercase.
	// `EN` o `Es` cookies manualmente editadas matchean al locale correcto en lugar de fallthrough.
	const cookieValue = rawValue?.toLowerCase();
	if (cookieValue) {
		if ((SUPPORTED_LOCALES as readonly string[]).includes(cookieValue)) {
			return cookieValue as SupportedLocale;
		}
		// D-08: cookie con valor unsupported se ignora (no se auto-borra). Loguea a nivel
		// warn para diagnóstico — útil si se elimina un locale del set y quedan cookies viejas.
		logger.warn("unsupported locale in cookie, falling back to Accept-Language", { cookieValue });
	}

	const headerStore = await headers();
	const acceptLanguage = headerStore.get("accept-language");
	return matchAcceptLanguage(acceptLanguage, SUPPORTED_LOCALES);
});

/**
 * Orquesta la resolución del locale per request (CONTEXT D-03):
 *   getUserLocale() → cookie → Accept-Language → DEFAULT_LOCALE.
 * NOTA: este helper se llama desde src/i18n/request.ts (getRequestConfig);
 * siempre devuelve un SupportedLocale, nunca null. NO está wrapped en safe()
 * (RESEARCH A7): no tiene try/catch surface — los helpers wrapped ya manejan errores
 * y, si fallan, cae limpio a DEFAULT_LOCALE.
 */
export async function getLocale(): Promise<SupportedLocale> {
	const [userErr, userLocale] = await getUserLocale();
	if (!userErr && userLocale) return userLocale;

	const [reqErr, reqLocale] = await getRequestLocale();
	if (!reqErr && reqLocale) return reqLocale;

	return DEFAULT_LOCALE;
}
