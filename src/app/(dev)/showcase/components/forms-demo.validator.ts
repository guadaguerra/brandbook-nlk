import { z } from "zod";

export const DemoFormBody = z.object({
	name: z.string().min(1, "forms.required"),
	email: z.email("forms.required"),
	bio: z.string().max(200, "forms.max_length").optional(),
	role: z.enum(["admin", "member", "guest"], { message: "forms.required" }),
	// z.literal(true) tipa el input como el literal `true` -- rompe el `initial: { terms: false }`
	// del checkbox sin marcar (TS2322). `z.boolean().refine` preserva el mismo runtime-check
	// (debe ser exactamente true) pero el tipo de input queda `boolean`, que es lo que un
	// checkbox sin marcar necesita como valor inicial.
	terms: z.boolean().refine((value) => value === true, { message: "forms.required" }),
});
export type DemoFormBody = z.input<typeof DemoFormBody>;

export const CheckEmailAvailableBody = z.object({
	email: z.string("forms.required"),
});
export type CheckEmailAvailableBody = z.input<typeof CheckEmailAvailableBody>;
