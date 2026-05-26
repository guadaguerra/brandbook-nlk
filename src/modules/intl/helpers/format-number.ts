import type { SupportedLocale } from "../types/locale";

/** Formatea un número con separadores de miles del locale activo. */
export function formatNumber(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
	return new Intl.NumberFormat(locale, options).format(value);
}

/** Formatea un valor monetario en la moneda y locale especificados. */
export function formatCurrency(value: number, currency: string, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
	return new Intl.NumberFormat(locale, { style: "currency", currency, ...options }).format(value);
}

/** Formatea un valor como porcentaje. `value` se espera en 0..1 (0.125 → 12.5%). */
export function formatPercent(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
	return new Intl.NumberFormat(locale, { style: "percent", ...options }).format(value);
}

/** Alias semántico: formato con separadores de miles del locale. */
export function formatThousand(value: number, locale: SupportedLocale): string {
	return new Intl.NumberFormat(locale, { useGrouping: true }).format(value);
}
