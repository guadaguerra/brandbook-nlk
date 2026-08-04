"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { OtpField } from "@/components/forms";
import { useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * `OtpField` (D-14) -- paste multi-dígito, auto-advance entre slots y backspace-hacia-atrás
 * gestionados por `@base-ui/react/otp-field`. Dos demos: 6 slots con separador cada 3 (default) y
 * 4 slots sin separador, ambos bindeados via `useFormControl`, mismo patrón que `slider-section.tsx`.
 */
export function OtpFieldSection() {
	const codeControl = useFormControl(z.string().length(6, "forms.required").default(""));
	const pinControl = useFormControl(z.string().length(4, "forms.required").default(""));

	return (
		<Section title="OtpField — paste multi-dígito y auto-advance (D-14)">
			<Example title="Código de 6 dígitos" description="Pegá un código de 6 caracteres desde el portapapeles para ver el auto-fill de todos los slots de una vez.">
				<OtpField control={codeControl.store} length={6} label="Código de verificación" color="primary" />
			</Example>

			<Example title="PIN de 4 dígitos" description="length=4 -- sin separador visual (sólo aparece con length múltiplo de 3, ej. 6 → 123 456).">
				<OtpField control={pinControl.store} length={4} label="PIN" color="secondary" />
			</Example>
		</Section>
	);
}
