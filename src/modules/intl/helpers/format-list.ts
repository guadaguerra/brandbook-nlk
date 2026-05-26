import type { SupportedLocale } from "../types/locale";

/** Une items en una lista locale-aware ("A, B y C" / "A, B, and C"). */
export function formatList(items: string[], locale: SupportedLocale, options?: Intl.ListFormatOptions): string {
	return new Intl.ListFormat(locale, options).format(items);
}
