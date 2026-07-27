"use client";
import { cn } from "@/helpers/cn";
import { isDateInRange, isDayOutOfRange, isSameDay } from "./functions";
import { CalendarProps } from "./types";

export type CalendarGridProps = {
	weeks: Date[][];
	displayedMonth: number;
	selected: CalendarProps["value"];
	mode: "single" | "range";
	onSelectDay: (date: Date) => void;
	minDate?: Date;
	maxDate?: Date;
	focusedDate: Date;
	onFocusDate: (date: Date) => void;
	/** Ref callback por celda -- permite a `Calendar` mover el foco DOM real via `.focus()` (CR-01). */
	cellRef: (date: Date, el: HTMLButtonElement | null) => void;
};

/**
 * Renderer puro de la grilla de dias (7 columnas x 6 filas). NO maneja navegacion por teclado --
 * eso vive en `Calendar` (Task 3), que gobierna `focusedDate`/`onFocusDate` (roving-tabindex: solo
 * la celda enfocada actual es tab-alcanzable, el resto se navega con flechas en el padre).
 */
export function CalendarGrid({ weeks, displayedMonth, selected, mode, onSelectDay, minDate, maxDate, focusedDate, onFocusDate, cellRef }: CalendarGridProps) {
	const range = mode === "range" ? (selected as { from: Date | null; to: Date | null }) : null;
	const single = mode === "single" ? (selected as Date | null) : null;

	return (
		// Patrón ARIA grid: cada semana es un role="row" intermedio (gridcell directo bajo grid es un
		// árbol de accesibilidad inválido). Cada fila es su propia grilla de 7 columnas -- mismo layout
		// visual que la grilla única anterior (columnas 1fr idénticas, mismo gap).
		<div className="flex flex-col gap-2xs" role="grid">
			{weeks.map((week) => (
				<div key={week[0].getTime()} role="row" className="grid grid-cols-7 gap-2xs">
					{week.map((day) => {
						const outsideMonth = day.getMonth() !== displayedMonth;
						// Normalizado a componentes año/mes/día (isDayOutOfRange) -- `minDate = new Date()` (con
						// hora) no debe deshabilitar la celda de hoy (medianoche local).
						const disabled = isDayOutOfRange(day, minDate, maxDate);
						const isEndpoint = range ? isSameDay(day, range.from) || isSameDay(day, range.to) : isSameDay(day, single);
						const inRange = range ? !isEndpoint && isDateInRange(day, range.from, range.to) : false;

						return (
							<button
								key={day.getTime()}
								type="button"
								role="gridcell"
								ref={(el) => cellRef(day, el)}
								disabled={disabled}
								data-outside-month={outsideMonth || undefined}
								data-selected={isEndpoint || undefined}
								data-in-range={inRange || undefined}
								tabIndex={isSameDay(day, focusedDate) ? 0 : -1}
								onClick={() => onSelectDay(day)}
								onFocus={() => onFocusDate(day)}
								className={cn(
									"relative flex size-9 items-center justify-center rounded-md text-label text-foreground outline-none",
									// D-11: hit-area 44x44px via pseudo-elemento invisible -- size-9=36px + 2*4px (inset-1) = 44px, sin agrandar la celda visual (mismo mecanismo que pagination/variants.ts).
									"after:absolute after:-inset-1 after:content-['']",
									"transition-colors duration-(--duration-fast)",
									"hover:bg-(--ui-bg)/10",
									"focus-visible:ring-2 focus-visible:ring-(--ui-divider)",
									"data-selected:bg-(--ui-bg) data-selected:text-(--ui-fg)",
									"data-in-range:bg-(--ui-bg)/15",
									"data-outside-month:opacity-40",
									"disabled:pointer-events-none disabled:opacity-30",
									"motion-reduce:transition-none",
								)}
							>
								{day.getDate()}
							</button>
						);
					})}
				</div>
			))}
		</div>
	);
}
