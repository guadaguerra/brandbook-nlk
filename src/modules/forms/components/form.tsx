"use client"
import React, { ComponentPropsWithoutRef, ElementType, ReactNode } from "react"
import { ZodType } from "zod"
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

type BaseFormProps<T extends object = any> = {
	/** API de estado del formulario */
	store: FormObjectStore<T>
	/** Esquema Zod del formulario -- gate real de submit, corre siempre via safeParseAsync (D-07) */
	schema: ZodType<T>
	/** Server action (`safe()`-wrapped) que recibe el payload y devuelve la tupla `[error, data]` (D-13) */
	action?: (data: T | FormData) => Promise<[ExceptionPrimitive | null, unknown]>
	/** Función que se ejecuta al enviar el formulario si es válido y no hay `action` (composicion simple) */
	onSubmit?: (data: T, state: FormObjectControl<T>) => void
	/** Se ejecuta cuando `action` resuelve sin error */
	onSuccess?: (data: unknown) => void
	/** Se ejecuta cuando `action` resuelve con error (de validacion o de negocio) */
	onError?: (error: ExceptionPrimitive) => void
	/** Restablece los valores del formulario tras un submit exitoso via `action` (default false, D-23) */
	resetOnSuccess?: boolean
	/** Envia el payload como `FormData` en vez de objeto plano -- opt-in para uploads multipart (default false, D-22) */
	formData?: boolean
	/** Contenido del formulario, o render-prop reactiva a `isSubmitting`/`formError` */
	children?: ReactNode | ((state: FormChildrenState) => ReactNode)
}

/**
 * Props para el componente Form.
 *
 * @template T - Tipo del objeto que representa el formulario
 * @template E - Tipo del elemento HTML a renderizar
 */
export type FormProps<T extends object = any, E extends ElementType = "form"> = BaseFormProps<T> & Omit<ComponentPropsWithoutRef<E>, keyof BaseFormProps<T> | "as"> & { as?: E }

/**
 * Componente Form que proporciona contexto de formulario y maneja el envío.
 * Implementa el gate de validacion real (schema.safeParseAsync + isPending, D-07), el bridge
 * de errores de validacion y de negocio del server hacia los controles (D-13), el slice
 * `isSubmitting`/`formError` reactivo (D-16), `resetOnSuccess` opcional (D-23) y el flag
 * `formData` opt-in para payloads multipart (D-22).
 *
 * @template T - Tipo del objeto que representa el formulario
 * @param props - Props del componente Form
 * @returns Elemento de formulario con contexto
 *
 * @example
 * ```tsx
 * const loginForm = useFormObject({
 *   username: { value: '', validators: [Validators.required] },
 *   password: { value: '', validators: [Validators.required] }
 * })
 *
 * <Form store={loginForm.store} schema={SignInBody} action={signIn} onSuccess={() => router.push("/")}>
 *   <Input name="username" placeholder="Usuario" />
 *   <Input name="password" type="password" placeholder="Contraseña" />
 *   <button type="submit">Iniciar Sesión</button>
 * </Form>
 * ```
 */
export function Form<T extends object = any>({ store, schema, action, onSubmit, onSuccess, onError, resetOnSuccess = false, formData = false, children, as = "form", ...props }: FormProps<T>) {
	const isSubmitting = useStore(store, (state) => state.isSubmitting)
	const formError = useStore(store, (state) => state.formError)

	async function handleOnSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault()

		const state = store.getState()
		state.markAllAsTouched()

		// D-07 / Audit Finding 1 -- el gate real es safeParseAsync, no un `isInvalid` stale.
		const parsed = await schema.safeParseAsync(state.value)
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
		store.getState().setFormError(null)

		const payload = formData ? toFormData(state.value as Record<string, unknown>) : state.value

		const [error, data] = await action(payload as T | FormData)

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
			store.getState().setFormError(error)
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
