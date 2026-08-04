// Pure Date math -- no DOM, no React, no external date library (D-02). Local-time `Date`
// constructors ONLY: never UTC-based or ISO-string parsing, which would shift a day backward in
// negative-UTC-offset timezones (13-RESEARCH.md Pattern 3).

/**
 * Construye una matriz 6x7 (semanas x dias) de `Date` locales para el mes `(year, month)`,
 * arrancando en `weekStartsOn` (0=domingo, 1=lunes). Incluye dias de los meses vecinos para
 * completar la grilla.
 */
export function buildMonthMatrix(year: number, month: number, weekStartsOn: 0 | 1): Date[][] {
	const firstOfMonth = new Date(year, month, 1);
	const startOffset = (firstOfMonth.getDay() - weekStartsOn + 7) % 7;
	const gridStart = new Date(year, month, 1 - startOffset);

	const weeks: Date[][] = [];
	for (let w = 0; w < 6; w++) {
		const week: Date[] = [];
		for (let d = 0; d < 7; d++) {
			const cellIndex = w * 7 + d;
			week.push(new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + cellIndex));
		}
		weeks.push(week);
	}
	return weeks;
}

/** Compara componentes ano/mes/dia locales -- nunca `getTime()` (evita falsos negativos por hora/TZ). Nullable-safe. */
export function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
	if (!a || !b) return false;
	return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/**
 * `true` si `date` cae dentro de `[from, to]` (ambos extremos inclusive). `false` si algun bound
 * es `null`, o si `from > to` (rango invertido se trata como vacio, no como error).
 */
export function isDateInRange(date: Date, from: Date | null, to: Date | null): boolean {
	if (!from || !to) return false;
	const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
	const f = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime();
	const t = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime();
	if (f > t) return false;
	return d >= f && d <= t;
}

/**
 * `true` si `date` cae fuera de `[minDate, maxDate]` (bounds opcionales, extremos inclusive),
 * comparando SOLO componentes año/mes/día locales -- normaliza ambos extremos a medianoche (mismo
 * truco que `isDateInRange`) para que `minDate = new Date()` (con hora) no deshabilite el día de hoy.
 */
export function isDayOutOfRange(date: Date, minDate?: Date, maxDate?: Date): boolean {
	const d = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
	if (minDate && d < new Date(minDate.getFullYear(), minDate.getMonth(), minDate.getDate()).getTime()) return true;
	if (maxDate && d > new Date(maxDate.getFullYear(), maxDate.getMonth(), maxDate.getDate()).getTime()) return true;
	return false;
}

/**
 * Suma `n` meses a `date`, devolviendo un `Date` local nuevo. El dia-del-mes se clampea al ultimo
 * dia valido del mes destino (ej: 31 ene + 1 mes -> 28/29 feb, nunca "rueda" a marzo).
 */
export function addMonths(date: Date, n: number): Date {
	const year = date.getFullYear();
	const month = date.getMonth() + n;
	const lastDayOfTargetMonth = new Date(year, month + 1, 0).getDate();
	const day = Math.min(date.getDate(), lastDayOfTargetMonth);
	return new Date(year, month, day, date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds());
}
