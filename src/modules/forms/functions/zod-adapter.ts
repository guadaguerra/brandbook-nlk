import { z, ZodType } from "zod"
import { Logger } from "@/services/logger"
import { AsyncValidatorFn, ValidatorFn } from "../types/common"
import { distillIssue } from "./distill-issue"

const logger = new Logger("forms/functions/zod-adapter")

/** Debounce default aplicado a un campo async auto-promovido por la red de seguridad (D-29). */
const DEFAULT_ASYNC_DEBOUNCE_MS = 300

/**
 * Metadata no-validación transportada por `.meta()` de un Zod schema (D-29).
 * `async`/`debounce` marcan el campo como async explícitamente; `disabled`/`readonly`/`indeterminate`
 * alimentan los flags de estado inicial del control.
 */
export type FieldMeta = {
	async?: boolean
	debounce?: number
	disabled?: boolean
	readonly?: boolean
	indeterminate?: boolean
}

/**
 * Configuración de un control derivada por completo de un Zod schema único (D-27/D-30).
 * Es la salida de `getFieldConfig`, consumida por el motor (contexts/control.ts) para crear
 * o resetear un control sin opciones sueltas de value/validators/parse.
 */
export type FieldConfig<T> = {
	value: T | null
	isDisabled: boolean
	isReadonly: boolean
	isIndeterminate: boolean
	validators: ValidatorFn<T>[]
	asyncValidators: AsyncValidatorFn<T>[]
	debounceMs: number
}

/**
 * Envuelve un schema Zod como un ValidatorFn estandar del motor de forms (D-05).
 * Primer issue gana (mismo criterio first-wins que `src/services/validate.ts`).
 *
 * SÓLO debe usarse sobre schemas SYNC. `getFieldConfig` no lo asigna a campos async porque el
 * `safeParse` de Zod INVOCA el cuerpo del refine async (side-effect: puede llamar un server action)
 * antes de tirar `z.core.$ZodAsyncError`. El catch de `$ZodAsyncError` que devuelve `null` queda como
 * guard defensivo por si un caller lo aplica directo a un schema async, pero no evita el side-effect.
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
		try {
			const result = schema.safeParse(value)
			if (result.success) return null
			return distillIssue(result.error.issues[0]!)
		} catch (error) {
			if (error instanceof z.core.$ZodAsyncError) return null
			throw error
		}
	}
}

/**
 * Envuelve un schema Zod como un AsyncValidatorFn del motor de forms (D-28).
 * `safeParseAsync` funciona uniforme para schemas sync o async; primer issue gana.
 *
 * @example
 * ```typescript
 * const emailFree = zodAsyncValidator(z.string().refine(async (v) => await isFree(v), "auth.email.taken"))
 * await emailFree("taken@x.com", null) // { key: "auth.email.taken" }
 * ```
 */
export function zodAsyncValidator<T>(schema: ZodType<T>): AsyncValidatorFn<T> {
	return async (value) => {
		const result = await schema.safeParseAsync(value)
		if (result.success) return null
		return distillIssue(result.error.issues[0]!)
	}
}

/**
 * Deriva el valor inicial de un control desde su Zod schema (D-30).
 * Si el schema declara un `.default(v)` (`_zod.def.type === "default"`), devuelve `schema.parse(undefined)`
 * (que resuelve al default). Si no, devuelve `null` -- el "vacío type-apropiado" consistente con el
 * `T | null` que ya usa `FormControlState.value`.
 */
export function getDefaultValue<T>(schema: ZodType<T>): T | null {
	const type = (schema as unknown as { _zod: { def: { type: string } } })._zod.def.type
	if (type === "default") return schema.parse(undefined) as T
	return null
}

/** Lee la `.meta()` del schema como `FieldMeta`, con fallback a objeto vacío. */
function readMeta(schema: ZodType<any>): FieldMeta {
	return (schema.meta() as FieldMeta | undefined) ?? {}
}

/**
 * Valores sonda de la red de seguridad. Se prueba primero el valor YA DERIVADO (default o `null`,
 * D-29 nota de diseño) y, si no reveló async, sentinels primitivos type-representativos. Zod lanza
 * `$ZodAsyncError` en cuanto la ejecución sync ALCANZA un check async con un `value` type-válido.
 * OJO: Zod INVOCA el predicado async (corre su cuerpo hasta el primer `await`) ANTES de tirar el
 * error -- el probe NO es libre de side-effects sobre un schema genuinamente async. Un `value` que
 * falla el chequeo de TIPO base (ej. `null` sobre `z.string()`)
 * corta antes del check async y NO lanza; de ahí que un solo probe con el derivado sea insuficiente
 * para schemas sin `.default()`. Los sentinels cubren string/number/boolean, las formas primitivas
 * de campo esperadas. La introspección estructural NO es alternativa: `superRefine(async)` no expone
 * su `fn`, solo el probe runtime lo detecta de forma uniforme (refine/superRefine/pipe).
 */
const ASYNC_PROBE_SENTINELS: unknown[] = ["", 0, false]

