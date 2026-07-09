"use client"
import { useDebounce } from "@wolfden-ui/system"
import { useRef } from "react"
import { useStore } from "zustand"
import { createControl } from "../contexts/control"
import { ControlStore } from "../interfaces/control"
import { ControlSchema } from "../interfaces/schema"
import { useControlContext } from "./use-control-context"

/**
 * Opciones de configuración para el hook useFormControl.
 */
export type UseFormControl = {
	/** Nombre del campo para buscar en el contexto del formulario padre */
	name?: string
	/** Store de control externo para usar en lugar de crear uno nuevo */
	control?: ControlStore
	/** Tiempo de debounce en milisegundos para las validaciones (default: 500ms) */
	debounce?: number
}

/**
 * Hook principal para manejar un campo de formulario individual.
 * Crea y maneja el estado de un campo con validación, errores y cambios de valor.
 *
 * @template T - Tipo del valor del campo
 * @param schema - Esquema de configuración del campo
 * @param opt - Opciones adicionales de configuración
 * @returns Control del campo con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const nameControl = useFormControl({
 *   value: '',
 *   validators: [Validators.required, Validators.minLength(2)]
 * })
 *
 * const emailControl = useFormControl({
 *   value: '',
 *   validators: [Validators.required, Validators.email]
 * }, { debounce: 300 })
 * ```
 */
export function useFormControl<T = any>(schema: ControlSchema<T>, opt: UseFormControl = {}) {
	const controllerRef = useRef<ControlStore<T>>(null)
	const debounce = useDebounce(opt.debounce || 500)

	// En caso de existir un controlador externo, se usa el controlador externo
	if (opt.control) controllerRef.current = opt.control

	// En caso de existir un contexto de control, se usa el contexto de control
	const contextControl = useControlContext<ControlStore<T>>(opt.name || "")
	if (!controllerRef.current && contextControl) controllerRef.current = contextControl

	// En caso de no existir un controlador externo ni un contexto de control, se crea un nuevo controlador
	if (!controllerRef.current) controllerRef.current = createControl(schema, { name: opt.name, debounce: opt.debounce == 0 ? undefined : debounce })

	return useStore(controllerRef.current)
}
