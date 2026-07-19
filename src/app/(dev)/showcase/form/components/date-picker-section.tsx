"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { DatePicker } from "@/components/forms";
import { useFormControl } from "@/modules/forms";
import { z } from "zod";

const FIVE_YEARS_MS = 5 * 365 * 24 * 60 * 60 * 1000;

export function DatePickerSection() {
	// Standalone DatePicker -- useFormControl crea el control en el cuerpo del componente (mismo
	// entrypoint que `select-section.tsx`), el MISMO store se pasa al `DatePicker`.
	const birthdateControl = useFormControl(z.date().nullable().default(null));
	const today = new Date();
	const minDate = new Date(today.getTime() - FIVE_YEARS_MS);
	const maxDate = new Date(today.getTime() + FIVE_YEARS_MS);

	return (
		<Section title="DatePicker (Fieldset-head, typeable input + Popover calendar)">
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						Standalone <code>{"<DatePicker control={birthdateControl.store} />"}</code> -- el mismo <code>Date</code> nativo (D-11) se puede escribir directo en el
						input (mask locale-driven) O elegir con el calendario del icono; ambos caminos convergen en el mismo <code>controller.value</code>. Cambiá el locale de la
						app (<code>{"<LocaleSwitcher />"}</code>) para ver el orden de campos del mask y los nombres del calendario adaptarse.
					</p>
					<DatePicker control={birthdateControl.store} variant="outline" label="Birthdate (standalone)" minDate={minDate} maxDate={maxDate} />
					<p className="text-label text-foreground/70">
						Valor actual (<code>controller.value?.toISOString()</code>): <code>{birthdateControl.value?.toISOString() ?? "unset"}</code>
					</p>
				</CardContent>
			</Card>
		</Section>
	);
}
