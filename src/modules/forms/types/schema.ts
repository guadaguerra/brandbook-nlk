import { AbstractStore } from "./abstract"
import { FormArrayStore } from "./array"
import { AsyncValidatorFn, ParseFn, ValidatorFn } from "./common"
import { FormObjectStore } from "./object"

export type ControlSchema<T = any> = {
	value?: T | null

	isDisabled?: boolean
	isReadonly?: boolean

	validators?: ValidatorFn<T>[]
	asyncValidators?: AsyncValidatorFn<T>[]
	parse?: ParseFn
}

export type ObjectSchema<T extends object = any> = {
	[K in keyof T]: ControlSchema<T[K]> | AbstractStore<T[K]>
}

export type ArraySchema<T = any> = Array<(T extends object ? ObjectSchema<T> : ControlSchema<T>) | AbstractStore<T>>

// Utility types for better type inference
export type InferControl<T extends ControlSchema> = T extends ControlSchema<infer U> ? U : never

export type InferObject<T extends ObjectSchema> = {
	[K in keyof T]: T[K] extends ControlSchema<infer U> ? U : T[K] extends FormObjectStore<infer U> ? U : T[K] extends FormArrayStore<infer U> ? U[] : never
}

export type InferArray<T extends ArraySchema> = T extends ArraySchema<infer U> ? U[] : never

export type InferSchema<T> = T extends ControlSchema<infer U> ? U : T extends ObjectSchema<infer U> ? U : T extends ArraySchema<infer U> ? U[] : never
