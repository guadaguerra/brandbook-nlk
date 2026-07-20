"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { DateRangePicker } from "@/components/forms";
import { Form, useChangeValue, useFormObject } from "@/modules/forms";
import { z } from "zod";

/**
 * Shape del campo `stay`. Wave-0-verified escape hatch (13-01-SUMMARY.md, patrón object/range) --
 * la autointerseccion fuerza `getSchemaKind` a clasificar como `scalar`, el campo materializa como
 * `FormControl<{from,to}>`, NO como un `FormObject` anidado (D-36), dentro de un `useFormObject`
 * shape. Segundo consumidor real de la escape hatch para un shape OBJECT (no array) -- 13-04/13-05
 * ya la probaron para `z.array(...)`.
 */
const DateRangePickerDemoBody = z.object({
	stay: z
		.object({ from: z.date().nullable(), to: z.date().nullable() })
		.and(z.object({ from: z.date().nullable(), to: z.date().nullable() }))
		.default({ from: null, to: null }),
});
type DateRangePickerDemoBody = z.input<typeof DateRangePickerDemoBody>;

/**
 * Simula el contrato `safe()` (`[error, data]`) sin round-trip al server -- el demo solo necesita
 * probar que el `onSuccess` de `<Form>` recibe el objeto `{from,to}` agregado sin que el motor lo
 * trate como `FormObject` (si estuviera nesteado, `controller.setValue`/`markAsTouched` tirarian en
 * runtime -- la ausencia de ese error ES la prueba de regresion, mismo enfoque que 13-05 Task 3).
 */
async function submitStayDemo(data: DateRangePickerDemoBody): Promise<[null, DateRangePickerDemoBody]> {
	return [null, data];
}

export function DateRangePickerSection() {
	// Objeto useFormObject con el campo range del escape hatch -- <DateRangePicker name="stay" />
	// vincula el MISMO control reactivo como un objeto plano {from,to}.
	const stayForm = useFormObject(DateRangePickerDemoBody);

	// G-01: live, submit-independent signal (mismo patron que select-section.tsx's standalone demo) --
	// loguea cada cambio del control real detras del escape hatch, sin depender del submit button.
	useChangeValue(stayForm.controls.stay, (state) => console.log("[date-range-picker-demo] value changed", state.value));

	function handleStaySuccess(data: DateRangePickerDemoBody) {
		console.log("[date-range-picker-demo] stay submit (not nested as FormObject)", data.stay);
	}

	return (
		<Section title="DateRangePicker (Fieldset-head, two typeable inputs + shared Popover range calendar)">
			<Card>
				<CardContent className="flex flex-col gap-md pt-lg">
					<p className="text-label text-foreground/70">
						Objeto <code>useFormObject</code> con{" "}
						<code>
							{
								"stay: z.object({ from: z.date().nullable(), to: z.date().nullable() }).and(z.object({ from: z.date().nullable(), to: z.date().nullable() })).default({ from: null, to: null })"
							}
						</code>{" "}
						(escape hatch Wave-0, 13-01) -- <code>{'<DateRangePicker name="stay" />'}</code> vincula el MISMO control reactivo como un objeto plano{" "}
						<code>{"{from,to}"}</code>. Picking un dia de inicio y otro de fin en el calendario actualiza ambos inputs tipeables; tipear ambos inputs manualmente
						actualiza el rango resaltado del calendario. Si el motor lo nesteara como <code>FormObject</code> esta interaccion tiraria en runtime (
						<code>controller.markAsTouched is not a function</code>) -- la ausencia de ese error ES la prueba de regresion.
					</p>
					<Form store={stayForm.store} action={submitStayDemo} onSuccess={handleStaySuccess} className="flex flex-col gap-md">
						{({ isSubmitting }) => (
							<>
								<DateRangePicker name="stay" variant="outline" label="Stay dates" />
								<Button type="submit" disabled={isSubmitting} color="primary" className="self-start">
									{isSubmitting ? "Submitting..." : "Log stay range"}
								</Button>
							</>
						)}
					</Form>
					<p className="text-label text-foreground/70">
						Valor actual (<code>stayForm.value.stay</code>): from <code>{stayForm.value.stay.from?.toISOString() ?? "unset"}</code>, to{" "}
						<code>{stayForm.value.stay.to?.toISOString() ?? "unset"}</code>
					</p>
				</CardContent>
			</Card>
		</Section>
	);
}
