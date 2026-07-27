"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { Radio, RadioGroup, RadioOption } from "@/components/forms";
import { useChangeValue, useFormControl } from "@/modules/forms";
import { z } from "zod";

const roleOptions: RadioOption[] = [
	{ value: "admin", label: "Admin" },
	{ value: "member", label: "Member" },
	{ value: "guest", label: "Guest", disabled: true },
];

/**
 * `RadioGroup` (Base UI) enlazado al motor de forms. Standalone, sin `Fieldset` (D-01).
 * Los ejes color/size se comparten por contexto desde `RadioGroup`.
 */
export function RadioSection() {
	const horizontalControl = useFormControl(z.string().default("member"));
	const verticalControl = useFormControl(z.string().default("member"));
	const childrenControl = useFormControl(z.string().default("member"));

	useChangeValue(horizontalControl.store, (state) => console.log("[radio-demo] value changed", state.value));

	return (
		<Section title="Radio — grupo de opciones (Base UI estilado)">
			<Example title="Horizontal (data-driven)" description="Grupo horizontal poblado con la prop items; la tercera opción está deshabilitada.">
				<RadioGroup control={horizontalControl.store} items={roleOptions} orientation="horizontal" color="accent" />
			</Example>

			<Example title="Vertical (data-driven)" description="Mismo grupo con orientation=vertical.">
				<RadioGroup control={verticalControl.store} items={roleOptions} orientation="vertical" color="accent" />
			</Example>

			<Example title="Children estáticos (sin items, G-04)" description="Opciones declaradas como <Radio value=…> en lugar de la prop items.">
				<RadioGroup control={childrenControl.store} orientation="horizontal" color="accent">
					<Radio value="admin">Admin</Radio>
					<Radio value="member">Member</Radio>
				</RadioGroup>
			</Example>
		</Section>
	);
}
