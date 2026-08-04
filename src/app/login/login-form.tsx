"use client";
import { useRouter } from "next/navigation";
import { Button } from "@/components/button";
import { TextField } from "@/components/forms";
import { Form, useFormObject } from "@/modules/forms";
import { signIn } from "@/modules/session/server/actions";
import { SignInBody } from "@/modules/session/server/validator";

/**
 * Client <Form> de /login (D-01). Wiring directo del prop `action` de `<Form>` a `signIn`
 * (NO se rutea por el método `signIn` del store): el store method devuelve `Promise<void>`/throws
 * y rompería el bridge de field-error/formError de <Form> (D-13/D-16) — ver el `<phase5_flag>` de 01-04-PLAN.md.
 *
 * signIn ya setea la cookie httpOnly server-side antes de que onSuccess dispare client-side.
 * router.refresh() re-ejecuta getSession() del root layout para que <Session> hidrate el user
 * fresco (el client store queda stale hasta un full document load — W#4, documentado y diferido
 * a Phase 5, inofensivo acá porque /admin gatea via getSession() server-side).
 *
 * Los campos usan el wrapper estilizado `TextField` (`@/components/forms`) — envuelve Fieldset +
 * NativeInput + FieldError y resuelve su control por `name` desde el contexto de `<Form>`.
 */
export function LoginForm() {
	const router = useRouter();
	const form = useFormObject(SignInBody);

	return (
		<Form
			store={form.store}
			action={signIn}
			onSuccess={() => {
				router.push("/admin");
				router.refresh();
			}}
			className="flex w-full max-w-modal-sm flex-col gap-md"
		>
			{({ isSubmitting, formError }) => (
				<>
					<TextField name="email" label="Email" type="email" variant="solid" />
					<TextField name="password" label="Password" type="password" variant="solid" />
					<Button type="submit" disabled={isSubmitting} color="primary">
						{isSubmitting ? "..." : "Sign in"}
					</Button>
					{formError && (
						<p role="alert" className="text-label text-danger">
							{String(formError.code)}
						</p>
					)}
				</>
			)}
		</Form>
	);
}
