import { z } from "zod";
import { checkEmailAvailable } from "./forms-demo.email-check.actions";

export const DemoFormBody = z.object({
	name: z.string().min(1, "forms.required").default(""),
	// Validacion sync (formato email, INSTANTANEA) y async (email-taken, DEBOUNCED) SEPARADAS via
	// interseccion (D-28 revisado): el leaf sync `z.email()` valida al toque; el leaf async
	// `.refine(async)` se marca con `.meta({ async: true, debounce })` y el motor lo corre debounced.
	// getFieldConfig aplana la interseccion y parte los leaves por el marcador -- soporta anidamiento.
	email: z
		.email("forms.required")
		.and(
			z
				.string()
				.refine(async (value) => {
					const [, data] = await checkEmailAvailable({ email: value });
					return !data?.taken;
				}, "forms.demo.email_taken")
				.meta({ async: true, debounce: 400 }),
		)
		.default(""),
	bio: z.string().max(200, "forms.max_length").default(""),
	role: z.enum(["admin", "member", "guest"], { message: "forms.required" }).default("member"),
	// z.literal(true) tipa el input como el literal `true` -- rompe el default `false` del checkbox
	// sin marcar (TS2322). `z.boolean().refine` preserva el mismo runtime-check (debe ser exactamente
	// true) pero el tipo de input queda `boolean`, que es lo que un checkbox sin marcar necesita.
	terms: z
		.boolean()
		.refine((value) => value === true, { message: "forms.required" })
		.default(false),
});
export type DemoFormBody = z.input<typeof DemoFormBody>;
