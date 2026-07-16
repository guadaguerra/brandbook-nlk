"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { FieldError } from "@/components/forms";
import { Input, useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * Estilos de campo LOCAL a esta demo. Los field primitives del template son headless
 * a proposito (D-18: estetica/variant/size diferidos a Phase 13). Mismo string usado
 * en forms-section.tsx/profile-section.tsx/experience-section.tsx -- duplicacion deliberada.
 */
const fieldClass =
	"w-full rounded-md border border-divider bg-base px-md py-sm text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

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
							Entrypoint 1: <code>useFormControl(schema)</code> crea el control en el cuerpo del componente; se pasa explicitamente via prop <code>control</code> a{" "}
							<code>Input</code> y el error se renderea afuera con <code>Err</code>.
						</p>
						<Input control={emailControl.store} placeholder="Standalone via useFormControl" className={fieldClass} />
						<FieldError store={emailControl.store} className="text-label text-danger" />
					</div>

					<div className="flex flex-col gap-2xs">
						<p className="text-label text-foreground/70">
							Entrypoint 2: <code>{"<Input schema={...} />"}</code> crea su propio control internamente (sin <code>useFormControl</code> explicito en el caller). Es
							el patron standalone documentado en el propio JSDoc de <code>Input</code>. El error de este campo es interno-only (headless, D-15) -- no se renderea
							afuera, a diferencia del entrypoint 1.
						</p>
						<Input
							schema={z.string().min(2, "forms.min_length").default("")}
							placeholder="Standalone via schema prop (Input owns its own control)"
							className={fieldClass}
						/>
					</div>
				</CardContent>
			</Card>
		</Section>
	);
}
