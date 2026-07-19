"use client";
import { cn } from "@/helpers/cn";
import { useFormControl } from "@/modules/forms";
import { useTypedLocale } from "@/modules/intl";
import IMask, { type InputMask } from "imask";
import { Calendar as CalendarIcon } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { z } from "zod";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover";
import { Calendar } from "../calendar";
import { Fieldset } from "../fieldset";
import { deriveDateMaskPattern, type DateMaskPattern } from "./helpers";
import { DatePickerProps } from "./types";
import { dateInputVariants } from "./variants";

/**
 * `DatePicker` compone `Fieldset` (D-08/D-09) con un `<input>` propio enmascarado (IMask, patrón
 * `Date` locale-driven) en el body y el `Calendar` interno (13-06, `mode="single"`) dentro de un
 * `Popover` (Phase 6) triggereado por un botón-ícono en `endContent`. El valor vinculado es un
 * `Date` nativo (D-11) -- nunca un string -- via `mask.typedValue`, jamás `mask.value` (Pitfall 2,
 * el bug exacto que `NativeInput` comete con campos string-valued).
 */
export function DatePicker({ name, control, schema, minDate, maxDate, variant, color = "neutral", ...fieldsetProps }: DatePickerProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();
	const locale = useTypedLocale();
	const inputRef = useRef<HTMLInputElement>(null);
	const maskRef = useRef<InputMask<DateMaskPattern> | null>(null);

	// Re-instancia el mask cuando cambia el locale (orden de campos / separador distinto) -- misma
	// forma de efecto que `NativeInput`, pero leyendo/escribiendo `.typedValue` (Date), nunca `.value`
	// (string) -- Pitfall 2.
	useLayoutEffect(() => {
		if (!inputRef.current) return;

		maskRef.current = IMask(inputRef.current, deriveDateMaskPattern(locale));
		maskRef.current.typedValue = controller.value ?? undefined;
		maskRef.current.on("accept", () => {
			controller.setValue(maskRef.current?.typedValue ?? null);
		});

		return () => maskRef.current?.destroy();
		// eslint-disable-next-line react-hooks/exhaustive-deps -- mismo criterio que NativeInput: re-crear solo por locale, controller/setValue son estables por render (mismo store).
	}, [locale]);

	// Sync del texto mostrado cuando `controller.value` cambia DESDE AFUERA del tipeo (ej. pick del
	// calendario) -- comparación por `getTime()` (maneja `null`) para no pisar el tipeo en curso del
	// usuario con un valor idéntico.
	useLayoutEffect(() => {
		if (!maskRef.current) return;
		const current = maskRef.current.typedValue ?? null;
		const next = controller.value ?? null;
		const sameTime = current instanceof Date && next instanceof Date ? current.getTime() === next.getTime() : current === next;
		if (sameTime) return;

		maskRef.current.typedValue = next ?? undefined;
	}, [controller.value]);

	return (
		<Fieldset
			name={controller.name.toString()}
			control={controller.store}
			variant={variant}
			color={color}
			active={open}
			labelId={labelId}
			endContent={
				<Popover open={open} onOpenChange={setOpen}>
					<PopoverTrigger>
						<button
							type="button"
							aria-label="Open calendar"
							className="p-2xs rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)"
						>
							<CalendarIcon className="size-4" aria-hidden />
						</button>
					</PopoverTrigger>
					<PopoverContent variant={variant === "outline" || variant === "glass" ? variant : "solid"}>
						<Calendar
							mode="single"
							value={controller.value ?? null}
							onChange={(date) => {
								controller.setValue(date);
								setOpen(false);
							}}
							minDate={minDate}
							maxDate={maxDate}
							locale={locale}
						/>
					</PopoverContent>
				</Popover>
			}
			{...fieldsetProps}
		>
			<input ref={inputRef} aria-labelledby={labelId} className={cn(dateInputVariants({}))} onBlur={() => !controller.isTouched && controller.markAsTouched()} />
		</Fieldset>
	);
}
