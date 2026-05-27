/**
 * Entry point que next-intl invoca por request. Lee el locale resuelto
 * (chain getUserLocale -> cookie -> Accept-Language -> DEFAULT_LOCALE,
 * orquestado en ./server/queries.ts) y carga el catalog correspondiente
 * desde ./locales/<locale>.json.
 *
 * Defensa: si locales/<locale>.json falta (locale en SUPPORTED_LOCALES pero
 * catalog no shipped), degradamos a DEFAULT_LOCALE en lugar de crashear.
 *
 * NOTE (CONTEXT D-50): cookie-mode obliga a dynamic rendering por route.
 * `force-static` no es compatible con esta config — documentado en AGENTS.md.
 *
 * Path: este archivo vive bajo el módulo (`src/modules/intl/request.ts`) en lugar
 * de la default convention `src/i18n/request.ts` de next-intl. Razón: consolida
 * TODO lo i18n bajo un único umbrella (audit-by-inspection del template).
 * next-intl acepta path arbitrario vía `createNextIntlPlugin(path)`.
 */
import { getRequestConfig } from "next-intl/server";
import { getLocale } from "./server/queries";
import { DEFAULT_LOCALE } from "./constants/locales";

export default getRequestConfig(async () => {
	const locale = await getLocale();
	try {
		return {
			locale,
			messages: (await import(`./locales/${locale}.json`)).default,
		};
	} catch {
		return {
			locale: DEFAULT_LOCALE,
			messages: (await import(`./locales/${DEFAULT_LOCALE}.json`)).default,
		};
	}
});
