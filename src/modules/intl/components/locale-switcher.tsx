"use client";

import { useLocale } from "next-intl";
import { useTransition } from "react";
import { SUPPORTED_LOCALES, type SupportedLocale } from "../constants/locales";
import { setLocale } from "../server/actions";

/**
 * Switcher de locale standalone.
 *
 * Consumer-side responsibility:
 *   - Wrap en algo visual (Phase 6 UI primitives) — este componente solo es <select>
 *   - Mount real en Phase 9 dashboard topbar; este plan NO lo mounta en ningún lado (D-33)
 *
 * Behaviour:
 *   - useLocale() lee el locale activo del context (provider montado en root layout)
 *   - On change → setLocale(action) → action escribe cookie + sync user.locale + revalidatePath
 *   - useTransition desactiva el select mientras setLocale está in-flight (D-31)
 */
export function LocaleSwitcher() {
	const current = useLocale() as SupportedLocale;
	const [isPending, startTransition] = useTransition();

	function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
		const next = event.target.value as SupportedLocale;
		startTransition(async () => {
			await setLocale({ locale: next });
		});
	}

	return (
		<select value={current} onChange={handleChange} disabled={isPending} aria-label="Language">
			{SUPPORTED_LOCALES.map((locale) => (
				<option key={locale} value={locale}>
					{locale}
				</option>
			))}
		</select>
	);
}
