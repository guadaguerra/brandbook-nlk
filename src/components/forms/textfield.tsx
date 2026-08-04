"use client";
import { cn } from "@/helpers/cn";
import { NativeInput, NativeInputProps, NativeTextarea, NativeTextareaProps, useFormControl } from "@/modules/forms";
import { Eye, EyeOff, X } from "lucide-react";
import { useState } from "react";
import z from "zod";
import { Fieldset, FieldsetProps } from "./fieldset";
import { hasFieldValue } from "./helper";
import { textFieldVariants } from "./variants";

type ControlProps = Pick<NativeInputProps, "name" | "control" | "schema" | "mask" | "placeholder">;

// `startContent`/`endContent` ya son de primera clase: `FieldsetUtilsProps` no omite esas dos claves
// de `FieldsetProps`, así que fluyen sin cambios via el spread `{...props}` sobre `<Fieldset>` -- ver
// `<TextField startContent={...} />` en la sección "TextField" de `/ui/form/fieldset` (RESEARCH
// Pitfall 3, confirmado en este task sin reimplementar nada).
type FieldsetUtilsProps = Omit<FieldsetProps, "name" | "control">;

export type TextFieldProps = ControlProps &
	FieldsetUtilsProps & {
		/** Native input types, más el sentinel `"textarea"` que bifurca el render a `NativeTextarea`. */
		type?: NativeInputProps["type"] | "textarea";
		/** Une los dos `ref` nativos posibles -- resuelto por assertion en cada rama según `type`. */
		ref?: NativeInputProps["ref"] | NativeTextareaProps["ref"];
		/** `aria-label` del botón de mostrar/ocultar password -- Chip no tiene acceso directo a `useTranslations`, mismo criterio acá (`Chip.closeLabel`). Sólo aplica con `type="password"`. */
		passwordToggleLabel?: string;
		/** Opt-in: agrega un botón X que limpia el valor cuando hay contenido. No aplica a `type="password"` (evita conflicto visual con el toggle de visibilidad). Default `false`. */
		clearable?: boolean;
		/** `aria-label` del botón de limpiar -- mismo criterio i18n delegado que `passwordToggleLabel`/`Chip.closeLabel`. */
		clearLabel?: string;
	};

export function TextField({
	name,
	control,
	schema,
	type,
	mask,
	ref,
	variant,
	color = "default",
	placeholder,
	endContent,
	passwordToggleLabel,
	clearable = false,
	clearLabel,
	...props
}: TextFieldProps) {
	const controller = useFormControl(schema || z.any(), { name, control });
	const [showPassword, setShowPassword] = useState(false);

	const isPassword = type === "password";
	// `type` incluye el sentinel `"textarea"` (bifurca a `NativeTextarea` más abajo, nunca llega acá) --
	// el cast descarta esa rama para calzar con `NativeInputProps["type"]`.
	const resolvedType = isPassword ? (showPassword ? "text" : "password") : (type as NativeInputProps["type"]);

	const passwordToggle = isPassword && (
		<button
			type="button"
			aria-label={passwordToggleLabel}
			onClick={() => setShowPassword((prev) => !prev)}
			className="relative inline-flex items-center justify-center rounded-full outline-none hover:bg-(--ui-bg)/20 focus-visible:ring-2 focus-visible:ring-(--ui-divider) after:absolute after:-inset-4 after:content-['']"
		>
			{showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
		</button>
	);

	const clearButton = clearable && !isPassword && hasFieldValue(controller.value) && (
		<button
			type="button"
			aria-label={clearLabel}
			onClick={() => controller.setValue("")}
			className="relative inline-flex items-center justify-center rounded-full outline-none hover:bg-(--ui-bg)/20 focus-visible:ring-2 focus-visible:ring-(--ui-divider) after:absolute after:-inset-4 after:content-['']"
		>
			<X className="size-4" aria-hidden />
		</button>
	);

	const resolvedEndContent = passwordToggle || clearButton || endContent;

	return (
		<Fieldset name={controller.name.toString()} control={controller.store} variant={variant} color={color} endContent={resolvedEndContent} {...props}>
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
					type={resolvedType}
					mask={mask}
					placeholder={placeholder}
				/>
			)}
		</Fieldset>
	);
}
