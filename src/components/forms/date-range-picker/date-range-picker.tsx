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
import { deriveDateMaskPattern, type DateMaskPattern } from "../date-picker/helpers";
import { Fieldset } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { DateRangePickerProps } from "./types";
import { rangeInputVariants } from "./variants";

type DateRange = { from: Date | null; to: Date | null };

const EMPTY_RANGE: DateRange = { from: null, to: null };

/**
 * `DateRangePicker` compone `Fieldset` (D-08/D-09) con DOS `<input>` propios enmascarados (IMask,
 * mismo patrón `Date` locale-driven de `DatePicker`, 13-08) -- uno por endpoint (`from`/`to`) -- y
 * el `Calendar` interno (13-06, `mode="range"`) dentro de un ÚNICO `Popover` (Phase 6) triggereado
 * por un botón-ícono en `endContent`. El valor vinculado es un objeto `{ from: Date | null; to: Date
 * | null }` (D-11) -- ambos endpoints via `.typedValue`, jamás `.value` (Pitfall 2, el mismo bug que
 * `DatePicker` ya evita).
 */
export function DateRangePicker({ name, control, schema, minDate, maxDate, variant, color = "default", ...fieldsetProps }: DateRangePickerProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();
	const locale = useTypedLocale();
	const t = useTranslations("ui.dateRangePicker");
	const fromInputRef = useRef<HTMLInputElement>(null);
	const toInputRef = useRef<HTMLInputElement>(null);
	const fromMaskRef = useRef<InputMask<DateMaskPattern> | null>(null);
	const toMaskRef = useRef<InputMask<DateMaskPattern> | null>(null);

	// Re-instancia AMBOS masks cuando cambia el locale (orden de campos / separador distinto) -- mismo
	// patrón de efecto que `DatePicker`, doblado para los dos endpoints. Cada "accept" escribe SOLO su
	// propio endpoint, preservando el otro via spread sobre el valor actual del controller.
	useLayoutEffect(() => {
		if (!fromInputRef.current || !toInputRef.current) return;

		const pattern = deriveDateMaskPattern(locale);
		const current: DateRange = controller.value ?? EMPTY_RANGE;

		fromMaskRef.current = IMask(fromInputRef.current, pattern);
		fromMaskRef.current.typedValue = current.from ?? null;
		fromMaskRef.current.on("accept", () => {
			controller.setValue({ ...(controller.store.getState().value ?? EMPTY_RANGE), from: fromMaskRef.current?.typedValue ?? null });
		});

		toMaskRef.current = IMask(toInputRef.current, pattern);
		toMaskRef.current.typedValue = current.to ?? null;
		toMaskRef.current.on("accept", () => {
			controller.setValue({ ...(controller.store.getState().value ?? EMPTY_RANGE), to: toMaskRef.current?.typedValue ?? null });
		});

		return () => {
			fromMaskRef.current?.destroy();
			toMaskRef.current?.destroy();
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- mismo criterio que DatePicker: re-crear solo por locale, controller/setValue son estables por render (mismo store).
	}, [locale]);

	// Sync del texto mostrado en AMBOS inputs cuando `controller.value` cambia DESDE AFUERA del tipeo
	// (ej. un pick en el calendario) -- comparación por `getTime()` por endpoint, mismo guard que
	// `DatePicker`, para no pisar el tipeo en curso del usuario con un valor idéntico.
	useLayoutEffect(() => {
		const next: DateRange = controller.value ?? EMPTY_RANGE;

		if (fromMaskRef.current) {
			const current = fromMaskRef.current.typedValue ?? null;
			const sameTime = current instanceof Date && next.from instanceof Date ? current.getTime() === next.from.getTime() : current === next.from;
			if (!sameTime) fromMaskRef.current.typedValue = next.from ?? null;
		}

		if (toMaskRef.current) {
			const current = toMaskRef.current.typedValue ?? null;
			const sameTime = current instanceof Date && next.to instanceof Date ? current.getTime() === next.to.getTime() : current === next.to;
			if (!sameTime) toMaskRef.current.typedValue = next.to ?? null;
		}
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
							aria-label={t("openCalendar")}
							disabled={controller.isDisabled}
							className="p-2xs rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--ui-divider)"
						>
							<CalendarIcon className="size-4" aria-hidden />
						</button>
					</PopoverTrigger>
					<PopoverContent variant={variant === "outline" || variant === "glass" ? variant : "solid"}>
						<Calendar
							mode="range"
							value={controller.value ?? EMPTY_RANGE}
							onChange={(range) => {
								controller.setValue(range);
								if (range.from && range.to) setOpen(false);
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
			<div className="flex flex-col gap-2xs sm:flex-row sm:gap-sm">
				<div className="flex min-w-0 flex-1 flex-col gap-2xs">
					<span className="text-label text-foreground/60">{t("from")}</span>
					{/* `disabled`/`readOnly` reales del control en ambos endpoints (el data-disabled del
					    Fieldset sólo aporta estilo -- con teclado el input seguiría editable). */}
					<input
						ref={fromInputRef}
						aria-labelledby={labelId}
						aria-required={isSchemaRequired(schema ?? z.any())}
						disabled={controller.isDisabled}
						readOnly={controller.isReadonly}
						className={cn(rangeInputVariants({}))}
						onBlur={() => !controller.isTouched && controller.markAsTouched()}
					/>
				</div>
				<div className="flex min-w-0 flex-1 flex-col gap-2xs">
					<span className="text-label text-foreground/60">{t("to")}</span>
					<input
						ref={toInputRef}
						aria-labelledby={labelId}
						aria-required={isSchemaRequired(schema ?? z.any())}
						disabled={controller.isDisabled}
						readOnly={controller.isReadonly}
						className={cn(rangeInputVariants({}))}
						onBlur={() => !controller.isTouched && controller.markAsTouched()}
					/>
				</div>
			</div>
		</Fieldset>
	);
}
