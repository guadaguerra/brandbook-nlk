"use client";
import { cn } from "@/helpers/cn";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { ReactNode, useId } from "react";
import { z } from "zod";
import { FieldError } from "../field-error";
import { isSchemaRequired } from "../helper";
import { useBaseUiControlBridge } from "../use-base-ui-control-bridge";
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
 * `useFormControl`. Standalone, sin `Fieldset` (mismo D-01 que la versión monolítica pre-split); NO
 * envuelve `<Field>` tampoco -- un `<label>` wrappeando múltiples radios no tiene la semántica
 * correcta (el click-to-focus de `<label>` solo sirve para UN control). El nombre accesible del grupo
 * se resuelve via `aria-labelledby` apuntando a un `<span>` propio (D-23), práctica ARIA estándar
 * para `role="radiogroup"`; el error se renderiza con `<FieldError>` bajo el grupo, mismo `id`
 * (`${name}-error`) que consume el `aria-describedby` del `BaseRadioGroup`.
 *
 * Content resolution (G-04, espeja `Select`): `items` + funcion `children` -> `items.map(children)`;
 * `items` sin funcion `children` -> auto-render via `Radio` (asumiendo shape `RadioOption`); sin
 * `items` -> `children` estatico tal cual (el caller escribió sus propios `<Radio>`).
 */
export function RadioGroup<T = RadioOption>({
	name,
	control,
	schema,
	items,
	children,
	label,
	required,
	orientation = "horizontal",
	color = "default",
	size = "md",
	variant = "soft",
	className,
	...props
}: RadioGroupProps<T>) {
	const resolvedSchema = schema ?? z.any();
	const bridge = useBaseUiControlBridge<string>(resolvedSchema, { name, control });
	const { controller } = bridge;

	const labelId = useId();
	const isRequired = required ?? isSchemaRequired(resolvedSchema);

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
		<div className="flex flex-col gap-2xs">
			{label && (
				<span id={labelId} className="text-label select-none">
					{label}
					{isRequired && <span className="text-danger">*</span>}
				</span>
			)}
			<RadioGroupContext.Provider value={{ color, size, variant, markAsTouched: bridge.onBlur }}>
				<BaseRadioGroup
					// `?? null` (nunca `undefined`): Base UI usa `useControlled` -- `undefined` significa
					// uncontrolled, y alternar entre ambos modos rompe el `reset()` (mismo criterio y mismo
					// cast `as never` que Select/Combobox: el tipo público no admite `null` pero el runtime sí).
					value={(controller.value ?? null) as never}
					onValueChange={(value: string) => bridge.onValueChange(value)}
					disabled={bridge.disabled}
					readOnly={bridge.readOnly}
					aria-labelledby={label ? labelId : undefined}
					aria-invalid={bridge.isInvalid}
					aria-describedby={bridge.isInvalid ? bridge.errorId : undefined}
					aria-required={isRequired}
					className={cn("flex", orientation === "vertical" ? "flex-col gap-xs" : "flex-row gap-md", `color-${color}`, className)}
					{...props}
				>
					{content}
				</BaseRadioGroup>
			</RadioGroupContext.Provider>
			{bridge.isInvalid && <FieldError store={controller.store} id={bridge.errorId} className="block text-label text-danger" />}
		</div>
	);
}
