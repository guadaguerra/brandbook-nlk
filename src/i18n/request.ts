/**
 * Entry point que next-intl invoca por request. Lee el locale resuelto
 * (chain getUserLocale -> cookie -> Accept-Language -> DEFAULT_LOCALE,
 * orquestado en src/modules/intl/server/queries.ts) y carga el catalog
 * correspondiente desde messages/<locale>.json.
 *
 * Defensa: si messages/<locale>.json falta (locale en SUPPORTED_LOCALES pero
 * catalog no shipped), degradamos a DEFAULT_LOCALE en lugar de crashear.
 *
 * NOTE (CONTEXT D-50): cookie-mode obliga a dynamic rendering por route.
 * `force-static` no es compatible con esta config — documentado en AGENTS.md.
 */
import { getRequestConfig } from "next-intl/server";
import { getLocale } from "@/modules/intl/server/queries";
import { DEFAULT_LOCALE } from "@/modules/intl/constants/locales";

export default getRequestConfig(async () => {
	const locale = await getLocale();
	try {
		return {
			locale,
			messages: (await import(`../../messages/${locale}.json`)).default,
		};
	} catch {
		return {
			locale: DEFAULT_LOCALE,
			messages: (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default,
		};
	}
});
