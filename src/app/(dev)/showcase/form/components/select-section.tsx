"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Select, SelectOption } from "@/components/forms";
import { Form, useFormControl, useFormObject } from "@/modules/forms";
import { z } from "zod";

const roleOptions: SelectOption[] = [
	{ value: "admin", label: "Admin" },
	{ value: "member", label: "Member" },
	{ value: "guest", label: "Guest" },
	{ value: "viewer", label: "Viewer (disabled)", disabled: true },
];

const tagOptions: SelectOption[] = [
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
			<Card>
				<CardContent className="flex flex-col gap-lg pt-lg">
					<div className="flex flex-col gap-2xs">
						<p className="text-label text-foreground/70">
							Standalone single-value <code>{'<Select control={roleControl.store} />'}</code>, sin ningun <code>{"<Form>"}</code> circundante -- el Trigger muestra el
							label de la opcion elegida y el ring del Fieldset persiste (<code>data-active</code>) mientras el popup esta abierto.
						</p>
						<Select control={roleControl.store} options={roleOptions} variant="outline" label="Role (standalone)" placeholder="Choose a role" />
					</div>

					<div className="flex flex-col gap-md">
						<p className="text-label text-foreground/70">
							Objeto <code>useFormObject</code> con <code>tags: z.array(z.string()).and(z.array(z.string())).default([])</code> (escape hatch Wave-0, 13-01) -- dos{" "}
							<code>{'<Select multiple name="tags" />'}</code> sincronizan contra el MISMO control reactivo. Si el motor lo nesteara como <code>FormArray</code> esta
							interaccion tiraria en runtime (<code>controller.markAsTouched is not a function</code>) -- la ausencia de ese error ES la prueba de regresion.
						</p>
						<Form store={tagsForm.store} action={submitTagsDemo} onSuccess={handleTagsSuccess} className="flex flex-col gap-md">
							{({ isSubmitting }) => (
								<>
									<Select multiple name="tags" options={tagOptions} variant="solid" label="Tags (default summary)" placeholder="Select tags" />
									<Select
										multiple
										name="tags"
										options={tagOptions}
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
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
