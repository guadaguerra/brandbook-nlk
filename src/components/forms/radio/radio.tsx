"use client";
import { cn } from "@/helpers/cn";
import { ControlStore, useFormControl } from "@/modules/forms";
import { Radio as BaseRadio } from "@base-ui/react/radio";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { ComponentProps } from "react";
import { z, ZodType } from "zod";
import { FieldColor, FieldSize } from "../types";
import { radioIndicatorDotVariants, radioRootVariants } from "./variants";

export type RadioOption = {
	value: string;
	label: React.ReactNode;
	disabled?: boolean;
};

export type RadioProps = {
	name?: string;
	control?: ControlStore;
	schema?: ZodType<string>;
	options: RadioOption[];
	orientation?: "horizontal" | "vertical";
	color?: FieldColor;
	size?: FieldSize;
} & Omit<ComponentProps<"div">, "children" | "defaultValue">;

/**
 * `Radio` (estilado) compone un Base UI `RadioGroup` (componente único, NO namespace) + `Radio.Root`/
 * `Indicator` (namespace) -- UN control compartido discriminado por el `value` de cada item,
 * mirroreando el patrón ya existente de `NativeRadio` (múltiples inputs, un control por `name`).
 * Standalone, sin `Fieldset` (D-01).
 *
 * Blur: `RadioGroup` no surface un evento group-level superior (verificado contra `RadioGroup.d.ts`
 * en planning -- no expone ningún `onBlur`/`onGroupBlur` propio); cada `Radio.Root` (item) recibe su
 * propio `onBlur`, igual que cada `NativeRadio` individual ya hace.
 */
export function Radio({ name, control, schema, options, orientation = "horizontal", color = "neutral", size = "md", className, ...props }: RadioProps) {
	const controller = useFormControl(schema ?? z.any(), { name, control });

	return (
		<BaseRadioGroup
			value={controller.value}
			onValueChange={(value: string) => controller.setValue(value)}
			disabled={controller.isDisabled}
			readOnly={controller.isReadonly}
			className={cn("flex", orientation === "vertical" ? "flex-col gap-xs" : "flex-row gap-md", `color-${color}`, className)}
			{...props}
		>
			{options.map((opt) => (
				<label key={opt.value} className="inline-flex items-center gap-2xs">
					<BaseRadio.Root
						value={opt.value}
						disabled={opt.disabled}
						onBlur={() => !controller.isTouched && controller.markAsTouched()}
						className={cn(radioRootVariants({ size }))}
					>
						<BaseRadio.Indicator className={cn(radioIndicatorDotVariants({ size }))} />
					</BaseRadio.Root>
					<span className="text-label">{opt.label}</span>
				</label>
			))}
		</BaseRadioGroup>
	);
}
