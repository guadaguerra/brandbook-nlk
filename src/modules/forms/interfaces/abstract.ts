import { FormArray, FormArrayStore } from "./array"
import { ValidatorError, ValidatorStatus } from "./common"
import { ControlStore, FormControl } from "./control"
import { FormObjectControl, FormObjectStore } from "./object"

export type AbstractInternal = {
	/** Indica si se debe capturar el cambio de valor, error o estado del controlador */
	readonly captureChange: boolean | "value" | "error" | "status"
	/** Evento ejecutado desde el hijo para actualizar el estado del controlador */
	readonly syncFromChild?: () => void
}

export type AbstractStore<T> = T extends Array<infer U> ? FormArrayStore<U> : T extends object ? FormObjectStore<T> : ControlStore<T>

export type AbstractControl<T> = T extends Array<infer U> ? FormArray<U> : T extends object ? FormObjectControl<T> : FormControl<T>

export type AbstractError<T> = T extends Array<infer U> ? Array<AbstractError<U>> : T extends object ? Record<keyof T, ValidatorError> : ValidatorError

export type AbstractState<T = any, P = any> = {
	/** Valor del controlador */
	value: T
	/** Error del controlador */
	error: AbstractError<T>
	/** Estado del controlador */
	status: ValidatorStatus[]
	/** Determina si el controlador ha sido tocado por el usuario */
	touched: boolean[]
	/** Determina si el controlador ha sido modificado por el usuario */
	dirty: boolean[]
}
