"use server";
import { cookies } from "next/headers";
import { THEME_STORAGE } from "@/constants";
import { Logger } from "@/services/logger";
import { safe } from "@/services/safe";
import { DEFAULT_THEME, THEME_MODES, type ThemeMode } from "../constants/themes";

const logger = new Logger("theme/queries");

/**
 * Lee `user.preferences.theme` desde la session si existe. Phase 4 mock siempre devuelve null;
 * Phase 8 (auth real) lo populará leyendo la cookie de sesión + hydratando User desde db (D-26).
 */
export const getUserTheme = safe(async (): Promise<ThemeMode | null> => {
	// TODO Phase 8: const [err, auth] = await authorization(); if (auth?.user.preferences?.theme) return auth.user.preferences.theme;
	return null;
});

/**
 * Lee el theme del cookie THEME_STORAGE. Si el valor no está en THEME_MODES, loguea warn
 * y devuelve null (D-27: el caller cae a DEFAULT_THEME en getTheme). A diferencia del intl
 * module, NO hay fallback a Accept-Language — el browser no expone preferencia de tema vía
 * header, y la detección "system" se hace client-side via prefers-color-scheme (D-28).
 * Tampoco auto-borramos la cookie (queries no mutan estado).
 */
export const getRequestTheme = safe(async (): Promise<ThemeMode | null> => {
	const cookieStore = await cookies();
	const raw = cookieStore.get(THEME_STORAGE)?.value;
	if (!raw) return null;

	// Normalizamos a lowercase: THEME_MODES son todos lowercase. Cookies editadas manualmente
	// (`Dark`, `DARK`) matchean al modo correcto en lugar de caer al warn branch.
	const value = raw.toLowerCase();
	if ((THEME_MODES as readonly string[]).includes(value)) {
		return value as ThemeMode;
	}

	logger.warn("unsupported theme value in cookie, ignoring", { value });
	return null;
});

/**
 * Orquesta la resolución del tema per request (D-28):
 *   getUserTheme() → cookie → DEFAULT_THEME ("system").
 * Siempre devuelve un ThemeMode, nunca null — el layout en Plan 07 confía en este valor
 * para renderizar `<html data-theme={...}>`. Puede devolver `"system"` (D-29); en ese caso
 * el layout omite el atributo y el inline script client-side resuelve via prefers-color-scheme.
 *
 * NO está wrapped en safe() (D-28, mirror de getLocale): los helpers internos ya manejan
 * errores y caen limpios a DEFAULT_THEME — no hay surface de error que la tupla pueda exponer.
 */
export async function getTheme(): Promise<ThemeMode> {
	const [userErr, userTheme] = await getUserTheme();
	if (!userErr && userTheme) return userTheme;

	const [reqErr, reqTheme] = await getRequestTheme();
	if (!reqErr && reqTheme) return reqTheme;

	return DEFAULT_THEME;
}
