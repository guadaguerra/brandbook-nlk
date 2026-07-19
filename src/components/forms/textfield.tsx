import { cn } from "@/helpers/cn";
import { NativeInput, NativeInputProps, NativeTextarea, NativeTextareaProps, useFormControl } from "@/modules/forms";
import z from "zod";
import { Fieldset, FieldsetProps } from "./fieldset";
import { textFieldVariants } from "./variants";

type ControlProps = Pick<NativeInputProps, "name" | "control" | "schema" | "mask" | "placeholder">;

type FieldsetUtilsProps = Omit<FieldsetProps, "name" | "control">;

export type TextFieldProps = ControlProps &
	FieldsetUtilsProps & {
		/** Native input types, más el sentinel `"textarea"` que bifurca el render a `NativeTextarea`. */
		type?: NativeInputProps["type"] | "textarea";
		/** Une los dos `ref` nativos posibles -- resuelto por assertion en cada rama según `type`. */
		ref?: NativeInputProps["ref"] | NativeTextareaProps["ref"];
	};

export function TextField({ name, control, schema, type, mask, ref, variant, color = "neutral", placeholder, ...props }: TextFieldProps) {
	const controller = useFormControl(schema || z.any(), { name, control });

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} {...props}>
			{type === "textarea" ? (
				<NativeTextarea
					ref={ref as NativeTextareaProps["ref"]}
					className={cn(textFieldVariants({ variant }))}
					name={controller.name.toString()}
					control={controller.store}
					placeholder={placeholder}
				/>
			) : (
				<NativeInput
					ref={ref as NativeInputProps["ref"]}
					className={cn(textFieldVariants({ variant }))}
					name={controller.name.toString()}
					control={controller.store}
					type={type}
					mask={mask}
					placeholder={placeholder}
				/>
			)}
		</Fieldset>
	);
}
