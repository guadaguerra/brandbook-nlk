"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { TextField } from "@/components/forms/textfield";
import { useChangeValue, useFormControl } from "@/modules/forms";
import { z } from "zod";

export function ControlSection() {
	// Entrypoint 1: useFormControl(schema) construye el control directamente, sin ningun <Form>
	// circundante. El error se renderea afuera via el componente `Err` compartido (D-15: los
	// natives son input-only, el error se muestra con un componente dedicado).
	const emailControl = useFormControl(z.email("forms.required").default(""));

	useChangeValue(emailControl.store, (state, prevState) => {
		console.log("-------- Email (standalone useChangeValue) --------");
		console.log(" Email (standalone value):", state.value, " | prevState:", prevState.value);
		console.log(" Email (standalone status):", state.status, " | prevState:", prevState.status);
		console.log(" Email (standalone error):", state.error, " | prevState:", prevState.error);
		console.log(" Email (standalone touched):", state.isTouched, " | prevState:", prevState.isTouched);
		console.log(" Email (standalone dirty):", state.isDirty, " | prevState:", prevState.isDirty);
		console.log("--------------------------------------------------");
	});

	return (
		<Section title="Standalone control (useFormControl outside <Form>)">
			<Example
				title="Entrypoint 1 — useFormControl(schema)"
				description={
					<>
						<code>useFormControl(schema)</code> crea el control en el cuerpo del componente; el MISMO store se pasa al <code>Input</code> y al <code>Fieldset</code>{" "}
						(bindean al control independientemente). Vitrina de variedad: <code>{'variant="outline"'}</code> + label flotante (<code>{'labelPosition="inside"'}</code>).
					</>
				}
			>
				<TextField
					control={emailControl.store}
					variant="outline"
					labelPosition="inside"
					size="lg"
					label="Email (standalone)"
					placeholder="Standalone via useFormControl"
				></TextField>
			</Example>

			<Example
				title="Entrypoint 2 — <Input schema={...} />"
				description={
					<>
						<code>{"<Input schema={...} />"}</code> crea su propio control internamente (sin <code>useFormControl</code> explicito en el caller). Es el patron
						standalone documentado en el propio JSDoc de <code>Input</code>. El error de este campo es interno-only (headless, D-15) -- no se renderea afuera, a
						diferencia del entrypoint 1. Vitrina de variedad: <code>{'variant="soft"'}</code>.
					</>
				}
			>
				{/* El Input es dueño de su propio control interno; no hay store externo que bindear al box.
					Por eso el Fieldset va SIN name/control -- decorativo (variant + label), sin error externo (D-15). */}
				<TextField
					schema={z.string().min(2, "forms.min_length").default("")}
					placeholder="Standalone via schema prop (Input owns its own control)"
					variant="outline"
					labelPosition="inside"
					color="primary"
					size="lg"
					label="Min length 2 (schema-owned)"
				/>
			</Example>
		</Section>
	);
}
