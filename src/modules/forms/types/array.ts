import { ZodType } from "zod"
import { StoreApi } from "zustand"
import { AbstractControl, AbstractStore } from "./abstract"
import { ValidatorError, ValidatorStatus } from "./common"

export type FormArrayIterator<T = any, R = any> = (value: AbstractControl<T>, index: number, array: AbstractControl<T>[]) => R

export type FormArrayState<T = any, P = any> = {
	readonly name: string | number
	readonly schema: ZodType<T>
	readonly store: FormArrayStore<T>
	readonly parent: AbstractStore<P> | null
	readonly controls: AbstractStore<T>[]

	readonly value: T[]
	readonly error: Array<T extends Object ? Record<keyof T, ValidatorError> : ValidatorError>
	/** Error de validación de nivel raíz del array (`.min/.max/.length/.nonempty/.refine`), reactivo, separado de los errores por-elemento (`error[]`). Null si no hay constraint raíz o pasa. */
	readonly formError: ValidatorError | null
	readonly status: ValidatorStatus

	readonly isValid: boolean
	readonly isInvalid: boolean
	readonly isPending: boolean

	readonly isAllTouched: boolean
	readonly isDirty: boolean

	readonly length: number
	readonly isEmpty: boolean
}

export type FormArrayAction<T = any> = {
	push: (value: T) => void
	unshift: (value: T) => void
	insert: (index: number, ...values: T[]) => void
	replace: (index: number, value: T) => void
	remove: (index: number) => void
	clear: () => void
	move: (from: number, to: number) => void
	swap: (index1: number, index2: number) => void

	at: (index: number) => AbstractControl<T> | undefined
	find: (fn: FormArrayIterator<T, boolean>) => AbstractControl<T> | undefined
	findIndex: (fn: FormArrayIterator<T, boolean>) => number
	map: <R>(fn: FormArrayIterator<T, R>) => R[]
	filter: (fn: FormArrayIterator<T, boolean>) => AbstractControl<T>[]

	setValue: (value: Partial<T>[]) => void
	reset: () => void

	validate: () => void
	asyncValidate: () => void

	markAllAsTouched: () => void
	markAllAsUntouched: () => void
	markAllAsDirty: () => void
	markAllAsPristine: () => void
}

export type FormArray<T = any> = FormArrayState<T> & FormArrayAction<T>

export type FormArrayStore<T = any> = StoreApi<FormArray<T>>
