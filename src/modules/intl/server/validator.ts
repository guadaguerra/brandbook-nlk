import { z } from "zod";
import { SUPPORTED_LOCALES } from "../constants/locales";

export const SetLocaleBody = z.object({
	locale: z.enum(SUPPORTED_LOCALES, { message: "errors.locale_invalid" }),
});
export type SetLocaleBody = z.input<typeof SetLocaleBody>;
