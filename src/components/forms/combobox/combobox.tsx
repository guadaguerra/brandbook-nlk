"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { X } from "lucide-react";
import { useId, useState } from "react";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { ComboboxOption, ComboboxPopupVariant } from "./types";
import { comboboxChipVariants, comboboxInputVariants, comboboxItemVariants, comboboxPopupVariants } from "./variants";

export type ComboboxProps = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<string | string[]>;
	options: ComboboxOption[];
	placeholder?: string;
	multiple?: boolean;
} & Omit<FieldsetProps, "name" | "control" | "children" | "labelId" | "active">;

/**
 * `Combobox` compone `Fieldset` (D-08/D-09) con el `combobox` de Base UI, controlado, en modo single
 * (filtrado por texto, built-in) y multi (chips nativos removibles, D-10 -- unico rich field de esta
 * fase con soporte de chips: `select/` no tiene modulo `chip`). Mismo recipe que `Select` (13-05): box
 * aportado por `Fieldset`, popup portaleado con la superficie duplicada de `dropdown/` (D-16).
 *
 * `value`/`onValueChange` (seleccion comprometida) esta SEPARADO de `inputValue`/`onInputValueChange`
 * (texto tipeado del filtro) -- Pitfall 4: tipear NUNCA llama `controller.setValue`, `inputValue`
 * queda deliberadamente sin controlar (uncontrolled), solo comprometer una seleccion lo hace.
 *
 * El filtrado real (narrowing de la lista visible mientras se tipea) requiere renderizar los items
 * via `Combobox.List` (render-prop sobre `filteredItems`, implica `Combobox.Collection` internamente)
 * -- NO un `options.map()` estatico: `ComboboxItem` solo hace su propio bookkeeping de visibilidad
 * cuando el Root NO recibe `items` (verificado en `combobox/item/ComboboxItem.js`); con `items`
 * seteado (nuestro caso), el filtrado vive en el store y solo `List`/`Collection` lo consumen.
 */
export function Combobox({ name, control, schema, options, placeholder, multiple, variant, color = "neutral", ...fieldsetProps }: ComboboxProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();

	// El popup no tiene precedente soft/underline (dropdown/popover/dialog/sheet solo exponen
	// solid/outline/glass) -- cualquier otro `Fieldset.variant` cae a "solid" para el popup, mismo
	// mapeo que Select.
	const popupVariant: ComboboxPopupVariant = variant === "outline" || variant === "glass" ? variant : "solid";
	const selectedValues = multiple ? (((controller.value as string[] | null) ?? []) as string[]) : [];

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} active={open} labelId={labelId} {...fieldsetProps}>
			<BaseCombobox.Root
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
				{multiple && selectedValues.length > 0 && (
					<BaseCombobox.Chips className="flex flex-wrap items-center gap-2xs px-sm py-xs">
						{selectedValues.map((value) => (
							<BaseCombobox.Chip key={value} className={cn(comboboxChipVariants())}>
								{options.find((option) => option.value === value)?.label ?? value}
								<BaseCombobox.ChipRemove aria-label="Remove" className="inline-flex items-center justify-center rounded-full outline-none hover:bg-(--ui-bg)/20">
									<X className="size-3" aria-hidden />
								</BaseCombobox.ChipRemove>
							</BaseCombobox.Chip>
						))}
					</BaseCombobox.Chips>
				)}
				<BaseCombobox.Input aria-labelledby={labelId} placeholder={placeholder} className={cn(comboboxInputVariants({ variant }))} />
				<BaseCombobox.Portal>
					<BaseCombobox.Positioner className="z-50" sideOffset={6}>
						<BaseCombobox.Popup
							className={cn(
								"relative z-10 min-w-[var(--anchor-width)] overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
								comboboxPopupVariants({ variant: popupVariant }),
								"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
								"data-starting-style:opacity-0 data-starting-style:scale-95",
								"data-ending-style:opacity-0 data-ending-style:scale-95",
								"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
							)}
						>
							<BaseCombobox.Empty className="px-md py-sm text-label text-foreground/60">No results</BaseCombobox.Empty>
							<BaseCombobox.List>
								{(option: ComboboxOption) => (
									<BaseCombobox.Item key={option.value} value={option.value} disabled={option.disabled} className={cn(comboboxItemVariants(), `color-${color}`)}>
										{option.label}
									</BaseCombobox.Item>
								)}
							</BaseCombobox.List>
						</BaseCombobox.Popup>
					</BaseCombobox.Positioner>
				</BaseCombobox.Portal>
			</BaseCombobox.Root>
		</Fieldset>
	);
}
