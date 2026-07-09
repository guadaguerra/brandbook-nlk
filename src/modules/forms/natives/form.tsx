"use client"
import React, { ComponentPropsWithoutRef, ElementType } from "react"
import { FormObjectContext } from "../contexts/object"
import { FormObjectControl, FormObjectStore } from "../interfaces/object"

type BaseFormProps<T extends object = any> = {
	/** API de estado del formulario */
	store: FormObjectStore<T>
	/** Función que se ejecuta al enviar el formulario si es válido */
	onSubmit?: (data: T, state: FormObjectControl<T>) => void
	/** Contenido del formulario */
	children?: React.ReactNode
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
 * Automáticamente previene el envío si el formulario es inválido y proporciona
 * el contexto necesario para que los campos se conecten automáticamente.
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
 * <Form store={loginForm.store} onSubmit={(data) => login(data)}>
 *   <Input name="username" placeholder="Usuario" />
 *   <Input name="password" type="password" placeholder="Contraseña" />
 *   <button type="submit">Iniciar Sesión</button>
 * </Form>
 * ```
 */
export function Form<T extends object = any>({ store, onSubmit, children, as = "form", ...props }: FormProps<T>) {
	function handleOnSubmit(e: React.FormEvent<HTMLFormElement>) {
		e.preventDefault()
		const state = store.getState()
		if (state.isInvalid) return
		if (onSubmit) onSubmit(state.value, state)
	}

	const formProps = as === "form" ? { ...props, onSubmit: handleOnSubmit } : props

	return <FormObjectContext.Provider value={store as unknown as FormObjectStore<any>}>{React.createElement(as, formProps, children)}</FormObjectContext.Provider>
}
