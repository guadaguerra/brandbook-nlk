"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import { Minus, Plus } from "lucide-react";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { textFieldVariants } from "../variants";
import { numberFieldButtonVariants, numberFieldGroupVariants } from "./variants";
import { NumberFieldColor, NumberFieldSize } from "./types";

type ControlProps = {
	name?: string;
	control?: ControlStore<number>;
	schema?: ZodType<number>;
};

type FieldsetUtilsProps = Omit<FieldsetProps, "name" | "control" | "children" | "color" | "size">;

export type NumberFieldProps = ControlProps &
	FieldsetUtilsProps & {
		/** Reenviado directo a `NumberField.Root` -- Base UI deja el rango abierto por default. */
		min?: number;
		/** Reenviado directo a `NumberField.Root` -- Base UI deja el rango abierto por default. */
		max?: number;
		/** Reenviado directo a `NumberField.Root` -- default `1` (mismo default nativo de Base UI). */
		step?: number;
		/** Incremento al sostener `shift` -- reenviado a `NumberField.Root`, default `10` (nativo). */
		largeStep?: number;
		color?: NumberFieldColor;
		size?: NumberFieldSize;
	};

/**
 * `NumberField` (D-14) compone `Fieldset` a la cabeza (D-15, mismo patrón exacto que `TextField`/
 * `Slider` -- 14-27: box+label+error+required aportados por el head, `Fieldset` SÍ aporta el box
 * completo acá) con `@base-ui/react/number-field`, bindeado al motor vía
 * `useFormControl(schema ?? z.any(), { name, control })`. `step`/`largeStep` (shift sostenido) y el
 * scrub-area (arrastre horizontal sobre el input para cambiar el valor) los resuelve Base UI
 * nativamente -- el wrapper sólo estiliza `NumberField.Group` (Decrement/Input/Increment), reusando
 * `textFieldVariants` para el Input (mismo tratamiento visual que `TextField`).
 */
export function NumberField({ name, control, schema, min, max, step = 1, largeStep, variant, color = "default", size = "md", required, ...props }: NumberFieldProps) {
	const resolvedSchema = schema ?? z.any();
	const controller = useFormControl(resolvedSchema, { name, control });

	const isRequired = required ?? isSchemaRequired(resolvedSchema);

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} size={size} required={isRequired} {...props}>
			<BaseNumberField.Root
				value={controller.value as number | null}
				onValueChange={(value) => controller.setValue(value as number)}
				onValueCommitted={() => {
					if (!controller.isTouched) controller.markAsTouched();
				}}
				min={min}
				max={max}
				step={step}
				largeStep={largeStep}
				required={isRequired}
				disabled={controller.isDisabled}
				readOnly={controller.isReadonly}
				className="w-full"
			>
				<BaseNumberField.Group className={numberFieldGroupVariants()}>
					<BaseNumberField.Decrement className={numberFieldButtonVariants}>
						<Minus className="size-3.5" aria-hidden />
					</BaseNumberField.Decrement>
					<BaseNumberField.ScrubArea className="min-w-0 flex-1 cursor-ew-resize">
						<BaseNumberField.Input className={cn(textFieldVariants({ variant }), "text-center")} />
					</BaseNumberField.ScrubArea>
					<BaseNumberField.Increment className={numberFieldButtonVariants}>
						<Plus className="size-3.5" aria-hidden />
					</BaseNumberField.Increment>
				</BaseNumberField.Group>
			</BaseNumberField.Root>
		</Fieldset>
	);
}
