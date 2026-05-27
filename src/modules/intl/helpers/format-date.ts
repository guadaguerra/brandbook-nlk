import type { SupportedLocale } from "../types/locale";

// Module-scope para evitar re-alloc por call (WR-07).
const RELATIVE_UNITS: ReadonlyArray<readonly [number, Intl.RelativeTimeFormatUnitSingular]> = [
	[60, "second"],
	[3600, "minute"],
	[86400, "hour"],
	[604800, "day"],
	[2592000, "week"],
	[31536000, "month"],
	[Number.POSITIVE_INFINITY, "year"],
] as const;
const RELATIVE_DIVISORS: Record<Intl.RelativeTimeFormatUnitSingular, number> = {
	second: 1,
	minute: 60,
	hour: 3600,
	day: 86400,
	week: 604800,
	month: 2592000,
	quarter: 7776000,
	year: 31536000,
};

/** Resuelve `value` (Date | string) a un `Date` válido. Devuelve null si el input es Invalid. */
function toValidDate(value: Date | string): Date | null {
	const date = typeof value === "string" ? new Date(value) : value;
	return Number.isNaN(date.getTime()) ? null : date;
}

/** Formatea solo la fecha (sin hora). Default style: medium. Invalid Date → "". */
export function formatDate(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
	const date = toValidDate(value);
	if (!date) return "";
	return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
}

/** Formatea solo la hora. Default style: short. Invalid Date → "". */
export function formatTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
	const date = toValidDate(value);
	if (!date) return "";
	return new Intl.DateTimeFormat(locale, { timeStyle: "short", ...options }).format(date);
}

/** Formatea fecha + hora juntas. Default: medium + short. Invalid Date → "". */
export function formatDateTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
	const date = toValidDate(value);
	if (!date) return "";
	return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", ...options }).format(date);
}

/**
 * Formatea tiempo relativo a partir de una Date / ISO string.
 * Calcula el diff vs ahora y elige unit automáticamente:
 *   - 3 días en pasado: "hace 3 días" / "3 days ago"
 *   - 5 minutos en futuro: "en 5 minutos" / "in 5 minutes"
 *
 * Invalid Date input → devuelve "" (CR-01 fix: el original crasheaba con TypeError porque
 * `NaN < threshold` siempre es false y `UNITS.find(...)!` retornaba undefined.)
 *
 * Nota: el wrapper puro `(value: number, unit) => ...` se dropeó — no había caso real
 * donde el caller quiere elegir manualmente la unit. Si en el futuro hace falta,
 * exponer `formatRelativeTimeRaw` como helper específico.
 */
export function formatRelativeTime(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
	const target = toValidDate(date);
	if (!target) return "";

	const diffMs = target.getTime() - Date.now();
	const absSec = Math.abs(diffMs) / 1000;
	const match = RELATIVE_UNITS.find(([threshold]) => absSec < threshold);
	// match siempre debería resolver porque last threshold es +Infinity; defensive fallback a "year".
	const unit: Intl.RelativeTimeFormatUnitSingular = match ? match[1] : "year";
	const value = Math.round(diffMs / 1000 / RELATIVE_DIVISORS[unit]);
	return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
}
