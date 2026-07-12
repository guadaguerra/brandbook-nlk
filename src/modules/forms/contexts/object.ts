"use client"
import { createContext } from "react"
import { ZodType } from "zod"
import { createStore } from "zustand"
import { getObjectControl, getObjectState } from "../functions/object"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"
import { DebounceMapFn } from "../types/common"
import { FormObjectControl, FormObjectSchema, FormObjectStore } from "../types/object"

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
	/** ZodObject original del formulario -- lo consume `<Form>` como gate de submit (D-32) */
	zodSchema?: ZodType<any>
	/**
	 * Valores iniciales a nivel objeto (jerarquía SUPERIOR al `.default()` por-campo, D-35). Vienen del
	 * `.default({...})` del `ZodObject` (`useFormObject(Schema.default(editData))`) para prellenar modo
	 * edición. Cada `defaults[path]` siembra el control del campo; los campos ausentes caen a su propio
	 * `.default()`.
	 */
	defaults?: Record<string, unknown>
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
export function createObject<T extends object = any, P = any>(schema: FormObjectSchema<T>, options?: CreateObjectOptions<P>): FormObjectStore<T>
export function createObject(schema: FormObjectSchema<any>, { name = "root", parent = null, debounce, zodSchema, defaults }: CreateObjectOptions = {}): FormObjectStore {
	return createStore<FormObjectControl & AbstractInternal>()((_set, get, store) => {
		let controls: Record<string, AbstractStore<any>> = {}
		for (const path in schema) {
			// El DebounceMapFn raíz se pasa entero; materializeField lo keyea por path (o `${path}.${sub}` anidado).
			controls[path] = getObjectControl(path as string, schema[path], store, debounce, defaults?.[path])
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
			// El ZodObject original es el gate de submit de `<Form>` (D-32). En composición avanzada
			// via createObject directo puede no proveerse; ese store nunca alimenta el gate de `<Form>`.
			zodSchema: zodSchema as ZodType<any>,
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

				const control = getObjectControl(path as string, schema, store, debounce)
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
