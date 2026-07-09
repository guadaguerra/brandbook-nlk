"use client"
import { createStore } from "zustand"
import {
	addAsyncValidators,
	addValidators,
	asyncValidate,
	clearAsyncValidators,
	clearValidators,
	disable,
	enable,
	getAsyncErrors,
	getErrors,
	indeterminate,
	markAsDirty,
	markAsPristine,
	markAsTouched,
	markAsUntouched,
	readonly,
	readwrite,
	removeAsyncValidators,
	removeValidators,
	reset,
	setError,
	setParse,
	setValue,
	undeterminate,
	validate,
} from "../functions/control"
import { AbstractControl, AbstractInternal, AbstractStore } from "../interfaces/abstract"
import { DebounceFn } from "../interfaces/common"
import { ControlStore, FormControl } from "../interfaces/control"
import { ControlSchema } from "../interfaces/schema"

/**
 * Opciones para crear un control de campo individual.
 *
 * @template P - Tipo del store padre
 */
export type CreateControlOptions<P = any> = {
	/** Nombre identificador del control */
	name?: string | number
	/** Store del formulario padre (si existe) */
	parent?: AbstractStore<P> | null
	/** Función de debounce para controlar las validaciones */
	debounce?: DebounceFn
}

/**
 * Crea un control de campo individual con validación y estado manejado por Zustand.
 * Es la función principal para crear controles de formulario independientes.
 *
 * @template T - Tipo del valor del campo
 * @template P - Tipo del store padre
 * @param schema - Esquema de configuración del campo
 * @param options - Opciones adicionales de configuración
 * @returns Store del control del campo
 *
 * @example
 * ```typescript
 * const nameControl = createControl({
 *   value: '',
 *   validators: [Validators.required, Validators.minLength(2)]
 * })
 *
 * const emailControl = createControl({
 *   value: '',
 *   validators: [Validators.required, Validators.email]
 * }, { name: 'email' })
 * ```
 */
export function createControl<T = any, P = any>(schema: ControlSchema<T>, options?: CreateControlOptions<P>): ControlStore<T>
export function createControl(schema: ControlSchema, { name = "", parent = null, debounce }: CreateControlOptions = {}): ControlStore {
	return createStore<FormControl & AbstractInternal>()((_set, get, store) => {
		let { value = null, isDisabled = false, isReadonly = false, validators = [], asyncValidators = [], parse = null } = schema

		value = parse ? parse(value) : value

		let { error, status } = getErrors({ value, validators, parent })

		if (!error && asyncValidators.length > 0) {
			status = "validating"
			getAsyncErrors({ value, validators: asyncValidators, parent }).then(store.setState)
		}

		const set: typeof _set = (args) => {
			_set(args)
			const { parent } = get()
			if (parent) {
				const parentState = parent.getState() as AbstractControl<any> & AbstractInternal
				if (parentState.syncFromChild) parentState.syncFromChild()
			}
		}

		return {
			name,
			schema,
			store,
			parent,
			value,
			error,
			status,
			isValid: status === "valid",
			isInvalid: status === "invalid",
			isPending: status === "validating",
			isDisabled,
			isReadonly,
			isTouched: false,
			isDirty: false,
			isIndeterminate: false,
			captureChange: true,
			validators,
			asyncValidators,
			parse,
			setValue: setValue({ get, set, debounce }),
			reset: reset({ get, set, debounce }),
			validate: validate({ get, set }),
			asyncValidate: asyncValidate({ get, set, debounce }),
			addValidators: addValidators({ get, set }),
			addAsyncValidators: addAsyncValidators({ get, set }),
			removeValidators: removeValidators({ get, set }),
			removeAsyncValidators: removeAsyncValidators({ get, set }),
			clearValidators: clearValidators({ get, set }),
			clearAsyncValidators: clearAsyncValidators({ get, set }),
			setParse: setParse({ get, set }),
			setError: setError({ get, set }),
			markAsDirty: markAsDirty({ get, set }),
			markAsPristine: markAsPristine({ get, set }),
			markAsTouched: markAsTouched({ get, set }),
			markAsUntouched: markAsUntouched({ get, set }),
			enable: enable({ get, set }),
			disable: disable({ get, set }),
			readonly: readonly({ get, set }),
			readwrite: readwrite({ get, set }),
			indeterminate: indeterminate({ get, set }),
			undeterminate: undeterminate({ get, set }),
		}
	})
}
