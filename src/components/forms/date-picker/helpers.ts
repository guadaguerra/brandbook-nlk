import IMask, { MaskedRange, type MaskedDateOptions } from "imask";
import type { SupportedLocale } from "@/modules/intl";

// `MaskedDateFactoryOptions` (imask's `{ mask: DateConstructor } & Omit<MaskedDateOptions, "mask">`)
// is internal, not re-exported from the package root -- reproduced here as an explicit return type
// so `IMask(el, deriveDateMaskPattern(locale))`'s generic `Opts extends FactoryArg` resolves to the
// correct union branch instead of TS picking an unrelated `FactoryInstanceOpts` member during
// inference (verified: an untyped return produced a spurious `mask: MaskedDate` mismatch error).
export type DateMaskPattern = Omit<MaskedDateOptions, "mask"> & { mask: DateConstructor };

/**
 * Deriva el patrón/blocks/format/parse de `IMask` para un `Date` a partir del orden de campos
 * (día/mes/año) y el separador literal que `Intl.DateTimeFormat(locale)` produce -- verificado
 * contra `node_modules/imask/esm/{masked/date.d.ts,masked/range.d.ts,index.d.ts}` durante el
 * planning (13-RESEARCH.md Pattern 5). `MaskedRange` es un named export de la raíz del paquete
 * `imask`, NO `IMask.MaskedRange`.
 */
export function deriveDateMaskPattern(locale: SupportedLocale): DateMaskPattern {
	const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2000, 0, 2)); // 2 de enero de 2000 -- día/mes inequívocos
	const order = parts.filter((p) => ["day", "month", "year"].includes(p.type)).map((p) => p.type);
	const sep = parts.find((p) => p.type === "literal")?.value ?? "/";
	const tokenFor = { day: "d", month: "m", year: "Y" } as const;
	const pattern = order.map((t) => "`" + tokenFor[t as "day" | "month" | "year"]).join("{" + sep + "}");
	return {
		mask: Date,
		pattern,
		blocks: {
			d: { mask: MaskedRange, from: 1, to: 31, maxLength: 2 },
			m: { mask: MaskedRange, from: 1, to: 12, maxLength: 2 },
			Y: { mask: MaskedRange, from: 1900, to: 2999 },
		},
		// `MaskedDateOptions.format`'s declared signature is `(value: DateValue, masked: Masked) =>
		// string` (`DateValue = Date | null`, strict property-function contravariance) -- the
		// `date: Date`-only signature the plan's illustrative snippet uses does not satisfy that
		// contract (Rule 1 fix), so the null case is handled explicitly here.
		format: (date) => (date ? new Intl.DateTimeFormat(locale).format(date) : ""),
		parse: (str: string) => {
			const segments = str.split(sep);
			const get = (type: "day" | "month" | "year") => Number(segments[order.indexOf(type)]);
			return new Date(get("year"), get("month") - 1, get("day"));
		},
	};
}
