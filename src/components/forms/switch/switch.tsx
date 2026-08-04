"use client";
import { cn } from "@/helpers/cn";
import { ControlStore } from "@/modules/forms";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { ComponentProps } from "react";
import { z, ZodType } from "zod";
import { Field } from "../field";
import { isSchemaRequired } from "../helper";
import { FieldColor, FieldSize } from "../types";
import { useBaseUiControlBridge } from "../use-base-ui-control-bridge";
import { switchRootVariants, switchThumbVariants } from "./variants";

export type SwitchProps = {
	name?: string;
	control?: ControlStore<boolean>;
	schema?: ZodType<boolean>;
	label?: React.ReactNode;
	color?: FieldColor;
	size?: FieldSize;

	/** Override manual de "requerido" -- gana sobre la derivación automática desde `schema` (D-24). */
	required?: boolean;
} & Omit<ComponentProps<"span">, "children">;

/**
 * `Switch` compone un Base UI `Switch.Root`/`Thumb` boolean-valued vinculado al motor reactivo --
 * NO envuelve `Fieldset` (D-01: estos tres toggles renderean standalone), pero SÍ envuelve `<Field>`
 * (D-16) para label+error+required. Bridging compartido via `useBaseUiControlBridge` (14-21). Antes
 * `Switch` no renderizaba ningún error (AUDIT §4.1) -- ahora `aria-invalid`/`aria-describedby`/
 * `aria-required` reales (D-23), con el error siempre visible bajo el control.
 */
export function Switch({ name, control, schema, label, color = "default", size = "md", required, className, ...props }: SwitchProps) {
	const resolvedSchema = schema ?? z.any();
	const bridge = useBaseUiControlBridge<boolean>(resolvedSchema, { name, control });
	const { controller } = bridge;

	const isRequired = required ?? isSchemaRequired(resolvedSchema);
	const resolvedColor = bridge.isInvalid ? "danger" : color;

	return (
		<Field name={name} control={controller.store} label={label} required={isRequired} className={className}>
			<BaseSwitch.Root
				checked={bridge.value ?? false}
				onCheckedChange={(checked) => bridge.onValueChange(checked)}
				disabled={bridge.disabled}
				readOnly={bridge.readOnly}
				onBlur={bridge.onBlur}
				aria-invalid={bridge.isInvalid}
				aria-describedby={bridge.isInvalid ? bridge.errorId : undefined}
				aria-required={isRequired}
				className={cn(switchRootVariants({ size }), `color-${resolvedColor}`)}
				{...props}
			>
				<BaseSwitch.Thumb className={cn(switchThumbVariants({ size }))} />
			</BaseSwitch.Root>
		</Field>
	);
}
