"use client";
import { useTypedLocale } from "@/modules/intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState, type KeyboardEvent } from "react";
import { CalendarGrid } from "./calendar-grid";
import { addMonths, buildMonthMatrix } from "./functions";
import { getMonthYearLabel, getWeekdayLabels, resolveWeekStart } from "./helpers";
import { CalendarProps } from "./types";

const NAV_BUTTON_CLASS =
	"inline-flex size-8 items-center justify-center rounded-md text-foreground/70 outline-none transition-colors duration-(--duration-fast) hover:bg-(--ui-bg)/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-(--ui-divider) motion-reduce:transition-none";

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

	const [displayedMonth, setDisplayedMonth] = useState<Date>(() => props.defaultMonth ?? (props.mode === "range" ? (props.value.from ?? new Date()) : (props.value ?? new Date())));
	const [focusedDate, setFocusedDate] = useState<Date>(displayedMonth);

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

	function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
		switch (event.key) {
			case "ArrowLeft":
				event.preventDefault();
				moveFocus(-1);
				break;
			case "ArrowRight":
				event.preventDefault();
				moveFocus(1);
				break;
			case "ArrowUp":
				event.preventDefault();
				moveFocus(-7);
				break;
			case "ArrowDown":
				event.preventDefault();
				moveFocus(7);
				break;
			case "Enter":
			case " ":
				event.preventDefault();
				handleSelectDay(focusedDate);
				break;
			case "PageUp":
				event.preventDefault();
				setDisplayedMonth((prev) => addMonths(prev, -1));
				setFocusedDate((prev) => addMonths(prev, -1));
				break;
			case "PageDown":
				event.preventDefault();
				setDisplayedMonth((prev) => addMonths(prev, 1));
				setFocusedDate((prev) => addMonths(prev, 1));
				break;
			default:
				break;
		}
	}

	const weeks = buildMonthMatrix(displayedMonth.getFullYear(), displayedMonth.getMonth(), weekStartsOn);
	const weekdayLabels = getWeekdayLabels(locale, weekStartsOn);

	return (
		<div className="flex w-64 flex-col gap-sm">
			<div className="flex items-center justify-between">
				<button type="button" aria-label={t("previousMonth")} className={NAV_BUTTON_CLASS} onClick={() => setDisplayedMonth((prev) => addMonths(prev, -1))}>
					<ChevronLeft className="size-4" aria-hidden />
				</button>
				<span className="text-label font-medium capitalize">{getMonthYearLabel(displayedMonth, locale)}</span>
				<button type="button" aria-label={t("nextMonth")} className={NAV_BUTTON_CLASS} onClick={() => setDisplayedMonth((prev) => addMonths(prev, 1))}>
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
				/>
			</div>
		</div>
	);
}
