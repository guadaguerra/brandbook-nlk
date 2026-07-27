"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { Checkbox } from "@/components/forms";
import { useChangeValue, useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * `Checkbox` estilado (Base UI) enlazado al motor de forms. Standalone, sin `Fieldset` (D-01).
 * El demo indeterminate fuerza `indeterminate()` a mano (`control.store.getState()`, mismo patrón que
 * `fieldset-section.tsx`) para probar visualmente el dash real, sin introducir estado nuevo del motor.
 */
export function CheckboxSection() {
	const termsControl = useFormControl(
		z
			.boolean()
			.refine((value) => value === true, { message: "forms.required" })
			.default(false),
	);
	const indeterminateControl = useFormControl(z.boolean().default(false).meta({ indeterminate: true }));

	useChangeValue(termsControl.store, (state) => console.log("[checkbox-demo] value changed", state.value));

	return (
		<Section title="Checkbox — booleano con estado indeterminate">
			<Example title="Básico" description="Checkbox estilado sobre el motor de forms. El eje color acompaña al del Fieldset.">
				<div className="flex flex-wrap items-center gap-lg">
					<Checkbox control={termsControl.store} label="Accept terms" color="primary" />
					<Checkbox control={termsControl.store} label="Accept terms" color="secondary" />
					<Checkbox control={termsControl.store} label="Accept terms" color="accent" />
				</div>
			</Example>

			<Example title="Indeterminate" description="El estado indeterminate lo maneja el controller (dash real), no un prop directo.">
				<Checkbox control={indeterminateControl.store} label="Select all (indeterminate)" color="secondary" />
			</Example>
		</Section>
	);
}
