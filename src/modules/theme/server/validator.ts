import { z } from "zod";
import { THEME_MODES } from "../constants/themes";

export const SetThemeBody = z.object({
	theme: z.enum(THEME_MODES, { message: "errors.theme_invalid" }),
});
export type SetThemeBody = z.input<typeof SetThemeBody>;
