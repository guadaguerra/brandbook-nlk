import { StoreApi } from "zustand"
import { AbstractControl, AbstractStore } from "./abstract"
import { ValidatorError, ValidatorStatus } from "./common"
import { ArraySchema, ControlSchema } from "./schema"

export type FormArrayIterator<T = any, R = any> = (value: AbstractControl<T>, index: number, array: AbstractControl<T>[]) => R

export type FormArrayState<T = any, P = any> = {
	readonly name: string | number
	readonly schema: ArraySchema<T>
	readonly store: FormArrayStore<T>
	readonly parent: AbstractStore<P> | null
	readonly controls: AbstractStore<T>[]

	readonly value: T[]
	readonly error: Array<T extends Object ? Record<keyof T, ValidatorError> : ValidatorError>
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
	push: (schema: ControlSchema<T> | AbstractStore<T>) => void
	pushValue: (value: T) => void
	unshift: (schema: ControlSchema<T> | AbstractStore<T>) => void
	insert: (index: number, ...schemas: (ControlSchema<T> | AbstractStore<T>)[]) => void
	replace: (index: number, schema: ControlSchema<T> | AbstractStore<T>) => void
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