/**
 * Red de seguridad D-29: detecta si un schema contiene un check async NO declarado via `.meta()`.
 * Prueba el valor derivado y luego los sentinels; devuelve `true` en cuanto algún probe alcanza un
 * check async (`$ZodAsyncError`). Cualquier otro error de parseo se re-lanza.
 */
function probeIsAsync<T>(schema: ZodType<T>, derivedValue: T | null): boolean {
	for (const value of [derivedValue, ...ASYNC_PROBE_SENTINELS]) {
		try {
			schema.safeParse(value)
		} catch (error) {
			if (error instanceof z.core.$ZodAsyncError) return true
			throw error
		}
	}
	return false
}

/**
 * Aplana recursivamente un árbol de intersecciones (`.and()`) en sus leaves ordenados. `.and()` es
 * left-asociativo y anidable (`a.and(b.and(c))`), así que el split sync/async NO puede asumir una
 * posición fija: se aplana todo el árbol y cada leaf se clasifica por su marca `.meta({ async })`.
 */
function flattenIntersection(schema: ZodType<any>): ZodType<any>[] {
	const def = (schema as unknown as { _zod?: { def?: { type?: string; left?: ZodType<any>; right?: ZodType<any> } } })._zod?.def
	if (def?.type === "intersection" && def.left && def.right) return [...flattenIntersection(def.left), ...flattenIntersection(def.right)]
	return [schema]
}

/**
 * Desenvuelve wrappers no-validantes (`.default()`/`.optional()`/`.nullable()`/`.readonly()`) hasta
 * alcanzar el schema core -- la intersección, el object/array anidado, o el leaf que contiene los
 * checks. Estos wrappers sólo aportan valor inicial u opcionalidad (D-30) y no deben ocultar la
 * estructura (intersección para el split sync/async, object/array para el anidamiento D-36).
 */
export function unwrapToCore(schema: ZodType<any>): ZodType<any> {
	const wrappers = new Set(["default", "optional", "nullable", "readonly", "nonoptional", "prefault"])
	let current = schema as unknown as { _zod?: { def?: { type?: string; innerType?: ZodType<any> } } }
	while (current?._zod?.def?.type && wrappers.has(current._zod.def.type) && current._zod.def.innerType) current = current._zod.def.innerType as unknown as typeof current
	return current as unknown as ZodType<any>
}

/** Kind estructural de un field schema (tras desenvolver wrappers) -- decide escalar vs anidamiento (D-36). */
export type SchemaKind = "object" | "array" | "scalar"

/**
 * Clasifica un field schema como `object`/`array`/`scalar` para el anidamiento Zod-native (D-36):
 * `useFormObject` deriva un `createObject` anidado de un field `z.object(...)`, un `createArray` de un
 * `z.array(...)`, y un `createControl` escalar del resto. Una intersección (`.and()`, split async) es
 * escalar -- sus leaves son checks sobre un valor, no una estructura anidada.
 */
export function getSchemaKind(schema: ZodType<any>): SchemaKind {
	const type = (unwrapToCore(schema) as unknown as { _zod?: { def?: { type?: string } } })._zod?.def?.type
	if (type === "object") return "object"
	if (type === "array") return "array"
	return "scalar"
}

/** Shape (`Record<key, fieldSchema>`) de un field `z.object(...)`, tras desenvolver wrappers (D-36). */
export function getObjectShape(schema: ZodType<any>): Record<string, ZodType<any>> {
	return (unwrapToCore(schema) as unknown as { _zod: { def: { shape: Record<string, ZodType<any>> } } })._zod.def.shape
}

/** Element schema de un field `z.array(...)`, tras desenvolver wrappers (D-36). */
export function getArrayElement(schema: ZodType<any>): ZodType<any> {
	return (unwrapToCore(schema) as unknown as { _zod: { def: { element: ZodType<any> } } })._zod.def.element
}

/** Un leaf async se declara explícitamente con `.meta({ async: true })` -- clasificación side-effect-free (sólo lee meta, nunca ejecuta). */
function isAsyncLeaf(leaf: ZodType<any>): boolean {
	return readMeta(leaf).async === true
}

/**
 * Recorre recursivamente un schema (objeto/array/escalar -- D-36, cualquier profundidad) buscando un
 * leaf marcado async (`.meta({ async: true })`) SIN ejecutar ningún parse -- side-effect-free por
 * construcción: sólo lee `_zod.def` (getSchemaKind/getObjectShape/getArrayElement/flattenIntersection)
 * y `.meta()` (isAsyncLeaf), nunca invoca `safeParse`/`safeParseAsync`.
 *
 * Usado por `getRootError` (`root-error.ts`) como guard ESTÁTICO previo a su `safeParse`: Zod INVOCA
 * el cuerpo de un refine async ANTES de tirar `$ZodAsyncError` (mismo hazard documentado arriba para
 * `zodSyncValidator`, D-28) -- un `try/catch` alrededor de `safeParse` NO evita ese side-effect, sólo lo
 * atrapa DESPUÉS de que ya corrió. Este walk detecta la marca ANTES de parsear, así el caller puede
 * saltarse el `safeParse` por completo.
 *
 * Sólo detecta leaves marcados EXPLÍCITAMENTE. Un `.refine(async)` suelto sin `.meta({ async: true })`
 * (D-29, patrón ya marcado como anti-pattern en AGENTS.md) no es detectable sin invocarlo -- ese caso
 * ya paga un side-effect de una sola vez vía `probeIsAsync` cuando `getFieldConfig` construye el CAMPO
 * individual; repetir esa detección acá (por agregación, no por construcción) reintroduciría el mismo
 * bug que este guard corrige.
 */
