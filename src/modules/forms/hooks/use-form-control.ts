"use client"
import { useState } from "react"
import { z, ZodType } from "zod"
import { useStore } from "zustand"
import { createControl } from "../contexts/control"
import { ControlStore, FormControl } from "../types/control"
import { useControlContext } from "./use-control-context"
import { useDebounce } from "./use-debounce"

/**
 * Opciones de configuración para el hook useFormControl.
 */
export type UseFormControl<T = any> = {
	/** Nombre del campo para buscar en el contexto del formulario padre */
	name?: string
	/** Store de control externo para usar en lugar de crear uno nuevo */
	control?: ControlStore
}

/**
 * Hook principal para manejar un campo de formulario individual.
 * Crea y maneja el estado de un campo con validación, errores y cambios de valor.
 *
 * Acepta exclusivamente un Zod schema escalar (D-26/D-27, restringido por tipo via `S extends ZodType`):
 * el schema se pasa directo a `createControl`, que deriva value/validators/debounce via `getFieldConfig`.
 *
 * @template S - Zod schema del campo
 * @param schema - Zod schema; `z.infer<S>` infiere el tipo del valor automáticamente
 * @param opt - Opciones adicionales de configuración
 * @returns Control del campo con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const emailControl = useFormControl(z.string().min(1, "forms.required"))
 *
 * // Dentro de un <Form>, resuelto por contexto via `name`
 * const nameControl = useFormControl(z.string(), { name: "name" })
 * ```
 */
export function useFormControl<S extends ZodType<any>>(schema: S, opt: UseFormControl<z.infer<S>> = {}): FormControl<z.infer<S>> {
	const debounce = useDebounce()

	// Lazy init -- se crea una sola vez, independientemente de si termina usandose (precedencia abajo)
	const [createdControl] = useState(() => createControl(schema, { name: opt.name, debounce }))

	// En caso de existir un contexto de control, se usa el contexto de control
	const contextControl = useControlContext<ControlStore<z.infer<S>>>(opt.name || "")

	// Precedencia: control externo > contexto > creado (mismo orden que antes del fix)
	const controller: ControlStore<z.infer<S>> = opt.control ?? contextControl ?? createdControl

	return useStore(controller)
}
