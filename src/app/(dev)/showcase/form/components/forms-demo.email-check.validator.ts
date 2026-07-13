import { z } from "zod";

export const CheckEmailAvailableBody = z.object({
	email: z.string("forms.required"),
});
export type CheckEmailAvailableBody = z.input<typeof CheckEmailAvailableBody>;