export function schemaHasAsyncLeaf(schema: ZodType<any>): boolean {
	const kind = getSchemaKind(schema)
	if (kind === "object") return Object.values(getObjectShape(schema)).some(schemaHasAsyncLeaf)
	if (kind === "array") return schemaHasAsyncLeaf(getArrayElement(schema))
	return flattenIntersection(unwrapToCore(schema)).some(isAsyncLeaf)
}

/**
 * Deriva TODA la configuración de un control desde un Zod schema (D-27/D-28/D-29/D-30/D-31).
 *
 * Split sync/async (D-28 revisado): un campo compone validación sync (instantánea) y async
 * (debounced) via intersección -- `syncSchema.and(asyncLeaf.meta({ async: true, debounce }))`. El
 * motor aplana la intersección (recursivo, soporta anidamiento arbitrario) y parte los leaves por el
 * marcador `.meta({ async: true })`: los sync corren via `zodSyncValidator` (instantáneo, sin
 * side-effects), los async via `zodAsyncValidator` (debounced). `<Form>` sigue usando
 * `schema.safeParseAsync` como submit gate, que corre el schema completo (sync + async) sin importar
 * el split. La clasificación por marcador es side-effect-free: sólo lee `.meta()`, nunca ejecuta.
 *
 * Sin leaves async marcados el campo es sync puro, salvo que la red de seguridad D-29 detecte un
 * check async NO declarado (`.refine(async)` suelto sin marca): ahí se degrada a async-only y loguea
 * un warning. OJO: `probeIsAsync` INVOCA el cuerpo del refine para detectarlo (Zod corre el predicado
 * async antes de tirar `$ZodAsyncError`), así que un async no declarado paga ese side-effect una vez;
 * componerlo como `syncSchema.and(asyncLeaf.meta({ async: true }))` lo evita por completo.
 */
export function getFieldConfig<T>(schema: ZodType<T>): FieldConfig<T> {
	const meta = readMeta(schema)
	const value = getDefaultValue(schema)

	const leaves = flattenIntersection(unwrapToCore(schema))
	const asyncLeaves = leaves.filter(isAsyncLeaf)

	let validators: ValidatorFn<T>[]
	let asyncValidators: AsyncValidatorFn<T>[]
	let debounceMs: number

	if (asyncLeaves.length > 0) {
		// Split explícito via `.and()` + leaves marcados: cada parte se valida por separado. Los sync
		// corren instantáneo (safeParse puro, sin tocar la async); los async van debounced.
		validators = leaves.filter((leaf) => !isAsyncLeaf(leaf)).map((leaf) => zodSyncValidator(leaf as ZodType<T>))
		asyncValidators = asyncLeaves.map((leaf) => zodAsyncValidator(leaf as ZodType<T>))
		debounceMs = readMeta(asyncLeaves[0]).debounce ?? meta.debounce ?? DEFAULT_ASYNC_DEBOUNCE_MS
	} else {
		let isAsync = meta.async === true || meta.debounce != null

		if (!isAsync && probeIsAsync(schema, value)) {
			isAsync = true
			logger.warn(
				`Schema async no declarado: el campo contiene un check async pero no declaró .meta({ async: true }) en su leaf. Auto-promovido a async-only con debounce ${DEFAULT_ASYNC_DEBOUNCE_MS}ms (sin feedback sync instantáneo). Componelo como syncSchema.and(asyncLeaf.meta({ async: true, debounce: N })) para separar sync/async.`,
			)
		}

		// Un schema async SIN split no recibe validador sync: el `safeParse` de zodSyncValidator INVOCA
		// el cuerpo del refine async (p.ej. un server action) antes de tirar $ZodAsyncError -- side-effect
		// durante la construcción del control (render), prohibido por React. Se valida solo via
		// zodAsyncValidator (debounced) + submit gate (safeParseAsync).
		validators = isAsync ? [] : [zodSyncValidator(schema)]
		asyncValidators = isAsync ? [zodAsyncValidator(schema)] : []
		debounceMs = meta.debounce ?? DEFAULT_ASYNC_DEBOUNCE_MS
	}

	return {
		value,
		isDisabled: meta.disabled ?? false,
		isReadonly: meta.readonly ?? false,
		isIndeterminate: meta.indeterminate ?? false,
		validators,
		asyncValidators,
		debounceMs,
	}
}
