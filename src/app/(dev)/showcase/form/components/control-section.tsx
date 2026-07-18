"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { Fieldset } from "@/components/forms";
import { Input, useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * Clase BARE del input hijo. El box (border/bg/padding/radio/focus-ring) lo aporta el <Fieldset>
 * que envuelve cada campo -- aca el input solo llena el ancho y queda transparente.
 */
const fieldClass = "w-full bg-transparent text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none";

export function ControlSection() {
	// Entrypoint 1: useFormControl(schema) construye el control directamente, sin ningun <Form>
	// circundante. El error se renderea afuera via el componente `Err` compartido (D-15: los
	// natives son input-only, el error se muestra con un componente dedicado).
	const emailControl = useFormControl(z.email("forms.required").default(""));

	return (
		<Section title="Standalone control (useFormControl outside <Form>)">
			<Card>
				<CardContent className="flex flex-col gap-lg pt-lg">
					<div className="flex flex-col gap-2xs">
						<p className="text-label text-foreground/70">
							Entrypoint 1: <code>useFormControl(schema)</code> crea el control en el cuerpo del componente; el MISMO store se pasa al <code>Input</code> y al{" "}
							<code>Fieldset</code> (bindean al control independientemente). Vitrina de variedad: <code>{'variant="outline"'}</code> + label flotante (
							<code>{'labelPosition="inside"'}</code>).
						</p>
						<Fieldset control={emailControl.store} variant="outline" labelPosition="inside" size="lg" label="Email (standalone)">
							<Input control={emailControl.store} placeholder="Standalone via useFormControl" className={fieldClass} />
						</Fieldset>
					</div>

					<div className="flex flex-col gap-2xs">
						<p className="text-label text-foreground/70">
							Entrypoint 2: <code>{"<Input schema={...} />"}</code> crea su propio control internamente (sin <code>useFormControl</code> explicito en el caller). Es
							el patron standalone documentado en el propio JSDoc de <code>Input</code>. El error de este campo es interno-only (headless, D-15) -- no se renderea
							afuera, a diferencia del entrypoint 1. Vitrina de variedad: <code>{'variant="soft"'}</code>.
						</p>
						{/* El Input es dueño de su propio control interno; no hay store externo que bindear al box.
							Por eso el Fieldset va SIN name/control -- decorativo (variant + label), sin error externo (D-15). */}
						<Fieldset variant="soft" labelPosition="inside" size="lg" label="Min length 2 (schema-owned)">
							<Input
								schema={z.string().min(2, "forms.min_length").default("")}
								placeholder="Standalone via schema prop (Input owns its own control)"
								className={fieldClass}
							/>
						</Fieldset>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
