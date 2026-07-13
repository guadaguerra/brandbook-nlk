"use client"
import { useState } from "react"
import { z, ZodObject, ZodType } from "zod"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { createObject } from "../contexts/object"
import { FormObjectControl, FormObjectSchema } from "../types/object"
import { useDebounceMap } from "./use-debounce"

/**
 * Hook para manejar un formulario como objeto con múltiples campos.
 * Ideal para formularios complejos con validación de campos individuales y del conjunto.
 *
 * Acepta exclusivamente un Zod object schema (D-27, restringido por tipo via `S extends ZodObject`):
 * cada campo se deriva de `schema.shape[key]`, que ya es un Zod schema pasado directo a `createObject`.
 *
 * @template S - Zod object schema del formulario
 * @param schema - Zod object schema; `z.infer<S>` infiere el tipo del objeto automáticamente
 * @returns Control del formulario objeto con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const userForm = useFormObject(z.object({
 *   email: z.email("auth.email.required").default("a@b.com"),
 * }))
 *
 * // Acceder a valores
 * console.log(userForm.value.email)
 *
 * // Validar todo el formulario
 * const isValid = userForm.isValid
 * ```
 */
export function useFormObject<S extends ZodObject>(schema: S | z.ZodDefault<S>): FormObjectControl<z.infer<S>> {
	const debounceMap = useDebounceMap()

	const [formObject] = useState(() => {
		// El schema puede venir envuelto en `.default({...})` a nivel objeto (D-35, modo edición):
		// `useFormObject(Schema.default(editData))`. Se desenvuelve al ZodObject y se extrae el default
		// SIN parsear (via `def.defaultValue`) -- evita disparar validación async del inner en construcción.
		const def = (schema as unknown as { _zod?: { def?: { type?: string; innerType?: S; defaultValue?: unknown } } })._zod?.def
		const object = (def?.type === "default" && def.innerType ? def.innerType : schema) as S
		const rawDefault = def?.type === "default" ? (typeof def.defaultValue === "function" ? (def.defaultValue as () => unknown)() : def.defaultValue) : undefined
		const defaults = rawDefault as Record<string, unknown> | undefined

		const shape = object.shape as Record<string, ZodType<any>>
		const fieldMap = {} as FormObjectSchema<z.infer<S>>

		for (const key of Object.keys(shape)) {
			fieldMap[key as keyof z.infer<S>] = shape[key] as FormObjectSchema<z.infer<S>>[keyof z.infer<S>]
		}

		return createObject(fieldMap, { debounce: debounceMap, zodSchema: object, defaults })
	})

	const state = useStore(
		formObject,
		useShallow((state) => state)
	)

	return state
}
