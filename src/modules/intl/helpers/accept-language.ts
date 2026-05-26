import type { SupportedLocale } from "../types/locale";

/**
 * Parsea el header Accept-Language y devuelve el primer locale soportado.
 * Implementa la semántica del "lookup" matcher (RFC 4647 § 3.4): exact match
 * primero, language-prefix match después, sin "best-fit" CLDR distance.
 *
 * @example
 *   matchAcceptLanguage("es-AR,es;q=0.9,en;q=0.8", ["en", "es"]) // "es"
 *   matchAcceptLanguage("fr-FR,fr;q=0.9", ["en", "es"])          // null
 *   matchAcceptLanguage("", ["en", "es"])                        // null
 *   matchAcceptLanguage("*", ["en", "es"])                       // null (wildcard ignored — fallback)
 */
export function matchAcceptLanguage(header: string | null | undefined, supported: readonly SupportedLocale[]): SupportedLocale | null {
	if (!header) return null;

	// 1. Parse directives: "es-AR;q=0.9" → { tag: "es-AR", q: 0.9 }
	const directives = header
		.split(",")
		.map((raw, idx) => {
			const [tagRaw, ...params] = raw.trim().split(";");
			const tag = tagRaw?.trim().toLowerCase();
			if (!tag || tag === "*") return null;

			// q-value (default 1.0 per RFC 7231). Reject NaN and out-of-range.
			let q = 1.0;
			for (const p of params) {
				const [k, v] = p.split("=").map((s) => s.trim());
				if (k === "q" && v !== undefined) {
					const parsed = parseFloat(v);
					if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) q = parsed;
				}
			}
			// Skip q=0 (explicit "don't want")
			if (q === 0) return null;

			return { tag, q, idx };
		})
		.filter((d): d is { tag: string; q: number; idx: number } => d !== null)
		// Sort by q DESC; ties broken by original position (preserve user intent).
		.sort((a, b) => b.q - a.q || a.idx - b.idx);

	// 2. For each directive, try exact match against supported, then prefix match.
	const supportedLower = supported.map((s) => s.toLowerCase());
	for (const { tag } of directives) {
		// Exact match (e.g. "es" against ["en", "es"])
		const exact = supportedLower.indexOf(tag);
		if (exact !== -1) return supported[exact];

		// Prefix match: "es-AR" → "es"
		const primary = tag.split("-")[0];
		if (primary && primary !== tag) {
			const prefix = supportedLower.indexOf(primary);
			if (prefix !== -1) return supported[prefix];
		}
	}

	return null;
}
