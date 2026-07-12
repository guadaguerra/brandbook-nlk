import { AbstractStore } from "./abstract"

/**
 * Representa los errores de validación de un control de formulario, en su forma distilada
 * (D-14): una clave i18n opcionalmente acompañada de params, nunca el objeto ZodIssue crudo.
 *
 * @example
 * ```typescript
 * const error: ValidatorError = { key: "forms.required" }
 * const errorWithParams: ValidatorError = { key: "forms.min_length", params: { min: 5 } }
 * const noError: ValidatorError = null
 * ```
 */
export type ValidatorError = { key: string; params?: Record<string, unknown> } | null

/**
 * Estados posibles de validación de un control de formulario.
 *
 * - `valid`: El control es válido y no tiene errores
 * - `invalid`: El control tiene errores de validación
 * - `validating`: El control está siendo validado (validación asíncrona)
 */
export type ValidatorStatus = "valid" | "invalid" | "validating"

/**
 * Función de validación síncrona para controles de formulario.
 *
 * @template T - Tipo del valor a validar
 * @template P - Tipo del store padre
 * @param value - Valor actual del control
 * @param parent - Store del formulario padre (si existe)
 * @returns Error de validación o null si es válido
 *
 * @example
 * ```typescript
 * const required: ValidatorFn<string> = (value) => {
 *   return value ? null : { required: true }
 * }
 * ```
 */
export type ValidatorFn<T = any, P = AbstractStore<any>> = (value: T | null, parent: P | null) => ValidatorError | null

/**
 * Función de validación asíncrona para controles de formulario.
 *
 * @template T - Tipo del valor a validar
 * @template P - Tipo del store padre
 * @param value - Valor actual del control
 * @param parent - Store del formulario padre (si existe)
 * @returns Promise que resuelve a un error de validación o null si es válido
 *
 * @example
 * ```typescript
 * const emailExists: AsyncValidatorFn<string> = async (value) => {
 *   const exists = await checkEmailExists(value)
 *   return exists ? { emailExists: true } : null
 * }
 * ```
 */
export type AsyncValidatorFn<T = any, P = AbstractStore<any>> = (value: T | null, parent: P | null) => Promise<ValidatorError | null>

/**
 * Función de debounce simple para retrasar la ejecución de una función.
 * El `delay` se resuelve por-campo (via `.meta().debounce`, D-29) en el momento de la llamada.
 *
 * @param fn - Función a ejecutar con debounce
 * @param delay - Retardo en milisegundos
 *
 * @example
 * ```typescript
 * const debounce: DebounceFn = (fn, delay) => setTimeout(fn, delay)
 * ```
 */
export type DebounceFn = (fn: () => void, delay: number) => void

/**
 * Función de debounce que utiliza una clave para mapear múltiples debounces.
 * Útil para aplicar debounce diferente a diferentes campos. El `delay` se resuelve
 * por-campo (via `.meta().debounce`, D-29) en el momento de la llamada.
 *
 * @param path - Clave única para identificar el debounce
 * @param fn - Función a ejecutar con debounce
 * @param delay - Retardo en milisegundos
 *
 * @example
 * ```typescript
 * const debounceMap: DebounceMapFn = (path, fn, delay) => {
 *   clearTimeout(timers[path])
 *   timers[path] = setTimeout(fn, delay)
 * }
 * ```
 */
export type DebounceMapFn = (path: string, fn: () => void, delay: number) => void

export type FnOptions = {
	/** Determina si se ejecuta los eventos de `useValueChange`, `useErrorChange` y `useStatusChange`
	 * - `true`: Se ejecuta todos los eventos
	 * - `false`: No se ejecuta ningún evento
	 * - `"value"`: Se ejecuta el evento de `useValueChange`
	 * - `"error"`: Se ejecuta el evento de `useErrorChange`
	 * - `"status"`: Se ejecuta el evento de `useStatusChange`
	 *
	 * @default true
	 */
	captureChange?: boolean | "value" | "error" | "status"
	/** Determina si evaluan los validadores del control
	 * - `true`: Se evaluan todos los validadores
	 * - `false`: No se evaluan ningún validador
	 * - `"validators"`: Se evaluan los validadores de valor
	 * - `"asyncValidators"`: Se evaluan los validadores asíncronos
	 *
	 * @default true
	 */
	evaluateValidators?: boolean | "validators" | "asyncValidators"
	/**
	 * Fuerza el cambio de valor ignorando el disabled y el readonly del control
	 *
	 * @default false
	 */
	force?: boolean
}

/**
 * Estado de validación de un control de formulario "hoja" (`ControlStore<T>`, D-14 follow-up).
 *
 * A diferencia de `AbstractError<T>` (`types/abstract.ts`), este tipo NO se distribuye sobre `T`:
 * un `FormControl<T>` siempre produce un único `ValidatorError`, sin importar si su valor `T` es
 * escalar, array u objeto (ej: un multi-select con `value: string[]` sigue siendo un control con
 * UN error, no un array de errores por índice). La agregación por-índice/por-key vive en
 * `AbstractError<T>` (usado por `FormArrayState`/`FormObjectState`), no acá.
 */
export type ValidateState = {
	readonly error: ValidatorError
	readonly status: ValidatorStatus
}
