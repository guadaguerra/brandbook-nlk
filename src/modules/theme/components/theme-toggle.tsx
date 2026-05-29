"use client";

import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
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
 *   - Error path: `provider.setTheme` re-throwea la Exception del rollback (D-40); sin un
 *     try/catch dentro de `startTransition` la rejection queda silenciosa porque no hay
 *     Error Boundary upstream en Phase 4. Catch → `console.error` + estado local visible
 *     via `aria-live="polite"` para que el usuario vea el fallo y AT lo anuncie (WR-02).
 */
export function ThemeToggle() {
	const { theme, setTheme } = useTheme();
	const t = useTranslations("settings.theme");
	const tErr = useTranslations();
	const [isPending, startTransition] = useTransition();
	const [errorKey, setErrorKey] = useState<string | null>(null);

	function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
		const next = event.target.value as ThemeMode;
		startTransition(async () => {
			try {
				await setTheme(next);
				setErrorKey(null);
			} catch (error) {
				// TODO (Phase 6 — toast): reemplazar console + aria-live por
				// `useToast().error(t("errors.theme_failed"))` cuando el módulo `toast`
				// aterrice. Sumar la key dedicada `errors.theme_failed` en ambos catalogs
				// y remover el estado local `errorKey` + el render del <span aria-live>.
				console.error("theme switch failed", error);
				setErrorKey("errors.theme_invalid");
			}
		});
	}

	return (
		<>
			<select value={theme} onChange={handleChange} disabled={isPending} aria-label={t("title")}>
				{THEME_MODES.map((mode) => (
					<option key={mode} value={mode}>
						{t(mode)}
					</option>
				))}
			</select>
			{errorKey ? (
				<span role="status" aria-live="polite">
					{tErr(errorKey)}
				</span>
			) : null}
		</>
	);
}
