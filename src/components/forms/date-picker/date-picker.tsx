"use client";
import { cn } from "@/helpers/cn";
import { useFormControl } from "@/modules/forms";
import { useTypedLocale } from "@/modules/intl";
import IMask, { type InputMask } from "imask";
import { Calendar as CalendarIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { z } from "zod";
import { Popover, PopoverContent, PopoverTrigger } from "../../popover";
import { Calendar } from "../calendar";
import { Fieldset } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { deriveDateMaskPattern, deriveDateTimeMaskPattern, deriveTimeMaskPattern, type DateMaskPattern } from "./helpers";
import { DatePickerProps } from "./types";
import { dateInputVariants } from "./variants";

/**
 * `DatePicker` compone `Fieldset` (D-08/D-09) con un `<input>` propio enmascarado (IMask, patrón
 * `Date` locale-driven) en el body y el `Calendar` interno (13-06, `mode="single"`) dentro de un
 * `Popover` (Phase 6) triggereado por un botón-ícono en `endContent`. El valor vinculado es un
 * `Date` nativo (D-11) -- nunca un string -- via `mask.typedValue`, jamás `mask.value` (Pitfall 2,
 * el bug exacto que `NativeInput` comete con campos string-valued).
 */
export function DatePicker({ name, control, schema, minDate, maxDate, type = "date", variant, color = "default", ...fieldsetProps }: DatePickerProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();
	const locale = useTypedLocale();
	const t = useTranslations("ui.datePicker");
	const inputRef = useRef<HTMLInputElement>(null);
	const maskRef = useRef<InputMask<DateMaskPattern> | null>(null);

	// Re-instancia el mask cuando cambia el locale (orden de campos / separador distinto) o el `type`
	// (patrón de máscara distinto, G-08) -- misma forma de efecto que `NativeInput`, pero leyendo/
	// escribiendo `.typedValue` (Date), nunca `.value` (string) -- Pitfall 2.
	useLayoutEffect(() => {
		if (!inputRef.current) return;

		const pattern = type === "datetime" ? deriveDateTimeMaskPattern(locale) : type === "time" ? deriveTimeMaskPattern(locale) : deriveDateMaskPattern(locale);

		maskRef.current = IMask(inputRef.current, pattern);
		maskRef.current.typedValue = controller.value ?? undefined;
		maskRef.current.on("accept", () => {
			controller.setValue(maskRef.current?.typedValue ?? null);
		});

		return () => maskRef.current?.destroy();
		// eslint-disable-next-line react-hooks/exhaustive-deps -- mismo criterio que NativeInput: re-crear solo por locale/type, controller/setValue son estables por render (mismo store).
	}, [locale, type]);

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
			// `type="time"` omite el trigger de calendario por completo -- no hay grilla de días para un
			// campo solo-hora, igual que un `<input type="time">` nativo no ofrece un date-grid picker.
			endContent={
				type === "time" ? undefined : (
					<Popover open={open} onOpenChange={setOpen}>
						<PopoverTrigger>
							<button
								type="button"
								aria-label={t("openCalendar")}
								disabled={controller.isDisabled}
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
									// `type="datetime"`: mergea la hora YA TIPEADA (si hay) sobre el día elegido en
									// vez de resetearla a medianoche -- lee `maskRef.current.typedValue`'s
									// horas/minutos, default 0/0 si aún no hay nada tipeado.
									if (type === "datetime") {
										const currentTyped = maskRef.current?.typedValue;
										const hours = currentTyped instanceof Date ? currentTyped.getHours() : 0;
										const minutes = currentTyped instanceof Date ? currentTyped.getMinutes() : 0;
										controller.setValue(new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes));
									} else {
										controller.setValue(date);
									}
									setOpen(false);
								}}
								minDate={minDate}
								maxDate={maxDate}
								locale={locale}
							/>
						</PopoverContent>
					</Popover>
				)
			}
			{...fieldsetProps}
		>
			{/* `disabled`/`readOnly` reales del control (WR: el data-disabled del Fieldset sólo aporta
			    estilo/pointer-events -- con teclado el input seguiría editable y el mask escribiendo). */}
			<input
				ref={inputRef}
				aria-labelledby={labelId}
				aria-required={isSchemaRequired(schema ?? z.any())}
				disabled={controller.isDisabled}
				readOnly={controller.isReadonly}
				className={cn(dateInputVariants({}))}
				onBlur={() => !controller.isTouched && controller.markAsTouched()}
			/>
		</Fieldset>
	);
}
