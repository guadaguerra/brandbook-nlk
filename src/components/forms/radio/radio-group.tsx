"use client";
import { cn } from "@/helpers/cn";
import { useFormControl } from "@/modules/forms";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { ReactNode } from "react";
import { z } from "zod";
import { Radio } from "./radio";
import { RadioGroupContext, RadioGroupProps, RadioItemRenderFn, RadioOption } from "./types";

function isRenderFn<T>(children: ReactNode | RadioItemRenderFn<T> | undefined): children is RadioItemRenderFn<T> {
	return typeof children === "function";
}

/**
 * `RadioGroup` (contenedor) -- mitad "container" del compound split `RadioGroup`+`Radio` (D-18,
 * G-10), completando la API `items`/render-prop que 13-11 (Select) y 13-12 (Combobox) establecieron
 * para el tercer y último collection-style field. UN control por group (D-01) -- los `Radio` items
 * son dumb value carriers que leen `color`/`size`/`markAsTouched` via Context, nunca crean su propio
 * `useFormControl`. Standalone, sin `Fieldset` (mismo D-01 que la versión monolítica pre-split).
 *
 * Content resolution (G-04, espeja `Select`): `items` + funcion `children` -> `items.map(children)`;
 * `items` sin funcion `children` -> auto-render via `Radio` (asumiendo shape `RadioOption`); sin
 * `items` -> `children` estatico tal cual (el caller escribió sus propios `<Radio>`).
 */
export function RadioGroup<T = RadioOption>({ name, control, schema, items, children, orientation = "horizontal", color = "neutral", size = "md", className, ...props }: RadioGroupProps<T>) {
	const controller = useFormControl(schema ?? z.any(), { name, control });

	let content: ReactNode;
	if (items && isRenderFn<T>(children)) {
		content = items.map((item, index, array) => children(item, index, array));
	} else if (items) {
		content = items.map((item) => {
			const option = item as RadioOption;
			return (
				<Radio key={option.value} value={option.value} disabled={option.disabled}>
					{option.label}
				</Radio>
			);
		});
	} else {
		content = children as ReactNode;
	}

	return (
		<RadioGroupContext.Provider value={{ color, size, markAsTouched: () => !controller.isTouched && controller.markAsTouched() }}>
			<BaseRadioGroup
				value={controller.value}
				onValueChange={(value: string) => controller.setValue(value)}
				disabled={controller.isDisabled}
				readOnly={controller.isReadonly}
				className={cn("flex", orientation === "vertical" ? "flex-col gap-xs" : "flex-row gap-md", `color-${color}`, className)}
				{...props}
			>
				{content}
			</BaseRadioGroup>
		</RadioGroupContext.Provider>
	);
}
