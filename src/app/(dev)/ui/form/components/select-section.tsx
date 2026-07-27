"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { Button } from "@/components/button";
import { Select, SelectOption, SelectOptionData } from "@/components/forms";
import { Form, useChangeValue, useFormControl, useFormObject } from "@/modules/forms";
import { z } from "zod";

const roleOptions: SelectOptionData[] = [
	{ value: "admin", label: "Admin" },
	{ value: "member", label: "Member" },
	{ value: "guest", label: "Guest" },
	{ value: "viewer", label: "Viewer (disabled)", disabled: true },
];

const tagOptions: SelectOptionData[] = [
	{ value: "frontend", label: "Frontend" },
	{ value: "backend", label: "Backend" },
	{ value: "design", label: "Design" },
	{ value: "devops", label: "DevOps" },
	{ value: "qa", label: "QA" },
];

/**
 * Shape del campo multi-select del demo 2. Wave-0-verified escape hatch (13-01-SUMMARY.md): la
 * autointerseccion fuerza `getSchemaKind` a clasificar como `scalar` -- el campo materializa como
 * `FormControl<string[]>`, NO como un `FormArray` anidado (D-36), dentro de un `useFormObject` shape.
 */
const SelectTagsDemoBody = z.object({
	tags: z.array(z.string()).and(z.array(z.string())).default([]),
});
type SelectTagsDemoBody = z.input<typeof SelectTagsDemoBody>;

/**
 * Simula el contrato `safe()` (`[error, data]`) sin round-trip al server -- el demo solo necesita
 * probar que el `onSuccess` de `<Form>` recibe el array agregado sin que el motor lo trate como
 * `FormArray` (si estuviera nesteado, `controller.setValue`/`markAsTouched` tirarian en runtime).
 */
async function submitTagsDemo(data: SelectTagsDemoBody): Promise<[null, SelectTagsDemoBody]> {
	return [null, data];
}

export function SelectSection() {
	// Demo 1: standalone single-value Select -- useFormControl crea el control en el cuerpo del
	// componente (mismo entrypoint que `control-section.tsx`), el MISMO store se pasa a `Select`.
	const roleControl = useFormControl(z.string().min(1, "forms.required").default(""));

	// G-01: el demo standalone no tiene submit button para observar su valor -- loguea cada cambio
	// via useChangeValue (mismo patron que `toggles-section.tsx`'s useEffect para indeterminateControl).
	useChangeValue(roleControl.store, (state) => console.log("[select-demo] standalone value changed", state.value));

	// Demo 2: object form con el campo multi-select del escape hatch. Dos `<Select multiple
	// name="tags">` sincronizan contra el MISMO control por nombre (mismo patron que el Select/Radio
	// "role" de `forms-section.tsx`) -- uno con el summary default (lista comma-joined), otro con
	// `summary={(count) => ...}`.
	const tagsForm = useFormObject(SelectTagsDemoBody);

	function handleTagsSuccess(data: SelectTagsDemoBody) {
		console.log("[select-demo] multi-select submit (not nested as FormArray)", data.tags);
	}

	return (
		<Section title="Select (Fieldset-head + Base UI select, single + multi)">
			<Example
				title="Standalone single-value"
				description={
					<>
						<code>{"<Select control={roleControl.store} />"}</code> sin ningún <code>{"<Form>"}</code> circundante — el Trigger muestra el label de la opción elegida y
						el ring del Fieldset persiste (<code>data-active</code>) mientras el popup está abierto.
					</>
				}
			>
				<Select control={roleControl.store} items={roleOptions} variant="outline" label="Role (standalone)" placeholder="Choose a role" />
			</Example>

			<Example
				title="Multi-select en un objeto"
				description={
					<>
						Objeto <code>useFormObject</code> con <code>tags: z.array(z.string()).and(z.array(z.string())).default([])</code> (escape hatch Wave-0, 13-01) — dos{" "}
						<code>{'<Select multiple name="tags" />'}</code> sincronizan contra el MISMO control reactivo. La ausencia del error{" "}
						<code>controller.markAsTouched is not a function</code> ES la prueba de regresión.
					</>
				}
			>
				<Form store={tagsForm.store} action={submitTagsDemo} onSuccess={handleTagsSuccess} className="flex flex-col gap-md">
					{({ isSubmitting }) => (
						<>
							<Select multiple name="tags" items={tagOptions} variant="solid" label="Tags (default summary)" placeholder="Select tags" />
							<Select
								multiple
								name="tags"
								items={tagOptions}
								variant="soft"
								label="Tags (custom summary)"
								placeholder="Select tags"
								summary={(count) => `${count} selected`}
							/>
							<Button type="submit" disabled={isSubmitting} color="primary" className="self-start">
								{isSubmitting ? "Submitting..." : "Log selected tags"}
							</Button>
						</>
					)}
				</Form>
			</Example>

			<Example
				title="Render-prop vs children estáticos (G-04)"
				description={
					<>
						<code>items</code> + función <code>children</code> render-prop (contenido custom por item) y <code>{"<SelectOption>"}</code> estático sin <code>items</code>{" "}
						coexisten como call-sites separados del mismo <code>Select</code>.
					</>
				}
			>
				<div className="flex flex-col gap-md">
					<Select items={tagOptions} variant="outline" label="Tags (render-prop children)" placeholder="Select a tag">
						{(item) => (
							<SelectOption key={item.value} value={item.value}>
								{item.label} ★
							</SelectOption>
						)}
					</Select>
					<Select variant="outline" label="Static children (no items prop)" placeholder="Select a letter">
						<SelectOption value="a">A</SelectOption>
						<SelectOption value="b">B</SelectOption>
						<SelectOption value="c">C</SelectOption>
					</Select>
				</div>
			</Example>
		</Section>
	);
}
