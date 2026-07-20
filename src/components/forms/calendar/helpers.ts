import type { SupportedLocale } from "@/modules/intl";

/**
 * ISO `firstDay` (1=lunes..7=domingo, via `Intl.Locale.weekInfo`) -> `Date.getDay()`-compatible
 * (0=domingo, 1=lunes). Fallback a lunes si `weekInfo` no esta disponible en el runtime (13-01
 * augmentation en `src/types/global.d.ts`; solo 0/1 hacen falta -- ningun `SUPPORTED_LOCALES`
 * arranca en sabado).
 */
export function resolveWeekStart(locale: SupportedLocale): 0 | 1 {
	try {
		const firstDay = new Intl.Locale(locale).weekInfo.firstDay;
		return firstDay === 7 ? 0 : 1;
	} catch {
		return 1;
	}
}

/** Etiqueta "Mes Ano" localizada para el header del calendario (ej: "julio de 2026", "July 2026"). */
export function getMonthYearLabel(date: Date, locale: SupportedLocale): string {
	return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
}

/**
 * 12 opciones de mes (`0`-`11`, `Date.getMonth()`-compatible) con label localizado ("long") para el
 * `<select>` de navegación granular del header del calendario (13-15, G-08). Fecha de referencia
 * fija por opción (día 1 de cada mes de un año arbitrario) -- solo el mes importa para el label.
 */
export function getMonthOptions(locale: SupportedLocale): { value: number; label: string }[] {
	const formatter = new Intl.DateTimeFormat(locale, { month: "long" });
	return Array.from({ length: 12 }, (_, month) => ({ value: month, label: formatter.format(new Date(2000, month, 1)) }));
}

/**
 * 7 etiquetas de dia-de-semana en formato "narrow" (1 caracter), en orden de display -- arrancan
 * en `weekStartsOn`. Derivadas de 7 fechas de referencia consecutivas arrancando en un domingo
 * conocido (2023-01-01), luego rotadas.
 */
export function getWeekdayLabels(locale: SupportedLocale, weekStartsOn: 0 | 1): string[] {
	const formatter = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
	const sundayFirst: string[] = [];
	for (let i = 0; i < 7; i++) {
		sundayFirst.push(formatter.format(new Date(2023, 0, 1 + i)));
	}
	return weekStartsOn === 1 ? [...sundayFirst.slice(1), sundayFirst[0]] : sundayFirst;
}
