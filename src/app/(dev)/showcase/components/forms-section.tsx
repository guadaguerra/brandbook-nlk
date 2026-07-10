"use client";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Checkbox, FieldError, Form, Input, Radio, Select, Textarea, useAsyncFieldValidation, useFormObject } from "@/modules/forms";
import { ExceptionPrimitive } from "@/services/exception";
import { Section } from "./common";
import { checkEmailAvailable, submitDemoForm } from "./forms-demo.actions";
import { DemoFormBody } from "./forms-demo.validator";

/**
 * `<Form action>` tipa el callback como `(data: T | FormData) => ...` incondicionalmente
 * (D-22, soporte multipart opt-in), aun cuando `formData` (prop de `<Form>`) queda en su
 * default `false` -- es la misma firma que el propio JSDoc de ejemplo de `form.tsx`
 * (`action={signIn}`) tampoco satisface en strict mode, contravarianza de parametros de
 * funcion. Sin `formData`, `<Form>` nunca invoca `action` con un `FormData` real (ver
 * `form.tsx`: `formData ? toFormData(...) : state.value`), asi que el cast es seguro en
 * runtime. Se resuelve local a esta demo -- ajustar la firma generica de `FormProps` en
 * `src/modules/forms/components/form.tsx` queda fuera del scope de archivos de este plan.
 */
function asFormAction<T extends object>(action: (body: T) => Promise<[ExceptionPrimitive | null, unknown]>) {
	return action as unknown as (data: T | FormData) => Promise<[ExceptionPrimitive | null, unknown]>;
}

/**
 * Extraida como componente propio (no inline en el render-prop de `<Form>`) para que
 * `useAsyncFieldValidation` monte su propio ciclo de hooks como descendiente del
 * `FormObjectContext` que `<Form>` provee -- necesita resolver el control "email" via
 * contexto (D-09). No renderiza nada, solo orquesta el efecto.
 *
 * Nota (limitacion aceptada, documentada): `checkEmailAvailable` es un server action --
 * no expone fetch-level abort. La cancelacion real que demuestra el hook ocurre a nivel
 * de estado/UI (last-wins via el contador de generacion interno + `AbortController` local
 * del hook), no de la request HTTP en si -- Server Actions no soportan abortar la
 * invocacion en curso a nivel de red.
 */
function EmailAsyncValidation() {
	useAsyncFieldValidation(
		"email",
		async (value) => {
			const [, data] = await checkEmailAvailable({ email: String(value ?? "") });
			return data?.taken ? { key: "forms.demo.email_taken" } : null;
		},
		{ debounce: 400 },
	);

	return null;
}

export function FormsSection() {
	const form = useFormObject(DemoFormBody, {
		initial: { name: "", email: "", bio: "", role: "member", terms: false },
	});

	function handleSuccess(data: unknown) {
		console.log("[forms-demo] submit success", data);
	}

	return (
		<Section title="Forms (useFormObject + Form + field primitives)">
			<Card>
				<CardContent className="pt-lg">
					<p className="text-label text-muted-foreground mb-md">
						Sync validation (Zod) on change/blur, real submit gate (safeParseAsync), server error bridge (validation + business), and async field validation with debounce/cancellation. Try email <code>taken@example.com</code> to trigger the EMAIL_TAKEN business error.
					</p>
					<Form schema={DemoFormBody} store={form.store} action={asFormAction(submitDemoForm)} onSuccess={handleSuccess} className="flex flex-col gap-md max-w-md">
						{({ isSubmitting, formError }) => (
							<>
								<EmailAsyncValidation />

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-muted-foreground" htmlFor="demo-name">
										Name
									</label>
									<Input id="demo-name" name="name" placeholder="Name" />
									<FieldError name="name" />
								</div>

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-muted-foreground" htmlFor="demo-email">
										Email
									</label>
									<Input id="demo-email" name="email" type="email" placeholder="taken@example.com" />
									<FieldError name="email" />
								</div>

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-muted-foreground" htmlFor="demo-bio">
										Bio
									</label>
									<Textarea id="demo-bio" name="bio" placeholder="Bio (optional, max 200 chars)" />
									<FieldError name="bio" />
								</div>

								<div className="flex flex-col gap-2xs">
									<label className="text-label text-muted-foreground" htmlFor="demo-role">
										Role
									</label>
									<Select id="demo-role" name="role">
										<option value="admin">Admin</option>
										<option value="member">Member</option>
										<option value="guest">Guest</option>
									</Select>
								</div>

								{/* Mismo control "role" expuesto tambien via Radio -- demuestra que multiples
									primitives sincronizan contra el mismo control reactivo por `name` (D-09/contexto). */}
								<div className="flex flex-col gap-2xs">
									<span className="text-label text-muted-foreground">Role (radio, mismo campo)</span>
									<div className="flex gap-md">
										<label className="flex items-center gap-2xs text-label">
											<Radio name="role" value="admin" /> Admin
										</label>
										<label className="flex items-center gap-2xs text-label">
											<Radio name="role" value="member" /> Member
										</label>
										<label className="flex items-center gap-2xs text-label">
											<Radio name="role" value="guest" /> Guest
										</label>
									</div>
									<FieldError name="role" />
								</div>

								<div className="flex items-center gap-2xs">
									<Checkbox id="demo-terms" name="terms" />
									<label className="text-label" htmlFor="demo-terms">
										Accept terms
									</label>
								</div>
								<FieldError name="terms" />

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
