"use client"
import { ZodType } from "zod"
import { createStore } from "zustand"
import {
	addAsyncValidators,
	addValidators,
	asyncValidate,
	clearAsyncValidators,
	clearValidators,
	disable,
	enable,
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
	setValue,
	undeterminate,
	validate,
} from "../functions/control"
import { getFieldConfig } from "../functions/zod-adapter"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"
import { DebounceFn } from "../types/common"
import { ControlStore, FormControl } from "../types/control"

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
	/**
	 * Override del valor inicial derivado del schema. Usado ÚNICAMENTE por el motor de arrays
	 * (functions/array.ts, plan 07-14) para sembrar items existentes; los campos de un objeto/control
	 * NUNCA deben usar esta opción -- su valor inicial viene siempre de `.default()` en el propio
	 * schema (D-30).
	 */
	initialValue?: any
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
export function createControl<T = any, P = any>(schema: ZodType<T>, options?: CreateControlOptions<P>): ControlStore<T>
export function createControl(schema: ZodType, { name = "", parent = null, debounce, initialValue }: CreateControlOptions = {}): ControlStore {
	return createStore<FormControl & AbstractInternal>()((_set, get, store) => {
		const config = getFieldConfig(schema)
		const value = initialValue !== undefined ? initialValue : config.value

		// Solo validación sync en la construcción. La async NO se dispara acá: el store se
		// construye en el cuerpo de render de los hooks (useState initializer), y arrancar
		// getAsyncErrors -- que puede invocar un server action -- durante el render es un
		// side-effect prohibido por React. La async corre en interacción (setValue) y en el
		// submit gate (<Form> -> safeParseAsync). Un valor .default() async-inválido se reporta
		// recién al interactuar o al submit, nunca hiteando el server en mount.
		const { error, status } = getErrors({ value, validators: config.validators, parent })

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
			isDisabled: config.isDisabled,
			isReadonly: config.isReadonly,
			isTouched: false,
			isDirty: false,
			isIndeterminate: config.isIndeterminate,
			captureChange: true,
			validators: config.validators,
			asyncValidators: config.asyncValidators,
			debounceMs: config.debounceMs,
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
