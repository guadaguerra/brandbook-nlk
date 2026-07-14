"use client"
import React, { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"
import { useStore } from "zustand"
import { ExceptionPrimitive } from "@/services/exception"
import { FormObjectContext } from "../contexts/object"
import { distillIssue } from "../functions/distill-issue"
import { toFormData } from "../functions/form-data"
import { getControlByPath } from "../hooks/use-control-context"
import { FormObjectControl, FormObjectStore } from "../types/object"

/** Slice reactivo expuesto a la render-prop de `children` (D-16). */
export type FormChildrenState = {
	/** Indica si hay un submit con `action` en curso */
	isSubmitting: boolean
	/** Error de negocio del ultimo submit sin `details.fields` */
	formError: ExceptionPrimitive | null
}

/**
 * Tipo del server action condicionado por el flag `formData` (D-33): con `formData=false`
 * (default) el payload es el objeto tipado `T`; con `formData=true` es un `FormData` multipart.
 * `R` es el dato de éxito devuelto en la tupla `[error, R]` -- se infiere del `action` pasado y
 * fluye tipado a `onSuccess(data: R)` (D-37). La precisión vive acá, en la firma pública.
 */
type FormAction<T extends object, FD extends boolean, R> = FD extends true
	? (data: FormData) => Promise<[ExceptionPrimitive | null, R]>
	: (data: T) => Promise<[ExceptionPrimitive | null, R]>

type BaseFormProps<T extends object = any, FD extends boolean = false, R = unknown> = {
	/**
	 * API de estado del formulario -- el ZodObject de submit vive en `store.getState().zodSchema` (D-32).
	 * `store` es el único ancla de inferencia de `T`: `NoInfer` en `action`/`onSubmit` evita que `T`
	 * se infiera del payload (`FormData` en el branch multipart de `FormAction`, D-33).
	 */
	store: FormObjectStore<T>
	/** Server action (`safe()`-wrapped) que recibe el payload y devuelve la tupla `[error, R]` (D-13/D-33/D-37). `R` se infiere y tipa `onSuccess`. */
	action?: FormAction<NoInfer<T>, FD, R>
	/** Función que se ejecuta al enviar el formulario si es válido y no hay `action` (composicion simple) */
	onSubmit?: (data: NoInfer<T>, state: FormObjectControl<NoInfer<T>>) => void
	/** Se ejecuta cuando `action` resuelve sin error -- recibe el dato de éxito `R` inferido del `action` (D-37) */
	onSuccess?: (data: R) => void
	/** Se ejecuta cuando `action` resuelve con error (de validacion o de negocio) */
	onError?: (error: ExceptionPrimitive) => void
	/** Restablece los valores del formulario tras un submit exitoso via `action` (default false, D-23) */
	resetOnSuccess?: boolean
	/** Envia el payload como `FormData` en vez de objeto plano -- opt-in para uploads multipart (default false, D-22/D-33) */
	formData?: FD
	/** Contenido del formulario, o render-prop reactiva a `isSubmitting`/`formError` */
	children?: ReactNode | ((state: FormChildrenState) => ReactNode)
}

/**
 * Props para el componente Form.
 *
 * @template T - Tipo del objeto que representa el formulario
 * @template FD - Flag `formData`; condiciona el tipo de `action` (D-33)
 * @template E - Tipo del elemento HTML a renderizar
 */
export type FormProps<T extends object = any, FD extends boolean = false, E extends ElementType = "form", R = unknown> = BaseFormProps<T, FD, R> &
	Omit<ComponentPropsWithoutRef<E>, keyof BaseFormProps<T, FD, R> | "as"> & { as?: E }

/**
 * Componente Form que proporciona contexto de formulario y maneja el envío.
 * Implementa el gate de validacion real (schema.safeParseAsync + isPending, D-07), el bridge
 * de errores de validacion y de negocio del server hacia los controles (D-13), el slice
 * `isSubmitting`/`formError` reactivo (D-16), `resetOnSuccess` opcional (D-23) y el flag
 * `formData` opt-in para payloads multipart (D-22).
 *
 * @template T - Tipo del objeto que representa el formulario
 * @template FD - Flag `formData`; condiciona el tipo de `action` (D-33)
 * @param props - Props del componente Form
 * @returns Elemento de formulario con contexto
 *
 * @example
 * ```tsx
 * const loginForm = useFormObject(SignInBody)
 *
 * // action tipa exactamente (data: SignInBody) => ... sin cast externo (D-33)
 * <Form store={loginForm.store} action={signIn} onSuccess={() => router.push("/")}>
 *   <Input name="username" placeholder="Usuario" />
 *   <Input name="password" type="password" placeholder="Contraseña" />
 *   <button type="submit">Iniciar Sesión</button>
 * </Form>
 * ```
 */
export function Form<T extends object = any, FD extends boolean = false, R = unknown>({
	store,
	action,
	onSubmit,
	onSuccess,
	onError,
	resetOnSuccess = false,
	formData = false as FD,
	children,
	as = "form",
	...props
}: FormProps<T, FD, "form", R>) {
	const isSubmitting = useStore(store, (state) => state.isSubmitting)
	// El error de negocio del server (ExceptionPrimitive) es concern LOCAL de <Form>, no del store (07.2):
	// el store expone `formError: ValidatorError` (validación raíz reactiva), un concepto distinto.
	const [formError, setFormError] = React.useState<ExceptionPrimitive | null>(null)

	async function handleOnSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault()

		const state = store.getState()
		state.markAllAsTouched()

		// D-07 / D-32 / Audit Finding 1 -- el gate real es safeParseAsync sobre el VALOR AGREGADO,
		// leyendo el ZodObject original del store (ya no una prop `schema` duplicada).
		const parsed = await store.getState().zodSchema.safeParseAsync(state.value)
		if (!parsed.success) {
			for (const issue of parsed.error.issues) {
				const path = issue.path.map(String).join(".")
				const control = getControlByPath(store.getState(), path)
				control?.getState().setError(distillIssue(issue))
			}
			return
		}

		// Audit Finding 7 -- nunca enviar mientras hay validacion async pendiente.
		if (store.getState().isPending) return

		if (!action) {
			onSubmit?.(state.value, state)
			return
		}

		store.getState().setSubmitting(true)
		setFormError(null)

		const payload = formData ? toFormData(state.value as Record<string, unknown>) : state.value

		// El flag `formData` real determina el payload en runtime; la precisión de tipo vive en la
		// firma pública `FormAction<T, FD>` (D-33). Mismo patrón de cast interno que el resto del motor.
		const [error, data] = await (action as (data: T | FormData) => Promise<[ExceptionPrimitive | null, R]>)(payload as T | FormData)

		store.getState().setSubmitting(false)

		const fields = error?.details?.fields
		if (error && fields && typeof fields === "object") {
			for (const [path, key] of Object.entries(fields as Record<string, string>)) {
				const control = getControlByPath(store.getState(), path)
				control?.getState().setError({ key })
			}
			onError?.(error)
			return
		}

		if (error) {
			setFormError(error)
			onError?.(error)
			return
		}

		onSuccess?.(data)
		if (resetOnSuccess) store.getState().reset()
	}

	const formProps = as === "form" ? { ...props, onSubmit: handleOnSubmit } : props
	const content = typeof children === "function" ? children({ isSubmitting, formError }) : children

	return <FormObjectContext.Provider value={store as unknown as FormObjectStore<any>}>{React.createElement(as, formProps, content)}</FormObjectContext.Provider>
}
