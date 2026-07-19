"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Fieldset } from "@/components/forms";
import { Form, NativeInput, useFormObject } from "@/modules/forms";
import { Trash } from "lucide-react";
import { useStore } from "zustand";
import { ProfileFormBody } from "./profile-demo.validator";

/**
 * Clase BARE del input hijo. El box (border/bg/padding/radio/focus-ring) lo aporta el <Fieldset>
 * que envuelve cada campo -- aca el input solo llena el ancho y queda transparente.
 */
const fieldClass = "w-full bg-transparent text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none";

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
						<Fieldset name="name" label="Name" variant="soft" labelPosition="inside">
							<NativeInput id="profile-name" name="name" placeholder="Name" className={fieldClass} />
						</Fieldset>

						{/* Grupo plano (span, no <fieldset>/<legend>): cada input interno ya trae su propio box
							via Fieldset -- anidar un borde extra alrededor duplicaria cajas. */}
						<div className="flex flex-col gap-xs">
							<span className="text-label text-foreground/70 px-2xs">Address (nested object)</span>
							<div className="flex gap-sm">
								<Fieldset name="address.street" label="Street" variant="soft" labelPosition="inside" className="flex-1">
									<NativeInput name="address.street" placeholder="Street" className={fieldClass} />
								</Fieldset>
								<Fieldset name="address.city" label="City" variant="soft" labelPosition="inside" className="flex-1">
									<NativeInput name="address.city" placeholder="City" className={fieldClass} />
								</Fieldset>
							</div>
						</div>

						<div className="flex flex-col gap-md">
							<span className="text-label text-foreground/70">Tags (nested array — add/remove)</span>
							{tags.controls.map((_, index) => (
								<div key={index} className="flex items-start gap-xs">
									<Fieldset
										name={`tags.${index}`}
										label={`Tag ${index + 1}`}
										variant="soft"
										labelPosition="inside"
										size="sm"
										className="flex-1"
										endContent={
											<Button type="button" color="danger" variant="ghost" size="sm" iconOnly onClick={() => tags.remove(index)}>
												<Trash className="size-4" />
											</Button>
										}
									>
										<NativeInput name={`tags.${index}`} placeholder={`tag ${index + 1}`} className={fieldClass} />
									</Fieldset>
								</div>
							))}
							<div className="flex justify-end">
								<Button type="button" variant="soft" onClick={() => tags.push("")}>
									+ Add tag
								</Button>
							</div>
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
