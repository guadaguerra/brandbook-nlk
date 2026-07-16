import { ZodType } from "zod"
import { ValidatorError } from "../types/common"
import { distillIssue } from "./distill-issue"
import { schemaHasAsyncLeaf } from "./zod-adapter"

/**
 * Valida las constraints de NIVEL RAÍZ de un schema (array `.min/.max/.length/.nonempty/.refine`,
 * object `.refine/.superRefine` cross-field) contra el valor agregado y devuelve el primer issue
 * de path vacío distilado a `ValidatorError`. Aísla la validación raíz de la de los hijos: los
 * issues de elemento/campo llevan índice/clave en `issue.path`, los de raíz llevan `path` vacío.
 *
 * Sync-only: si el schema tiene un leaf async en CUALQUIER PARTE de su árbol (a cualquier profundidad,
 * D-36), la pasada se OMITE -- el caso async completo lo cubre el submit gate de `<Form>`
 * (`safeParseAsync`, D-07/D-32). La detección es un guard ESTÁTICO (`schemaHasAsyncLeaf`, corre ANTES
 * de `safeParse` y nunca invoca nada -- ver su JSDoc en `zod-adapter.ts`): `safeParse` de Zod INVOCA el
 * cuerpo de un refine async (side-effect, ej. un server action) ANTES de tirar `$ZodAsyncError`, así que
 * un `try/catch` alrededor de `safeParse` NO evita ese side-effect, sólo lo atrapaba DESPUÉS de que ya
 * corrió -- ese era el bug: `getObjectState`/`getArrayState` llaman a esta función en CADA agregación de
 * estado, así que el side-effect se repetía en loop cada vez que cualquier control hijo cambiaba,
 * disparando el async refine (ej. `checkEmailAvailable`) sin fin.
 *
 * El `try/catch` se conserva como red de seguridad residual para un `.refine(async)` suelto sin
 * `.meta({ async: true })` (D-29, anti-pattern documentado, no detectable sin invocarlo) -- si ese caso
 * escapa hasta acá paga el side-effect una vez y la pasada raíz se omite igual, sin romper el estado.
 */
export function getRootError(rootSchema: ZodType<any> | undefined, value: unknown): ValidatorError {
	if (!rootSchema) return null
	if (schemaHasAsyncLeaf(rootSchema)) return null
	try {
		const result = rootSchema.safeParse(value)
		if (result.success) return null
		const rootIssue = result.error.issues.find((issue) => issue.path.length === 0)
		return rootIssue ? distillIssue(rootIssue) : null
	} catch {
		// Schema con leaf async NO declarado (D-29) -> $ZodAsyncError. Red de seguridad residual: el
		// guard estático de arriba sólo detecta leaves marcados; esto atrapa el caso no-detectable.
		return null
	}
}
