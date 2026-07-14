import { ZodType } from "zod"
import { StoreApi } from "zustand"
import { ExceptionPrimitive } from "@/services/exception"
import { AbstractControl, AbstractStore } from "./abstract"
import { ValidatorError, ValidatorStatus } from "./common"

/**
 * Schema de UN campo de un objeto: un Zod schema (derivado o directo) O un `AbstractStore`
 * ya creado (escape hatch de composición avanzada, D-03 -- ej. un sub-formulario compuesto
 * manualmente via `createObject`).
 */
export type FormObjectFieldSchema<T> = ZodType<T> | AbstractStore<T>

/**
 * Schema de un objeto: un `FormObjectFieldSchema` por cada campo de `T`.
 */
export type FormObjectSchema<T extends object> = { [K in keyof T]: FormObjectFieldSchema<T[K]> }

export type FormObjectState<T extends Object = any, P = any> = {
	/** Referencia de la api de zustand del objeto */
	readonly store: FormObjectStore<T>

	/** Nombre del objeto, se usa para identificar el objeto en el formulario */
	readonly name: string | number
	/** Esquema del objeto, se usa para definir los campos del objeto */
	readonly schema: FormObjectSchema<T>
	/**
	 * ZodObject original con el que se construyó el formulario. Es el gate REAL de submit:
	 * `<Form>` corre `zodSchema.safeParseAsync(value)` sobre el VALOR AGREGADO (D-07/D-32),
	 * distinto de `schema` (mapa por-campo derivado). En composición avanzada de sub-formularios
	 * via `createObject` directo (D-03) puede no haber un ZodObject; ese caso nunca alimenta el
	 * gate de `<Form>`.
	 */
	readonly zodSchema: ZodType<T>
	/** Store del formulario padre, se usa para acceder a los valores del formulario padre */
	readonly parent: AbstractStore<P> | null
	/** Stores de los campos del objeto, se usan para acceder a los valores de los campos del objeto */
	readonly controls: { [K in keyof T]: AbstractStore<T[K]> }

	/** Valor del objeto, se usa para acceder a los valores de los campos del objeto */
	readonly value: T
	/** Errores del objeto, se usan para acceder a los errores de los campos del objeto */
	readonly error: { [K in keyof T]?: ValidatorError }
	/** Error de nivel raíz del objeto (`.refine`/`.superRefine` cross-field), separado de los errores por-campo (`error`) y del `formError` de negocio del submit. Null si no hay refine raíz o pasa. */
	readonly rootError: ValidatorError | null
	/** Estado del objeto, se usa para acceder al estado del objeto */
	readonly status: ValidatorStatus

	/** Indica si todos los campos del objeto son válidos */
	readonly isValid: boolean
	/** Indica si almenos un campo del objeto es inválido */
	readonly isInvalid: boolean
	/** Indica si almenos un campo del objeto esta siendo validado */
	readonly isPending: boolean

	/** Indica si todos los campos del objeto han sido tocados */
	readonly isAllTouched: boolean
	/** Indica si almenos un campo del objeto esta sujeto a cambios */
	readonly isDirty: boolean

	/** Indica si el formulario esta siendo enviado (submit en curso via <Form> action) */
	readonly isSubmitting: boolean
	/** Error de negocio del ultimo submit sin details.fields (D-16) */
	readonly formError: ExceptionPrimitive | null
}

export type FormObjectAction<T extends Object = any> = {
	/** Obtiene el store del campo del objeto */
	get<K extends keyof T>(path: K): AbstractControl<T[K]>
	/** Indica si el campo del objeto existe */
	has<K extends keyof T>(path: K): boolean
	/** Agrega un campo al objeto */
	add<K extends keyof T>(name: K, schema: FormObjectFieldSchema<T[K]>): void
	/** Elimina un campo del objeto */
	del<K extends keyof T>(path: K): void

	/** Establece el valor del objeto */
	setValue(value: Partial<T>): void
	/** Restablece el valor del objeto */
	reset(): void

	/** Valida el objeto */
	validate(): void
	/** Valida el objeto de forma asíncrona */
	asyncValidate(): void

	/** Marca todos los campos del objeto como tocados */
	markAllAsTouched(): void
	/** Marca todos los campos del objeto como no tocados */
	markAllAsUntouched(): void
	/** Marca todos los campos del objeto como sujetos a cambios */
	markAllAsDirty(): void
	/** Marca todos los campos del objeto como no sujetos a cambios */
	markAllAsPristine(): void

	/** Establece si el formulario esta siendo enviado */
	setSubmitting(value: boolean): void
	/** Establece el error de negocio del ultimo submit */
	setFormError(error: ExceptionPrimitive | null): void
}
export type FormObjectControl<T extends Object = any> = FormObjectState<T> & FormObjectAction<T>

export type FormObjectStore<T extends Object = any> = StoreApi<FormObjectControl<T>>
