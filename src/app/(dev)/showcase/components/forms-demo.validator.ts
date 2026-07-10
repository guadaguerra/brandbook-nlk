import { z } from "zod";

export const DemoFormBody = z.object({
	name: z.string().min(1, "forms.required"),
	email: z.email("forms.required"),
	bio: z.string().max(200, "forms.max_length").optional(),
	role: z.enum(["admin", "member", "guest"], { message: "forms.required" }),
	terms: z.literal(true, { message: "forms.required" }),
});
export type DemoFormBody = z.input<typeof DemoFormBody>;

export const CheckEmailAvailableBody = z.object({
	email: z.string("forms.required"),
});
export type CheckEmailAvailableBody = z.input<typeof CheckEmailAvailableBody>;
