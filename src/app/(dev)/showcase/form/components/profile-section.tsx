"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { FieldError } from "@/components/forms";
import { Form, Input, useFormObject } from "@/modules/forms";
import { useStore } from "zustand";
import { ProfileFormBody } from "./profile-demo.validator";

/**
 * Estilos de campo LOCAL a la demo (los field primitives son headless, D-18). Igual que en
 * forms-section; desaparece cuando Phase 13 componetice la UI de forms.
 */
const fieldClass =
	"w-full rounded-md border border-divider bg-base px-md py-sm text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

/**
 * Datos de edición precargados a NIVEL OBJETO (D-35): jerarquía superior al `.default()` por-campo.
 * `.default()` de Zod tipa el valor completo (todos los campos); para prellenados parciales, el motor
 * cae al per-field default por campo ausente (probado en check-foundations #8).
 */
const EDIT_DATA = {
	name: "Nazareno",
	address: { street: "Av. Siempreviva 742", city: "Buenos Aires" },
	tags: ["admin", "editor"],
};

export function ProfileSection() {
	// `ProfileFormBody.default(EDIT_DATA)` prellena el form (modo edición). El motor desenvuelve el
	// `.default()` a nivel objeto y siembra cada control -- sin parsear (no dispara validación).
	const form = useFormObject(ProfileFormBody.default(EDIT_DATA));

	// `tags` es un FormArray anidado (D-36); se suscribe para re-render en push/remove.
	const tags = useStore(form.controls.tags);

	return (
		<Section title="Forms nested + array (useFormObject anidado — D-35/D-36)">
			<Card>
				<CardContent className="pt-lg">
					<p className="text-label text-foreground/70 mb-md">
						Objeto anidado (<code>address</code>) + array dinámico (<code>tags</code>), precargado en modo edición via <code>ProfileFormBody.default(editData)</code>{" "}
						(jerarquía superior al <code>.default()</code> por-campo, D-35). Los paths anidados (<code>address.street</code>, <code>tags.0</code>) resuelven solos por
						el <code>name</code>
						(D-36).
					</p>
					<Form store={form.store} onSubmit={(data) => console.log("[profile-demo] submit", data)} className="flex w-full flex-col gap-md">
						<div className="flex flex-col gap-2xs">
							<label className="text-label text-foreground/70" htmlFor="profile-name">
								Name
							</label>
							<Input id="profile-name" name="name" placeholder="Name" className={fieldClass} />
							<FieldError name="name" className="text-label text-danger" />
						</div>

						<fieldset className="flex flex-col gap-2xs rounded-md border border-divider p-md">
							<legend className="text-label text-foreground/70 px-2xs">Address (nested object)</legend>
							<Input name="address.street" placeholder="Street" className={fieldClass} />
							<FieldError name="address.street" className="text-label text-danger" />
							<Input name="address.city" placeholder="City" className={fieldClass} />
							<FieldError name="address.city" className="text-label text-danger" />
						</fieldset>

						<div className="flex flex-col gap-xs">
							<span className="text-label text-foreground/70">Tags (nested array — add/remove)</span>
							{tags.controls.map((_, index) => (
								<div key={index} className="flex items-start gap-2xs">
									<div className="flex flex-1 flex-col gap-2xs">
										<Input name={`tags.${index}`} placeholder={`tag ${index + 1}`} className={fieldClass} />
										<FieldError name={`tags.${index}`} className="text-label text-danger" />
									</div>
									<Button type="button" color="danger" variant="soft" onClick={() => tags.remove(index)}>
										Remove
									</Button>
								</div>
							))}
							<Button type="button" variant="soft" onClick={() => tags.push("")}>
								+ Add tag
							</Button>
						</div>

						<Button type="submit" color="primary">
							Save
						</Button>
					</Form>
				</CardContent>
			</Card>
		</Section>
	);
}
