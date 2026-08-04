"use client";
import { Example, Section } from "@/app/(dev)/ui/components/common";
import { Slider } from "@/components/forms";
import { useFormControl } from "@/modules/forms";
import { z } from "zod";

/**
 * `Slider` (D-14) -- un thumb simple sobre `z.number()` y un rango de dos thumbs sobre
 * `z.array(z.number())`. Ambos bindeados al motor via `useFormControl`, mismo patrón que
 * `select-section.tsx`/`checkbox-section.tsx` (control creado en el cuerpo del componente, pasado
 * directo a `control`).
 */
export function SliderSection() {
	const volumeControl = useFormControl(z.number().min(0).max(100).default(40));
	const priceRangeControl = useFormControl(z.array(z.number()).min(2).max(2).default([20, 80]));

	return (
		<Section title="Slider — thumb simple y rango (D-14)">
			<Example title="Single thumb" description="Un solo valor numérico, arrastrable con mouse y teclado (flechas, Home/End, Page Up/Down).">
				<Slider control={volumeControl.store} label="Volumen" color="primary" />
			</Example>

			<Example
				title="Range (2 thumbs)"
				description="value: number[] nativo de Base UI -- la colisión entre thumbs la resuelve Base UI (thumbCollisionBehavior, default push)."
			>
				<Slider control={priceRangeControl.store} label="Rango de precio" color="secondary" variant="soft" />
			</Example>
		</Section>
	);
}
