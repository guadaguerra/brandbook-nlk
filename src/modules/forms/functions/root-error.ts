import { ZodType } from "zod"
import { ValidatorError } from "../types/common"
import { distillIssue } from "./distill-issue"

/**
 * Valida las constraints de NIVEL RAÍZ de un schema (array `.min/.max/.length/.nonempty/.refine`,
 * object `.refine/.superRefine` cross-field) contra el valor agregado y devuelve el primer issue
 * de path vacío distilado a `ValidatorError`. Aísla la validación raíz de la de los hijos: los
 * issues de elemento/campo llevan índice/clave en `issue.path`, los de raíz llevan `path` vacío.
 *
 * Sync-only: si el schema tiene un leaf async, `safeParse` tira `$ZodAsyncError` -> se traga y
 * devuelve `null` (misma red D-28 que el sync validator del control). Las constraints raíz
 * (min/max/length/refine) son sync; el caso async completo lo cubre el submit gate de `<Form>`
 * (`safeParseAsync`, D-07/D-32).
 */
export function getRootError(rootSchema: ZodType<any> | undefined, value: unknown): ValidatorError {
	if (!rootSchema) return null
	try {
		const result = rootSchema.safeParse(value)
		if (result.success) return null
		const rootIssue = result.error.issues.find((issue) => issue.path.length === 0)
		return rootIssue ? distillIssue(rootIssue) : null
	} catch {
		// Schema con leaf async -> $ZodAsyncError. La validación raíz es sync; se omite acá (D-28).
		return null
	}
}
