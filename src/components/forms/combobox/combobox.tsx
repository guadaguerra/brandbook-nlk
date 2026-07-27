"use client";
import { chipVariants } from "@/components/chip";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ReactNode, useId, useState } from "react";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { ComboboxOption } from "./option";
import { ComboboxItemRenderFn, ComboboxOptionData, ComboboxPopupVariant } from "./types";
import { comboboxChipsRowVariants, comboboxEmptyVariants, comboboxInputVariants, comboboxPopupVariants } from "./variants";

export type ComboboxProps<T = ComboboxOptionData> = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<string | string[]>;
	/** Data fuente para el popup -- feedea el filtrado real (built-in) de Base UI via `BaseCombobox.Root`'s propio `items` (G-04). */
	items?: T[];
	/** `ReactNode` estatico (el caller escribe sus propios `<ComboboxOption>`, sin filtrado built-in) o render-prop `(item, index, array) => ReactNode` invocado por `BaseCombobox.List` sobre cada `items` entry filtrado. */
	children?: ReactNode | ComboboxItemRenderFn<T>;
	placeholder?: string;
	multiple?: boolean;
} & Omit<FieldsetProps, "name" | "control" | "children" | "labelId" | "active">;

function isRenderFn<T>(children: ReactNode | ComboboxItemRenderFn<T> | undefined): children is ComboboxItemRenderFn<T> {
	return typeof children === "function";
}

export function Combobox<T = ComboboxOptionData>({
	name,
	control,
	schema,
	items,
	children,
	placeholder,
	multiple,
	variant,
	color = "default",
	...fieldsetProps
}: ComboboxProps<T>) {
	const t = useTranslations("ui.combobox");
	const controller = useFormControl(schema ?? z.any(), { name, control });
	const labelId = useId();
	const [open, setOpen] = useState(false);

	// El popup no tiene precedente soft/underline (dropdown/popover/dialog/sheet solo exponen
	// solid/outline/glass) -- cualquier otro `Fieldset.variant` cae a "solid" para el popup, mismo
	// mapeo que Select.
	const popupVariant: ComboboxPopupVariant = variant === "outline" || variant === "glass" ? variant : "solid";
	const selectedValues = multiple ? (((controller.value as string[] | null) ?? []) as string[]) : [];

	function renderChipLabel(value: string) {
		if (!items) return value;
		const item = items.find((entry) => (entry as ComboboxOptionData).value === value);
		return (item as ComboboxOptionData | undefined)?.label ?? value;
	}

	let popupContent: ReactNode;
	if (items && isRenderFn<T>(children)) {
		const renderItem = children;
		popupContent = <BaseCombobox.List>{(item: T, index: number) => renderItem(item, index, items)}</BaseCombobox.List>;
	} else if (items) {
		popupContent = (
			<BaseCombobox.List>
				{(item: T) => {
					const option = item as ComboboxOptionData;
					return (
						<ComboboxOption key={option.value} value={option.value} disabled={option.disabled}>
							{option.label}
						</ComboboxOption>
					);
				}}
			</BaseCombobox.List>
		);
	} else {
		popupContent = children as ReactNode;
	}

	return (
		<BaseCombobox.Root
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
			<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} active={open} labelId={labelId} {...fieldsetProps}>
				<div className="flex flex-col gap-2xs w-full">
					<BaseCombobox.Input
						aria-labelledby={labelId}
						aria-required={isSchemaRequired(schema ?? z.any())}
						placeholder={placeholder}
						className={cn(comboboxInputVariants({ variant }))}
					/>
					{multiple && selectedValues.length > 0 && (
						<BaseCombobox.Chips className={cn(comboboxChipsRowVariants())}>
							{selectedValues.map((value) => (
								<BaseCombobox.Chip key={value} className={cn(chipVariants())}>
									{renderChipLabel(value)}
									<BaseCombobox.ChipRemove
										aria-label={t("removeChip")}
										className="inline-flex items-center justify-center rounded-full outline-none hover:bg-(--ui-bg)/20"
									>
										<X className="size-3" aria-hidden />
									</BaseCombobox.ChipRemove>
								</BaseCombobox.Chip>
							))}
						</BaseCombobox.Chips>
					)}
				</div>
			</Fieldset>
			<BaseCombobox.Portal>
				<BaseCombobox.Positioner className="z-50" sideOffset={6}>
					<BaseCombobox.Popup
						className={cn(
							"relative z-10 min-w-(--anchor-width) overflow-hidden rounded-md p-xs shadow-lg origin-(--transform-origin)",
							comboboxPopupVariants({ variant: popupVariant }),
							`color-${color}`,
							"transition-[opacity,transform] duration-(--duration-base) ease-emphasized",
							"data-starting-style:opacity-0 data-starting-style:scale-95",
							"data-ending-style:opacity-0 data-ending-style:scale-95",
							"motion-reduce:transition-none motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
						)}
					>
						<BaseCombobox.Empty>
							<span className={cn(comboboxEmptyVariants())}>{t("noResults")}</span>
						</BaseCombobox.Empty>
						{popupContent}
					</BaseCombobox.Popup>
				</BaseCombobox.Positioner>
			</BaseCombobox.Portal>
		</BaseCombobox.Root>
	);
}
