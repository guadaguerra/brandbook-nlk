import { ZodType } from "zod"
import { StoreApi } from "zustand"
import { AbstractStore } from "./abstract"
import { AsyncValidatorFn, FnOptions, ValidateState, ValidatorError, ValidatorFn, ValidatorStatus } from "./common"

export type FormControlState<T = any, P = any> = {
	/** Nombre del controlador */
	readonly name: string | number
	/** Esquema del controlador */
	readonly schema: ZodType<T>
	/** Store del formulario padre */
	readonly parent: AbstractStore<P> | null
	/** Store del controlador */
	readonly store: ControlStore<T>

	/** Valor del controlador */
	readonly value: T | null
	/** Errores del controlador */
	readonly error: ValidatorError
	/** Estado del controlador */
	readonly status: ValidatorStatus

	/** Indica si el controlador es válido */
	readonly isValid: boolean
	/** Indica si el controlador es inválido */
	readonly isInvalid: boolean
	/** Indica si el controlador esta siendo validado */
	readonly isPending: boolean

	/** Indica si el controlador ha sido tocado */
	readonly isTouched: boolean
	/** Indica si el controlador esta sujeto a cambios */
	readonly isDirty: boolean
	/** Indica si el controlador esta deshabilitado */
	readonly isDisabled: boolean
	/** Indica si el controlador esta en modo de solo lectura */
	readonly isReadonly: boolean
	/** Indica si el controlador esta en modo indeterminado */
	readonly isIndeterminate: boolean
}

export type FormControlFn<T = any> = {
	/** Validadores del controlador */
	readonly validators: ValidatorFn<T>[]
	/** Validadores asíncronos del controlador */
	readonly asyncValidators: AsyncValidatorFn<T>[]
	/** Delay de debounce resuelto para este campo (D-29, default 300 solo si es async) */
	readonly debounceMs: number
}

export type FormControlAction<T = any> = {
	/** Establece el valor del controlador */
	setValue: (value: T | null, opt?: FnOptions) => void
	/** Restablece el valor del controlador */
	reset: (schema?: ZodType<T>) => void
	/** Valida el controlador */
	validate: () => ValidateState
	/** Valida el controlador de forma asíncrona */
	asyncValidate: () => Promise<ValidateState>
	/** Agrega validadores al controlador */
	addValidators: (validators: ValidatorFn<T>[], opt?: FnOptions) => void
	/** Agrega validadores asíncronos al controlador */
	addAsyncValidators: (validators: AsyncValidatorFn<T>[], opt?: FnOptions) => void
	/** Elimina un validador del controlador */
	removeValidators: (validator: ValidatorFn<T>, opt?: FnOptions) => void
	/** Elimina un validador asíncrono del controlador */
	removeAsyncValidators: (validator: AsyncValidatorFn<T>, opt?: FnOptions) => void
	/** Elimina todos los validadores del controlador */
	clearValidators: (opt?: FnOptions) => void
	/** Elimina todos los validadores asíncronos del controlador */
	clearAsyncValidators: (opt?: FnOptions) => void
	/** Establece el error del controlador */
	setError: (error: ValidatorError | null, opt?: FnOptions) => void
	/** El contralador es marcado como modificado */
	markAsDirty: () => void
	/** El contralador es marcado como no modificado */
	markAsPristine: () => void
	/** El contralador es marcado como tocado */
	markAsTouched: () => void
	/** El contralador es marcado como no tocado */
	markAsUntouched: () => void
	/** El contralador es habilitado */
	enable: () => void
	/** El contralador es deshabilitado */
	disable: () => void
	/** El contralador es marcado como solo lectura */
	readonly: () => void
	/** El contralador es marcado como lectura y escritura */
	readwrite: () => void
	/** El contralador es marcado como indeterminado */
	indeterminate: () => void
	/** El contralador es marcado como no indeterminado */
	undeterminate: () => void
}

export type FormControl<T = any> = FormControlState<T> & FormControlFn<T> & FormControlAction<T>

export type ControlStore<T = any> = StoreApi<FormControl<T>>

export type ControlApi<T = any> = {
	get: () => FormControl<T>
	set: {
		(state: FormControl<T>): void
		(state: Partial<FormControl<T>>): void
	}
}
