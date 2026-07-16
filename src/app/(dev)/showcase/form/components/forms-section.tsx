"use client";
import { Section } from "@/app/(dev)/showcase/components/common";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { FieldError } from "@/components/forms";
import { Checkbox, Form, Input, Radio, Select, Textarea, useFormObject } from "@/modules/forms";
import { submitDemoForm } from "./forms-demo.actions";
import { DemoFormBody } from "./forms-demo.validator";

/**
 * Estilos de campo LOCAL a esta demo. Los field primitives del template son headless
 * a proposito (D-18: estetica/variant/size diferidos a la fase de UI-de-Forms, Phase 13).
 * Aca solo se les da lo minimo para poder verlos/usarlos en el showcase via className
 * passthrough -- NO se toca ningun primitive. Cuando Phase 13 componetice la UI, este
 * bloque desaparece.
 */
const fieldClass =
	"w-full rounded-md border border-divider bg-base px-md py-sm text-body text-foreground placeholder:text-foreground/40 focus-visible:outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";

export function FormsSection() {
	const form = useFormObject(DemoFormBody);

	/* useChangeValue(form.controls.email, (state) => {
		console.log("onChangeValue email store", state.value);
	});

	useChangeStatus(form.controls.email, (state) => {
		console.log("onChangeStatus email store", state.status);
	});

	useChangeError(form.controls.email, (state) => {
		console.log("onChangeError email store", state.error);
	});

	useChangeValue(form.store, (state) => {
		console.log("onChangeValue form store", state.value);
	});

	useChangeStatus(form.store, (state) => {
		console.log("onChangeStatus form store", state.status);
	});

	useChangeError(form.store, (state) => {
		console.log("onChangeError form store", state.error);
	}); */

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
								<div className="flex flex-col gap-2xs">
									<label className="text-label text-foreground/70" htmlFor="demo-name">
										Name
									</label>
									<Input id="demo-name" name="name" placeholder="Name" className={fieldClass} />
									<FieldError name="name" className="text-label text-danger" />
								</div>

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-foreground/70" htmlFor="demo-email">
										Email
									</label>
									<Input id="demo-email" name="email" type="email" placeholder="taken@example.com" className={fieldClass} />
									<FieldError name="email" className="text-label text-danger" />
								</div>

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-foreground/70" htmlFor="demo-bio">
										Bio
									</label>
									<Textarea id="demo-bio" name="bio" placeholder="Bio (optional, max 200 chars)" className={`${fieldClass} min-h-24 resize-y`} />
									<FieldError name="bio" className="text-label text-danger" />
								</div>

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-foreground/70" htmlFor="demo-role">
										Role
									</label>
									<Select id="demo-role" name="role" className={fieldClass}>
										<option value="admin">Admin</option>
										<option value="member">Member</option>
										<option value="guest">Guest</option>
									</Select>
								</div>

								{/* Mismo control "role" expuesto tambien via Radio -- demuestra que multiples
									primitives sincronizan contra el mismo control reactivo por `name` (D-09/contexto). */}
								<div className="flex flex-col gap-2xs">
									<span className="text-label text-foreground/70">Role (radio, mismo campo)</span>
									<div className="flex gap-md">
										<label className="flex items-center gap-2xs text-label">
											<Radio name="role" value="admin" className="size-4 accent-primary" /> Admin
										</label>
										<label className="flex items-center gap-2xs text-label">
											<Radio name="role" value="member" className="size-4 accent-primary" /> Member
										</label>
										<label className="flex items-center gap-2xs text-label">
											<Radio name="role" value="guest" className="size-4 accent-primary" /> Guest
										</label>
									</div>
									<FieldError name="role" className="text-label text-danger" />
								</div>

								<div className="flex items-center gap-2xs">
									<Checkbox id="demo-terms" name="terms" className="size-4 accent-primary" />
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
