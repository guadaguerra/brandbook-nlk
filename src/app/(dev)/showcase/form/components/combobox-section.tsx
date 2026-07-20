"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Combobox, ComboboxOptionData } from "@/components/forms";
import { Form, useFormControl, useFormObject } from "@/modules/forms";
import { z } from "zod";

const languageOptions: ComboboxOptionData[] = [
	{ value: "typescript", label: "TypeScript" },
	{ value: "javascript", label: "JavaScript" },
	{ value: "python", label: "Python" },
	{ value: "rust", label: "Rust" },
	{ value: "go", label: "Go" },
	{ value: "java", label: "Java" },
	{ value: "csharp", label: "C#" },
	{ value: "swift", label: "Swift" },
	{ value: "kotlin", label: "Kotlin" },
	{ value: "ruby", label: "Ruby (disabled)", disabled: true },
];

const skillOptions: ComboboxOptionData[] = [
	{ value: "frontend", label: "Frontend" },
	{ value: "backend", label: "Backend" },
	{ value: "design", label: "Design" },
	{ value: "devops", label: "DevOps" },
	{ value: "qa", label: "QA" },
	{ value: "data", label: "Data" },
];

/**
 * Shape del campo multi-value del demo 2. Mismo escape hatch Wave-0-verified (13-01-SUMMARY.md,
 * proven en produccion real por 13-05's Select showcase) usado por `Select multiple` -- la
 * autointerseccion fuerza `getSchemaKind` a clasificar como `scalar`, el campo materializa como
 * `FormControl<string[]>`, NO como `FormArray` anidado (D-36), dentro de un `useFormObject` shape.
 */
const ComboboxSkillsDemoBody = z.object({
	skills: z.array(z.string()).and(z.array(z.string())).default([]),
});
type ComboboxSkillsDemoBody = z.input<typeof ComboboxSkillsDemoBody>;

/**
 * Simula el contrato `safe()` (`[error, data]`) sin round-trip al server -- el demo solo necesita
 * probar que el `onSuccess` de `<Form>` recibe el array agregado de chips seleccionados.
 */
async function submitSkillsDemo(data: ComboboxSkillsDemoBody): Promise<[null, ComboboxSkillsDemoBody]> {
	return [null, data];
}

export function ComboboxSection() {
	// Demo 1: standalone single-value Combobox -- lista mas grande (10 items) para demostrar el
	// filtrado por texto (built-in de Base UI) sin resetear el cursor ni el texto tipeado.
	const languageControl = useFormControl(z.string().min(1, "forms.required").default(""));

	// Demo 2: object form con el campo multi-value del escape hatch, renderizado como chips nativos
	// removibles (D-10).
	const skillsForm = useFormObject(ComboboxSkillsDemoBody);

	function handleSkillsSuccess(data: ComboboxSkillsDemoBody) {
		console.log("[combobox-demo] multi-select submit (native chips)", data.skills);
	}

	return (
		<Section title="Combobox (Fieldset-head + Base UI combobox, filterable + native chips)">
			<Card>
				<CardContent className="flex flex-col gap-lg pt-lg">
					<div className="flex flex-col gap-2xs">
						<p className="text-label text-foreground/70">
							Standalone single-value <code>{'<Combobox control={languageControl.store} />'}</code>, sin ningun <code>{"<Form>"}</code> circundante -- tipear narrowea
							la lista (filtrado built-in de Base UI) sin que el cursor salte o el texto se resetee; la seleccion solo se compromete al elegir un item.
						</p>
						<Combobox control={languageControl.store} items={languageOptions} variant="outline" label="Language (standalone)" placeholder="Type to filter..." />
					</div>

					<div className="flex flex-col gap-md">
						<p className="text-label text-foreground/70">
							Objeto <code>useFormObject</code> con <code>skills: z.array(z.string()).and(z.array(z.string())).default([])</code> (escape hatch Wave-0, 13-01) --{" "}
							<code>{'<Combobox multiple name="skills" />'}</code> renderiza chips removibles nativos (<code>Combobox.Chips/Chip/ChipRemove</code>, D-10) -- Select no
							tiene este modulo.
						</p>
						<p className="text-label text-foreground/70">
							Regresion G-06/G-07: clickear el padding del box de Fieldset (NO un chip, NO el input) debe enfocar el input SIN remover ningun chip -- antes,
							`Combobox.Chips` renderizaba antes que `Combobox.Input` en el DOM, y el label-forwarding nativo del browser (sin `htmlFor`/`id`, click-to-focus por
							asociacion implicita) synthetizaba el click sobre el primer boton labelable, el remove del primer chip. Los chips tambien deben verse debajo del
							input, alineados a la derecha -- no arriba.
						</p>
						<Form store={skillsForm.store} action={submitSkillsDemo} onSuccess={handleSkillsSuccess} className="flex flex-col gap-md">
							{({ isSubmitting }) => (
								<>
									<Combobox multiple name="skills" items={skillOptions} variant="solid" label="Skills" placeholder="Type to add skills..." />
									<Button type="submit" disabled={isSubmitting} color="primary" className="self-start">
										{isSubmitting ? "Submitting..." : "Log selected skills"}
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
