import { AbstractStore } from "./abstract"

/**
 * Representa los errores de validación de un control de formulario.
 * Puede ser un objeto con claves string y valores any, o null si no hay errores.
 *
 * @example
 * ```typescript
 * const error: ControlError = { required: true, minLength: 5 }
 * const noError: ControlError = null
 * ```
 */
export type ValidatorError = Record<string, any> | null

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
 * Función para parsear valores antes de ser procesados por el formulario.
 *
 * @param value - Valor a parsear
 * @returns Valor parseado
 *
 * @example
 * ```typescript
 * const numberParser: ParseFn = (value) => {
 *   return typeof value === 'string' ? parseInt(value, 10) : value
 * }
 * ```
 */
export type ParseFn = (value: any) => any

/**
 * Función de debounce simple para retrasar la ejecución de una función.
 *
 * @param fn - Función a ejecutar con debounce
 *
 * @example
 * ```typescript
 * const debounce: DebounceFn = (fn) => setTimeout(fn, 300)
 * ```
 */
export type DebounceFn = (fn: () => void) => void

/**
 * Función de debounce que utiliza una clave para mapear múltiples debounces.
 * Útil para aplicar debounce diferente a diferentes campos.
 *
 * @param path - Clave única para identificar el debounce
 * @param fn - Función a ejecutar con debounce
 *
 * @example
 * ```typescript
 * const debounceMap: DebounceMapFn = (path, fn) => {
 *   clearTimeout(timers[path])
 *   timers[path] = setTimeout(fn, 300)
 * }
 * ```
 */
export type DebounceMapFn = (path: string, fn: () => void) => void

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

export type ValidateState<T = any> = {
	readonly error: T extends Array<infer U> ? Array<ValidatorError> : T extends object ? Record<keyof T, ValidatorError> : ValidatorError
	readonly status: ValidatorStatus
}
