import { z } from "zod";

/**
 * Schema del demo "Experience" -- ejercita `useFormArray` de OBJETOS con anidamiento de 3 niveles
 * (D-36): cada item es un objeto que a su vez anida un objeto (`period`) y un array (`skills`). Prueba
 * que el motor escala a `array -> object -> array` sin wiring manual.
 */
export const ExperienceItem = z.object({
	company: z.string().min(1, "forms.required").default(""),
	role: z.string().min(1, "forms.required").default(""),
	period: z.object({
		from: z.string().min(1, "forms.required").default(""),
		to: z.string().default(""),
	}),
	skills: z.array(z.string().min(1, "forms.required")),
});
export type ExperienceItem = z.input<typeof ExperienceItem>;

export const ExperienceList = z.array(ExperienceItem);
export type ExperienceList = z.input<typeof ExperienceList>;
