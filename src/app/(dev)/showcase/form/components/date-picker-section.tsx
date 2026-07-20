"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Card, CardContent } from "@/components/card";
import { DatePicker } from "@/components/forms";
import { useChangeValue, useFormControl } from "@/modules/forms";
import { z } from "zod";

const FIVE_YEARS_MS = 5 * 365 * 24 * 60 * 60 * 1000;

export function DatePickerSection() {
	// Standalone DatePicker -- useFormControl crea el control en el cuerpo del componente (mismo
	// entrypoint que `select-section.tsx`), el MISMO store se pasa al `DatePicker`.
	const birthdateControl = useFormControl(z.date().nullable().default(null));
	const datetimeControl = useFormControl(z.date().nullable().default(null));
	const timeControl = useFormControl(z.date().nullable().default(null));
	const today = new Date();
	const minDate = new Date(today.getTime() - FIVE_YEARS_MS);
	const maxDate = new Date(today.getTime() + FIVE_YEARS_MS);

	// G-01: DatePicker (date-only demo) loguea su valor en vivo -- mismo patrón que
	// `select-section.tsx`/`date-range-picker-section.tsx`'s useChangeValue.
	useChangeValue(birthdateControl.store, (state) => console.log("[date-picker-demo] value changed", state.value));

	return (
		<Section title="DatePicker (Fieldset-head, typeable input + Popover calendar)">
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						Standalone <code>{"<DatePicker control={birthdateControl.store} />"}</code> -- el mismo <code>Date</code> nativo (D-11) se puede escribir directo en el
						input (mask locale-driven) O elegir con el calendario del icono; ambos caminos convergen en el mismo <code>controller.value</code>. Cambiá el locale de la
						app (<code>{"<LocaleSwitcher />"}</code>) para ver el orden de campos del mask y los nombres del calendario adaptarse. El calendario también ofrece
						navegación granular de mes/año (G-08) vía los dos <code>{"<select>"}</code> del header, además de las flechas.
					</p>
					<DatePicker control={birthdateControl.store} variant="outline" label="Birthdate (standalone)" minDate={minDate} maxDate={maxDate} />
					<p className="text-label text-foreground/70">
						Valor actual (<code>controller.value?.toISOString()</code>): <code>{birthdateControl.value?.toISOString() ?? "unset"}</code>
					</p>
				</CardContent>
			</Card>
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						<code>{'type="datetime"'}</code> (G-08, Vía B) -- mismo mask de fecha + sufijo hora:minuto de 24hs. Elegir un día en el calendario preserva la hora YA
						tipeada en vez de resetearla a medianoche.
					</p>
					<DatePicker control={datetimeControl.store} type="datetime" variant="outline" label="Appointment (datetime)" minDate={minDate} maxDate={maxDate} />
					<p className="text-label text-foreground/70">
						Valor actual: <code>{datetimeControl.value?.toISOString() ?? "unset"}</code>
					</p>
				</CardContent>
			</Card>
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						<code>{'type="time"'}</code> (G-08, Vía B) -- solo hora:minuto de 24hs, SIN el ícono/trigger de calendario (no hay grilla de días para un campo
						solo-hora, igual que un <code>{'<input type="time">'}</code> nativo).
					</p>
					<DatePicker control={timeControl.store} type="time" variant="outline" label="Reminder time" />
					<p className="text-label text-foreground/70">
						Valor actual (leer solo horas/minutos -- la fecha es un sentinel, ver <code>deriveTimeMaskPattern</code>):{" "}
						<code>{timeControl.value ? `${String(timeControl.value.getHours()).padStart(2, "0")}:${String(timeControl.value.getMinutes()).padStart(2, "0")}` : "unset"}</code>
					</p>
				</CardContent>
			</Card>
		</Section>
	);
}
