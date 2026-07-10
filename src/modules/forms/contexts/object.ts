"use client"
import { createContext } from "react"
import { createStore } from "zustand"
import { getObjectControl, getObjectState } from "../functions/object"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"
import { DebounceMapFn } from "../types/common"
import { FormObjectControl, FormObjectStore } from "../types/object"
import { ObjectSchema } from "../types/schema"

/**
 * Opciones para crear un control de objeto formulario.
 *
 * @template P - Tipo del store padre
 */
export type CreateObjectOptions<P = any> = {
	/** Nombre identificador del control objeto */
	name?: string | number
	/** Store del formulario padre (si existe) */
	parent?: AbstractStore<P> | null
	/** Función de debounce mapeada para controlar las validaciones por campo */
	debounce?: DebounceMapFn
}

/**
 * Crea un control de formulario objeto que maneja múltiples campos como un conjunto.
 * Cada propiedad del esquema se convierte en un control individual.
 *
 * @template T - Tipo del objeto que representa el formulario
 * @template P - Tipo del store padre
 * @param schema - Esquema de configuración del formulario objeto
 * @param options - Opciones adicionales de configuración
 * @returns Store del control del formulario objeto
 *
 * @example
 * ```typescript
 * const userFormControl = createObject({
 *   name: { value: '', validators: [Validators.required] },
 *   email: { value: '', validators: [Validators.required, Validators.email] },
 *   age: { value: 0, validators: [Validators.min(18)] }
 * })
 *
 * // Uso con contexto
 * const loginFormControl = createObject({
 *   username: { value: '', validators: [Validators.required] },
 *   password: { value: '', validators: [Validators.required] }
 * }, { name: 'loginForm' })
 * ```
 */
export function createObject<T extends object = any, P = any>(schema: ObjectSchema<T>, options?: CreateObjectOptions<P>): FormObjectStore<T>
export function createObject(schema: ObjectSchema, { name = "root", parent = null, debounce }: CreateObjectOptions = {}): FormObjectStore {
	const debounceFn = (name: string) => (fn: () => void) => debounce ? debounce(name, fn) : fn()

	return createStore<FormObjectControl & AbstractInternal>()((_set, get, store) => {
		let controls: Record<string, AbstractStore<any>> = {}
		for (const path in schema) {
			controls[path] = getObjectControl(path as string, schema[path], store, debounceFn(path))
		}

		// Wrapped Zustand set to notify parent of child state changes
		const set: typeof _set = (args) => {
			_set(args)
			const { parent } = get()
			if (parent) {
				const parentState = parent.getState() as AbstractControl<any> & AbstractInternal
				if (parentState.syncFromChild) parentState.syncFromChild()
			}
		}

		const states = getObjectState(controls)

		return {
			store: store,
			schema,
			name,
			parent,
			controls,
			value: states.value,
			error: states.error,
			status: states.status,
			isValid: states.isValid,
			isInvalid: states.isInvalid,
			isPending: states.isPending,
			isAllTouched: states.isAllTouched,
			isDirty: states.isDirty,
			isSubmitting: false,
			formError: null,
			captureChange: true,
			syncFromChild: () => {
				const { controls } = get()
				const states = getObjectState(controls)
				set({ ...states })
			},
			get: (path) => {
				const control = get().controls[path]
				if (!control) throw new Error(`Control "${path as string}" not found`)
				return control.getState()
			},
			has: (path) => {
				const { controls } = get()
				return !!controls[path]
			},
			add: (path, schema) => {
				const { controls: currentControls } = get()

				if (currentControls[path]) return

				const control = getObjectControl(path as string, schema, store, debounceFn(path as string))
				const controls = { ...currentControls, [path]: control }

				const states = getObjectState(controls)

				set({ ...states, controls: { ...controls } })
			},
			del: (path) => {
				const { controls } = get()

				if (!controls[path]) return

				delete controls[path]

				const states = getObjectState(controls)

				set({ ...states, controls: { ...controls } })
			},
			setValue: (value) => {
				const { controls } = get()

				for (const path in value) {
					const state = controls[path].getState()
					if ("setValue" in state) state.setValue(value[path] as any)
				}
			},
			reset: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					state.reset()
				}
			},
			validate: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					state.validate()
				}
			},
			asyncValidate: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					state.asyncValidate()
				}
			},
			markAllAsTouched: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					if ("markAsTouched" in state) state.markAsTouched()
					else state.markAllAsTouched()
				}
			},
			markAllAsUntouched: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					if ("markAsUntouched" in state) state.markAsUntouched()
					else state.markAllAsUntouched()
				}
			},
			markAllAsDirty: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					if ("markAsDirty" in state) state.markAsDirty()
					else state.markAllAsDirty()
				}
			},
			markAllAsPristine: () => {
				const { controls } = get()

				for (const path in controls) {
					const state = controls[path].getState()
					if ("markAsPristine" in state) state.markAsPristine()
					else state.markAllAsPristine()
				}
			},
			setSubmitting: (value) => {
				set({ isSubmitting: value })
			},
			setFormError: (error) => {
				set({ formError: error })
			},
		}
	})
}

export const FormObjectContext = createContext<FormObjectStore | null>(null)
