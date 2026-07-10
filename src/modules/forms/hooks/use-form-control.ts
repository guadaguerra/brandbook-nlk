"use client"
import { useState } from "react"
import { ZodType } from "zod"
import { useStore } from "zustand"
import { createControl } from "../contexts/control"
import { zodSyncValidator } from "../functions/zod-adapter"
import { ControlStore } from "../types/control"
import { ControlSchema } from "../types/schema"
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
	/** Tiempo de debounce en milisegundos para las validaciones (default: 500ms) */
	debounce?: number
	/** Valor inicial del campo -- solo aplica cuando `schema` es un Zod schema directo */
	initial?: T
}

/**
 * Type-guard runtime para distinguir un Zod schema real (con `.safeParse` propio) de un
 * ControlSchema reactivo crudo (D-08).
 */
function isZodSchema(schema: unknown): schema is ZodType<any> {
	return typeof (schema as { safeParse?: unknown })?.safeParse === "function"
}

/**
 * Hook principal para manejar un campo de formulario individual.
 * Crea y maneja el estado de un campo con validación, errores y cambios de valor.
 *
 * Acepta un Zod schema directo (D-08 -- controles standalone sin objeto padre reciben su
 * field-schema directo, envuelto con `zodSyncValidator`) o un ControlSchema reactivo crudo
 * (backward-compat).
 *
 * @template T - Tipo del valor del campo
 * @param schema - Zod schema directo, o ControlSchema reactivo crudo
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
 * const emailControl = useFormControl(z.string().min(1, "forms.required"), { initial: "" })
 * ```
 */
export function useFormControl<T = any>(schema: ZodType<T> | ControlSchema<T>, opt: UseFormControl<T> = {}) {
	const debounce = useDebounce(opt.debounce || 500)

	// Lazy init -- se crea una sola vez, independientemente de si termina usandose (precedencia abajo)
	const [createdControl] = useState(() => {
		const controlSchema: ControlSchema<T> = isZodSchema(schema) ? { value: opt.initial ?? null, validators: [zodSyncValidator(schema)] } : schema
		return createControl(controlSchema, { name: opt.name, debounce: opt.debounce == 0 ? undefined : debounce })
	})

	// En caso de existir un contexto de control, se usa el contexto de control
	const contextControl = useControlContext<ControlStore<T>>(opt.name || "")

	// Precedencia: control externo > contexto > creado (mismo orden que antes del fix)
	const controller = opt.control ?? contextControl ?? createdControl

	return useStore(controller)
}
