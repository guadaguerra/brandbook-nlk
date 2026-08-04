"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Select as BaseSelect } from "@base-ui/react/select";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReactNode, useId, useState } from "react";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { SelectOption } from "./option";
import { SelectItemRenderFn, SelectOptionData, SelectPopupVariant } from "./types";
import { selectPopupVariants, selectTriggerVariants } from "./variants";

export type SelectProps<T = SelectOptionData> = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<string | string[]>;
	/** Data fuente para el popup -- combinada con `children` funcion (render-prop) o auto-renderizada via `SelectOption` cuando `children` se omite (G-04). */
	items?: T[];
	/** `ReactNode` estatico (el caller escribe sus propios `<SelectOption>`) o render-prop `(item, index, array) => ReactNode` invocado por cada `items` entry. */
	children?: ReactNode | SelectItemRenderFn<T>;
	placeholder?: string;
	multiple?: boolean;
	/**
	 * Resuelve el texto del Trigger en modo `multiple`. Default (omitido): lista de labels
	 * separadas por coma (mismo default de Base UI para `resolveMultipleLabels`). `true`: `"N
	 * selected"`. Funcion: recibe el `count` seleccionado y devuelve el texto exacto.
	 */
	summary?: boolean | ((count: number) => string);
} & Omit<FieldsetProps, "name" | "control" | "children" | "labelId" | "active">;

function isRenderFn<T>(children: ReactNode | SelectItemRenderFn<T> | undefined): children is SelectItemRenderFn<T> {
	return typeof children === "function";
}

/**
 * `Select` compone `Fieldset` (D-08/D-09) con el `select` de Base UI, controlado, en modo single y
 * multi. Establece el patron que `Combobox`/`DatePicker`/`DateRangePicker` copian: box aportado por
 * `Fieldset`, Trigger transparente adentro, popup portaleado con la superficie duplicada de
 * `dropdown/` (D-16). Multi-value NO usa chips -- Base UI's `select` no tiene modulo `chip`
 * (verificado: `node_modules/@base-ui/react/select/` carece de subdirectorio `chip`/`chips`, a
 * diferencia de `combobox/`); el resumen es un render `summary` custom.
 *
 * Popup content resolution (G-04): `items` + funcion `children` -> `items.map(children)`; `items`
 * sin funcion `children` -> auto-render via `SelectOption` (misma ergonomia que el viejo prop
 * `options`); sin `items` -> `children` estatico tal cual (el caller escribio sus propios
 * `<SelectOption>`).
 */
export function Select<T = SelectOptionData>({
	name,
	control,
	schema,
	items,
	children,
	placeholder,
	multiple,
	summary,
	variant,
	color = "default",
	...fieldsetProps
}: SelectProps<T>) {
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const [open, setOpen] = useState(false);
	const labelId = useId();
	const t = useTranslations("ui.select");

	// El popup no tiene precedente soft/underline (dropdown/popover/dialog/sheet solo exponen
	// solid/outline/glass) -- cualquier otro `Fieldset.variant` cae a "solid" para el popup.
	const popupVariant: SelectPopupVariant = variant === "outline" || variant === "glass" ? variant : "solid";

	function renderMultiSummary(values: string[]) {
		if (values.length === 0) return placeholder;
		if (typeof summary === "function") return summary(values.length);
		if (summary === true) return t("selectedCount", { count: values.length });
		if (!items) return values.join(", ");
		return values.map((value) => items.find((item) => (item as SelectOptionData).value === value)?.["label" as keyof T] ?? value).join(", ");
	}

	let popupContent: ReactNode;
	if (items && isRenderFn<T>(children)) {
		popupContent = items.map((item, index, array) => children(item, index, array));
	} else if (items) {
		popupContent = items.map((item) => {
			const option = item as SelectOptionData;
			return (
				<SelectOption key={option.value} value={option.value} disabled={option.disabled}>
					{option.label}
				</SelectOption>
			);
		});
	} else {
		popupContent = children as ReactNode;
	}

	return (
		<BaseSelect.Root
			items={items as never}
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
			{/* Composición invertida (content model): el <button> nativo del Trigger no admite fieldset/
			    label/FieldError como descendientes -- Fieldset aporta el box AFUERA y el Trigger se
			    renderiza como <div role="combobox"> (render + nativeButton={false}; Base UI cablea
			    role/tabIndex/teclado, verificado en SelectTrigger.js) envolviendo sólo la fila del valor. */}
			<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} active={open} labelId={labelId} {...fieldsetProps}>
				<BaseSelect.Trigger
					render={<div />}
					nativeButton={false}
					aria-labelledby={labelId}
					aria-required={isSchemaRequired(schema ?? z.any()) || undefined}
					className={cn(selectTriggerVariants())}
				>
					{multiple ? (
						<BaseSelect.Value placeholder={placeholder} className="min-w-0 truncate block">
							{(value: unknown) => renderMultiSummary(Array.isArray(value) ? (value as string[]) : [])}
						</BaseSelect.Value>
					) : (
						<BaseSelect.Value placeholder={placeholder} className="min-w-0 truncate block" />
					)}
					<BaseSelect.Icon className="shrink-0">
						<ChevronDown className="size-4" aria-hidden />
					</BaseSelect.Icon>
				</BaseSelect.Trigger>
			</Fieldset>
			<BaseSelect.Portal>
				<BaseSelect.Positioner className="z-50" sideOffset={4} alignOffset={-4}>
					<BaseSelect.Popup
						className={cn(
							"relative z-10 min-w-(--anchor-width) overflow-hidden rounded-xl p-xs shadow-lg origin-(--transform-origin)",
							selectPopupVariants({ variant: popupVariant }),
							`color-${color}`,
							"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
							"data-starting-style:opacity-0 data-starting-style:scale-95",
							"data-ending-style:opacity-0 data-ending-style:scale-95",
							"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
						)}
					>
						{popupContent}
					</BaseSelect.Popup>
				</BaseSelect.Positioner>
			</BaseSelect.Portal>
		</BaseSelect.Root>
	);
}
