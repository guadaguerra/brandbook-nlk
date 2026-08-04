"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { Switch } from "@/components/forms";
import { useChangeValue, useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * `Switch` estilado (Base UI) enlazado al motor de forms. Standalone, sin `Fieldset` (D-01).
 * G-01: no submitea vía `<Form>` — loguea cada cambio con `useChangeValue`.
 */
export function SwitchSection() {
	const sizeControl = useFormControl(z.boolean().default(false));
	const colorControl = useFormControl(z.boolean().default(true));

	useChangeValue(sizeControl.store, (state) => console.log("[switch-demo] value changed", state.value));

	return (
		<Section title="Switch — toggle booleano (Base UI estilado)">
			<Example title="Tamaños" description="El mismo control reactivo compartido entre los tres tamaños (sm / md / lg).">
				<div className="flex flex-wrap items-center gap-lg">
					<Switch control={sizeControl.store} label="Notifications" color="primary" size="sm" />
					<Switch control={sizeControl.store} label="Notifications" color="primary" size="md" />
					<Switch control={sizeControl.store} label="Notifications" color="primary" size="lg" />
				</div>
			</Example>

			<Example title="Colores" description="Eje color del Fieldset: default · primary · secondary · accent.">
				<div className="flex flex-wrap items-center gap-lg">
					<Switch control={colorControl.store} label="Default" color="default" />
					<Switch control={colorControl.store} label="Primary" color="primary" />
					<Switch control={colorControl.store} label="Secondary" color="secondary" />
					<Switch control={colorControl.store} label="Accent" color="accent" />
				</div>
			</Example>
		</Section>
	);
}
