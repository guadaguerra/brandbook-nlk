"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { FieldError, Fieldset } from "@/components/forms";
import { Form, NativeCheckbox, NativeInput, NativeRadio, NativeSelect, NativeTextarea, useFormObject } from "@/modules/forms";
import { submitDemoForm } from "./forms-demo.actions";
import { DemoFormBody } from "./forms-demo.validator";

/**
 * Clase BARE del input hijo. El box (border/bg/padding/radio/focus-ring) lo aporta el
 * <Fieldset> que envuelve cada campo -- aca el input solo llena el ancho y queda transparente.
 */
const fieldClass = "w-full bg-transparent text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none";

export function FormsSection() {
	const form = useFormObject(DemoFormBody);

	function handleSuccess(data: Awaited<ReturnType<typeof submitDemoForm>>[1]) {
		console.log("[forms-demo] submit success", data);
	}

	return (
		<Section title="Forms (useFormObject + Form + field primitives)">
			<Card>
				<CardContent className="pt-lg">
					<p className="text-label text-foreground/70 mb-md">
						Zod-native end-to-end: valores iniciales via <code>.default()</code>, validacion sync (Zod) on change/blur, submit gate real (safeParseAsync), bridge de
						errores server (validacion + negocio), y el checkeo async de email-taken viviendo DENTRO del schema via <code>.refine(async)</code> +{" "}
						<code>
							.meta({"{"}debounce{"}"})
						</code>{" "}
						(sin hook dedicado). Proba el email <code>taken@example.com</code> para disparar el error de negocio EMAIL_TAKEN.
					</p>
					<Form store={form.store} action={submitDemoForm} onSuccess={handleSuccess} className="flex w-full flex-col gap-md">
						{({ isSubmitting, formError }) => (
							<>
								{/* size=md (formulario primario). Variante intercalada por campo; label flotante
									(inside) en inputs de una linea, outside en el textarea multilinea. */}
								<Fieldset name="name" label="Name" variant="solid">
									<NativeInput id="demo-name" name="name" placeholder="Name" className={fieldClass} />
								</Fieldset>

								<Fieldset name="email" label="Email" variant="solid">
									<NativeInput id="demo-email" name="email" type="email" placeholder="taken@example.com" className={fieldClass} />
								</Fieldset>

								<Fieldset name="bio" label="Bio" variant="solid">
									<NativeTextarea id="demo-bio" name="bio" placeholder="Bio (optional, max 200 chars)" className={`${fieldClass} min-h-24 resize-y`} />
								</Fieldset>

								<Fieldset name="role" label="Role" variant="solid">
									<NativeSelect id="demo-role" name="role" className={fieldClass}>
										<option value="admin">Admin</option>
										<option value="member">Member</option>
										<option value="guest">Guest</option>
									</NativeSelect>
								</Fieldset>

								{/* Mismo control "role" expuesto tambien via NativeRadio -- demuestra que multiples
									primitives sincronizan contra el mismo control reactivo por `name` (D-09/contexto).
									NO se envuelve en <Fieldset> ni lleva <FieldError name="role">: el Fieldset del
									NativeSelect de arriba ya renderea el error de `role`; duplicarlo aca lo mostraria dos veces. */}
								<div className="flex flex-col gap-2xs">
									<span className="text-label text-foreground/70">Role (radio, mismo campo)</span>
									<div className="flex gap-md">
										<label className="flex items-center gap-2xs text-label">
											<NativeRadio name="role" value="admin" className="size-4 accent-primary" /> Admin
										</label>
										<label className="flex items-center gap-2xs text-label">
											<NativeRadio name="role" value="member" className="size-4 accent-primary" /> Member
										</label>
										<label className="flex items-center gap-2xs text-label">
											<NativeRadio name="role" value="guest" className="size-4 accent-primary" /> Guest
										</label>
									</div>
								</div>

								<div className="flex items-center gap-2xs">
									<NativeCheckbox id="demo-terms" name="terms" className="size-4 accent-primary" />
									<label className="text-label" htmlFor="demo-terms">
										Accept terms
									</label>
								</div>
								<FieldError name="terms" className="text-label text-danger" />

								<Button type="submit" disabled={isSubmitting} color="primary">
									{isSubmitting ? "Submitting..." : "Submit"}
								</Button>

								{formError && (
									<p role="alert" className="text-label text-danger">
										Business error: <code>{String(formError.code)}</code>
									</p>
								)}
							</>
						)}
					</Form>
				</CardContent>
			</Card>
		</Section>
	);
}
