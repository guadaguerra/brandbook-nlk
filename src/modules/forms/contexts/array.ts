"use client"
import { ZodType } from "zod"
import { createStore, StoreApi } from "zustand"
import { getArrayControl, getArrayState } from "../functions/array"
import { AbstractControl, AbstractInternal, AbstractStore } from "../types/abstract"
import { FormArray, FormArrayStore } from "../types/array"
import { DebounceMapFn } from "../types/common"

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
	/** Valores a sembrar como items iniciales; cada uno deriva su control del `elementSchema` (D-27) */
	initial?: T[]
	/** Schema RAÍZ del array (el `ZodArray` completo, no el elemento) para validar `.min/.max/.length/.refine` en vivo (07.2). */
	rootSchema?: ZodType<T[]>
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
 * const todoListControl = createArray(z.string().min(1, "forms.required"), {
 *   initial: ["Tarea 1", "Tarea 2"],
 * })
 *
 * // Array vacío con nombre
 * const skillsControl = createArray(z.string().min(1, "forms.required"), { name: "skills" })
 * ```
 */
export function createArray<T = any>(schema: ZodType<T>, options?: CreateArrayOptions<T>): FormArrayStore<T>
export function createArray(schema: ZodType, { name = "", parent = null, debounce, initial = [], rootSchema }: CreateArrayOptions = {}): FormArrayStore {
	return createStore<FormArray & AbstractInternal>()((_set, get, store) => {
		// El DebounceMapFn raíz se pasa entero; materializeField lo keyea por índice (o `${index}.${sub}` anidado).
		let controls: AbstractStore<any>[] = initial.map((value, index) => getArrayControl(index, schema, value, store, debounce))

		// Wrapped Zustand set to notify parent of child state changes
		const set: typeof _set = (args) => {
			_set(args)
			const { parent } = get()
			if (parent) {
				const parentState = parent.getState() as AbstractControl<any> & AbstractInternal
				if (parentState.syncFromChild) parentState.syncFromChild()
			}
		}

		const states = getArrayState(controls, rootSchema)
		return {
			schema,
			name,
			parent: parent || null,
			store,
			controls,
			value: states.value,
			error: states.error,
			rootError: states.rootError,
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
				const states = getArrayState(controls, rootSchema)
				set({ ...states })
			},
			push: (value) => {
				const { controls } = get()

				const control = getArrayControl(controls.length, schema, value, store, debounce)
				const newControls = [...controls, control]

				const states = getArrayState(newControls, rootSchema)

				set({ ...states, controls: newControls })
			},
			unshift: (value) => {
				const { controls } = get()

				const control = getArrayControl(0, schema, value, store, debounce)
				const newControls = [control, ...controls]

				const states = getArrayState(newControls, rootSchema)

				set({ ...states, controls: newControls })
			},
			insert: (index, ...values) => {
				const { controls } = get()
				const newControls = [...controls]
				for (const value of values) {
					const control = getArrayControl(index, schema, value, store, debounce)
					newControls.splice(index, 0, control)
					index++
				}

				const states = getArrayState(newControls, rootSchema)
				set({ ...states, controls: newControls })
			},
			replace: (index, value) => {
				const { controls } = get()
				const newControls = [...controls]
				newControls[index] = getArrayControl(index, schema, value, store, debounce)
				const states = getArrayState(newControls, rootSchema)
				set({ ...states, controls: newControls })
			},
			remove: (index) => {
				const { controls } = get()
				if (index >= 0 && index < controls.length) {
					const newControls = [...controls]
					newControls.splice(index, 1)
					const states = getArrayState(newControls, rootSchema)
					set({ ...states, controls: newControls })
				}
			},
			clear: () => {
				// Recomputar vía getArrayState para que la constraint raíz aplique tras vaciar
				// (ej. `.min(1)`: array vacío queda inválido con su rootError, no forzado a valid).
				const states = getArrayState([], rootSchema)
				set({ ...states, controls: [] })
			},
			move: (from, to) => {
				const { controls } = get()
				const newControls = [...(controls as StoreApi<any>[])]
				newControls.splice(to, 0, newControls.splice(from, 1)[0])
				newControls.forEach((control, index) => control.setState({ name: index }))
				const states = getArrayState(newControls, rootSchema)
				set({ ...states, controls: newControls })
			},
			swap: (index1, index2) => {
				const { controls } = get()
				const newControls = [...(controls as StoreApi<any>[])]
				const temp = newControls[index1]
				newControls[index1] = newControls[index2]
				newControls[index2] = temp
				newControls.forEach((control, index) => control.setState({ name: index }))
				const states = getArrayState(newControls, rootSchema)
				set({ ...states, controls: newControls })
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
