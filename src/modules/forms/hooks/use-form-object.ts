"use client"
import { useState } from "react"
import { ZodType } from "zod"
import { useStore } from "zustand"
import { useShallow } from "zustand/shallow"
import { createObject } from "../contexts/object"
import { zodSyncValidator } from "../functions/zod-adapter"
import { FormObjectControl } from "../types/object"
import { ObjectSchema } from "../types/schema"
import { useDebounceMap } from "./use-debounce"

/**
 * Opciones de configuración para el hook useFormObject.
 */
export type UseFormObjectProps<T extends object = any> = {
	/** Tiempo de debounce en milisegundos para las validaciones (default: 500ms) */
	debounce?: number
	/** Valores iniciales por campo -- solo aplica cuando `schema` es un Zod object schema */
	initial?: Partial<T>
	/** Override de field-schema por campo -- gana sobre el derivado de `schema.shape[key]` (D-08) */
	fields?: { [K in keyof T]?: ZodType<T[K]> }
}

/**
 * Type-guard runtime para distinguir un Zod schema real (con `.safeParse` propio) de un
 * ObjectSchema reactivo crudo (D-08).
 */
function isZodSchema(schema: unknown): schema is ZodType<any> {
	return typeof (schema as { safeParse?: unknown })?.safeParse === "function"
}

/**
 * Deriva un ObjectSchema reactivo a partir de un Zod object schema: cada campo se envuelve con
 * `zodSyncValidator` (D-05), respetando la precedencia field-override > derivado (D-08).
 */
function deriveObjectSchema<T extends object>(zodSchema: ZodType<T>, opt: UseFormObjectProps<T>): ObjectSchema<T> {
	// `.shape` solo existe en ZodObject -- este hook asume que el consumidor pasa un Zod object schema
	const shape = (zodSchema as unknown as { shape: Record<string, ZodType<any>> }).shape
	const schema = {} as ObjectSchema<T>

	for (const key of Object.keys(shape)) {
		const fieldSchema = opt.fields?.[key as keyof T] ?? shape[key]
		schema[key as keyof T] = {
			value: opt.initial?.[key as keyof T] ?? null,
			validators: [zodSyncValidator(fieldSchema)],
		}
	}

	return schema
}

/**
 * Hook para manejar un formulario como objeto con múltiples campos.
 * Ideal para formularios complejos con validación de campos individuales y del conjunto.
 *
 * Acepta un Zod object schema (D-05/D-08 -- deriva un ControlSchema por campo via
 * `schema.shape[name]`, envuelto con `zodSyncValidator`) o un ObjectSchema reactivo crudo
 * (composición de sub-formularios, backward-compat).
 *
 * @template T - Tipo del objeto que representa el formulario
 * @param schema - Zod object schema, o ObjectSchema reactivo crudo con validators/AbstractStore por campo
 * @param opt - Opciones adicionales de configuración
 * @returns Control del formulario objeto con estado y métodos para manipularlo
 *
 * @example
 * ```typescript
 * const userForm = useFormObject(z.object({
 *   email: z.email("auth.email.required"),
 * }), { initial: { email: "a@b.com" } })
 *
 * // Acceder a valores
 * console.log(userForm.value.email)
 *
 * // Validar todo el formulario
 * const isValid = userForm.isValid
 * ```
 */
export function useFormObject<T extends object = any>(schema: ZodType<T> | ObjectSchema<T>, opt: UseFormObjectProps<T> = {}): FormObjectControl<T> {
	const debounceMap = useDebounceMap(opt.debounce || 500)

	const [formObject] = useState(() => {
		const objectSchema = isZodSchema(schema) ? deriveObjectSchema(schema, opt) : schema
		return createObject(objectSchema, { debounce: opt.debounce == 0 ? undefined : debounceMap })
	})

	const state = useStore(
		formObject,
		useShallow((state) => state)
	)

	return state
}
