import { z } from "zod";
import { THEME_MODES, type ThemeMode } from "../constants/themes";

export const SetThemeBody = z.object({
	// Spread + cast a tuple mutable no-vacía: Zod 4 + TS strict puede widenear el inferred
	// enum a `string` cuando recibe el `readonly` tuple directo. La cast preserva la unión
	// literal `"light" | "dark" | "system"` en `z.input<typeof SetThemeBody>["theme"]` (WR-04).
	theme: z.enum([...THEME_MODES] as [ThemeMode, ...ThemeMode[]], { message: "errors.theme_invalid" }),
});
export type SetThemeBody = z.input<typeof SetThemeBody>;
