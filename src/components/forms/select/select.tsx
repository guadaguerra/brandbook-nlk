"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Select as BaseSelect } from "@base-ui/react/select";
import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { SelectOption, SelectPopupVariant } from "./types";
import { selectItemVariants, selectPopupVariants, selectTriggerVariants } from "./variants";

export type SelectProps = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<string | string[]>;
	options: SelectOption[];
	placeholder?: string;
	multiple?: boolean;
	/**
	 * Resuelve el texto del Trigger en modo `multiple`. Default (omitido): lista de labels
	 * separadas por coma (mismo default de Base UI para `resolveMultipleLabels`). `true`: `"N
	 * selected"`. Funcion: recibe el `count` seleccionado y devuelve el texto exacto.
	 */
	summary?: boolean | ((count: number) => string);
} & Omit<FieldsetProps, "name" | "control" | "children" | "labelId" | "active">;

/**
 * `Select` compone `Fieldset` (D-08/D-09) con el `select` de Base UI, controlado, en modo single y
 * multi. Establece el patron que `Combobox`/`DatePicker`/`DateRangePicker` copian: box aportado por
 * `Fieldset`, Trigger transparente adentro, popup portaleado con la superficie duplicada de
 * `dropdown/` (D-16). Multi-value NO usa chips -- Base UI's `select` no tiene modulo `chip`
 * (verificado: `node_modules/@base-ui/react/select/` carece de subdirectorio `chip`/`chips`, a
 * diferencia de `combobox/`); el resumen es un render `summary` custom.
 */
export function Select({ name, control, schema, options, placeholder, multiple, summary, variant, color = "neutral", ...fieldsetProps }: SelectProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();

	// El popup no tiene precedente soft/underline (dropdown/popover/dialog/sheet solo exponen
	// solid/outline/glass) -- cualquier otro `Fieldset.variant` cae a "solid" para el popup.
	const popupVariant: SelectPopupVariant = variant === "outline" || variant === "glass" ? variant : "solid";

	function renderMultiSummary(values: string[]) {
		if (values.length === 0) return placeholder;
		if (typeof summary === "function") return summary(values.length);
		if (summary === true) return `${values.length} selected`;
		return values.map((value) => options.find((option) => option.value === value)?.label ?? value).join(", ");
	}

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} active={open} labelId={labelId} {...fieldsetProps}>
			<BaseSelect.Root
				items={options}
				value={(controller.value ?? (multiple ? [] : null)) as never}
				onValueChange={(value) => controller.setValue(value as never)}
				open={open}
				onOpenChange={(nextOpen) => {
					setOpen(nextOpen);
					if (!nextOpen && !controller.isTouched) controller.markAsTouched();
				}}
				multiple={multiple}
				disabled={controller.isDisabled}
			>
				<BaseSelect.Trigger aria-labelledby={labelId} className={cn(selectTriggerVariants())}>
					{multiple ? (
						<BaseSelect.Value placeholder={placeholder}>{(value: unknown) => renderMultiSummary(Array.isArray(value) ? (value as string[]) : [])}</BaseSelect.Value>
					) : (
						<BaseSelect.Value placeholder={placeholder} />
					)}
					<BaseSelect.Icon>
						<ChevronDown className="size-4" aria-hidden />
					</BaseSelect.Icon>
				</BaseSelect.Trigger>
				<BaseSelect.Portal>
					<BaseSelect.Positioner className="z-50" sideOffset={6}>
						<BaseSelect.Popup
							className={cn(
								"relative z-10 min-w-[var(--anchor-width)] overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
								selectPopupVariants({ variant: popupVariant }),
								"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
								"data-starting-style:opacity-0 data-starting-style:scale-95",
								"data-ending-style:opacity-0 data-ending-style:scale-95",
								"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
							)}
						>
							{options.map((option) => (
								<BaseSelect.Item key={option.value} value={option.value} disabled={option.disabled} className={cn(selectItemVariants(), `color-${color}`)}>
									<BaseSelect.ItemText>{option.label}</BaseSelect.ItemText>
								</BaseSelect.Item>
							))}
						</BaseSelect.Popup>
					</BaseSelect.Positioner>
				</BaseSelect.Portal>
			</BaseSelect.Root>
		</Fieldset>
	);
}
