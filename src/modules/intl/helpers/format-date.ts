import type { SupportedLocale } from "../types/locale";

/** Formatea solo la fecha (sin hora). Default style: medium. */
export function formatDate(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
	const date = typeof value === "string" ? new Date(value) : value;
	return new Intl.DateTimeFormat(locale, { dateStyle: "medium", ...options }).format(date);
}

/** Formatea solo la hora. Default style: short. */
export function formatTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
	const date = typeof value === "string" ? new Date(value) : value;
	return new Intl.DateTimeFormat(locale, { timeStyle: "short", ...options }).format(date);
}

/** Formatea fecha + hora juntas. Default: medium + short. */
export function formatDateTime(value: Date | string, locale: SupportedLocale, options?: Intl.DateTimeFormatOptions): string {
	const date = typeof value === "string" ? new Date(value) : value;
	return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short", ...options }).format(date);
}

/** Formatea tiempo relativo. Wrapper puro — el caller calcula el diff. */
export function formatRelativeTime(value: number, unit: Intl.RelativeTimeFormatUnit, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
	return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
}

/** Calcula diff vs ahora y elige unit automáticamente. "hace 3 días" / "3 days ago". */
export function relativeFromNow(date: Date | string, locale: SupportedLocale, options?: Intl.RelativeTimeFormatOptions): string {
	const target = typeof date === "string" ? new Date(date) : date;
	const diffMs = target.getTime() - Date.now();
	const absSec = Math.abs(diffMs) / 1000;

	const UNITS: Array<[number, Intl.RelativeTimeFormatUnitSingular]> = [
		[60, "second"],
		[3600, "minute"],
		[86400, "hour"],
		[604800, "day"],
		[2592000, "week"],
		[31536000, "month"],
		[Number.POSITIVE_INFINITY, "year"],
	];
	const DIVISORS: Record<Intl.RelativeTimeFormatUnitSingular, number> = {
		second: 1,
		minute: 60,
		hour: 3600,
		day: 86400,
		week: 604800,
		month: 2592000,
		quarter: 7776000,
		year: 31536000,
	};
	const [, unit] = UNITS.find(([threshold]) => absSec < threshold)!;
	const value = Math.round(diffMs / 1000 / DIVISORS[unit]);
	return new Intl.RelativeTimeFormat(locale, options).format(value, unit);
}
