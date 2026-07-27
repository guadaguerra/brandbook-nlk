"use client";
import { cn } from "@/helpers/cn";
import { useTypedLocale } from "@/modules/intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarGrid } from "./calendar-grid";
import { addMonths, buildMonthMatrix, isDayOutOfRange } from "./functions";
import { getMonthOptions, getWeekdayLabels, resolveWeekStart } from "./helpers";
import { CalendarProps } from "./types";

// D-11: hit-area 44x44px via pseudo-elemento invisible -- size-8=32px + 2*6px (inset-1.5) = 44px, sin
// agrandar el botón visual (mismo mecanismo que pagination/variants.ts en su size sm).
const NAV_BUTTON_CLASS =
	"relative inline-flex size-8 items-center justify-center rounded-md text-foreground/70 outline-none transition-colors duration-(--duration-fast) hover:bg-(--ui-bg)/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-(--ui-divider) motion-reduce:transition-none after:absolute after:-inset-1.5 after:content-['']";

// Tratamiento adyacente a `NAV_BUTTON_CLASS` (fondo transparente, mismo focus-ring) para los dos
// `<select>` nativos de navegación granular mes/año del header (13-15, G-08).
const NAV_SELECT_CLASS =
	"rounded-md bg-transparent px-2xs py-2xs text-label text-foreground/70 outline-none transition-colors duration-(--duration-fast) hover:text-foreground focus-visible:ring-2 focus-visible:ring-(--ui-divider) motion-reduce:transition-none";

/**
 * Rango de años acotado alrededor del año mostrado (±100 por default), clampeado al año de
 * `minDate`/`maxDate` cuando esos props vienen provistos (13-15, T-13-23 -- mitiga que el rango
 * ±100 exceda un límite explícito del caller).
 */
function getYearOptions(displayedYear: number, minDate?: Date, maxDate?: Date): number[] {
	const minYear = Math.min(minDate ? minDate.getFullYear() : displayedYear - 100, displayedYear);
	const maxYear = Math.max(maxDate ? maxDate.getFullYear() : displayedYear + 100, displayedYear);
	const years: number[] = [];
	for (let year = minYear; year <= maxYear; year++) years.push(year);
	return years;
}

/**
 * Calendario mensual navegable por teclado, locale-aware (nombres de mes/dia + week-start),
 * soportando seleccion single y range (dos clicks). Componente interno -- no se exporta desde el
 * barrel top-level de `src/components/forms/index.ts`; `DatePicker`/`DateRangePicker` lo consumen
 * sin modificar via `../calendar` como el body de un `Popover`.
 */
