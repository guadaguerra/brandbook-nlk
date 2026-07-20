import { MaskedRange, type MaskedDateOptions } from "imask";
import type { SupportedLocale } from "@/modules/intl";

// VERDICT (G-08, resuelto 2026-07-19) -- Via B: el DatePicker/DateRangePicker CONSERVAN el `<input
// type="text">` + IMask + `Calendar` custom en `Popover` (arquitectura shipeada en 13-08/13-09), en vez de
// migrar a `<input type="date"|"datetime-local"|"time">` nativo. Regla de fallback del dueño (13-HUMAN-UAT.md,
// "DECISIÓN resuelta (G-08)"): si es imposible suprimir el picker nativo en TODOS los browsers requeridos, se
// conserva imask mimetizando el formato/comportamiento nativo. Tres constraints de plataforma, cada una
// independientemente suficiente para violar la barra "TODOS los browsers":
//   1. Desktop Chrome/Edge (Blink) abre su dropdown nativo con un click en CUALQUIER parte del texto del campo
//      `type="date"`/`"datetime-local"`/`"time"`, no solo en el ícono de calendario -- `::-webkit-calendar-
//      picker-indicator` solo estiliza el ícono (visibilidad/hit-target), no existe API CSS/JS soportada para
//      deshabilitar el open-on-click del resto del campo.
//   2. Mobile Safari (iOS) y mobile Chrome (Android) SIEMPRE lanzan el picker nativo del OS (wheel picker iOS /
//      dialog nativo Android) en cualquier tap sobre estos tipos de input -- convención de plataforma no
//      configurable, sin pseudo-elemento CSS ni API JS de supresión.
//   3. `HTMLInputElement.showPicker()` es un trigger opt-in (abre el picker programáticamente), no un mecanismo
//      de supresión -- no tiene API inversa/opuesta.
// (1) y (2) violan cada una por separado la barra "desktop Y mobile" del dueño -> Vía B. Cita completa +
// verdict record en .planning/phases/13-form-fields-styling-ui-de-forms/13-14-SUMMARY.md.
//
// 13-15 agrega dos variantes ("datetime"/"time", DatePickerProps.type) sobre la MISMA arquitectura --
// `deriveDateTimeMaskPattern`/`deriveTimeMaskPattern` abajo, mimetizando el orden de campos nativo (date) más
// un sufijo hora:minuto de 24hs (universal, sin AM/PM), en vez de un widget separado.

// `MaskedDateFactoryOptions` (imask's `{ mask: DateConstructor } & Omit<MaskedDateOptions, "mask">`)
// is internal, not re-exported from the package root -- reproduced here as an explicit return type
// so `IMask(el, deriveDateMaskPattern(locale))`'s generic `Opts extends FactoryArg` resolves to the
// correct union branch instead of TS picking an unrelated `FactoryInstanceOpts` member during
// inference (verified: an untyped return produced a spurious `mask: MaskedDate` mismatch error).
export type DateMaskPattern = Omit<MaskedDateOptions, "mask"> & { mask: DateConstructor };

type DateFieldType = "day" | "month" | "year";

/**
 * Deriva el orden de campos (día/mes/año) y el separador literal que `Intl.DateTimeFormat(locale)`
 * produce -- extraído como helper interno para que `deriveDateMaskPattern`/`deriveDateTimeMaskPattern`
 * compartan EXACTAMENTE la misma derivación (13-15 Task 1), sin triplicar la lógica de 13-08.
 */
function deriveDatePatternParts(locale: SupportedLocale): { order: DateFieldType[]; sep: string } {
	const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2000, 0, 2)); // 2 de enero de 2000 -- día/mes inequívocos
	const order = parts.filter((p) => ["day", "month", "year"].includes(p.type)).map((p) => p.type as DateFieldType);
	const sep = parts.find((p) => p.type === "literal")?.value ?? "/";
	return { order, sep };
}

const DATE_TOKEN_FOR: Record<DateFieldType, string> = { day: "d", month: "m", year: "Y" };

const DATE_BLOCKS = {
	d: { mask: MaskedRange, from: 1, to: 31, maxLength: 2 },
	m: { mask: MaskedRange, from: 1, to: 12, maxLength: 2 },
	Y: { mask: MaskedRange, from: 1900, to: 2999 },
};

// Bloques hora/minuto keyed `h`/`i` (NO `h`/`m`) -- si usáramos `m` para minutos colisionaría con el
// block `m` de MES ya en uso por la porción de fecha cuando `deriveDateTimeMaskPattern` combina ambos
// bloques en un único `pattern` (Rule 1 fix sobre la sugerencia literal del plan, que reusaba la letra
// `m` para minutos -- `i` es la convención de hora 24hs de `date()` de PHP, sin colisión posible con
// ninguna key de `DATE_BLOCKS`).
const TIME_BLOCKS = {
	h: { mask: MaskedRange, from: 0, to: 23, maxLength: 2 },
	i: { mask: MaskedRange, from: 0, to: 59, maxLength: 2 },
};

function formatDatePart(date: Date, order: DateFieldType[], sep: string): string {
	const padded: Record<DateFieldType, string> = { day: String(date.getDate()).padStart(2, "0"), month: String(date.getMonth() + 1).padStart(2, "0"), year: String(date.getFullYear()).padStart(4, "0") };
	return order.map((t) => padded[t]).join(sep);
}

