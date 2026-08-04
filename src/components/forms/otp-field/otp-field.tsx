"use client";
import { ControlStore, useFormControl } from "@/modules/forms";
import { OTPFieldPreview } from "@base-ui/react/otp-field";
import { ReactNode } from "react";
import { z, ZodType } from "zod";
import { Fieldset, FieldsetProps } from "../fieldset";
import { isSchemaRequired } from "../helper";
import { otpFieldInputVariants, otpFieldSeparatorVariants } from "./variants";
import { OtpFieldColor, OtpFieldSize } from "./types";

type ControlProps = {
	name?: string;
	control?: ControlStore<string>;
	schema?: ZodType<string>;
};

// `variant` NO forma parte de la superficie pública -- `Fieldset` se fija en `"soft"` (ver JSDoc del
// componente), a diferencia de `NumberField`/`TextField` (D-15, box completo configurable).
type FieldsetUtilsProps = Omit<FieldsetProps, "name" | "control" | "children" | "color" | "size" | "variant">;

export type OtpFieldProps = ControlProps &
	FieldsetUtilsProps & {
		/** Número de slots del código -- default `6`. */
		length?: number;
		color?: OtpFieldColor;
		size?: OtpFieldSize;
	};

/**
 * `OtpField` (D-14 -- naming propio FIJADO, ver 14-28 `<interfaces>` para el naming descartado)
 * compone `Fieldset` a la cabeza (D-15) con `@base-ui/react/otp-field` (namespace `OTPFieldPreview`,
 * naming del re-export -- la API es estable), bindeado al motor vía
 * `useFormControl(schema ?? z.any(), { name, control })`. A diferencia de `TextField`/`NumberField`
 * (superficie completa configurable, D-15), acá `Fieldset` queda fijo en `variant="soft"` -- cada
 * slot YA es su propia caja con borde propio (`otpFieldInputVariants`), envolverlos en el box
 * sólido/outline completo de `Fieldset` duplicaría el borde; `"soft"` aporta sólo el tinte de fondo
 * + label/error/required sin un segundo borde compitiendo visualmente.
 *
 * Paste multi-dígito, auto-advance entre slots y backspace-hacia-atrás los gestiona
 * `OTPFieldPreview.Root`/`Input` internamente (composite list + `useCompositeListItem` resuelve el
 * `index` de cada slot por orden de render, sin prop explícito) -- CERO `onKeyDown` propio.
 */
export function OtpField({ name, control, schema, length = 6, color = "default", size = "md", required, ...props }: OtpFieldProps) {
	const resolvedSchema = schema ?? z.any();
	const controller = useFormControl(resolvedSchema, { name, control });

	const isRequired = required ?? isSchemaRequired(resolvedSchema);

	const slots: ReactNode[] = Array.from({ length }).flatMap((_, index) => {
		const nodes: ReactNode[] = [<OTPFieldPreview.Input key={`input-${index}`} className={otpFieldInputVariants({ size })} />];
		// Separador cada 3 slots (`123 456`) SOLO cuando `length` agrupa parejo en múltiplos de 3, nunca
		// después del último -- con `length=4` no hay separador (`123 4` no es un agrupado OTP razonable).
		if (length % 3 === 0 && (index + 1) % 3 === 0 && index !== length - 1) {
			nodes.push(<OTPFieldPreview.Separator key={`sep-${index}`} orientation="vertical" className={otpFieldSeparatorVariants({ size })} />);
		}
		return nodes;
	});

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant="soft" color={color} required={isRequired} {...props}>
			<OTPFieldPreview.Root
				value={(controller.value as string | null) ?? ""}
				onValueChange={(value) => {
					controller.setValue(value as string);
					if (!controller.isTouched) controller.markAsTouched();
				}}
				length={length}
				required={isRequired}
				disabled={controller.isDisabled}
				readOnly={controller.isReadonly}
				className="flex items-center gap-2xs"
			>
				{slots}
			</OTPFieldPreview.Root>
		</Fieldset>
	);
}
