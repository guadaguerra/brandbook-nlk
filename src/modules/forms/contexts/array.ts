"use client"
import { createStore } from "zustand"
import { ZodType } from "zod"
import { zodSyncValidator } from "../functions/zod-adapter"
import { getArrayControl, getArrayState } from "../functions/array"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"
import { FormArray, FormArrayStore } from "../types/array"
import { DebounceMapFn } from "../types/common"
import { ArraySchema } from "../types/schema"

/**
 * Opciones para crear un control de array formulario.
 *
 * @template T - Tipo de cada elemento del array
 * @template P - Tipo del store padre
 */
export type CreateArrayOptions<T = any, P = any> = {
	/** Nombre identificador del control array */
	name?: string
	/** Store del formulario padre (si existe) */
	parent?: AbstractStore<P> | null
	/** Función de debounce mapeada para controlar las validaciones por elemento */
	debounce?: DebounceMapFn
	/** Schema Zod de cada elemento -- closure-only, habilita `pushValue` para items agregados dinamicamente (D-21) */
	elementSchema?: ZodType<T>
}

/**
 * Crea un control de formulario array que maneja listas dinámicas de elementos.
 * Permite agregar, eliminar, reordenar y validar elementos de forma independiente.
 *
 * @template T - Tipo de cada elemento del array
 * @param schema - Esquema de configuración del formulario array
 * @param options - Opciones adicionales de configuración
 * @returns Store del control del formulario array
 *
 * @example
 * ```typescript
 * const todoListControl = createArray({
 *   value: [
 *     { value: 'Tarea 1', validators: [Validators.required] },
 *     { value: 'Tarea 2', validators: [Validators.required] }
 *   ],
 *   template: { value: '', validators: [Validators.required] }
 * })
 *
 * // Array vacío con plantilla
 * const skillsControl = createArray({
 *   value: [],
 *   template: { value: '', validators: [Validators.required] }
 * }, { name: 'skills' })
 * ```
 */
export function createArray<T = any>(schema: ArraySchema<T>, options?: CreateArrayOptions<T>): FormArrayStore<T>
export function createArray(schema: ArraySchema, { name = "", parent = null, debounce, elementSchema }: CreateArrayOptions = {}): FormArrayStore {
	const debounceFn = (name: string) => (fn: () => void) => debounce ? debounce(name, fn) : fn()

	return createStore<FormArray & AbstractInternal>()((_set, get, store) => {
		let controls: AbstractStore<any>[] = []

		for (let index = 0; index < schema.length; index++) {
			const element = schema[index]
			const control = getArrayControl(index, element, store, debounceFn(index.toString()))
			controls.push(control)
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

		const states = getArrayState(controls)
		return {
			schema,
			name,
			parent: parent || null,
			store,
			controls,
			value: states.value,
			error: states.error,
			status: states.status,
			isValid: states.isValid,
			isInvalid: states.isInvalid,
			isPending: states.isPending,
			isAllTouched: states.isAllTouched,
			isDirty: states.isDirty,
			length: controls.length,
			isEmpty: controls.length === 0,
			captureChange: true,
			syncFromChild: () => {
				const { controls } = get()
				const states = getArrayState(controls)
				set({ ...states })
			},
			push: (schema) => {
				let { controls } = get()

				const control = getArrayControl(controls.length, schema, store, debounceFn(controls.length.toString()))
				controls = [...controls, control]

				const states = getArrayState(controls)

				set({ ...states, controls })
			},
			pushValue: (value) => {
				const { controls } = get()
				const schema = elementSchema ? { value, validators: [zodSyncValidator(elementSchema)] } : { value }
				const control = getArrayControl(controls.length, schema, store, debounceFn(controls.length.toString()))
				const newControls = [...controls, control]
				const states = getArrayState(newControls)
				set({ ...states, controls: newControls })
			},
			unshift: (schema) => {
				let { controls } = get()

				const control = getArrayControl(0, schema, store, debounceFn("0"))
				controls = [control, ...controls]

				const states = getArrayState(controls)

				set({ ...states, controls })
			},
			insert: (index, ...schemas) => {
				const { controls } = get()
				const newControls = [...controls]
				for (const schema of schemas) {
					const control = getArrayControl(index, schema, store, debounceFn(index.toString()))
					newControls.splice(index, 0, control)
					index++
				}

				const states = getArrayState(newControls)
				set({ ...states, controls: newControls })
			},
			replace: (index, schema) => {
				const { controls } = get()
				const newControls = [...controls]
				newControls[index] = getArrayControl(index, schema, store, debounceFn(index.toString()))
				const states = getArrayState(newControls)
				set({ ...states, controls: newControls })
			},
			remove: (index) => {
				const { controls } = get()
				if (index >= 0 && index < controls.length) {
					const newControls = [...controls]
					newControls.splice(index, 1)
					const states = getArrayState(newControls)
					set({ ...states, controls: newControls })
				}
			},
			clear: () => {
				set({
					controls: [],
					value: [],
					error: [],
					status: "valid",
					isValid: true,
					isInvalid: false,
					isPending: false,
					isAllTouched: false,
					isDirty: false,
					length: 0,
					isEmpty: true,
				})
			},
			move: (from, to) => {
				const { controls } = get()
				controls.splice(to, 0, controls.splice(from, 1)[0])
				const states = getArrayState(controls)
				set({ ...states, controls })
			},
			swap: (index1, index2) => {
				const { controls } = get()
				const temp = controls[index1]
				controls[index1] = controls[index2]
				controls[index2] = temp
				const states = getArrayState(controls)
				set({ ...states, controls })
			},
			at: (index) => get().controls.at(index)?.getState(),
			find: (fn) =>
				get()
					.controls.map((c) => c.getState())
					.find(fn),
			findIndex: (fn) =>
				get()
					.controls.map((c) => c.getState())
					.findIndex(fn),
			map: (fn) =>
				get()
					.controls.map((c) => c.getState())
					.map(fn),
			filter: (fn) =>
				get()
					.controls.map((c) => c.getState())
					.filter(fn),
			setValue: (value) => {
				const { controls } = get()
				value.forEach((partial, idx) => {
					const control = controls.at(idx)
					if (control) control.getState().setValue(partial as any)
				})
			},
			reset: () => {
				const { controls } = get()
				controls.forEach((control) => control.getState().reset())
			},
			validate: () => {
				const { controls } = get()
				controls.forEach((control) => control.getState().validate())
			},
			asyncValidate: () => {
				const { controls } = get()
				controls.forEach((control) => control.getState().asyncValidate())
			},
			markAllAsTouched: () => {
				const { controls } = get()
				controls.forEach((control) => {
					const state = control.getState()
					if ("markAsTouched" in state) return state.markAsTouched()
					state.markAllAsTouched()
				})
			},
			markAllAsUntouched: () => {
				const { controls } = get()
				controls.forEach((control) => {
					const state = control.getState()
					if ("markAsUntouched" in state) return state.markAsUntouched()
					state.markAllAsUntouched()
				})
			},
			markAllAsDirty: () => {
				const { controls } = get()
				controls.forEach((control) => {
					const state = control.getState()
					if ("markAsDirty" in state) return state.markAsDirty()
					state.markAllAsDirty()
				})
			},
			markAllAsPristine: () => {
				const { controls } = get()
				controls.forEach((control) => {
					const state = control.getState()
					if ("markAsPristine" in state) return state.markAsPristine()
					state.markAllAsPristine()
				})
			},
		}
	})
}
