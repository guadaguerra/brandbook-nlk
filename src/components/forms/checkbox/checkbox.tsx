"use client";
import { cn } from "@/helpers/cn";
import { ControlStore } from "@/modules/forms";
import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { Check, Minus } from "lucide-react";
import { ComponentProps } from "react";
import { z, ZodType } from "zod";
import { Field } from "../field";
import { isSchemaRequired } from "../helper";
import { FieldColor, FieldSize, FieldVariant } from "../types";
import { useBaseUiControlBridge } from "../use-base-ui-control-bridge";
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

	/** Override manual de "requerido" -- gana sobre la derivación automática desde `schema` (D-24). */
	required?: boolean;
} & Omit<ComponentProps<"span">, "children">;

/**
 * `Checkbox` (estilado) compone un Base UI `Checkbox.Root`/`Indicator` boolean-valued vinculado al
 * motor reactivo -- standalone, sin `Fieldset` (D-01), envuelto en `<Field>` (D-16) para label+error+
 * required. Bridging compartido via `useBaseUiControlBridge` (14-21) reemplaza el `useFormControl`
 * manual. `aria-invalid`/`aria-describedby`/`aria-required` reales (D-23) -- el error se muestra
 * SIEMPRE como texto visible bajo el control, ya no detrás de un ícono `Info` con overlay-on-hover
 * inaccesible (D-23, ver AUDIT §4.1).
 */
export function Checkbox({ name, control, schema, label, variant = "soft", color = "default", size, required, className, ...props }: CheckboxProps) {
	const resolvedSchema = schema ?? z.any();
	const bridge = useBaseUiControlBridge<boolean>(resolvedSchema, { name, control });
	const { controller } = bridge;

	const isRequired = required ?? isSchemaRequired(resolvedSchema);
	const resolvedColor = bridge.isInvalid ? "danger" : color;

	return (
		<Field name={name} control={controller.store} label={label} required={isRequired} className={className}>
			<BaseCheckbox.Root
				checked={bridge.value ?? false}
				indeterminate={controller.isIndeterminate}
				onCheckedChange={(checked) => bridge.onValueChange(checked)}
				disabled={bridge.disabled}
				readOnly={bridge.readOnly}
				onBlur={bridge.onBlur}
				aria-invalid={bridge.isInvalid}
				aria-describedby={bridge.isInvalid ? bridge.errorId : undefined}
				aria-required={isRequired}
				className={cn(checkboxRootVariants({ variant, size }), `color-${resolvedColor}`)}
				{...props}
			>
				<BaseCheckbox.Indicator className={checkboxIndicatorVariants({ variant, size })}>
					{controller.isIndeterminate ? <Minus className="size-3" aria-hidden /> : <Check className="size-3" aria-hidden />}
				</BaseCheckbox.Indicator>
			</BaseCheckbox.Root>
		</Field>
	);
}
