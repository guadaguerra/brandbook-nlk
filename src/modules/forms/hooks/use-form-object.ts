"use client"
import { useDebounceMap } from "@wolfden-ui/system"
import { useRef } from "react"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { createObject } from "../contexts/object"
import { FormObjectControl, FormObjectStore } from "../interfaces/object"
import { ObjectSchema } from "../interfaces/schema"

/**
 * Opciones de configuración para el hook useFormObject.
 */
export type UseFormObjectProps = {
	/** Tiempo de debounce en milisegundos para las validaciones (default: 500ms) */
	debounce?: number
}

/**
 * Hook para manejar un formulario como objeto con múltiples campos.
 * Ideal para formularios complejos con validación de campos individuales y del conjunto.
 *
 * @template T - Tipo del objeto que representa el formulario
 * @param schema - Esquema de configuración del formulario objeto
 * @param opt - Opciones adicionales de configuración
 * @returns Control del formulario objeto con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const userForm = useFormObject({
 *   name: { value: '', validators: [Validators.required] },
 *   email: { value: '', validators: [Validators.required, Validators.email] },
 *   age: { value: 0, validators: [Validators.min(18)] }
 * })
 *
 * // Acceder a valores
 * console.log(userForm.value.name)
 * console.log(userForm.value.email)
 *
 * // Validar todo el formulario
 * const isValid = userForm.isValid
 * ```
 */
export function useFormObject<T extends Object = any>(schema: ObjectSchema<T>, opt: UseFormObjectProps = {}): FormObjectControl<T> {
	const formObjectRef = useRef<FormObjectStore<T>>(null)
	const debounceMap = useDebounceMap(opt.debounce || 500)

	if (!formObjectRef.current) formObjectRef.current = createObject(schema, { debounce: opt.debounce == 0 ? undefined : debounceMap })

	//formObjectRef.current!.getState()
	const state = useStore(
		formObjectRef.current!,
		useShallow((state) => state)
	)

	return state
}
