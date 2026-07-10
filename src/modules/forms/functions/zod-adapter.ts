import { ZodType } from "zod"
import { ValidatorFn } from "../types/common"
import { distillIssue } from "./distill-issue"

/**
 * Envuelve un schema Zod como un ValidatorFn estandar del motor de forms (D-05).
 * Primer issue gana (mismo criterio first-wins que `src/services/validate.ts`).
 *
 * @example
 * ```typescript
 * const required = zodSyncValidator(z.string().min(1, "forms.required"))
 * required("", null) // { key: "forms.required" }
 * required("abc", null) // null
 * ```
 */
export function zodSyncValidator<T>(schema: ZodType<T>): ValidatorFn<T> {
	return (value) => {
		const result = schema.safeParse(value)
		if (result.success) return null
		return distillIssue(result.error.issues[0]!)
	}
}
