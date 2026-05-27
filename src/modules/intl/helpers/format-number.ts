import type { SupportedLocale } from "../types/locale";

/** Formatea un número con separadores de miles del locale activo (1234567 → "1,234,567" / "1.234.567"). */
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

/**
 * Formatea un número en notación compacta (1234567 → "1.2M" / "1,2 M").
 * Útil para dashboards / contadores donde el espacio es limitado.
 *
 * Diferente de `formatNumber`: éste agrupa miles (1,234,567); compact abrevia (1.2M).
 */
export function formatCompact(value: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
	return new Intl.NumberFormat(locale, { notation: "compact", ...options }).format(value);
}

/**
 * Formatea un valor con una unidad CLDR (kilometer, celsius, kilogram, etc.) locale-aware.
 *
 * Ejemplos:
 *   - formatUnit(15, "kilometer", "en") → "15 km"
 *   - formatUnit(38.5, "celsius", "es") → "38,5 °C"
 *   - formatUnit(2, "hour", "en", { unitDisplay: "long" }) → "2 hours"
 *
 * El catálogo de units válidos lo define CLDR — TypeScript no lo expone como literal union.
 * Lista completa: https://tc39.es/ecma402/#table-sanctioned-single-unit-identifiers
 */
export function formatUnit(value: number, unit: string, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
	return new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short", ...options }).format(value);
}

/**
 * Formatea bytes con auto-selección de unit (B / KB / MB / GB / TB / PB).
 *
 * Usa CLDR SI (1000-based): 1 KB = 1000 bytes. Para binary (KiB / 1024-based)
 * habría que rolar suffixes propios — diferido a v2 si aparece la necesidad.
 *
 * Ejemplos:
 *   - formatByte(1024, "en") → "1 kB"
 *   - formatByte(2_500_000, "en") → "2.5 MB"
 *   - formatByte(500, "es") → "500 B"
 */
const BYTE_UNITS = ["byte", "kilobyte", "megabyte", "gigabyte", "terabyte", "petabyte"] as const;
export function formatByte(bytes: number, locale: SupportedLocale, options?: Intl.NumberFormatOptions): string {
	const abs = Math.abs(bytes);
	const index = abs === 0 ? 0 : Math.min(Math.floor(Math.log10(abs) / 3), BYTE_UNITS.length - 1);
	const scaled = bytes / 10 ** (index * 3);
	return new Intl.NumberFormat(locale, {
		style: "unit",
		unit: BYTE_UNITS[index],
		unitDisplay: "short",
		maximumFractionDigits: index === 0 ? 0 : 1,
		...options,
	}).format(scaled);
}
