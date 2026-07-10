import { ZodIssue } from "zod"
import { ValidatorError } from "../types/common"

/**
 * Traduce un ZodIssue a la forma distilada {key, params} del motor de forms (D-14).
 * `issue.message` ES la clave i18n por convencion del schema (ver session/server/validator.ts).
 * El default nunca reexpone el objeto `issue` completo -- solo `issue.message` como `key`,
 * sin params (regla de seguridad V7/Audit Finding 4: nunca filtrar metadata interna de Zod).
 *
 * @example
 * ```typescript
 * distillIssue({ code: "too_small", minimum: 2, message: "forms.min_length", ... }) // { key: "forms.min_length", params: { min: 2 } }
 * distillIssue({ code: "custom", message: "forms.required", ... }) // { key: "forms.required" }
 * ```
 */
export function distillIssue(issue: ZodIssue): ValidatorError {
	switch (issue.code) {
		case "too_small":
			return { key: issue.message, params: { min: issue.minimum } }
		case "too_big":
			return { key: issue.message, params: { max: issue.maximum } }
		case "invalid_type":
			return { key: issue.message, params: { expected: issue.expected } }
		default:
			return { key: issue.message }
	}
}