function formatTimePart(date: Date): string {
	return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function parseDatePart(str: string, order: DateFieldType[], sep: string): { day: number; month: number; year: number } {
	const segments = str.split(sep);
	const get = (type: DateFieldType) => Number(segments[order.indexOf(type)]);
	return { day: get("day"), month: get("month"), year: get("year") };
}

function parseTimePart(str: string): { hour: number; minute: number } {
	const [hourStr, minuteStr] = str.split(":");
	return { hour: Number(hourStr) || 0, minute: Number(minuteStr) || 0 };
}

/**
 * Deriva el patrón/blocks/format/parse de `IMask` para un `Date` a partir del orden de campos
 * (día/mes/año) y el separador literal que `Intl.DateTimeFormat(locale)` produce -- verificado
 * contra `node_modules/imask/esm/{masked/date.d.ts,masked/range.d.ts,index.d.ts}` durante el
 * planning (13-RESEARCH.md Pattern 5). `MaskedRange` es un named export de la raíz del paquete
 * `imask`, NO `IMask.MaskedRange`.
 */
export function deriveDateMaskPattern(locale: SupportedLocale): DateMaskPattern {
	const { order, sep } = deriveDatePatternParts(locale);
	const pattern = order.map((t) => "`" + DATE_TOKEN_FOR[t]).join("{" + sep + "}");
	return {
		mask: Date,
		pattern,
		blocks: { d: DATE_BLOCKS.d, m: DATE_BLOCKS.m, Y: DATE_BLOCKS.Y },
		// `MaskedDateOptions.format`'s declared signature is `(value: DateValue, masked: Masked) =>
		// string` (`DateValue = Date | null`, strict property-function contravariance) -- the
		// `date: Date`-only signature the plan's illustrative snippet uses does not satisfy that
		// contract (Rule 1 fix), so the null case is handled explicitly here.
		//
		// CRITICAL (Rule 1 -- bug, spike-verified): `new Intl.DateTimeFormat(locale).format(date)`
		// does NOT zero-pad single-digit day/month (`"1/15/2024"`, not `"01/15/2024"`), while every
		// typed segment IS zero-padded by the mask's fixed-width blocks (`d`/`m` maxLength 2). imask's
		// internal `MaskedDate.isDateExist` does `format(parse(str)).indexOf(str) >= 0` once the mask
		// is fully typed (isComplete) -- the un-padded Intl output never contains the padded typed
		// string as a substring, so `doValidate` silently rejects the LAST character of any date whose
		// day or month is 1-9, permanently freezing input one digit short (spike-verified via a
		// throwaway `scripts/dev/` script, run and deleted per the phase's spike convention). Building
		// the formatted string manually with explicit zero-padding -- reusing the SAME `order`/`sep`
		// this function already derived -- keeps the round-trip symmetric with what the mask typed.
		format: (date) => {
			if (!date) return "";
			return formatDatePart(date, order, sep);
		},
		parse: (str: string) => {
			const { day, month, year } = parseDatePart(str, order, sep);
			return new Date(year, month - 1, day);
		},
	};
}

/**
 * Variante `"datetime"` de `deriveDateMaskPattern` (13-15, G-08): misma derivación de orden/separador
 * día-mes-año, con un sufijo hora:minuto de 24hs agregado tras un separador de espacio literal
 * (`"{ }"` en la sintaxis de pattern de `imask`, mismo `` "`" `` STOP_CHAR-prefix por-block que la
 * porción de fecha ya usa). Los bloques hora/minuto quedan en `h`/`i` -- ver comentario de
 * `TIME_BLOCKS` para el porqué de evitar `m`.
 */
export function deriveDateTimeMaskPattern(locale: SupportedLocale): DateMaskPattern {
	const { order, sep } = deriveDatePatternParts(locale);
	const datePattern = order.map((t) => "`" + DATE_TOKEN_FOR[t]).join("{" + sep + "}");
	const pattern = `${datePattern}{ }\`h{:}\`i`;
	return {
		mask: Date,
		pattern,
		blocks: { ...DATE_BLOCKS, ...TIME_BLOCKS },
		format: (date) => {
			if (!date) return "";
			return `${formatDatePart(date, order, sep)} ${formatTimePart(date)}`;
		},
		parse: (str: string) => {
			const [dateStr, timeStr] = str.split(" ");
			const { day, month, year } = parseDatePart(dateStr ?? "", order, sep);
			const { hour, minute } = parseTimePart(timeStr ?? "");
			return new Date(year, month - 1, day, hour, minute);
		},
	};
}

/**
 * Variante `"time"` de `deriveDateMaskPattern` (13-15, G-08): sin porción de fecha, solo hora:minuto
 * de 24hs -- `locale` se conserva en la firma por paridad de interfaz con las otras dos derive-
 * funciones (mismo call-site uniforme `deriveXMaskPattern(locale)` en `date-picker.tsx`), pero no se
 * usa: el formato hora:minuto de 24hs es universal en la plantilla, sin variación por locale.
 *
 * El `Date` que `parse` devuelve (D-11's contrato value-siempre-`Date`) usa una fecha SENTINELA --
 * año/mes/día del `new Date()` real al momento del parse, sobreescribiendo solo horas/minutos. Las
 * componentes de fecha de un valor `type="time"` son semánticamente irrelevantes: el contrato
 * esperado es que el caller lea únicamente `getHours()`/`getMinutes()` del resultado, igual que el
 * modelo de valor subyacente de un `<input type="time">` nativo tampoco tiene semántica de fecha
 * completa (T-13-22, disposition "accept" en el threat register de este plan).
 */
export function deriveTimeMaskPattern(_locale: SupportedLocale): DateMaskPattern {
	const pattern = "`h{:}`i";
	return {
		mask: Date,
		pattern,
		blocks: { ...TIME_BLOCKS },
		format: (date) => {
			if (!date) return "";
			return formatTimePart(date);
		},
		parse: (str: string) => {
			const { hour, minute } = parseTimePart(str);
			const sentinel = new Date();
			sentinel.setHours(hour, minute, 0, 0);
			return sentinel;
		},
	};
}
