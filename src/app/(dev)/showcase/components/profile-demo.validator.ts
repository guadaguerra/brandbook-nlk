import { z } from "zod";

/**
 * Schema del demo "Profile" -- ejercita el anidamiento Zod-native (D-36): un objeto anidado
 * (`address`) y un array dinámico (`tags`) dentro de un `useFormObject`. Los valores iniciales por
 * campo viven en `.default()`; el prellenado de modo edición se pasa a nivel objeto via
 * `ProfileFormBody.default(editData)` (jerarquía superior, D-35).
 */
export const ProfileFormBody = z.object({
	name: z.string().min(1, "forms.required").default(""),
	address: z.object({
		street: z.string().min(1, "forms.required").default(""),
		city: z.string().min(1, "forms.required").default(""),
	}),
	tags: z.array(z.string().min(1, "forms.required")),
});
export type ProfileFormBody = z.input<typeof ProfileFormBody>;