export function Calendar(props: CalendarProps) {
	const t = useTranslations("ui.calendar");
	const typedLocale = useTypedLocale();
	const locale = props.locale ?? typedLocale;
	const weekStartsOn = resolveWeekStart(locale);

	const [displayedMonth, setDisplayedMonth] = useState<Date>(
		() => props.defaultMonth ?? (props.mode === "range" ? (props.value.from ?? new Date()) : (props.value ?? new Date())),
	);
	// Normalizado a medianoche local: las keys del Map de `cellRefs` son `getTime()` de celdas
	// medianoche (buildMonthMatrix) -- un `focusedDate` con hora nunca matchearía el lookup de foco.
	const [focusedDate, setFocusedDate] = useState<Date>(() => new Date(displayedMonth.getFullYear(), displayedMonth.getMonth(), displayedMonth.getDate()));

	const cellRefs = useRef(new Map<number, HTMLButtonElement>());
	const keyboardNavRef = useRef(false);

	function setCellRef(date: Date, el: HTMLButtonElement | null) {
		const key = date.getTime();
		if (el) cellRefs.current.set(key, el);
		else cellRefs.current.delete(key);
	}

	// Completa el patron roving-tabindex con el `.focus()` imperativo que faltaba (CR-01): cambiar
	// `tabIndex` no mueve el foco DOM real de un elemento ya enfocado. Gateamos por una ref booleana
	// de "navegacion por teclado" en vez de `document.activeElement`: al cruzar a un mes con
	// `startOffset === 0` la celda enfocada se desmonta y el browser tira el foco al `<body>` ANTES de
	// que corra este efecto, invalidando cualquier chequeo de containment por `activeElement`. La ref
	// sobrevive al re-render y evita robar foco al montar / abrir el popover de un DatePicker/DateRangePicker.
	useLayoutEffect(() => {
		if (!keyboardNavRef.current) return;
		cellRefs.current.get(focusedDate.getTime())?.focus();
		keyboardNavRef.current = false;
	}, [focusedDate]);

	function handleSelectDay(date: Date) {
		if (props.mode === "range") {
			const { from, to } = props.value;
			if (!from || to) {
				props.onChange({ from: date, to: null });
				return;
			}
			if (date < from) {
				props.onChange({ from: date, to: from });
			} else {
				props.onChange({ from, to: date });
			}
			return;
		}
		props.onChange(date);
	}

	function moveFocus(deltaDays: number) {
		const next = new Date(focusedDate.getFullYear(), focusedDate.getMonth(), focusedDate.getDate() + deltaDays);
		setFocusedDate(next);
		if (next.getMonth() !== displayedMonth.getMonth() || next.getFullYear() !== displayedMonth.getFullYear()) {
			setDisplayedMonth(next);
		}
	}

	// Sincroniza `focusedDate` con el mes mostrado en cada salto del header (chevrons + selects
	// mes/año, 13-15) -- sin esto el roving-tabindex puede quedar sin celda con `tabIndex={0}` cuando
	// el usuario salta a un mes/año donde `focusedDate` ya no aparece, volviendo la grilla inalcanzable
	// con Tab (WR-02). Clampea el día a 28 para que exista en cualquier mes destino.
	function goToMonth(next: Date) {
		setDisplayedMonth(next);
		setFocusedDate((prev) => new Date(next.getFullYear(), next.getMonth(), Math.min(prev.getDate(), 28)));
	}

	function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		switch (event.key) {
			case "ArrowLeft":
				event.preventDefault();
				keyboardNavRef.current = true;
				moveFocus(-1);
				break;
			case "ArrowRight":
				event.preventDefault();
				keyboardNavRef.current = true;
				moveFocus(1);
				break;
			case "ArrowUp":
				event.preventDefault();
				keyboardNavRef.current = true;
				moveFocus(-7);
				break;
			case "ArrowDown":
				event.preventDefault();
				keyboardNavRef.current = true;
				moveFocus(7);
				break;
			case "Enter":
			case " ":
				event.preventDefault();
				// Mismo predicado disabled que la grilla -- el teclado no puede seleccionar una fecha
				// fuera de `[minDate, maxDate]` que el mouse ve deshabilitada.
				if (!isDayOutOfRange(focusedDate, props.minDate, props.maxDate)) handleSelectDay(focusedDate);
				break;
			case "PageUp":
				event.preventDefault();
				keyboardNavRef.current = true;
				setDisplayedMonth((prev) => addMonths(prev, -1));
				// `addMonths` preserva la hora -- re-normaliza a medianoche para que el lookup de foco
				// por `getTime()` (keys medianoche de buildMonthMatrix) no misse silenciosamente.
				setFocusedDate((prev) => {
					const next = addMonths(prev, -1);
					return new Date(next.getFullYear(), next.getMonth(), next.getDate());
				});
				break;
			case "PageDown":
				event.preventDefault();
				keyboardNavRef.current = true;
				setDisplayedMonth((prev) => addMonths(prev, 1));
				setFocusedDate((prev) => {
					const next = addMonths(prev, 1);
					return new Date(next.getFullYear(), next.getMonth(), next.getDate());
				});
				break;
			default:
				break;
		}
	}

	const weeks = buildMonthMatrix(displayedMonth.getFullYear(), displayedMonth.getMonth(), weekStartsOn);
	const weekdayLabels = getWeekdayLabels(locale, weekStartsOn);
	const monthOptions = getMonthOptions(locale);
	const yearOptions = getYearOptions(displayedMonth.getFullYear(), props.minDate, props.maxDate);

	return (
		<div className="flex w-72 flex-col gap-sm">
			<div className="flex items-center justify-between gap-2xs">
				<button type="button" aria-label={t("previousMonth")} className={NAV_BUTTON_CLASS} onClick={() => goToMonth(addMonths(displayedMonth, -1))}>
					<ChevronLeft className="size-4" aria-hidden />
				</button>
				{/* Navegación granular mes/año (13-15, G-08) -- reemplaza el label read-only por dos
				    `<select>` nativos funcionales; su propio texto visible ya cumple el rol del label
				    anterior, sin duplicar contenido. */}
				<div className="flex min-w-0 items-center gap-2xs">
					<select
						aria-label={t("selectMonth")}
						className={cn(NAV_SELECT_CLASS, "capitalize")}
						value={displayedMonth.getMonth()}
						onChange={(event) => goToMonth(new Date(displayedMonth.getFullYear(), Number(event.target.value), 1))}
					>
						{monthOptions.map((option) => (
							<option key={option.value} value={option.value} className="capitalize">
								{option.label}
							</option>
						))}
					</select>
					<select
						aria-label={t("selectYear")}
						className={NAV_SELECT_CLASS}
						value={displayedMonth.getFullYear()}
						onChange={(event) => goToMonth(new Date(Number(event.target.value), displayedMonth.getMonth(), 1))}
					>
						{yearOptions.map((year) => (
							<option key={year} value={year}>
								{year}
							</option>
						))}
					</select>
				</div>
				<button type="button" aria-label={t("nextMonth")} className={NAV_BUTTON_CLASS} onClick={() => goToMonth(addMonths(displayedMonth, 1))}>
					<ChevronRight className="size-4" aria-hidden />
				</button>
			</div>
			<div className="grid grid-cols-7 gap-2xs text-center text-label text-foreground/70">
				{weekdayLabels.map((label, index) => (
					<span key={index} aria-hidden>
						{label}
					</span>
				))}
			</div>
			<div onKeyDown={handleKeyDown}>
				<CalendarGrid
					weeks={weeks}
					displayedMonth={displayedMonth.getMonth()}
					selected={props.value}
					mode={props.mode ?? "single"}
					onSelectDay={handleSelectDay}
					minDate={props.minDate}
					maxDate={props.maxDate}
					focusedDate={focusedDate}
					onFocusDate={setFocusedDate}
					cellRef={setCellRef}
				/>
			</div>
		</div>
	);
}
