"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { ComponentProps } from "react";
import { z, ZodType } from "zod";
import { FieldColor, FieldSize } from "../types";
import { switchRootVariants, switchThumbVariants } from "./variants";

export type SwitchProps = {
	name?: string;
	control?: ControlStore<boolean>;
	schema?: ZodType<boolean>;
	label?: React.ReactNode;
	color?: FieldColor;
	size?: FieldSize;
} & Omit<ComponentProps<"span">, "children">;

/**
 * `Switch` compone un Base UI `Switch.Root`/`Thumb` boolean-valued vinculado al motor reactivo --
 * NO envuelve `Fieldset` (D-01: estos tres toggles renderean standalone, control + label inline).
 */
export function Switch({ name, control, schema, label, color = "neutral", size = "md", className, ...props }: SwitchProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });

	return (
		<label className="inline-flex items-center gap-xs">
			<BaseSwitch.Root
				checked={controller.value ?? false}
				onCheckedChange={(checked) => controller.setValue(checked)}
				disabled={controller.isDisabled}
				readOnly={controller.isReadonly}
				onBlur={() => !controller.isTouched && controller.markAsTouched()}
				className={cn(switchRootVariants({ size }), `color-${color}`, className)}
				{...props}
			>
				<BaseSwitch.Thumb className={cn(switchThumbVariants({ size }))} />
			</BaseSwitch.Root>
			{label && <span className="text-label">{label}</span>}
		</label>
	);
}
