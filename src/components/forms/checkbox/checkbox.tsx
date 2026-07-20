"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";
import { ComponentProps } from "react";
import { z, ZodType } from "zod";
import { FieldColor, FieldSize, FieldVariant } from "../types";
import { checkboxIndicatorVariants, checkboxRootVariants } from "./variants";

type CheckboxVariant = Exclude<FieldVariant, "underline">;

export type CheckboxProps = {
	name?: string;

	control?: ControlStore<boolean>;

	schema?: ZodType<boolean>;

	label?: React.ReactNode;

	variant?: CheckboxVariant;

	color?: FieldColor;

	size?: FieldSize;
} & Omit<ComponentProps<"span">, "children">;

/**
 * `Checkbox` (estilado) compone un Base UI `Checkbox.Root`/`Indicator` boolean-valued vinculado al
 * motor reactivo -- standalone, sin `Fieldset` (D-01). Primer consumidor real de
 * `controller.isIndeterminate` (ya existente en el motor, nunca antes wireado a UI).
 */
export function Checkbox({ name, control, schema, label, variant, color = "neutral", size, className, ...props }: CheckboxProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });

	const resolvedColor = controller.error ? "danger" : color;

	return (
		<label data-has-error={!!controller.error} className="group inline-flex items-center gap-xs">
			<BaseCheckbox.Root
				checked={controller.value ?? false}
				indeterminate={controller.isIndeterminate}
				onCheckedChange={(checked) => controller.setValue(checked)}
				disabled={controller.isDisabled}
				readOnly={controller.isReadonly}
				onBlur={() => !controller.isTouched && controller.markAsTouched()}
				className={cn(checkboxRootVariants({ variant, size }), `color-${resolvedColor}`, className)}
				{...props}
			>
				<BaseCheckbox.Indicator className={checkboxIndicatorVariants({ variant, size })}>
					{controller.isIndeterminate ? <Minus className="size-3" aria-hidden /> : <Check className="size-3" aria-hidden />}
				</BaseCheckbox.Indicator>
			</BaseCheckbox.Root>
			{label && <span className="text-label select-none">{label}</span>}
		</label>
	);
}
