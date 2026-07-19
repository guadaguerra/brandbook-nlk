import { cn } from "@/helpers/cn";
import { NativeInput, NativeInputProps, useFormControl } from "@/modules/forms";
import z from "zod";
import { Fieldset, FieldsetProps } from "./fieldset";
import { textFieldVariants } from "./variants";

type ControlProps = Pick<NativeInputProps, "name" | "type" | "control" | "schema" | "mask" | "ref" | "placeholder">;

type FieldsetUtilsProps = Omit<FieldsetProps, "name" | "control">;

export type TextFieldProps = ControlProps & FieldsetUtilsProps;

export function TextField({ name, control, schema, type, mask, ref, variant, color = "neutral", placeholder, ...props }: TextFieldProps) {
	const controller = useFormControl(schema || z.any(), { name, control });

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} {...props}>
			<NativeInput
				ref={ref}
				className={cn(textFieldVariants({ variant }))}
				name={controller.name.toString()}
				control={controller.store}
				type={type}
				mask={mask}
				placeholder={placeholder}
			/>
		</Fieldset>
	);
}
