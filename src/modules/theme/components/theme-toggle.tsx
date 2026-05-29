"use client";

import { useTranslations } from "next-intl";
import { useTransition } from "react";
import { THEME_MODES, type ThemeMode } from "../constants/themes";
import { useTheme } from "../hooks/use-theme";

/**
 * Switcher de tema standalone.
 *
 * Consumer-side responsibility:
 *   - Wrap en algo visual (Phase 6 UI primitives) — este componente solo es <select>.
 *   - Mount real diferido a Phase 9 (D-45 / D-46): este plan NO lo mounta en ningún lado.
 *
 * Behaviour:
 *   - `useTheme()` lee el theme activo + setter wrapped (optimistic + rollback) del provider.
 *   - On change → `setTheme(next)` (hook, no la action cruda) → update local + server action.
 *   - `useTransition` desactiva el select mientras la mutación está in-flight.
 */
export function ThemeToggle() {
	const { theme, setTheme } = useTheme();
	const t = useTranslations("settings.theme");
	const [isPending, startTransition] = useTransition();

	function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
		const next = event.target.value as ThemeMode;
		startTransition(async () => {
			await setTheme(next);
		});
	}

	return (
		<select value={theme} onChange={handleChange} disabled={isPending} aria-label={t("title")}>
			{THEME_MODES.map((mode) => (
				<option key={mode} value={mode}>
					{t(mode)}
				</option>
			))}
		</select>
	);
}
