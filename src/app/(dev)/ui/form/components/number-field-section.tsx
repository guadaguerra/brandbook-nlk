"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { NumberField } from "@/components/forms";
import { useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * `NumberField` (D-14) -- stepper +/- con `step`/`largeStep` (shift sostenido) y scrub-area
 * (arrastre horizontal sobre el input), bindeado al motor via `useFormControl`, mismo patrón que
 * `slider-section.tsx` (control creado en el cuerpo del componente, pasado directo a `control`).
 */
export function NumberFieldSection() {
	const quantityControl = useFormControl(z.number().min(0).max(20).default(1));
	const priceControl = useFormControl(z.number().min(0).default(0));

	return (
		<Section title="NumberField — stepper, largeStep y scrub-area (D-14)">
			<Example title="Stepper básico" description="Flechas +/- (botones o teclado arriba/abajo). Shift+flecha usa largeStep (salto de 5 en vez de 1).">
				<div className="max-w-40">
					<NumberField control={quantityControl.store} label="Cantidad" min={0} max={20} step={1} largeStep={5} color="primary" />
				</div>
			</Example>

			<Example title="Scrub-area" description="Arrastrá horizontalmente sobre el input para cambiar el valor -- gestionado nativamente por Base UI, sin lógica propia.">
				<div className="max-w-52">
					<NumberField control={priceControl.store} label="Precio" min={0} step={0.5} color="secondary" variant="soft" />
				</div>
			</Example>
		</Section>
	);
}
